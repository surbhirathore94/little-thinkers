import type { Level } from './types';

export interface SkillState {
  level: Level;
  /** consecutive correct (first-try) answers at current level */
  streak: number;
  /** consecutive misses at current level */
  misses: number;
}

export const initialSkill = (startLevel: Level = 1): SkillState => ({
  level: startLevel,
  streak: 0,
  misses: 0,
});

const UP_AFTER = 3; // 3 first-try correct in a row -> level up
const DOWN_AFTER = 2; // 2 misses in a row -> level down

/** Adaptive difficulty. `firstTry` = answered right without a wrong attempt or hint. */
export function updateSkill(state: SkillState, firstTry: boolean): SkillState {
  if (firstTry) {
    const streak = state.streak + 1;
    if (streak >= UP_AFTER && state.level < 3) {
      return { level: (state.level + 1) as Level, streak: 0, misses: 0 };
    }
    return { ...state, streak, misses: 0 };
  }
  const misses = state.misses + 1;
  if (misses >= DOWN_AFTER && state.level > 1) {
    return { level: (state.level - 1) as Level, streak: 0, misses: 0 };
  }
  return { ...state, streak: 0, misses };
}

/** Age (5-8) gives the starting level for a brand-new skill. */
export function startLevelForAge(age: number): Level {
  if (age <= 5) return 1;
  if (age <= 7) return 1;
  return 2;
}
