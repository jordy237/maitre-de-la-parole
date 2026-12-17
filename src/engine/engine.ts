import {
  DEFAULT_DURATIONS,
  type Action,
  type Candidate,
  type ChoiceQuestion,
  type CoupParCoupQuestion,
  type Durations,
  type GameEvent,
  type GameState,
  type QuestionKind,
  type ReduceContext,
  type ReduceResult,
} from './types';

class RuleError extends Error {}

export interface CandidateInput {
  id: string;
  name: string;
  avatar: string;
  isChampion?: boolean;
}

export const MIN_CANDIDATES = 2;
export const MAX_CANDIDATES = 8;

export function createGame(inputs: CandidateInput[], durations: Partial<Durations> = {}): GameState {
  if (inputs.length < MIN_CANDIDATES || inputs.length > MAX_CANDIDATES) {
    throw new RuleError(`Il faut entre ${MIN_CANDIDATES} et ${MAX_CANDIDATES} candidats.`);
  }
  const ids = new Set(inputs.map((c) => c.id));
  if (ids.size !== inputs.length) throw new RuleError('Identifiants de candidats en double.');
  if (inputs.filter((c) => c.isChampion).length > 1) throw new RuleError('Un seul champion en titre.');

  const candidates: Candidate[] = inputs.map((c) => ({
    id: c.id,
    name: c.name,
    avatar: c.avatar,
    isChampion: !!c.isChampion,
    color: 'green',
    errors: 0,
    eliminated: false,
    correctAnswers: 0,
    wrongAnswers: 0,
  }));

  return {
    phase: 'lobby',
    candidates,
    durations: { ...DEFAULT_DURATIONS, ...durations },
    turnNo: 0,
    turn: null,
    rotationIndex: -1,
    duel: null,
    duelsPlayed: 0,
    fatalClocks: {},
    usedQuestionIds: [],
    pausedAt: null,
    winnerId: null,
    seq: 0,
  };
}

export function activeCandidates(state: GameState): Candidate[] {
  return state.candidates.filter((c) => !c.eliminated);
}

/** Temps restant du finaliste au Coup Fatal, calculé à l'instant `now`. */
export function fatalRemaining(state: GameState, playerId: string, now: number): number {
  const base = state.fatalClocks[playerId] ?? 0;
  const t = state.turn;
  if (state.phase !== 'coup_fatal' || !t || t.type !== 'fatal' || t.playerId !== playerId) return base;
  const at = state.pausedAt ?? now;
  return Math.max(0, base - Math.max(0, at - t.clockStartedAt));
}

/**
 * Applique une action à l'état. Ne modifie jamais l'état reçu.
 * Renvoie le nouvel état et les événements à annoncer (animateur, sons, journal).
 */
export function reduce(state: GameState, action: Action, ctx: ReduceContext): ReduceResult {
  const d: GameState = structuredClone(state);
  const events: GameEvent[] = [];
  try {
    apply(d, action, ctx, events);
  } catch (e) {
    if (e instanceof RuleError) return { ok: false, error: e.message };
    throw e;
  }
  if (events.length === 0 && action.type === 'tick') return { ok: true, state, events };
  d.seq = state.seq + 1;
  return { ok: true, state: d, events };
}

function apply(d: GameState, a: Action, ctx: ReduceContext, ev: GameEvent[]): void {
  if (d.phase === 'finished') throw new RuleError("L'émission est terminée.");

  switch (a.type) {
    case 'start':
      return start(d, ctx, ev);
    case 'pause':
      if (d.phase === 'lobby') throw new RuleError("L'émission n'a pas commencé.");
      if (d.pausedAt !== null) throw new RuleError('Déjà en pause.');
      d.pausedAt = ctx.now;
      ev.push({ type: 'paused' });
      return;
    case 'resume':
      return resume(d, ctx, ev);
    case 'cancel_question':
      return cancelQuestion(d, a.reason, ctx, ev);
  }

  if (d.pausedAt !== null) {
    if (a.type === 'tick') return;
    throw new RuleError("L'émission est en pause.");
  }
  if (a.type === 'tick') return tick(d, ctx, ev);

  const t = d.turn;
  if (!t) throw new RuleError('Aucune question en cours.');
  if (a.turnNo !== d.turnNo) throw new RuleError('Action périmée ou déjà envoyée.');

  if (a.type === 'choose_opponent') {
    if (t.type !== 'opponent_choice') throw new RuleError("Ce n'est pas le moment de choisir un adversaire.");
    if (a.playerId !== t.redId) throw new RuleError('Seul le candidat au rouge choisit son adversaire.');
    if (ctx.now < t.opensAt) throw new RuleError('Patiente encore un instant.');
    if (ctx.now > t.deadline) return autoChooseOpponent(d, ctx, ev);
    return chooseOpponent(d, a.targetId, false, ctx, ev);
  }

  if (t.type === 'opponent_choice') throw new RuleError("Le candidat au rouge doit d'abord choisir son adversaire.");
  if (a.playerId !== t.playerId) throw new RuleError("Ce n'est pas ton tour.");

  if (t.type === 'fatal') return fatalAction(d, a, ctx, ev);

  if (a.type === 'pass') throw new RuleError('Impossible de passer dans cette manche.');

  if (ctx.now < t.opensAt) throw new RuleError("La question n'est pas encore ouverte.");
  if (ctx.now > t.deadline) return onTimeout(d, ctx, ev);

  if (t.type === 'choice') return choiceAnswer(d, a.optionIndex, ctx, ev);
  return coupParCoupAnswer(d, a.optionIndex, ctx, ev);
}

// ---------------------------------------------------------------- démarrage

function start(d: GameState, ctx: ReduceContext, ev: GameEvent[]) {
  if (d.phase !== 'lobby') throw new RuleError("L'émission a déjà commencé.");
  ev.push({ type: 'game_started' });
  enterPhaseForRemaining(d, ctx, ev);
}

/** Choisit la manche selon le nombre de candidats encore en lice. */
function enterPhaseForRemaining(d: GameState, ctx: ReduceContext, ev: GameEvent[]) {
  const n = activeCandidates(d).length;
  if (n >= 4) setPhase(d, 'coup_envoi', ev);
  else if (n === 3) setPhase(d, 'coup_par_coup', ev);
  else if (n === 2) return startCoupFatal(d, ctx, ev);
  else return finish(d, activeCandidates(d)[0].id, ev);
  askNextInRotation(d, ctx, ev, true);
}

function setPhase(d: GameState, phase: GameState['phase'], ev: GameEvent[]) {
  if (d.phase !== phase) {
    d.phase = phase;
    ev.push({ type: 'phase_changed', phase });
  }
}

function openWindow(now: number, transition: number, duration: number) {
  return { opensAt: now + transition, deadline: now + transition + duration };
}

function nextActiveIndex(d: GameState, from: number): number {
  const n = d.candidates.length;
  for (let step = 1; step <= n; step++) {
    const i = (((from + step) % n) + n) % n;
    if (!d.candidates[i].eliminated) return i;
  }
  throw new RuleError('Aucun candidat actif.');
}

function draw(d: GameState, kind: QuestionKind, ctx: ReduceContext) {
  const q = ctx.questions.pick(kind, d.usedQuestionIds);
  if (!q) throw new RuleError(`Banque de questions épuisée (${kind}).`);
  if (q.kind !== kind) throw new RuleError('La banque a renvoyé une question du mauvais type.');
  if (kind === 'coup_par_coup') {
    const c = q as CoupParCoupQuestion;
    if (c.options.length !== 7 || c.intruderIndex < 0 || c.intruderIndex > 6) {
      throw new RuleError(`Question Coup par Coup invalide (${q.id}) : 7 propositions dont 1 intruse attendues.`);
    }
  } else {
    const c = q as ChoiceQuestion;
    if (c.options.length !== 4 || c.correctIndex < 0 || c.correctIndex > 3) {
      throw new RuleError(`Question invalide (${q.id}) : 4 propositions attendues.`);
    }
  }
  d.usedQuestionIds.push(q.id);
  return q;
}

/** Donne la main au candidat suivant (coup d'envoi, Coup par Coup). */
function askNextInRotation(d: GameState, ctx: ReduceContext, ev: GameEvent[], newQuestion: boolean) {
  const idx = nextActiveIndex(d, d.rotationIndex);
  d.rotationIndex = idx;
  const player = d.candidates[idx];
  d.turnNo++;

  if (d.phase === 'coup_envoi') {
    const q = draw(d, 'qcm', ctx) as ChoiceQuestion;
    d.turn = { type: 'choice', question: q, playerId: player.id, ...openWindow(ctx.now, d.durations.transition, d.durations.coupEnvoi) };
    ev.push({ type: 'question_asked', playerId: player.id, questionId: q.id });
    return;
  }
  if (d.phase === 'coup_par_coup') {
    const prev = d.turn;
    if (!newQuestion && prev?.type === 'coup_par_coup') {
      // Même question, candidat suivant : présentation plus courte.
      d.turn = { ...prev, playerId: player.id, ...openWindow(ctx.now, Math.min(d.durations.transition, 1_500), d.durations.coupParCoup) };
    } else {
      const q = draw(d, 'coup_par_coup', ctx) as CoupParCoupQuestion;
      d.turn = { type: 'coup_par_coup', question: q, playerId: player.id, picked: [], ...openWindow(ctx.now, d.durations.transition, d.durations.coupParCoup) };
      ev.push({ type: 'question_asked', playerId: player.id, questionId: q.id });
    }
    return;
  }
  throw new RuleError(`Rotation impossible en phase ${d.phase}.`);
}

// ---------------------------------------------------------------- couleurs

function candidate(d: GameState, id: string): Candidate {
  const c = d.candidates.find((x) => x.id === id);
  if (!c) throw new RuleError('Candidat inconnu.');
  return c;
}

/** Une erreur fait avancer la couleur. Une bonne réponse ne fait jamais reculer. Renvoie true si rouge. */
function applyError(d: GameState, playerId: string, ctx: ReduceContext, ev: GameEvent[]): boolean {
  const c = candidate(d, playerId);
  c.errors += 1;
  c.color = c.errors >= 2 ? 'red' : 'orange';
  ev.push({ type: 'color_changed', playerId, color: c.color });
  if (c.color !== 'red') return false;

  d.duel = { number: d.phase === 'coup_par_coup' ? 2 : 1, redId: playerId };
  setPhase(d, 'duel_choice', ev);
  d.turnNo++;
  d.turn = { type: 'opponent_choice', redId: playerId, ...openWindow(ctx.now, d.durations.transition, d.durations.opponentChoice) };
  ev.push({ type: 'red_must_choose', playerId });
  return true;
}

// ---------------------------------------------------------------- QCM et duels

function choiceAnswer(d: GameState, optionIndex: number, ctx: ReduceContext, ev: GameEvent[]) {
  const t = d.turn;
  if (!t || t.type !== 'choice') throw new RuleError('Aucune question à quatre propositions.');
  if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex > 3) throw new RuleError('Proposition invalide.');
  const c = candidate(d, t.playerId);
  const correct = optionIndex === t.question.correctIndex;
  if (correct) {
    c.correctAnswers++;
    ev.push({ type: 'answer_correct', playerId: c.id, optionIndex });
  } else {
    c.wrongAnswers++;
    ev.push({ type: 'answer_wrong', playerId: c.id, optionIndex, correctIndex: t.question.correctIndex });
  }

  if (d.phase === 'duel') return resolveDuel(d, correct, ctx, ev);

  if (!correct && applyError(d, c.id, ctx, ev)) return;
  askNextInRotation(d, ctx, ev, true);
}

function onTimeout(d: GameState, ctx: ReduceContext, ev: GameEvent[]) {
  const t = d.turn;
  if (!t || (t.type !== 'choice' && t.type !== 'coup_par_coup')) return;
  const c = candidate(d, t.playerId);
  c.wrongAnswers++;
  ev.push({ type: 'timeout', playerId: c.id });

  if (d.phase === 'duel') return resolveDuel(d, false, ctx, ev);
  if (applyError(d, c.id, ctx, ev)) return;
  // Coup par Coup : la même question continue avec le candidat suivant.
  askNextInRotation(d, ctx, ev, d.phase !== 'coup_par_coup');
}

function chooseOpponent(d: GameState, targetId: string, automatic: boolean, ctx: ReduceContext, ev: GameEvent[]) {
  const duel = d.duel;
  if (!duel) throw new RuleError('Aucun duel en préparation.');
  if (targetId === duel.redId) throw new RuleError('Le candidat au rouge ne peut pas se désigner lui-même.');
  const target = d.candidates.find((c) => c.id === targetId);
  if (!target || target.eliminated) throw new RuleError('Adversaire indisponible.');

  duel.targetId = targetId;
  ev.push({ type: 'opponent_chosen', redId: duel.redId, targetId, automatic });
  setPhase(d, 'duel', ev);
  ev.push({ type: 'duel_started', number: duel.number, redId: duel.redId, targetId });

  const q = draw(d, 'duel', ctx) as ChoiceQuestion;
  d.turnNo++;
  const duration = duel.number === 1 ? d.durations.duel1 : d.durations.duel2;
  d.turn = { type: 'choice', question: q, playerId: targetId, ...openWindow(ctx.now, d.durations.transition, duration) };
  ev.push({ type: 'question_asked', playerId: targetId, questionId: q.id });
}

/** Choix automatique si le candidat rouge ne choisit pas à temps : le plus fragile, puis l'ordre des pupitres. */
function autoChooseOpponent(d: GameState, ctx: ReduceContext, ev: GameEvent[]) {
  const duel = d.duel!;
  const pool = activeCandidates(d).filter((c) => c.id !== duel.redId);
  pool.sort((a, b) => b.errors - a.errors);
  return chooseOpponent(d, pool[0].id, true, ctx, ev);
}

function resolveDuel(d: GameState, targetCorrect: boolean, ctx: ReduceContext, ev: GameEvent[]) {
  const duel = d.duel!;
  const loserId = targetCorrect ? duel.redId : duel.targetId!;
  const loser = candidate(d, loserId);
  loser.eliminated = true;
  loser.eliminatedIn = d.phase;
  ev.push({ type: 'eliminated', playerId: loserId });

  // Règle absolue : tous les candidats encore en lice reviennent au vert.
  for (const c of activeCandidates(d)) {
    c.color = 'green';
    c.errors = 0;
  }
  ev.push({ type: 'colors_reset' });
  d.duel = null;
  d.duelsPlayed++;
  d.turn = null;
  enterPhaseForRemaining(d, ctx, ev);
}

// ---------------------------------------------------------------- Coup par Coup

function coupParCoupAnswer(d: GameState, optionIndex: number, ctx: ReduceContext, ev: GameEvent[]) {
  const t = d.turn;
  if (!t || t.type !== 'coup_par_coup') throw new RuleError('Aucune question Coup par Coup.');
  if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex > 6) throw new RuleError('Proposition invalide.');
  if (t.picked.includes(optionIndex)) throw new RuleError('Cette proposition a déjà été choisie.');
  const c = candidate(d, t.playerId);

  if (optionIndex === t.question.intruderIndex) {
    c.wrongAnswers++;
    ev.push({ type: 'answer_wrong', playerId: c.id, optionIndex, correctIndex: -1 });
    ev.push({ type: 'intruder_found', playerId: c.id, optionIndex });
    if (applyError(d, c.id, ctx, ev)) return;
    return askNextInRotation(d, ctx, ev, true);
  }

  c.correctAnswers++;
  t.picked.push(optionIndex);
  ev.push({ type: 'answer_correct', playerId: c.id, optionIndex });
  // Si seules restent l'intruse, la question est épuisée : on en tire une nouvelle.
  askNextInRotation(d, ctx, ev, t.picked.length >= 6);
}

// ---------------------------------------------------------------- Coup Fatal

function startCoupFatal(d: GameState, ctx: ReduceContext, ev: GameEvent[]) {
  setPhase(d, 'coup_fatal', ev);
  d.fatalClocks = {};
  for (const c of activeCandidates(d)) d.fatalClocks[c.id] = d.durations.coupFatal;
  const idx = nextActiveIndex(d, d.rotationIndex);
  d.rotationIndex = idx;
  askFatal(d, d.candidates[idx].id, true, ctx, ev);
}

function askFatal(d: GameState, playerId: string, withPrep: boolean, ctx: ReduceContext, ev: GameEvent[]) {
  const q = draw(d, 'finale', ctx) as ChoiceQuestion;
  d.turnNo++;
  d.turn = {
    type: 'fatal',
    question: q,
    playerId,
    clockStartedAt: ctx.now + (withPrep ? Math.max(d.durations.fatalPrep, d.durations.transition) : 0),
  };
  ev.push({ type: 'question_asked', playerId, questionId: q.id });
}

function fatalAction(d: GameState, a: Action, ctx: ReduceContext, ev: GameEvent[]) {
  const t = d.turn;
  if (!t || t.type !== 'fatal') throw new RuleError('Aucune question de finale.');
  if (ctx.now < t.clockStartedAt) throw new RuleError('Le chronomètre n’a pas encore démarré.');
  const remaining = fatalRemaining(d, t.playerId, ctx.now);
  if (remaining <= 0) return fatalTimeUp(d, t.playerId, ev); // réponse tardive refusée
  const c = candidate(d, t.playerId);

  if (a.type === 'pass') {
    ev.push({ type: 'passed', playerId: c.id });
    d.fatalClocks[c.id] = remaining;
    return askFatal(d, c.id, false, ctx, ev);
  }
  if (a.type !== 'answer') throw new RuleError('Action invalide au Coup Fatal.');
  if (!Number.isInteger(a.optionIndex) || a.optionIndex < 0 || a.optionIndex > 3) throw new RuleError('Proposition invalide.');

  d.fatalClocks[c.id] = remaining;
  if (a.optionIndex === t.question.correctIndex) {
    c.correctAnswers++;
    ev.push({ type: 'answer_correct', playerId: c.id, optionIndex: a.optionIndex });
    const other = activeCandidates(d).find((x) => x.id !== c.id)!;
    d.rotationIndex = d.candidates.indexOf(other);
    ev.push({ type: 'hand_switched', playerId: other.id });
    return askFatal(d, other.id, true, ctx, ev);
  }
  c.wrongAnswers++;
  ev.push({ type: 'answer_wrong', playerId: c.id, optionIndex: a.optionIndex, correctIndex: t.question.correctIndex });
  // Mauvaise réponse : le chrono continue, nouvelle question pour le même finaliste.
  askFatal(d, c.id, false, ctx, ev);
}

function fatalTimeUp(d: GameState, loserId: string, ev: GameEvent[]) {
  d.fatalClocks[loserId] = 0;
  const loser = candidate(d, loserId);
  ev.push({ type: 'timeout', playerId: loserId });
  loser.eliminated = true;
  loser.eliminatedIn = 'coup_fatal';
  ev.push({ type: 'eliminated', playerId: loserId });
  finish(d, activeCandidates(d)[0].id, ev);
}

function finish(d: GameState, winnerId: string, ev: GameEvent[]) {
  d.winnerId = winnerId;
  d.turn = null;
  d.turnNo++;
  setPhase(d, 'finished', ev);
  ev.push({ type: 'winner', playerId: winnerId });
}

// ---------------------------------------------------------------- horloge et régie

function tick(d: GameState, ctx: ReduceContext, ev: GameEvent[]) {
  const t = d.turn;
  if (!t) return;
  if (t.type === 'fatal') {
    if (fatalRemaining(d, t.playerId, ctx.now) <= 0) fatalTimeUp(d, t.playerId, ev);
    return;
  }
  if (ctx.now < t.deadline) return;
  if (t.type === 'opponent_choice') return autoChooseOpponent(d, ctx, ev);
  onTimeout(d, ctx, ev);
}

function resume(d: GameState, ctx: ReduceContext, ev: GameEvent[]) {
  if (d.pausedAt === null) throw new RuleError("L'émission n'est pas en pause.");
  const delta = ctx.now - d.pausedAt;
  const t = d.turn;
  if (t) {
    if (t.type === 'fatal') t.clockStartedAt += delta;
    else {
      t.opensAt += delta;
      t.deadline += delta;
    }
  }
  d.pausedAt = null;
  ev.push({ type: 'resumed' });
}

/** Régie : annule la question en cours (problème technique justifié) et en tire une autre, sans pénalité. */
function cancelQuestion(d: GameState, reason: string, ctx: ReduceContext, ev: GameEvent[]) {
  if (!reason.trim()) throw new RuleError('Une justification est obligatoire.');
  const t = d.turn;
  if (!t || t.type === 'opponent_choice') throw new RuleError('Aucune question à annuler.');
  const now = d.pausedAt ?? ctx.now;
  ev.push({ type: 'question_cancelled', reason });
  d.turnNo++;

  if (t.type === 'fatal') {
    d.fatalClocks[t.playerId] = fatalRemaining(d, t.playerId, now);
    const q = draw(d, 'finale', ctx) as ChoiceQuestion;
    d.turn = { ...t, question: q, clockStartedAt: now + d.durations.fatalPrep };
  } else if (t.type === 'coup_par_coup') {
    const q = draw(d, 'coup_par_coup', ctx) as CoupParCoupQuestion;
    d.turn = { ...t, question: q, picked: [], ...openWindow(now, d.durations.transition, d.durations.coupParCoup) };
  } else {
    const kind = d.phase === 'duel' ? 'duel' : 'qcm';
    const duration =
      d.phase === 'duel' ? (d.duel?.number === 2 ? d.durations.duel2 : d.durations.duel1) : d.durations.coupEnvoi;
    const q = draw(d, kind, ctx) as ChoiceQuestion;
    d.turn = { ...t, question: q, ...openWindow(now, d.durations.transition, duration) };
  }
  ev.push({ type: 'question_asked', playerId: d.turn.playerId, questionId: d.turn.question.id });
}
