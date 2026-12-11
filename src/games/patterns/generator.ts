import type { BaseQuestion, Game, Level } from '../../engine/types';
import type { Rng } from '../../engine/random';

export type PatternKind =
  | 'ab'
  | 'abc'
  | 'aab'
  | 'abb'
  | 'size'
  | 'abcd'
  | 'abac'
  | 'middle'
  | 'growing'
  | 'shrinking';

export interface PatternQuestion extends BaseQuestion {
  gameId: 'patterns';
  kind: PatternKind;
  /** null marks the blank cell. A token is an emoji, optionally "emoji|l" / "emoji|s" for size. */
  sequence: (string | null)[];
  hiddenIndex: number;
  options: string[];
  answer: string;
  /** the repeating unit, for periodic kinds (used by tests and explanation) */
  unit?: string[];
}

const COLORS = ['🔴', '🔵', '🟢', '🟡', '🟣', '🟠'];
const THINGS = ['⭐', '🌙', '🍎', '🐟', '🌸', '🚗', '⚽', '🍌', '🐱', '🎈', '🍄', '🦋'];

const PERIODIC: Record<string, number[]> = {
  ab: [0, 1],
  abc: [0, 1, 2],
  aab: [0, 0, 1],
  abb: [0, 1, 1],
  abcd: [0, 1, 2, 3],
  abac: [0, 1, 0, 2],
};

/** Total cells (including the blank) for each periodic kind, hiding the last cell. */
const TOTAL: Record<string, number> = { ab: 7, abc: 8, aab: 8, abb: 8, abcd: 9, abac: 9 };

const glyphOf = (token: string) => token.split('|')[0];

function uniq<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}

/** answer + distractors. `near` are plausible wrong answers, `far` fill the rest. */
function buildOptions(answer: string, near: string[], far: string[], n: number, rng: Rng): string[] {
  const out: string[] = [answer];
  for (const c of rng.shuffle(uniq(near))) {
    if (out.length >= n) break;
    if (!out.includes(c)) out.push(c);
  }
  for (const c of rng.shuffle(uniq(far))) {
    if (out.length >= n) break;
    if (!out.includes(c)) out.push(c);
  }
  return rng.shuffle(out);
}

function countOptions(answer: number, glyph: string, rng: Rng): string[] {
  const cands = [answer - 2, answer - 1, answer + 1, answer + 2].filter((c) => c >= 1 && c !== answer);
  const chosen = rng.sample(cands, 3);
  return rng.shuffle([answer, ...chosen]).map((c) => glyph.repeat(c));
}

function periodic(kind: keyof typeof PERIODIC, level: Level, rng: Rng, middle: boolean): PatternQuestion {
  const shape = PERIODIC[kind];
  const p = shape.length;
  const k = Math.max(...shape) + 1;
  const pool = rng.pick([COLORS, THINGS, [...COLORS, ...THINGS]]);
  const symbols = rng.sample(pool, k);
  // start anywhere in the cycle (B A B A... as well as A B A B...)
  const off = rng.int(0, p - 1);
  const unit = shape.map((_, i) => symbols[shape[(i + off) % p]]);

  let total = TOTAL[kind];
  let hidden = total - 1;
  if (middle) {
    total = p * 2 + 2;
    hidden = rng.int(1, p); // h + p <= total - 1, so the same phase is visible later
  }
  const full = Array.from({ length: total }, (_, i) => unit[i % p]);
  const answer = full[hidden];
  const sequence = full.map((t, i) => (i === hidden ? null : t));
  const n = level === 1 ? 3 : 4;
  const options = buildOptions(
    answer,
    symbols,
    pool.filter((s) => !symbols.includes(s)),
    n,
    rng,
  );
  const family = middle ? 'middle' : kind;
  return {
    id: crypto.randomUUID?.() ?? String(Math.random()),
    gameId: 'patterns',
    level,
    kind: middle ? 'middle' : (kind as PatternKind),
    prompt: { key: 'prompt.patterns' },
    hint: { key: middle ? 'hint.patterns.middle' : 'hint.patterns.repeat' },
    explain: { key: 'explain.patterns.repeat', vars: { unit: unit.map(glyphOf).join(' '), answer: glyphOf(answer) } },
    signature: `${family}:${unit.join('')}:${hidden}`,
    family,
    sequence,
    hiddenIndex: hidden,
    options,
    answer,
    unit,
  };
}

function sizePattern(level: Level, rng: Rng): PatternQuestion {
  const glyph = rng.pick([...COLORS, ...THINGS]);
  const shape = rng.pick([[0, 1], [0, 1, 1], [0, 0, 1]]);
  const p = shape.length;
  const off = rng.int(0, p - 1);
  const unit = shape.map((_, i) => `${glyph}|${shape[(i + off) % p] === 0 ? 'l' : 's'}`);
  const total = p === 2 ? 7 : 8;
  const full = Array.from({ length: total }, (_, i) => unit[i % p]);
  const hidden = total - 1;
  const answer = full[hidden];
  const sequence = full.map((t, i) => (i === hidden ? null : t));
  const other = rng.pick([...COLORS, ...THINGS].filter((g) => g !== glyph));
  const near = [`${glyph}|l`, `${glyph}|s`, `${other}|l`, `${other}|s`];
  const options = buildOptions(answer, near, [], 4, rng);
  return {
    id: crypto.randomUUID?.() ?? String(Math.random()),
    gameId: 'patterns',
    level,
    kind: 'size',
    prompt: { key: 'prompt.patterns' },
    hint: { key: 'hint.patterns.size' },
    explain: {
      key: 'explain.patterns.size',
      vars: { size: answer.endsWith('|l') ? '$size.big' : '$size.small' },
    },
    signature: `size:${unit.join('')}`,
    family: 'size',
    sequence,
    hiddenIndex: hidden,
    options,
    answer,
    unit,
  };
}

function numeric(direction: 'growing' | 'shrinking', level: Level, rng: Rng): PatternQuestion {
  const glyph = rng.pick(THINGS.filter((g) => g !== '🌙'));
  let counts: number[];
  let answerCount: number;
  if (direction === 'growing') {
    const start = rng.int(1, 2);
    const shown = rng.int(3, 4);
    counts = Array.from({ length: shown }, (_, i) => start + i);
    answerCount = start + shown;
  } else {
    const start = rng.int(5, 6);
    counts = [start, start - 1, start - 2];
    answerCount = start - 3;
  }
  const sequence: (string | null)[] = [...counts.map((c) => glyph.repeat(c)), null];
  const answer = glyph.repeat(answerCount);
  const options = countOptions(answerCount, glyph, rng);
  return {
    id: crypto.randomUUID?.() ?? String(Math.random()),
    gameId: 'patterns',
    level,
    kind: direction,
    prompt: { key: 'prompt.patterns' },
    hint: { key: direction === 'growing' ? 'hint.patterns.growing' : 'hint.patterns.shrinking' },
    explain: {
      key: direction === 'growing' ? 'explain.patterns.growing' : 'explain.patterns.shrinking',
      vars: { n: answerCount },
    },
    signature: `${direction}:${glyph}:${counts[0]}:${counts.length}`,
    family: direction,
    sequence,
    hiddenIndex: sequence.length - 1,
    options,
    answer,
  };
}

function generate(level: Level, rng: Rng): PatternQuestion {
  if (level === 1) return periodic('ab', 1, rng, false);
  if (level === 2) {
    const kind = rng.pick(['abc', 'aab', 'abb', 'size'] as const);
    return kind === 'size' ? sizePattern(2, rng) : periodic(kind, 2, rng, false);
  }
  const kind = rng.pick(['abcd', 'abac', 'middle', 'growing', 'shrinking'] as const);
  if (kind === 'growing' || kind === 'shrinking') return numeric(kind, 3, rng);
  if (kind === 'middle') return periodic(rng.pick(['abc', 'aab', 'abb', 'abac'] as const), 3, rng, true);
  return periodic(kind, 3, rng, false);
}

export const patternsGame: Game<PatternQuestion> = {
  id: 'patterns',
  emoji: '🌈',
  color: 'from-pink-400 to-orange-400',
  titleKey: 'game.patterns.title',
  descKey: 'game.patterns.desc',
  skillKey: 'skill.patterns',
  generate,
};
