import { createGame, reduce, InMemoryQuestionSource, type Action, type GameState, type Question, type ReduceContext } from '..';

export function fakeQuestions(n = 60): Question[] {
  const qs: Question[] = [];
  for (let i = 0; i < n; i++) {
    for (const kind of ['qcm', 'duel', 'finale'] as const) {
      qs.push({ id: `${kind}-${i}`, kind, text: `Q ${kind} ${i}`, options: ['A', 'B', 'C', 'D'], correctIndex: 0, reference: 'Test' });
    }
    qs.push({
      id: `cpc-${i}`,
      kind: 'coup_par_coup',
      text: `CPC ${i}`,
      options: ['1', '2', '3', '4', '5', '6', 'X'],
      intruderIndex: 6,
      reference: 'Test',
    });
  }
  return qs;
}

export const CANDS = [
  { id: 'a', name: 'Anne', avatar: 'a1', isChampion: true },
  { id: 'b', name: 'Boaz', avatar: 'a2' },
  { id: 'c', name: 'Caleb', avatar: 'a3' },
  { id: 'd', name: 'Debora', avatar: 'a4' },
];

/** Petit pilote de partie pour les tests : garde l'état et l'horloge. */
export class Harness {
  state: GameState;
  now = 1_000_000;
  questions = new InMemoryQuestionSource(fakeQuestions());
  events: ReturnType<typeof reduce> extends infer R ? (R extends { ok: true; events: infer E } ? E : never) : never = [];

  constructor(cands = CANDS, durations = {}) {
    this.state = createGame(cands, durations);
  }
  get ctx(): ReduceContext {
    return { now: this.now, questions: this.questions };
  }
  do(action: Action) {
    const r = reduce(this.state, action, this.ctx);
    if (!r.ok) throw new Error(r.error);
    this.state = r.state;
    this.events = r.events;
    return r;
  }
  tryDo(action: Action) {
    return reduce(this.state, action, this.ctx);
  }
  get turn() {
    return this.state.turn!;
  }
  get current(): string {
    const t = this.turn;
    return t.type === 'opponent_choice' ? t.redId : t.playerId;
  }
  cand(id: string) {
    return this.state.candidates.find((c) => c.id === id)!;
  }
  right() {
    const t = this.turn;
    const idx = t.type === 'choice' || t.type === 'fatal' ? t.question.correctIndex : t.type === 'coup_par_coup' ? [0, 1, 2, 3, 4, 5].find((i) => !t.picked.includes(i))! : -1;
    return this.do({ type: 'answer', playerId: this.current, turnNo: this.state.turnNo, optionIndex: idx });
  }
  wrong() {
    const t = this.turn;
    const idx = t.type === 'coup_par_coup' ? t.question.intruderIndex : t.type === 'opponent_choice' ? -1 : (t.question.correctIndex + 1) % 4;
    return this.do({ type: 'answer', playerId: this.current, turnNo: this.state.turnNo, optionIndex: idx });
  }
  choose(targetId: string) {
    return this.do({ type: 'choose_opponent', playerId: this.current, turnNo: this.state.turnNo, targetId });
  }
  /** Fait répondre faux le candidat `id` quand vient son tour, les autres répondant juste. */
  failUntilRed(id: string) {
    let guard = 0;
    while (this.cand(id).color !== 'red') {
      if (guard++ > 50) throw new Error('boucle');
      if (this.current === id) this.wrong();
      else this.right();
    }
  }
}
