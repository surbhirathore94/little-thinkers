import type { Lang, Level } from './types';
import { initialSkill, type SkillState } from './difficulty';

export interface GameStats {
  rounds: number;
  answered: number;
  firstTry: number;
  bestStars: number;
  totalStars: number;
  skill: SkillState;
  /** highest level ever reached in this game */
  maxLevel: Level;
  /** question families the child missed, replayed later in a fresh form */
  missedFamilies: string[];
}

export interface Profile {
  id: string;
  name: string;
  avatar: string;
  age: number;
  stats: Record<string, GameStats>;
  stickers: string[];
  /** ISO dates (YYYY-MM-DD) on which at least one round was completed */
  playDays: string[];
  minutesPlayed: number;
}

export interface AppData {
  version: 1;
  lang: Lang;
  sound: boolean;
  voice: boolean;
  reducedMotion: boolean;
  parentPin: string | null;
  activeProfileId: string | null;
  profiles: Profile[];
}

const KEY = 'little-thinkers/v1';

export const defaultData = (): AppData => ({
  version: 1,
  lang: 'en',
  sound: true,
  voice: true,
  reducedMotion: false,
  parentPin: null,
  activeProfileId: null,
  profiles: [],
});

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultData();
    const parsed = JSON.parse(raw) as AppData;
    if (parsed.version !== 1) return defaultData();
    return { ...defaultData(), ...parsed };
  } catch {
    return defaultData();
  }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage full or blocked: the app keeps working for this session */
  }
}

export const emptyStats = (startLevel: Level = 1): GameStats => ({
  rounds: 0,
  answered: 0,
  firstTry: 0,
  bestStars: 0,
  totalStars: 0,
  skill: initialSkill(startLevel),
  maxLevel: startLevel,
  missedFamilies: [],
});

export const todayStr = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

/** Consecutive days played, counting back from today (or yesterday, so a missed day is gentle). */
export function currentStreak(playDays: string[]): number {
  const set = new Set(playDays);
  const d = new Date();
  if (!set.has(todayStr(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(todayStr(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function exportJson(data: AppData): string {
  return JSON.stringify(data, null, 2);
}

export function importJson(text: string): AppData | null {
  try {
    const parsed = JSON.parse(text) as AppData;
    if (parsed.version !== 1 || !Array.isArray(parsed.profiles)) return null;
    return { ...defaultData(), ...parsed };
  } catch {
    return null;
  }
}
