import { createRng, type Difficulty, type Question, type QuestionKind, type QuestionSource } from '../engine';
import type { BankQuestion } from '../data/questions';

export interface BankSourceOptions {
  seed: number;
  /** Difficultés préférées, dans l'ordre. Les autres servent de réserve. */
  preferred?: Difficulty[];
}

/**
 * Transforme la banque en questions du moteur : ordre et propositions mélangés par graine.
 * Les questions à quatre propositions servent au coup d'envoi, aux duels et à la finale.
 * Si la banque est épuisée, les questions déjà jouées sont reproposées (les plus anciennes d'abord).
 */
export class BankQuestionSource implements QuestionSource {
  private readonly choice: Question[];
  private readonly cpc: Question[];

  constructor(bank: readonly BankQuestion[], opts: BankSourceOptions) {
    const rng = createRng(opts.seed);
    const pref = opts.preferred ?? [];
    const rank = (d: Difficulty) => (pref.includes(d) ? pref.indexOf(d) : pref.length);
    const ordered = rng.shuffle(bank.filter((b) => b.active)).sort((a, b) => rank(a.difficulty) - rank(b.difficulty));

    this.choice = [];
    this.cpc = [];
    for (const b of ordered) {
      if (b.type === 'qcm') {
        const opts4 = rng.shuffle([b.correct, ...b.wrong]);
        this.choice.push({
          id: b.id,
          kind: 'qcm',
          text: b.text,
          options: opts4,
          correctIndex: opts4.indexOf(b.correct),
          reference: b.reference,
          explanation: b.explanation,
          category: b.category,
          difficulty: b.difficulty,
        });
      } else {
        const opts7 = rng.shuffle([...b.correct, b.intruder]);
        this.cpc.push({
          id: b.id,
          kind: 'coup_par_coup',
          text: b.text,
          options: opts7,
          intruderIndex: opts7.indexOf(b.intruder),
          reference: b.reference,
          explanation: b.explanation,
          category: b.category,
          difficulty: b.difficulty,
        });
      }
    }
  }

  pick(kind: QuestionKind, usedIds: readonly string[]): Question | null {
    const pool = kind === 'coup_par_coup' ? this.cpc : this.choice;
    if (pool.length === 0) return null;
    const uses = new Map<string, number>();
    for (const id of usedIds) uses.set(id, (uses.get(id) ?? 0) + 1);
    let chosen = pool[0];
    for (const q of pool) if ((uses.get(q.id) ?? 0) < (uses.get(chosen.id) ?? 0)) chosen = q;
    return { ...chosen, kind } as Question;
  }

  find(id: string): Question | undefined {
    return this.choice.find((q) => q.id === id) ?? this.cpc.find((q) => q.id === id);
  }
}
