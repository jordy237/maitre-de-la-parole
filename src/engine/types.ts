/**
 * Types du moteur de règles « Le Maître de la Parole ».
 * Le moteur est pur : aucune dépendance à React, au réseau ou à l'horloge système.
 * Le temps (now) est toujours fourni par l'appelant (serveur en multijoueur,
 * navigateur en solo), ce qui rend chaque partie rejouable et testable.
 */

export type Color = 'green' | 'orange' | 'red';

export type Difficulty = 'facile' | 'intermediaire' | 'expert';

/** Type 1 (QCM), 2 (duel), 4 (finale) : quatre propositions, une seule correcte. */
export interface ChoiceQuestion {
  id: string;
  kind: 'qcm' | 'duel' | 'finale';
  text: string;
  options: string[]; // exactement 4
  correctIndex: number;
  reference: string;
  explanation?: string;
  category?: string;
  difficulty?: Difficulty;
}

/** Type 3 : Coup par Coup, sept propositions dont une seule intruse. */
export interface CoupParCoupQuestion {
  id: string;
  kind: 'coup_par_coup';
  text: string;
  options: string[]; // exactement 7
  intruderIndex: number;
  reference: string;
  explanation?: string;
  category?: string;
  difficulty?: Difficulty;
}

export type Question = ChoiceQuestion | CoupParCoupQuestion;
export type QuestionKind = Question['kind'];

export interface QuestionSource {
  /** Renvoie une question du type demandé non encore utilisée, ou null si la banque est épuisée. */
  pick(kind: QuestionKind, usedIds: readonly string[]): Question | null;
}

export interface Candidate {
  id: string;
  name: string;
  avatar: string;
  isChampion: boolean;
  color: Color;
  errors: number;
  eliminated: boolean;
  eliminatedIn?: Phase;
  correctAnswers: number;
  wrongAnswers: number;
}

export type Phase =
  | 'lobby'
  | 'coup_envoi'
  | 'duel_choice'
  | 'duel'
  | 'coup_par_coup'
  | 'coup_fatal'
  | 'finished';

export interface Durations {
  coupEnvoi: number;
  duel1: number;
  coupParCoup: number;
  duel2: number;
  coupFatal: number;
  /** Temps laissé au candidat rouge pour choisir son adversaire. */
  opponentChoice: number;
  /** Préparation avant le démarrage du chrono au Coup Fatal. */
  fatalPrep: number;
  /** Temps de présentation (animations, révélation) avant qu'une question s'ouvre. */
  transition: number;
}

export const DEFAULT_DURATIONS: Durations = {
  coupEnvoi: 15_000,
  duel1: 15_000,
  coupParCoup: 10_000,
  duel2: 15_000,
  coupFatal: 60_000,
  opponentChoice: 20_000,
  fatalPrep: 2_000,
  transition: 0,
};

/** Question en cours dans une manche à quatre propositions (coup d'envoi, duel). */
export interface ChoiceTurn {
  type: 'choice';
  question: ChoiceQuestion;
  playerId: string;
  /** Instant d'ouverture : aucune action acceptée avant. */
  opensAt: number;
  deadline: number;
}

export interface CoupParCoupTurn {
  type: 'coup_par_coup';
  question: CoupParCoupQuestion;
  playerId: string;
  /** Index des propositions déjà sélectionnées (bonnes). */
  picked: number[];
  /** Instant d'ouverture : aucune action acceptée avant. */
  opensAt: number;
  deadline: number;
}

export interface OpponentChoiceTurn {
  type: 'opponent_choice';
  redId: string;
  /** Instant d'ouverture : aucune action acceptée avant. */
  opensAt: number;
  deadline: number;
}

export interface FatalTurn {
  type: 'fatal';
  question: ChoiceQuestion;
  playerId: string;
  /** Instant où le chrono du joueur actif (re)démarre (après la préparation). */
  clockStartedAt: number;
}

export type Turn = ChoiceTurn | CoupParCoupTurn | OpponentChoiceTurn | FatalTurn;

export interface DuelInfo {
  number: 1 | 2;
  redId: string;
  targetId?: string;
}

export interface GameState {
  phase: Phase;
  candidates: Candidate[];
  durations: Durations;
  /** Compteur de tours : toute action doit le citer, ce qui bloque les doubles envois. */
  turnNo: number;
  turn: Turn | null;
  /** Index (dans candidates) du dernier candidat à avoir eu la main en manche tournante. */
  rotationIndex: number;
  /** Manche dans laquelle on est revenu après un duel. */
  duel: DuelInfo | null;
  duelsPlayed: number;
  /** Temps restant (ms) de chaque finaliste au Coup Fatal, hors tour en cours. */
  fatalClocks: Record<string, number>;
  usedQuestionIds: string[];
  pausedAt: number | null;
  winnerId: string | null;
  seq: number;
}

export type Action =
  | { type: 'start' }
  | { type: 'answer'; playerId: string; turnNo: number; optionIndex: number }
  | { type: 'pass'; playerId: string; turnNo: number }
  | { type: 'choose_opponent'; playerId: string; turnNo: number; targetId: string }
  | { type: 'tick' }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'cancel_question'; reason: string };

export type GameEvent =
  | { type: 'game_started' }
  | { type: 'phase_changed'; phase: Phase }
  | { type: 'question_asked'; playerId: string; questionId: string }
  | { type: 'answer_correct'; playerId: string; optionIndex: number }
  | { type: 'answer_wrong'; playerId: string; optionIndex: number; correctIndex: number }
  | { type: 'timeout'; playerId: string }
  | { type: 'passed'; playerId: string }
  | { type: 'color_changed'; playerId: string; color: Color }
  | { type: 'red_must_choose'; playerId: string }
  | { type: 'opponent_chosen'; redId: string; targetId: string; automatic: boolean }
  | { type: 'duel_started'; number: 1 | 2; redId: string; targetId: string }
  | { type: 'eliminated'; playerId: string }
  | { type: 'colors_reset' }
  | { type: 'intruder_found'; playerId: string; optionIndex: number }
  | { type: 'hand_switched'; playerId: string }
  | { type: 'winner'; playerId: string }
  | { type: 'paused' }
  | { type: 'resumed' }
  | { type: 'question_cancelled'; reason: string }
  | { type: 'questions_exhausted' };

export interface ReduceContext {
  now: number;
  questions: QuestionSource;
}

export type ReduceResult =
  | { ok: true; state: GameState; events: GameEvent[] }
  | { ok: false; error: string };
