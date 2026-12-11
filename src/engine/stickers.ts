import { currentStreak, type Profile } from './storage';

/** Collectible stickers. Each game unlocks its own set by completing rounds with good stars. */
export interface Sticker {
  id: string;
  emoji: string;
  gameId: string | null; // null = general
  /** unlock rule */
  rule:
    | { type: 'rounds'; count: number }
    | { type: 'stars'; total: number }
    | { type: 'threeStar' }
    | { type: 'streakDays'; days: number }
    | { type: 'level3' };
  nameKey: string;
}

export const STICKERS: Sticker[] = [
  { id: 'pat-1', emoji: '🦋', gameId: 'patterns', rule: { type: 'rounds', count: 1 }, nameKey: 'sticker.butterfly' },
  { id: 'pat-2', emoji: '🌈', gameId: 'patterns', rule: { type: 'threeStar' }, nameKey: 'sticker.rainbow' },
  { id: 'pat-3', emoji: '🦄', gameId: 'patterns', rule: { type: 'level3' }, nameKey: 'sticker.unicorn' },
  { id: 'odd-1', emoji: '🐞', gameId: 'oddOneOut', rule: { type: 'rounds', count: 1 }, nameKey: 'sticker.ladybug' },
  { id: 'odd-2', emoji: '🦉', gameId: 'oddOneOut', rule: { type: 'threeStar' }, nameKey: 'sticker.owl' },
  { id: 'odd-3', emoji: '🦊', gameId: 'oddOneOut', rule: { type: 'level3' }, nameKey: 'sticker.fox' },
  { id: 'rob-1', emoji: '🤖', gameId: 'codeRobot', rule: { type: 'rounds', count: 1 }, nameKey: 'sticker.robot' },
  { id: 'rob-2', emoji: '🚀', gameId: 'codeRobot', rule: { type: 'threeStar' }, nameKey: 'sticker.rocket' },
  { id: 'rob-3', emoji: '🛸', gameId: 'codeRobot', rule: { type: 'level3' }, nameKey: 'sticker.ufo' },
  { id: 'all-1', emoji: '⭐', gameId: null, rule: { type: 'stars', total: 15 }, nameKey: 'sticker.star' },
  { id: 'all-2', emoji: '🏆', gameId: null, rule: { type: 'stars', total: 50 }, nameKey: 'sticker.trophy' },
  { id: 'all-3', emoji: '🔥', gameId: null, rule: { type: 'streakDays', days: 3 }, nameKey: 'sticker.fire' },
];

/** Ids of every sticker this profile has earned so far, according to the unlock rules. */
export function unlockedStickers(p: Profile): string[] {
  const totalStars = Object.values(p.stats).reduce((sum, g) => sum + g.totalStars, 0);
  const streak = currentStreak(p.playDays);
  return STICKERS.filter((s) => {
    const g = s.gameId ? p.stats[s.gameId] : undefined;
    switch (s.rule.type) {
      case 'rounds':
        return !!g && g.rounds >= s.rule.count;
      case 'threeStar':
        return !!g && g.bestStars === 3;
      case 'level3':
        return !!g && g.maxLevel === 3;
      case 'stars':
        return totalStars >= s.rule.total;
      case 'streakDays':
        return streak >= s.rule.days;
    }
  }).map((s) => s.id);
}
