import { fatalRemaining } from './engine';
import type { Candidate, GameEvent, GameState, Phase } from './types';

/**
 * Vue publique envoyée aux joueurs, spectateurs et à l'écran plateau.
 * Elle ne contient JAMAIS la bonne réponse ni l'intruse de la question en cours.
 */
export interface PublicTurn {
  type: 'choice' | 'coup_par_coup' | 'opponent_choice' | 'fatal';
  playerId: string;
  questionId?: string;
  text?: string;
  options?: string[];
  picked?: number[];
  opensAt?: number;
  deadline?: number;
  clockStartedAt?: number;
}

export interface PublicView {
  phase: Phase;
  seq: number;
  turnNo: number;
  candidates: Candidate[];
  turn: PublicTurn | null;
  duel: GameState['duel'];
  fatalClocks: Record<string, number>;
  paused: boolean;
  winnerId: string | null;
}

export function toPublicView(state: GameState, now: number): PublicView {
  const t = state.turn;
  let turn: PublicTurn | null = null;
  if (t) {
    if (t.type === 'opponent_choice') {
      turn = { type: t.type, playerId: t.redId, opensAt: t.opensAt, deadline: t.deadline };
    } else {
      turn = {
        type: t.type,
        playerId: t.playerId,
        questionId: t.question.id,
        text: t.question.text,
        options: t.question.options.slice(),
        picked: t.type === 'coup_par_coup' ? t.picked.slice() : undefined,
        opensAt: t.type === 'fatal' ? t.clockStartedAt : t.opensAt,
        deadline: t.type === 'fatal' ? undefined : t.deadline,
        clockStartedAt: t.type === 'fatal' ? t.clockStartedAt : undefined,
      };
    }
  }
  const fatalClocks: Record<string, number> = {};
  for (const id of Object.keys(state.fatalClocks)) fatalClocks[id] = fatalRemaining(state, id, now);
  return {
    phase: state.phase,
    seq: state.seq,
    turnNo: state.turnNo,
    candidates: structuredClone(state.candidates),
    turn,
    duel: state.duel ? { ...state.duel } : null,
    fatalClocks,
    paused: state.pausedAt !== null,
    winnerId: state.winnerId,
  };
}

/**
 * Révélation publique d'une question qui vient d'être tranchée par le serveur.
 * Au Coup par Coup, l'intruse n'est révélée que lorsqu'elle a été choisie.
 */
export interface Reveal {
  questionId: string;
  kind: 'choice' | 'coup_par_coup' | 'fatal';
  text: string;
  options: string[];
  playerId: string;
  outcome: 'correct' | 'wrong' | 'timeout' | 'pass';
  chosenIndex: number | null;
  correctIndex?: number;
  intruderIndex?: number;
  reference: string;
  explanation?: string;
  /** Propositions déjà trouvées au Coup par Coup (bonnes), incluant celle-ci. */
  picked?: number[];
}

export function revealFrom(prev: GameState, events: GameEvent[]): Reveal | null {
  const t = prev.turn;
  if (!t || t.type === 'opponent_choice') return null;
  const q = t.question;
  const base = {
    questionId: q.id,
    kind: t.type,
    text: q.text,
    options: q.options.slice(),
    playerId: t.playerId,
    reference: q.reference,
    explanation: q.explanation,
  } as const;
  for (const e of events) {
    if (e.type === 'answer_correct' && e.playerId === t.playerId) {
      if (q.kind === 'coup_par_coup' && t.type === 'coup_par_coup') {
        return { ...base, outcome: 'correct', chosenIndex: e.optionIndex, picked: [...t.picked, e.optionIndex], explanation: undefined };
      }
      return { ...base, outcome: 'correct', chosenIndex: e.optionIndex, correctIndex: e.optionIndex };
    }
    if (e.type === 'answer_wrong' && e.playerId === t.playerId) {
      if (q.kind === 'coup_par_coup') {
        return { ...base, outcome: 'wrong', chosenIndex: e.optionIndex, intruderIndex: q.intruderIndex, picked: t.type === 'coup_par_coup' ? t.picked.slice() : [] };
      }
      return { ...base, outcome: 'wrong', chosenIndex: e.optionIndex, correctIndex: q.correctIndex };
    }
    if (e.type === 'timeout' && e.playerId === t.playerId) {
      if (q.kind === 'coup_par_coup') return { ...base, outcome: 'timeout', chosenIndex: null, explanation: undefined, picked: t.type === 'coup_par_coup' ? t.picked.slice() : [] };
      return { ...base, outcome: 'timeout', chosenIndex: null, correctIndex: q.correctIndex };
    }
    if (e.type === 'passed' && e.playerId === t.playerId) {
      return { ...base, outcome: 'pass', chosenIndex: null };
    }
  }
  return null;
}
