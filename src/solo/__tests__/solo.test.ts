import { describe, expect, it } from 'vitest';
import { INITIAL_BANK } from '../../data/questions';
import { BankQuestionSource } from '../../game/bankSource';
import { SoloGameAdapter, HUMAN_ID } from '../SoloGameAdapter';
import type { BotLevel } from '../bots';

/** Horloge et planificateur simulés : la partie se déroule sans attendre le temps réel. */
function fakeTime() {
  let now = 1_000_000;
  let timers: { at: number; fn: () => void; id: number }[] = [];
  let seq = 0;
  return {
    clock: () => now,
    schedule: (fn: () => void, ms: number) => {
      const id = ++seq;
      timers.push({ at: now + ms, fn, id });
      return () => {
        timers = timers.filter((t) => t.id !== id);
      };
    },
    advance(ms: number) {
      const target = now + ms;
      for (;;) {
        timers.sort((a, b) => a.at - b.at);
        const next = timers[0];
        if (!next || next.at > target) break;
        timers.shift();
        now = next.at;
        next.fn();
      }
      now = target;
    },
  };
}

function play(level: BotLevel, seed: number, humanSkill: 'parfait' | 'nul' | 'absent') {
  const time = fakeTime();
  const game = new SoloGameAdapter({
    human: { name: 'Jordy', avatar: '🙂' },
    level,
    seed,
    questions: new BankQuestionSource(INITIAL_BANK, { seed }),
    clock: time.clock,
    schedule: time.schedule,
  });
  game.start(false);
  for (let i = 0; i < 5_000 && game.fullState.phase !== 'finished'; i++) {
    const s = game.fullState;
    const t = s.turn;
    if (t && humanSkill !== 'absent') {
      const open = t.type === 'fatal' ? t.clockStartedAt : t.opensAt;
      if (time.clock() >= open) {
        if (t.type === 'opponent_choice' && t.redId === HUMAN_ID) {
          game.chooseOpponent(s.candidates.find((c) => !c.eliminated && c.id !== HUMAN_ID)!.id);
        } else if (t.type !== 'opponent_choice' && t.playerId === HUMAN_ID) {
          if (t.type === 'coup_par_coup') {
            const free = [0, 1, 2, 3, 4, 5, 6].filter((x) => !t.picked.includes(x));
            const good = free.filter((x) => x !== t.question.intruderIndex);
            game.answer(humanSkill === 'parfait' ? good[0] ?? free[0] : t.question.intruderIndex);
          } else {
            const ok = t.question.correctIndex;
            game.answer(humanSkill === 'parfait' ? ok : (ok + 1) % 4);
          }
        }
      }
    }
    time.advance(500);
    game.tick();
  }
  return game;
}

describe('19. Mode solo', () => {
  it('une partie complète se termine avec un vainqueur, à chaque niveau', () => {
    for (const level of ['debutant', 'intermediaire', 'expert'] as const) {
      for (const seed of [1, 2, 3]) {
        const g = play(level, seed, 'parfait');
        expect(g.fullState.phase).toBe('finished');
        expect(g.fullState.winnerId).toBeTruthy();
      }
    }
  });

  it('le joueur humain peut réellement gagner', () => {
    const wins = [1, 2, 3, 4, 5, 6].filter((seed) => play('debutant', seed, 'parfait').fullState.winnerId === HUMAN_ID);
    expect(wins.length).toBeGreaterThan(0);
  });

  it('le joueur humain peut réellement perdre', () => {
    const g = play('expert', 7, 'nul');
    expect(g.fullState.phase).toBe('finished');
    expect(g.fullState.winnerId).not.toBe(HUMAN_ID);
  });

  it('un joueur absent est éliminé sans bloquer la partie', () => {
    const g = play('intermediaire', 4, 'absent');
    expect(g.fullState.phase).toBe('finished');
    expect(g.fullState.winnerId).not.toBe(HUMAN_ID);
  });

  it('même graine, mêmes décisions des candidats virtuels', () => {
    const a = play('intermediaire', 42, 'parfait').fullState;
    const b = play('intermediaire', 42, 'parfait').fullState;
    expect(a.winnerId).toBe(b.winnerId);
    expect(a.candidates).toEqual(b.candidates);
  });
});

describe('Banque initiale', () => {
  it('chaque question a une référence, 4 propositions distinctes ou 6 + 1 intruse', () => {
    const ids = new Set<string>();
    for (const q of INITIAL_BANK) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      expect(q.reference.trim()).not.toBe('');
      const opts = q.type === 'qcm' ? [q.correct, ...q.wrong] : [...q.correct, q.intruder];
      expect(new Set(opts).size).toBe(q.type === 'qcm' ? 4 : 7);
    }
  });
});
