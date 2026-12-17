import { useSyncExternalStore } from 'react';

export interface Settings {
  sound: boolean;
  volume: number; // 0..1
  voice: boolean; // synthèse vocale de l'animateur
  voiceRate: number;
  playerName: string;
  playerAvatar: string;
}

const DEFAULTS: Settings = {
  sound: true,
  volume: 0.7,
  voice: false,
  voiceRate: 1.05,
  playerName: '',
  playerAvatar: '🙂',
};

const KEY = 'mdp.settings.v1';
const listeners = new Set<() => void>();

function read(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

let current: Settings = typeof localStorage === 'undefined' ? DEFAULTS : read();

export function getSettings(): Settings {
  return current;
}

export function updateSettings(patch: Partial<Settings>) {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* stockage indisponible (navigation privée) : on garde en mémoire */
  }
  for (const l of listeners) l();
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => current,
  );
}
