import type { Candidate, ChoiceQuestion, CoupParCoupQuestion, Difficulty, GameState, Rng } from '../engine';

export type BotLevel = 'debutant' | 'intermediaire' | 'expert';

export const LEVEL_LABEL: Record<BotLevel, string> = {
  debutant: 'Débutant',
  intermediaire: 'Intermédiaire',
  expert: 'Expert',
};

export interface BotProfile {
  id: string;
  name: string;
  avatar: string;
  level: BotLevel;
  personality: string;
  /** Probabilité de bonne réponse sur une question intermédiaire. */
  accuracy: number;
  /** Délai de réponse (fraction du temps imparti) : [min, max]. */
  speed: [number, number];
}

/** Paramètres de simulation par niveau : modifiables pour équilibrer le jeu. */
export const LEVEL_SETTINGS: Record<BotLevel, { accuracy: number; speed: [number, number] }> = {
  debutant: { accuracy: 0.58, speed: [0.25, 0.55] },
  intermediaire: { accuracy: 0.74, speed: [0.18, 0.42] },
  expert: { accuracy: 0.88, speed: [0.1, 0.3] },
};

const DIFFICULTY_SHIFT: Record<Difficulty, number> = { facile: 0.12, intermediaire: 0, expert: -0.18 };

const ROSTER: Omit<BotProfile, 'accuracy' | 'speed'>[] = [
  { id: 'bot-samuel', name: 'Samuel', avatar: '🧑🏾', level: 'debutant', personality: 'Curieux et plein d’enthousiasme' },
  { id: 'bot-grace', name: 'Grâce', avatar: '👩🏽', level: 'debutant', personality: 'Joyeuse, répond avec son cœur' },
  { id: 'bot-elie', name: 'Élie', avatar: '👦🏿', level: 'debutant', personality: 'Jeune et audacieux' },
  { id: 'bot-esther', name: 'Esther', avatar: '👩🏾', level: 'intermediaire', personality: 'Calme et réfléchie' },
  { id: 'bot-timothee', name: 'Timothée', avatar: '🧑🏻', level: 'intermediaire', personality: 'Studieux, lit un chapitre par jour' },
  { id: 'bot-priscille', name: 'Priscille', avatar: '👩🏿', level: 'intermediaire', personality: 'Animatrice de groupe de maison' },
  { id: 'bot-daniel', name: 'Daniel', avatar: '👨🏾‍🦳', level: 'expert', personality: 'Redoutable stratège' },
  { id: 'bot-debora', name: 'Débora', avatar: '👵🏾', level: 'expert', personality: 'Encyclopédie biblique vivante' },
  { id: 'bot-josue', name: 'Josué', avatar: '👨🏿', level: 'expert', personality: 'Rapide et déterminé' },
];

export function botsForLevel(level: BotLevel, rng: Rng, count = 3): BotProfile[] {
  return rng
    .shuffle(ROSTER.filter((b) => b.level === level))
    .slice(0, count)
    .map((b) => ({ ...b, ...LEVEL_SETTINGS[b.level] }));
}

export function allBots(): BotProfile[] {
  return ROSTER.map((b) => ({ ...b, ...LEVEL_SETTINGS[b.level] }));
}

function successChance(bot: BotProfile, difficulty: Difficulty | undefined): number {
  return Math.min(0.97, Math.max(0.15, bot.accuracy + DIFFICULTY_SHIFT[difficulty ?? 'intermediaire']));
}

export function thinkDelay(bot: BotProfile, windowMs: number, rng: Rng): number {
  const [a, b] = bot.speed;
  return Math.round(windowMs * (a + (b - a) * rng.next()));
}

/** Réponse à une question à quatre propositions. */
export function decideChoice(bot: BotProfile, q: ChoiceQuestion, rng: Rng): number {
  if (rng.chance(successChance(bot, q.difficulty))) return q.correctIndex;
  const wrong = [0, 1, 2, 3].filter((i) => i !== q.correctIndex);
  return wrong[rng.int(wrong.length)];
}

/** Coup par Coup : s'il « sait », le candidat évite l'intruse ; sinon il choisit au hasard parmi les restantes. */
export function decideCoupParCoup(bot: BotProfile, q: CoupParCoupQuestion, picked: number[], rng: Rng): number {
  const remaining = [0, 1, 2, 3, 4, 5, 6].filter((i) => !picked.includes(i));
  const safe = remaining.filter((i) => i !== q.intruderIndex);
  if (safe.length > 0 && rng.chance(successChance(bot, q.difficulty) - 0.1)) return safe[rng.int(safe.length)];
  return remaining[rng.int(remaining.length)];
}

/** Coup Fatal : un débutant passe parfois une question difficile. */
export function decideFatal(bot: BotProfile, q: ChoiceQuestion, rng: Rng): number | 'pass' {
  if (bot.level === 'debutant' && q.difficulty === 'expert' && rng.chance(0.3)) return 'pass';
  return decideChoice(bot, q, rng);
}

/**
 * Le candidat rouge choisit son adversaire.
 * Un expert vise le candidat qu'il estime le plus fragile ; un débutant choisit plus au hasard.
 */
export function decideOpponent(
  bot: BotProfile,
  state: GameState,
  strengthOf: (c: Candidate) => number,
  rng: Rng,
): string {
  const pool = state.candidates.filter((c) => !c.eliminated && c.id !== bot.id);
  if (bot.level === 'debutant' && rng.chance(0.5)) return pool[rng.int(pool.length)].id;
  const scored = pool.map((c) => ({ id: c.id, s: strengthOf(c) + (bot.level === 'expert' ? 0 : rng.next() * 0.2) }));
  scored.sort((a, b) => a.s - b.s);
  return scored[0].id;
}

/** Estimation de la force d'un candidat d'après ses réponses dans l'émission. */
export function observedStrength(c: Candidate, prior = 0.7): number {
  return (c.correctAnswers + prior * 3) / (c.correctAnswers + c.wrongAnswers + 3);
}
