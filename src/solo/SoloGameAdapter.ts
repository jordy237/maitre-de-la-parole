import {
  createGame,
  createRng,
  reduce,
  revealFrom,
  toPublicView,
  type Action,
  type Durations,
  type GameEvent,
  type GameState,
  type PublicView,
  type QuestionSource,
  type Reveal,
  type Rng,
} from '../engine';
import {
  botsForLevel,
  decideChoice,
  decideCoupParCoup,
  decideFatal,
  decideOpponent,
  observedStrength,
  thinkDelay,
  type BotLevel,
  type BotProfile,
} from './bots';

export const HUMAN_ID = 'joueur';

export interface SoloConfig {
  human: { name: string; avatar: string; isChampion?: boolean };
  level: BotLevel;
  /** Nombre de candidats virtuels (3 par défaut). */
  botCount?: number;
  seed: number;
  questions: QuestionSource;
  durations?: Partial<Durations>;
  /** Horloge injectable (tests). */
  clock?: () => number;
  /** Planificateur injectable (tests). */
  schedule?: (fn: () => void, ms: number) => () => void;
}

export interface SoloSnapshot {
  view: PublicView;
  events: GameEvent[];
  reveal: Reveal | null;
}

export type SoloListener = (snap: SoloSnapshot) => void;

/** Rythme télévisuel par défaut du mode solo. */
export const SOLO_TRANSITION_MS = 2_600;

/**
 * Adaptateur du mode solo : exécute le moteur localement, sans réseau.
 * Les candidats virtuels décident de façon déterministe (graine) selon leur niveau.
 */
export class SoloGameAdapter {
  readonly humanId = HUMAN_ID;
  readonly bots: BotProfile[];
  private state: GameState;
  private readonly rng: Rng;
  private readonly clock: () => number;
  private readonly schedule: (fn: () => void, ms: number) => () => void;
  private readonly listeners = new Set<SoloListener>();
  private cancelBot: (() => void) | null = null;
  private botTurnNo = -1;
  private ticker: ReturnType<typeof setInterval> | null = null;
  private last: SoloSnapshot;

  constructor(private readonly cfg: SoloConfig) {
    this.rng = createRng(cfg.seed);
    this.clock = cfg.clock ?? (() => Date.now());
    this.schedule =
      cfg.schedule ??
      ((fn, ms) => {
        const id = setTimeout(fn, ms);
        return () => clearTimeout(id);
      });
    this.bots = botsForLevel(cfg.level, this.rng, cfg.botCount ?? 3);
    this.state = createGame(
      [
        { id: HUMAN_ID, name: cfg.human.name, avatar: cfg.human.avatar, isChampion: !!cfg.human.isChampion },
        ...this.bots.map((b) => ({ id: b.id, name: b.name, avatar: b.avatar })),
      ],
      { transition: SOLO_TRANSITION_MS, ...cfg.durations },
    );
    this.last = { view: toPublicView(this.state, this.clock()), events: [], reveal: null };
  }

  get snapshot(): SoloSnapshot {
    return this.last;
  }

  /** État complet (usage local uniquement : le mode solo n'a pas d'adversaire à protéger). */
  get fullState(): GameState {
    return this.state;
  }

  subscribe(fn: SoloListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  start(withTicker = true) {
    this.dispatch({ type: 'start' });
    if (withTicker && !this.ticker) this.ticker = setInterval(() => this.tick(), 200);
  }

  tick() {
    this.dispatch({ type: 'tick' });
  }

  answer(optionIndex: number) {
    return this.dispatch({ type: 'answer', playerId: HUMAN_ID, turnNo: this.state.turnNo, optionIndex });
  }

  pass() {
    return this.dispatch({ type: 'pass', playerId: HUMAN_ID, turnNo: this.state.turnNo });
  }

  chooseOpponent(targetId: string) {
    return this.dispatch({ type: 'choose_opponent', playerId: HUMAN_ID, turnNo: this.state.turnNo, targetId });
  }

  pause() {
    const r = this.dispatch({ type: 'pause' });
    this.clearBot();
    return r;
  }

  resume() {
    return this.dispatch({ type: 'resume' });
  }

  dispose() {
    this.clearBot();
    if (this.ticker) clearInterval(this.ticker);
    this.ticker = null;
    this.listeners.clear();
  }

  private dispatch(action: Action) {
    const prev = this.state;
    const r = reduce(prev, action, { now: this.clock(), questions: this.cfg.questions });
    if (!r.ok) return r;
    if (r.state !== prev) {
      this.state = r.state;
      this.last = { view: toPublicView(r.state, this.clock()), events: r.events, reveal: revealFrom(prev, r.events) };
      for (const l of this.listeners) l(this.last);
      this.planBot();
      if (r.state.phase === 'finished') this.dispose();
    }
    return r;
  }

  private clearBot() {
    this.cancelBot?.();
    this.cancelBot = null;
    this.botTurnNo = -1;
  }

  /** Programme l'action du candidat virtuel qui a la main. */
  private planBot() {
    const s = this.state;
    const t = s.turn;
    if (!t || s.pausedAt !== null) return this.clearBot();
    if (this.botTurnNo === s.turnNo) return;
    const actorId = t.type === 'opponent_choice' ? t.redId : t.playerId;
    const bot = this.bots.find((b) => b.id === actorId);
    this.clearBot();
    if (!bot) return;

    const now = this.clock();
    let opensAt: number;
    let delay: number;
    let action: Action;
    if (t.type === 'opponent_choice') {
      opensAt = t.opensAt;
      delay = 1_500 + this.rng.int(1_500);
      const target = decideOpponent(bot, s, (c) => (c.id === bot.id ? 1 : observedStrength(c)), this.rng);
      action = { type: 'choose_opponent', playerId: bot.id, turnNo: s.turnNo, targetId: target };
    } else if (t.type === 'choice') {
      opensAt = t.opensAt;
      delay = thinkDelay(bot, t.deadline - t.opensAt, this.rng);
      action = { type: 'answer', playerId: bot.id, turnNo: s.turnNo, optionIndex: decideChoice(bot, t.question, this.rng) };
    } else if (t.type === 'coup_par_coup') {
      opensAt = t.opensAt;
      delay = thinkDelay(bot, t.deadline - t.opensAt, this.rng);
      action = { type: 'answer', playerId: bot.id, turnNo: s.turnNo, optionIndex: decideCoupParCoup(bot, t.question, t.picked, this.rng) };
    } else {
      opensAt = t.clockStartedAt;
      delay = thinkDelay(bot, 8_000, this.rng);
      const d = decideFatal(bot, t.question, this.rng);
      action = d === 'pass' ? { type: 'pass', playerId: bot.id, turnNo: s.turnNo } : { type: 'answer', playerId: bot.id, turnNo: s.turnNo, optionIndex: d };
    }
    this.botTurnNo = s.turnNo;
    this.cancelBot = this.schedule(() => {
      this.cancelBot = null;
      this.dispatch(action);
    }, Math.max(0, opensAt + delay - now));
  }
}
