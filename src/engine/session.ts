import type { BaseQuestion, Game, Level } from './types';
import type { Rng } from './random';

export const QUESTIONS_PER_ROUND = 10;

/**
 * Generate a question that is not a back-to-back repeat.
 * `prefer` lists question families the child recently missed: we try to bring one back
 * in a fresh form (new colours / positions), which is the "mistake replay" idea.
 */
export function nextQuestion<Q extends BaseQuestion>(
  game: Game<Q>,
  level: Level,
  rng: Rng,
  recentSignatures: string[],
  prefer: string[] = [],
): Q {
  if (prefer.length > 0) {
    for (let i = 0; i < 40; i++) {
      const q = game.generate(level, rng);
      if (prefer.includes(q.family) && !recentSignatures.includes(q.signature)) return q;
    }
  }
  let q = game.generate(level, rng);
  for (let i = 0; i < 12 && recentSignatures.includes(q.signature); i++) {
    q = game.generate(level, rng);
  }
  return q;
}

export function starsFor(firstTry: number, total: number): 0 | 1 | 2 | 3 {
  const ratio = total === 0 ? 0 : firstTry / total;
  if (ratio >= 0.85) return 3;
  if (ratio >= 0.6) return 2;
  if (ratio >= 0.3) return 1;
  return 0;
}
