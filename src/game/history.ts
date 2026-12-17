/**
 * Palmarès local (navigateur). En multijoueur, l'historique officiel sera stocké
 * côté serveur (table champions) ; ce stockage local sert au mode solo.
 */
export interface ChampionRecord {
  id: string;
  name: string;
  avatar: string;
  isHuman: boolean;
  date: string; // ISO
  mode: 'solo' | 'multijoueur';
  level?: string;
  correctAnswers: number;
  wrongAnswers: number;
  /** Victoires cumulées de ce nom au moment du sacre. */
  wins: number;
}

const KEY = 'mdp.champions.v1';

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function loadChampions(): ChampionRecord[] {
  const raw = storage()?.getItem(KEY);
  if (!raw) return [];
  try {
    const list = JSON.parse(raw) as ChampionRecord[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function recordChampion(rec: Omit<ChampionRecord, 'id' | 'wins'>): ChampionRecord {
  const list = loadChampions();
  const wins = list.filter((c) => c.name === rec.name && c.isHuman === rec.isHuman).length + 1;
  const full: ChampionRecord = { ...rec, id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, wins };
  list.unshift(full);
  storage()?.setItem(KEY, JSON.stringify(list.slice(0, 500)));
  return full;
}

/** Le Maître de la Parole en titre (dernier vainqueur solo humain). */
export function currentSoloChampion(): ChampionRecord | null {
  return loadChampions().find((c) => c.mode === 'solo') ?? null;
}

export interface LeaderboardRow {
  name: string;
  avatar: string;
  isHuman: boolean;
  wins: number;
  correctAnswers: number;
  last: string;
}

export function leaderboard(): LeaderboardRow[] {
  const rows = new Map<string, LeaderboardRow>();
  for (const c of loadChampions()) {
    const key = `${c.isHuman ? 'h' : 'b'}:${c.name}`;
    const row = rows.get(key) ?? { name: c.name, avatar: c.avatar, isHuman: c.isHuman, wins: 0, correctAnswers: 0, last: c.date };
    row.wins++;
    row.correctAnswers += c.correctAnswers;
    if (c.date > row.last) row.last = c.date;
    rows.set(key, row);
  }
  return [...rows.values()].sort((a, b) => b.wins - a.wins || b.correctAnswers - a.correctAnswers);
}
