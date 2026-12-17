import type { Question, QuestionKind, QuestionSource } from './types';

/** Source de questions en mémoire, déterministe (ordre de la liste, éventuellement mélangé par une graine). */
export class InMemoryQuestionSource implements QuestionSource {
  private readonly byKind = new Map<QuestionKind, Question[]>();

  constructor(questions: readonly Question[], private readonly fallback: Partial<Record<QuestionKind, QuestionKind[]>> = {}) {
    for (const q of questions) {
      const list = this.byKind.get(q.kind) ?? [];
      list.push(q);
      this.byKind.set(q.kind, list);
    }
  }

  pick(kind: QuestionKind, usedIds: readonly string[]): Question | null {
    const used = new Set(usedIds);
    for (const k of [kind, ...(this.fallback[kind] ?? [])]) {
      const q = (this.byKind.get(k) ?? []).find((x) => !used.has(x.id));
      if (q) return k === kind ? q : ({ ...q, kind } as Question);
    }
    return null;
  }
}

/** Repli conseillé : un QCM peut servir de question de duel ou de finale si la banque dédiée est vide. */
export const DEFAULT_FALLBACK: Partial<Record<QuestionKind, QuestionKind[]>> = {
  qcm: ['duel', 'finale'],
  duel: ['qcm', 'finale'],
  finale: ['qcm', 'duel'],
};
