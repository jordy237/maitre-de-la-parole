import { describe, expect, it } from 'vitest';
import { createGame, toPublicView } from '..';
import { CANDS, Harness } from './helpers';

function started() {
  const h = new Harness();
  h.do({ type: 'start' });
  return h;
}

/** Amène la partie au Coup par Coup : d est éliminé au premier duel (b répond juste). */
function toCoupParCoup() {
  const h = started();
  h.failUntilRed('d');
  h.choose('b');
  h.right();
  return h;
}

/** Amène la partie au Coup Fatal : finalistes a et b. */
function toCoupFatal() {
  const h = toCoupParCoup();
  h.failUntilRed('c');
  h.choose('a');
  h.right();
  return h;
}

describe('Coup d’envoi et couleurs', () => {
  it('1. les quatre candidats commencent au vert', () => {
    const h = started();
    expect(h.state.phase).toBe('coup_envoi');
    expect(h.state.candidates.map((c) => c.color)).toEqual(['green', 'green', 'green', 'green']);
  });

  it('l’ordre de passage tourne automatiquement', () => {
    const h = started();
    const order = [h.current];
    for (let i = 0; i < 4; i++) {
      h.right();
      order.push(h.current);
    }
    expect(order).toEqual(['a', 'b', 'c', 'd', 'a']);
  });

  it('2. une première erreur fait passer à l’orange', () => {
    const h = started();
    h.wrong();
    expect(h.cand('a').color).toBe('orange');
  });

  it('3. une deuxième erreur fait passer au rouge', () => {
    const h = started();
    h.failUntilRed('a');
    expect(h.cand('a').color).toBe('red');
    expect(h.state.phase).toBe('duel_choice');
  });

  it('4. une bonne réponse ne remet jamais au vert', () => {
    const h = started();
    h.wrong(); // a orange
    h.right();
    h.right();
    h.right();
    h.right(); // a répond juste
    expect(h.cand('a').color).toBe('orange');
  });

  it('une absence de réponse compte comme une erreur', () => {
    const h = started();
    h.now += 15_001;
    h.do({ type: 'tick' });
    expect(h.cand('a').color).toBe('orange');
    expect(h.events.some((e) => e.type === 'timeout')).toBe(true);
    expect(h.current).toBe('b');
  });

  it('une réponse tardive est refusée et traitée comme un temps écoulé', () => {
    const h = started();
    const turnNo = h.state.turnNo;
    h.now += 16_000;
    h.do({ type: 'answer', playerId: 'a', turnNo, optionIndex: 0 });
    expect(h.cand('a').color).toBe('orange');
    expect(h.cand('a').correctAnswers).toBe(0);
  });
});

describe('Premier duel', () => {
  it('5. le candidat rouge choisit son adversaire', () => {
    const h = started();
    h.failUntilRed('c');
    expect(h.turn).toMatchObject({ type: 'opponent_choice', redId: 'c' });
    expect(h.tryDo({ type: 'choose_opponent', playerId: 'a', turnNo: h.state.turnNo, targetId: 'b' }).ok).toBe(false);
    expect(h.tryDo({ type: 'choose_opponent', playerId: 'c', turnNo: h.state.turnNo, targetId: 'c' }).ok).toBe(false);
    h.choose('b');
    expect(h.state.phase).toBe('duel');
  });

  it('6. le candidat rouge ne répond pas à la question du duel', () => {
    const h = started();
    h.failUntilRed('c');
    h.choose('b');
    expect(h.current).toBe('b');
    const r = h.tryDo({ type: 'answer', playerId: 'c', turnNo: h.state.turnNo, optionIndex: 0 });
    expect(r.ok).toBe(false);
  });

  it('7. une bonne réponse du désigné élimine le rouge', () => {
    const h = started();
    h.failUntilRed('c');
    h.choose('b');
    h.right();
    expect(h.cand('c').eliminated).toBe(true);
    expect(h.cand('b').eliminated).toBe(false);
  });

  it('8. une mauvaise réponse du désigné l’élimine et sauve le rouge', () => {
    const h = started();
    h.failUntilRed('c');
    h.choose('b');
    h.wrong();
    expect(h.cand('b').eliminated).toBe(true);
    expect(h.cand('c').eliminated).toBe(false);
  });

  it('18. une absence de réponse en duel élimine le désigné', () => {
    const h = started();
    h.failUntilRed('c');
    h.choose('b');
    h.now += 15_001;
    h.do({ type: 'tick' });
    expect(h.cand('b').eliminated).toBe(true);
    expect(h.cand('c').eliminated).toBe(false);
  });

  it('9. tous les candidats restants reviennent au vert après le duel', () => {
    const h = started();
    h.wrong(); // a orange
    h.failUntilRed('c');
    expect(h.cand('a').color).toBe('orange');
    h.choose('a');
    h.wrong(); // a éliminé, c sauvé
    const active = h.state.candidates.filter((x) => !x.eliminated);
    expect(active).toHaveLength(3);
    expect(active.every((x) => x.color === 'green' && x.errors === 0)).toBe(true);
    expect(h.state.phase).toBe('coup_par_coup');
  });

  it('choix automatique si le rouge ne choisit pas à temps', () => {
    const h = started();
    h.failUntilRed('c');
    h.now += 20_001;
    h.do({ type: 'tick' });
    expect(h.state.phase).toBe('duel');
    expect(h.events).toContainEqual(expect.objectContaining({ type: 'opponent_chosen', automatic: true }));
  });
});

describe('Coup par Coup', () => {
  it('11-12. sept propositions, six bonnes et une intruse', () => {
    const h = toCoupParCoup();
    const t = h.turn;
    expect(t.type).toBe('coup_par_coup');
    if (t.type !== 'coup_par_coup') return;
    expect(t.question.options).toHaveLength(7);
    expect(t.question.options.filter((_, i) => i !== t.question.intruderIndex)).toHaveLength(6);
  });

  it('l’intruse n’est jamais exposée dans la vue publique', () => {
    const h = toCoupParCoup();
    const json = JSON.stringify(toPublicView(h.state, h.now));
    expect(json).not.toContain('intruderIndex');
    expect(json).not.toContain('correctIndex');
  });

  it('13. une proposition ne peut pas être choisie deux fois', () => {
    const h = toCoupParCoup();
    h.do({ type: 'answer', playerId: h.current, turnNo: h.state.turnNo, optionIndex: 2 });
    const r = h.tryDo({ type: 'answer', playerId: h.current, turnNo: h.state.turnNo, optionIndex: 2 });
    expect(r).toEqual({ ok: false, error: 'Cette proposition a déjà été choisie.' });
  });

  it('une bonne réponse ne change pas la couleur, l’intruse fait avancer', () => {
    const h = toCoupParCoup();
    const first = h.current;
    h.right();
    expect(h.cand(first).color).toBe('green');
    const second = h.current;
    h.wrong();
    expect(h.cand(second).color).toBe('orange');
    expect(h.events.some((e) => e.type === 'intruder_found')).toBe(true);
  });

  it('une question épuisée (6 bonnes trouvées) est remplacée', () => {
    const h = toCoupParCoup();
    const q = h.turn.type === 'coup_par_coup' ? h.turn.question.id : '';
    for (let i = 0; i < 6; i++) h.right();
    expect(h.turn.type === 'coup_par_coup' && h.turn.question.id).not.toBe(q);
  });

  it('14. le deuxième duel fonctionne et laisse deux finalistes au vert', () => {
    const h = toCoupParCoup();
    h.failUntilRed('c');
    expect(h.state.duel?.number).toBe(2);
    h.choose('a');
    h.wrong(); // a éliminé
    const active = h.state.candidates.filter((x) => !x.eliminated);
    expect(active.map((x) => x.id).sort()).toEqual(['b', 'c']);
    expect(active.every((x) => x.color === 'green')).toBe(true);
    expect(h.state.phase).toBe('coup_fatal');
  });

  it('10. un candidat éliminé ne revient jamais', () => {
    const h = toCoupFatal();
    expect(h.cand('d').eliminated).toBe(true);
    expect(h.cand('c').eliminated).toBe(true);
    for (let i = 0; i < 6; i++) {
      expect(h.current === 'c' || h.current === 'd').toBe(false);
      h.now += 2_000;
      h.right();
    }
    expect(h.tryDo({ type: 'answer', playerId: 'd', turnNo: h.state.turnNo, optionIndex: 0 }).ok).toBe(false);
  });
});

describe('Coup Fatal', () => {
  it('15. chaque finaliste dispose de 60 secondes individuelles', () => {
    const h = toCoupFatal();
    expect(h.state.fatalClocks).toEqual({ a: 60_000, b: 60_000 });
  });

  it('deux secondes de préparation avant le départ du chrono', () => {
    const h = toCoupFatal();
    const p = h.current;
    expect(h.tryDo({ type: 'answer', playerId: p, turnNo: h.state.turnNo, optionIndex: 0 }).ok).toBe(false);
    h.now += 1_000;
    expect(toPublicView(h.state, h.now).fatalClocks[p]).toBe(60_000);
  });

  it('16. une bonne réponse arrête le chrono et passe la main', () => {
    const h = toCoupFatal();
    const p = h.current;
    h.now += 2_000 + 7_000;
    h.right();
    expect(h.current).not.toBe(p);
    expect(h.state.fatalClocks[p]).toBe(53_000);
    h.now += 10_000; // l'adversaire joue, le temps de p est suspendu
    expect(toPublicView(h.state, h.now).fatalClocks[p]).toBe(53_000);
  });

  it('17. une mauvaise réponse ne passe pas la main et le chrono continue', () => {
    const h = toCoupFatal();
    const p = h.current;
    h.now += 2_000 + 5_000;
    h.wrong();
    expect(h.current).toBe(p);
    h.now += 3_000;
    expect(toPublicView(h.state, h.now).fatalClocks[p]).toBe(52_000);
  });

  it('passer une question laisse le chrono tourner', () => {
    const h = toCoupFatal();
    const p = h.current;
    h.now += 2_000 + 4_000;
    h.do({ type: 'pass', playerId: p, turnNo: h.state.turnNo });
    expect(h.current).toBe(p);
    expect(h.state.fatalClocks[p]).toBe(56_000);
  });

  it('le finaliste dont le chrono atteint zéro perd ; réponse tardive refusée', () => {
    const h = toCoupFatal();
    const p = h.current;
    const other = p === 'a' ? 'b' : 'a';
    const before = h.cand(p).correctAnswers;
    h.now += 2_000 + 60_000;
    h.do({ type: 'answer', playerId: p, turnNo: h.state.turnNo, optionIndex: 0 });
    expect(h.state.phase).toBe('finished');
    expect(h.state.winnerId).toBe(other);
    expect(h.cand(p).correctAnswers).toBe(before);
  });

  it('tick déclare le vainqueur à l’expiration', () => {
    const h = toCoupFatal();
    const p = h.current;
    h.now += 62_000;
    h.do({ type: 'tick' });
    expect(h.state.winnerId).not.toBe(p);
    expect(h.state.phase).toBe('finished');
  });
});

describe('Sécurité et régie', () => {
  it('22. un joueur ne peut pas répondre hors de son tour', () => {
    const h = started();
    const r = h.tryDo({ type: 'answer', playerId: 'b', turnNo: h.state.turnNo, optionIndex: 0 });
    expect(r.ok).toBe(false);
  });

  it('une même réponse ne peut être envoyée deux fois', () => {
    const h = started();
    const turnNo = h.state.turnNo;
    h.do({ type: 'answer', playerId: 'a', turnNo, optionIndex: 0 });
    expect(h.tryDo({ type: 'answer', playerId: 'a', turnNo, optionIndex: 0 }).ok).toBe(false);
  });

  it('la pause gèle les chronos', () => {
    const h = started();
    const deadline = h.turn.type === 'choice' ? h.turn.deadline : 0;
    h.now += 5_000;
    h.do({ type: 'pause' });
    h.now += 60_000;
    h.do({ type: 'tick' });
    expect(h.cand('a').color).toBe('green');
    h.do({ type: 'resume' });
    expect(h.turn.type === 'choice' && h.turn.deadline).toBe(deadline + 60_000);
  });

  it('la régie peut annuler une question avec justification, sans pénalité', () => {
    const h = started();
    const before = h.turn.type === 'choice' ? h.turn.question.id : '';
    expect(h.tryDo({ type: 'cancel_question', reason: ' ' }).ok).toBe(false);
    h.do({ type: 'cancel_question', reason: 'Coupure réseau' });
    expect(h.current).toBe('a');
    expect(h.turn.type === 'choice' && h.turn.question.id).not.toBe(before);
    expect(h.cand('a').errors).toBe(0);
  });

  it('la vue publique ne révèle pas la bonne réponse', () => {
    const h = started();
    const json = JSON.stringify(toPublicView(h.state, h.now));
    expect(json).not.toContain('correctIndex');
  });

  it('l’état d’origine n’est jamais modifié (rejouable, reconnexion)', () => {
    const h = started();
    const snapshot = JSON.stringify(h.state);
    h.tryDo({ type: 'answer', playerId: 'a', turnNo: h.state.turnNo, optionIndex: 1 });
    expect(JSON.stringify(h.state)).toBe(snapshot);
  });

  it('refuse un nombre de candidats invalide ou deux champions', () => {
    expect(() => createGame(CANDS.slice(0, 1))).toThrow();
    expect(() => createGame(CANDS.map((c) => ({ ...c, isChampion: true })))).toThrow();
  });
});

describe('Partie complète', () => {
  it('transitions : coup d’envoi → duel 1 → Coup par Coup → duel 2 → Coup Fatal → couronnement', () => {
    const h = started();
    const phases = new Set<string>([h.state.phase]);
    h.failUntilRed('b');
    phases.add(h.state.phase);
    h.choose('d');
    phases.add(h.state.phase);
    h.right(); // b éliminé
    phases.add(h.state.phase);
    h.failUntilRed('a');
    h.choose('c');
    h.right(); // a éliminé
    phases.add(h.state.phase);
    // c et d en finale : le premier à jouer rate tout jusqu'à épuisement.
    const loser = h.current;
    h.now += 2_000;
    while (h.state.phase === 'coup_fatal') {
      h.now += 10_000;
      if (h.current === loser) h.wrong();
      else h.right();
      if (h.state.phase === 'coup_fatal') h.do({ type: 'tick' });
    }
    phases.add(h.state.phase);
    expect([...phases]).toEqual(['coup_envoi', 'duel_choice', 'duel', 'coup_par_coup', 'coup_fatal', 'finished']);
    expect(h.state.winnerId).not.toBe(loser);
    expect(['c', 'd']).toContain(h.state.winnerId);
  });
});
