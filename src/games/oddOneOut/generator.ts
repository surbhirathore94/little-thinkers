import type { BaseQuestion, Game, Level } from '../../engine/types';
import type { Rng } from '../../engine/random';

export type ShapeName = 'circle' | 'square' | 'triangle' | 'star' | 'heart';
export type ColorName = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange';

export type OddItem =
  | { kind: 'emoji'; glyph: string }
  | { kind: 'shape'; shape: ShapeName; color: ColorName; size: 's' | 'l' }
  | { kind: 'group'; glyph: string; count: number };

export type OddRule = 'category' | 'color' | 'shape' | 'size' | 'group' | 'count';

export interface OddQuestion extends BaseQuestion {
  gameId: 'oddOneOut';
  rule: OddRule;
  items: OddItem[];
  answerIndex: number;
}

export const SHAPES: ShapeName[] = ['circle', 'square', 'triangle', 'star', 'heart'];
export const COLOR_NAMES: ColorName[] = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];

/**
 * Every emoji tag we know about. A tag is either a category (animals, fruits...) or a
 * property (can fly, has wheels...). The solvability check uses ALL tags, so a question is
 * only accepted when exactly one item stands out under any tag.
 */
export const TAGS: Record<string, string[]> = {
  animals: ['🐶', '🐱', '🐰', '🐻', '🐼', '🦁', '🐮', '🐷', '🐵', '🐯', '🐘', '🐢'],
  fruits: ['🍎', '🍌', '🍇', '🍓', '🍊', '🍉', '🍐', '🍒'],
  vehicles: ['🚗', '🚌', '🚲', '🚂', '🚁', '🚀', '🛵', '⛵', '🚤'],
  sea: ['🐟', '🐙', '🐳', '🐬', '🦀', '🐠'],
  insects: ['🐝', '🦋', '🐞', '🐜'],
  clothes: ['👕', '👖', '🧦', '🧢', '👗'],
  fly: ['🦅', '🦋', '🐝', '🦉'],
  wheels: ['🚗', '🚲', '🚌', '🛵', '🚂'],
  sky: ['☀️', '🌙', '⭐', '☁️'],
};

/** Categories used for the simple "which is not the same kind" questions. */
const CATEGORY_TAGS = ['animals', 'fruits', 'vehicles', 'sea', 'insects', 'clothes'];

/** Property groups for level 3: members, odd candidates, and the label key. */
const PROPERTY_GROUPS: { tag: string; labelKey: string; odd: string[] }[] = [
  { tag: 'fly', labelKey: 'group.fly', odd: ['🐘', '🐢', '🐶', '🦁', '🐮'] },
  { tag: 'wheels', labelKey: 'group.wheels', odd: ['⛵', '🎈', '🚤', '🚁'] },
  { tag: 'sky', labelKey: 'group.sky', odd: ['🐶', '🍎', '🚗', '🌸'] },
  { tag: 'sea', labelKey: 'group.swim', odd: ['🐶', '🐘', '🦁', '🍎'] },
  { tag: 'clothes', labelKey: 'group.wear', odd: ['🍎', '🚗', '⚽', '🧸'] },
];

const COUNT_GLYPHS = ['🍎', '⭐', '🐟', '🚗', '🌸', '🎈', '⚽', '🍌', '🐱', '🍄', '🦋', '🧸'];

/** Attribute values per item. Odd detection looks at every attribute independently. */
function attrs(item: OddItem): Record<string, string> {
  const out: Record<string, string> = {};
  const tagAttrs = (glyph: string) => {
    for (const [tag, members] of Object.entries(TAGS)) out[`tag:${tag}`] = members.includes(glyph) ? '1' : '0';
  };
  if (item.kind === 'emoji') tagAttrs(item.glyph);
  else if (item.kind === 'group') {
    tagAttrs(item.glyph);
    out.count = String(item.count);
  } else {
    out.shape = item.shape;
    out.color = item.color;
    out.size = item.size;
  }
  return out;
}

/** Index of the single item that differs from all the others for one attribute, or -1. */
function oddOf(values: string[]): number {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  if (counts.size !== 2) return -1;
  for (const [v, c] of counts) {
    if (c === 1 && values.length >= 3) return values.indexOf(v);
  }
  return -1;
}

/** Distinct indices that stand out under at least one attribute. A good question has exactly one. */
export function oddIndices(items: OddItem[]): number[] {
  const all = items.map(attrs);
  const names = new Set(all.flatMap((a) => Object.keys(a)));
  const found = new Set<number>();
  for (const name of names) {
    const idx = oddOf(all.map((a) => a[name] ?? ''));
    if (idx >= 0) found.add(idx);
  }
  return [...found];
}

const emoji = (glyph: string): OddItem => ({ kind: 'emoji', glyph });

function place(items: OddItem[], odd: OddItem, rng: Rng): { items: OddItem[]; answerIndex: number } {
  const answerIndex = rng.int(0, items.length);
  const out = [...items];
  out.splice(answerIndex, 0, odd);
  return { items: out, answerIndex };
}

interface Built {
  rule: OddRule;
  items: OddItem[];
  answerIndex: number;
  hint: string;
  explain: { key: string; vars?: Record<string, string | number> };
  family: string;
}

function buildCategory(n: number, rng: Rng): Built {
  const [majorTag, oddTag] = rng.sample(CATEGORY_TAGS, 2);
  const major = rng.sample(TAGS[majorTag], n - 1).map(emoji);
  const odd = emoji(rng.pick(TAGS[oddTag]));
  const { items, answerIndex } = place(major, odd, rng);
  return {
    rule: 'category',
    items,
    answerIndex,
    hint: 'hint.odd.category',
    explain: { key: 'explain.odd.category', vars: { group: `$cat.${majorTag}` } },
    family: 'category',
  };
}

function buildColor(n: number, sameShape: boolean, rng: Rng): Built {
  const [major, minor] = rng.sample(COLOR_NAMES, 2);
  const shapes = sameShape ? Array(n).fill(rng.pick(SHAPES)) : rng.sample(SHAPES, n);
  const base: OddItem[] = shapes.slice(1).map((shape) => ({ kind: 'shape', shape, color: major, size: 'l' }));
  const odd: OddItem = { kind: 'shape', shape: shapes[0], color: minor, size: 'l' };
  const { items, answerIndex } = place(base, odd, rng);
  return {
    rule: 'color',
    items,
    answerIndex,
    hint: 'hint.odd.color',
    explain: { key: 'explain.odd.color', vars: { color: `$color.${major}` } },
    family: sameShape ? 'color-simple' : 'color',
  };
}

function buildShape(n: number, rng: Rng): Built {
  const [major, minor] = rng.sample(SHAPES, 2);
  const colors = rng.sample(COLOR_NAMES, n);
  const base: OddItem[] = colors.slice(1).map((color) => ({ kind: 'shape', shape: major, color, size: 'l' }));
  const odd: OddItem = { kind: 'shape', shape: minor, color: colors[0], size: 'l' };
  const { items, answerIndex } = place(base, odd, rng);
  return {
    rule: 'shape',
    items,
    answerIndex,
    hint: 'hint.odd.shape',
    explain: { key: 'explain.odd.shape', vars: { shape: `$shape.${major}` } },
    family: 'shape',
  };
}

function buildSize(n: number, rng: Rng): Built {
  const shape = rng.pick(SHAPES);
  const color = rng.pick(COLOR_NAMES);
  const bigMajor = rng.chance(0.5);
  const majorSize = bigMajor ? 'l' : 's';
  const base: OddItem[] = Array.from({ length: n - 1 }, () => ({ kind: 'shape', shape, color, size: majorSize }));
  const odd: OddItem = { kind: 'shape', shape, color, size: bigMajor ? 's' : 'l' };
  const { items, answerIndex } = place(base, odd, rng);
  return {
    rule: 'size',
    items,
    answerIndex,
    hint: 'hint.odd.size',
    explain: { key: 'explain.odd.size', vars: { size: bigMajor ? '$size.big' : '$size.small' } },
    family: 'size',
  };
}

function buildGroup(n: number, rng: Rng): Built {
  const g = rng.pick(PROPERTY_GROUPS);
  const major = rng.sample(TAGS[g.tag], n - 1).map(emoji);
  const odd = emoji(rng.pick(g.odd));
  const { items, answerIndex } = place(major, odd, rng);
  return {
    rule: 'group',
    items,
    answerIndex,
    hint: 'hint.odd.group',
    explain: { key: 'explain.odd.group', vars: { group: `$${g.labelKey}` } },
    family: 'group',
  };
}

function buildCount(n: number, rng: Rng): Built {
  const glyphs = rng.sample(COUNT_GLYPHS, n);
  const majorCount = rng.int(2, 4);
  let oddCount = majorCount + (rng.chance(0.5) ? 1 : -1);
  if (oddCount < 1) oddCount = majorCount + 1;
  const base: OddItem[] = glyphs.slice(1).map((glyph) => ({ kind: 'group', glyph, count: majorCount }));
  const odd: OddItem = { kind: 'group', glyph: glyphs[0], count: oddCount };
  const { items, answerIndex } = place(base, odd, rng);
  return {
    rule: 'count',
    items,
    answerIndex,
    hint: 'hint.odd.count',
    explain: { key: 'explain.odd.count', vars: { n: majorCount, m: oddCount } },
    family: 'count',
  };
}

function build(level: Level, rng: Rng): Built {
  if (level === 1) {
    const kind = rng.pick(['category', 'color-simple', 'size'] as const);
    if (kind === 'category') return buildCategory(4, rng);
    if (kind === 'size') return buildSize(4, rng);
    return buildColor(4, true, rng);
  }
  if (level === 2) {
    const kind = rng.pick(['category', 'color', 'shape'] as const);
    if (kind === 'category') return buildCategory(5, rng);
    if (kind === 'color') return buildColor(4, false, rng);
    return buildShape(4, rng);
  }
  return rng.chance(0.5) ? buildGroup(5, rng) : buildCount(5, rng);
}

function generate(level: Level, rng: Rng): OddQuestion {
  // Keep generating until exactly one item stands out under every attribute we know about.
  for (let i = 0; i < 100; i++) {
    const b = build(level, rng);
    const odd = oddIndices(b.items);
    if (odd.length === 1 && odd[0] === b.answerIndex) {
      return {
        id: crypto.randomUUID?.() ?? String(Math.random()),
        gameId: 'oddOneOut',
        level,
        rule: b.rule,
        items: b.items,
        answerIndex: b.answerIndex,
        prompt: { key: 'prompt.odd' },
        hint: { key: b.hint },
        explain: b.explain,
        signature: `${b.rule}:${JSON.stringify(b.items)}`,
        family: b.family,
      };
    }
  }
  // Practically unreachable; fall back to a trivially valid question.
  const items: OddItem[] = [emoji('🐶'), emoji('🐱'), emoji('🐰'), emoji('🍎')];
  return {
    id: String(Math.random()),
    gameId: 'oddOneOut',
    level,
    rule: 'category',
    items,
    answerIndex: 3,
    prompt: { key: 'prompt.odd' },
    hint: { key: 'hint.odd.category' },
    explain: { key: 'explain.odd.category', vars: { group: '$cat.animals' } },
    signature: 'fallback',
    family: 'category',
  };
}

export const oddOneOutGame: Game<OddQuestion> = {
  id: 'oddOneOut',
  emoji: '🔍',
  color: 'from-sky-400 to-indigo-500',
  titleKey: 'game.odd.title',
  descKey: 'game.odd.desc',
  skillKey: 'skill.odd',
  generate,
};
