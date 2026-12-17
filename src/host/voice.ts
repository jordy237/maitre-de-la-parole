import { getSettings } from '../app/settings';

/** Synthèse vocale facultative (voix française du navigateur, si disponible). */
export function speak(text: string) {
  const s = getSettings();
  if (!s.voice || !s.sound || typeof speechSynthesis === 'undefined') return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'fr-FR';
  u.rate = s.voiceRate;
  u.volume = s.volume;
  const fr = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('fr'));
  if (fr) u.voice = fr;
  speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}

/** Durée estimée de la réplique, pour l'animation de la bouche. */
export function speechDuration(text: string) {
  return Math.min(9_000, 600 + text.length * 55);
}
