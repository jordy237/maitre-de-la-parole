import { getSettings } from '../settings';

/**
 * Effets sonores synthétisés (Web Audio), sans fichier externe.
 * Chaque effet peut être remplacé plus tard par un enregistrement dans public/sons/.
 */
export type Cue =
  | 'generique'
  | 'presentation'
  | 'bonne'
  | 'mauvaise'
  | 'rouge'
  | 'duel'
  | 'elimination'
  | 'finale'
  | 'couronnement'
  | 'alerte'
  | 'clic'
  | 'main';

type Note = [freq: number, start: number, dur: number, type?: OscillatorType, gain?: number];

const C = 261.63, D = 293.66, E = 329.63, F = 349.23, G = 392.0, A = 440.0, B = 493.88;
const up = (f: number, o = 1) => f * 2 ** o;

const SCORES: Record<Cue, Note[]> = {
  generique: [
    [C, 0, 0.18, 'triangle'], [E, 0.18, 0.18, 'triangle'], [G, 0.36, 0.18, 'triangle'],
    [up(C), 0.54, 0.5, 'triangle'], [G, 0.54, 0.5, 'sine', 0.5], [up(E), 1.1, 0.25, 'triangle'],
    [up(D), 1.35, 0.25, 'triangle'], [up(C), 1.6, 0.9, 'triangle'], [E, 1.6, 0.9, 'sine', 0.5],
  ],
  presentation: [[G, 0, 0.15, 'triangle'], [up(C), 0.15, 0.35, 'triangle']],
  bonne: [[up(C), 0, 0.12, 'triangle'], [up(E), 0.1, 0.12, 'triangle'], [up(G), 0.2, 0.3, 'triangle']],
  mauvaise: [[E / 2, 0, 0.25, 'sawtooth', 0.35], [C / 2, 0.22, 0.45, 'sawtooth', 0.35]],
  rouge: [[A / 2, 0, 0.2, 'square', 0.3], [A / 2, 0.3, 0.2, 'square', 0.3], [A / 2, 0.6, 0.45, 'square', 0.3]],
  duel: [[D / 2, 0, 0.3, 'sawtooth', 0.3], [A / 2, 0.3, 0.3, 'sawtooth', 0.3], [D, 0.6, 0.6, 'triangle']],
  elimination: [[G / 2, 0, 0.3, 'sine'], [E / 2, 0.3, 0.3, 'sine'], [C / 2, 0.6, 0.8, 'sine']],
  finale: [[C, 0, 0.2, 'triangle'], [F, 0.2, 0.2, 'triangle'], [A, 0.4, 0.2, 'triangle'], [up(C), 0.6, 0.7, 'triangle'], [F, 0.6, 0.7, 'sine', 0.5]],
  couronnement: [
    [C, 0, 0.2, 'triangle'], [E, 0.2, 0.2, 'triangle'], [G, 0.4, 0.2, 'triangle'], [up(C), 0.6, 0.35, 'triangle'],
    [G, 0.95, 0.15, 'triangle'], [up(C), 1.1, 1.2, 'triangle'], [up(E), 1.1, 1.2, 'sine', 0.5], [up(G), 1.1, 1.2, 'sine', 0.4],
  ],
  alerte: [[B, 0, 0.08, 'square', 0.25]],
  clic: [[up(A), 0, 0.04, 'sine', 0.3]],
  main: [[up(D), 0, 0.12, 'triangle'], [up(A), 0.12, 0.25, 'triangle']],
};

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function play(cue: Cue) {
  const s = getSettings();
  if (!s.sound || s.volume <= 0) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + 0.02;
  const master = ac.createGain();
  master.gain.value = s.volume * 0.35;
  master.connect(ac.destination);
  for (const [freq, start, dur, type = 'sine', gain = 1] of SCORES[cue]) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0, t0 + start);
    g.gain.linearRampToValueAtTime(gain, t0 + start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
    osc.connect(g).connect(master);
    osc.start(t0 + start);
    osc.stop(t0 + start + dur + 0.05);
  }
}
