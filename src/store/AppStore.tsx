import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  defaultData,
  emptyStats,
  loadData,
  saveData,
  todayStr,
  type AppData,
  type Profile,
} from '../engine/storage';
import { startLevelForAge, type SkillState } from '../engine/difficulty';
import { starsFor } from '../engine/session';
import { unlockedStickers } from '../engine/stickers';
import type { Lang, Level } from '../engine/types';

export interface RoundSummary {
  gameId: string;
  answered: number;
  firstTry: number;
  skill: SkillState;
  peakLevel: Level;
  missedFamilies: string[];
  minutes: number;
}

export interface RoundOutcome {
  stars: 0 | 1 | 2 | 3;
  newStickers: string[];
}

interface Store {
  data: AppData;
  profile: Profile | null;
  setLang(lang: Lang): void;
  setSetting(key: 'sound' | 'voice' | 'reducedMotion', value: boolean): void;
  setPin(pin: string | null): void;
  addProfile(p: { name: string; avatar: string; age: number }): void;
  selectProfile(id: string | null): void;
  deleteProfile(id: string): void;
  completeRound(summary: RoundSummary): RoundOutcome;
  replaceData(data: AppData): void;
}

const Ctx = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadData());
  const ref = useRef(data);
  ref.current = data;

  useEffect(() => saveData(data), [data]);

  const commit = useCallback((next: AppData) => {
    ref.current = next;
    setData(next);
  }, []);

  const activeProfile = data.profiles.find((p) => p.id === data.activeProfileId) ?? null;

  const store = useMemo<Store>(
    () => ({
      data,
      profile: activeProfile,
      setLang: (lang) => commit({ ...ref.current, lang }),
      setSetting: (key, value) => commit({ ...ref.current, [key]: value }),
      setPin: (parentPin) => commit({ ...ref.current, parentPin }),
      addProfile: ({ name, avatar, age }) => {
        const profile: Profile = {
          id: crypto.randomUUID?.() ?? String(Date.now()),
          name,
          avatar,
          age,
          stats: {},
          stickers: [],
          playDays: [],
          minutesPlayed: 0,
        };
        commit({ ...ref.current, profiles: [...ref.current.profiles, profile], activeProfileId: profile.id });
      },
      selectProfile: (id) => commit({ ...ref.current, activeProfileId: id }),
      deleteProfile: (id) => {
        const profiles = ref.current.profiles.filter((p) => p.id !== id);
        const activeProfileId = ref.current.activeProfileId === id ? null : ref.current.activeProfileId;
        commit({ ...ref.current, profiles, activeProfileId });
      },
      completeRound: (s) => {
        const cur = ref.current;
        const profile = cur.profiles.find((p) => p.id === cur.activeProfileId);
        if (!profile) return { stars: 0, newStickers: [] };
        const prev = profile.stats[s.gameId] ?? emptyStats(startLevelForAge(profile.age));
        const stars = starsFor(s.firstTry, s.answered);
        const stats = {
          ...prev,
          rounds: prev.rounds + 1,
          answered: prev.answered + s.answered,
          firstTry: prev.firstTry + s.firstTry,
          bestStars: Math.max(prev.bestStars, stars),
          totalStars: prev.totalStars + stars,
          skill: s.skill,
          maxLevel: Math.max(prev.maxLevel, s.peakLevel) as Level,
          missedFamilies: s.missedFamilies,
        };
        const today = todayStr();
        let next: Profile = {
          ...profile,
          stats: { ...profile.stats, [s.gameId]: stats },
          playDays: profile.playDays.includes(today) ? profile.playDays : [...profile.playDays, today],
          minutesPlayed: profile.minutesPlayed + s.minutes,
        };
        const newStickers = unlockedStickers(next).filter((id) => !profile.stickers.includes(id));
        next = { ...next, stickers: [...profile.stickers, ...newStickers] };
        commit({ ...cur, profiles: cur.profiles.map((p) => (p.id === profile.id ? next : p)) });
        return { stars, newStickers };
      },
      replaceData: (d) => commit({ ...defaultData(), ...d }),
    }),
    [data, activeProfile, commit],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside AppStoreProvider');
  return v;
}
