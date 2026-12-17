import { fatalRemaining } from './engine';
import type { Candidate, GameState, Phase } from './types';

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
      turn = { type: t.type, playerId: t.redId, deadline: t.deadline };
    } else {
      turn = {
        type: t.type,
        playerId: t.playerId,
        questionId: t.question.id,
        text: t.question.text,
        options: t.question.options.slice(),
        picked: t.type === 'coup_par_coup' ? t.picked.slice() : undefined,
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
