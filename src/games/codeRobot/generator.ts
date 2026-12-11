import type { BaseQuestion, Game, Level } from '../../engine/types';
import type { Rng } from '../../engine/random';

export type Dir = 'U' | 'D' | 'L' | 'R';
export interface Cell {
  x: number;
  y: number;
}

export interface RobotQuestion extends BaseQuestion {
  gameId: 'codeRobot';
  size: number;
  start: Cell;
  goal: Cell;
  rocks: Cell[];
  /** number of program slots the child gets */
  maxMoves: number;
  /** one shortest solution (hint text, tests) */
  solution: Dir[];
}

export const ARROWS: Record<Dir, string> = { U: '⬆️', D: '⬇️', L: '⬅️', R: '➡️' };
const DELTA: Record<Dir, Cell> = {
  U: { x: 0, y: -1 },
  D: { x: 0, y: 1 },
  L: { x: -1, y: 0 },
  R: { x: 1, y: 0 },
};
const DIRS: Dir[] = ['U', 'D', 'L', 'R'];

const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

function blocked(q: Pick<RobotQuestion, 'size' | 'rocks'>, c: Cell): boolean {
  return c.x < 0 || c.y < 0 || c.x >= q.size || c.y >= q.size || q.rocks.some((r) => same(r, c));
}

export interface SimResult {
  /** robot position after each executed step (index 0 = start) */
  trace: Cell[];
  /** step indexes (into the program) where the robot bumped into a wall or rock */
  bumps: number[];
  reached: boolean;
}

/** Run a program. The robot stops as soon as it lands on the star. */
export function simulate(
  q: Pick<RobotQuestion, 'size' | 'rocks' | 'start' | 'goal'>,
  program: Dir[],
): SimResult {
  let pos = q.start;
  const trace: Cell[] = [pos];
  const bumps: number[] = [];
  let reached = same(pos, q.goal);
  for (let i = 0; i < program.length && !reached; i++) {
    const d = DELTA[program[i]];
    const next = { x: pos.x + d.x, y: pos.y + d.y };
    if (blocked(q, next)) bumps.push(i);
    else pos = next;
    trace.push(pos);
    reached = same(pos, q.goal);
  }
  return { trace, bumps, reached };
}

/** Breadth-first search for a shortest path, or null if unreachable. */
export function shortestPath(q: Pick<RobotQuestion, 'size' | 'rocks' | 'start' | 'goal'>): Dir[] | null {
  const key = (c: Cell) => c.y * q.size + c.x;
  const prev = new Map<number, { from: number; dir: Dir }>();
  const seen = new Set<number>([key(q.start)]);
  const queue: Cell[] = [q.start];
  while (queue.length) {
    const cur = queue.shift()!;
    if (same(cur, q.goal)) {
      const path: Dir[] = [];
      let k = key(cur);
      while (prev.has(k)) {
        const p = prev.get(k)!;
        path.unshift(p.dir);
        k = p.from;
      }
      return path;
    }
    for (const dir of DIRS) {
      const next = { x: cur.x + DELTA[dir].x, y: cur.y + DELTA[dir].y };
      if (blocked(q, next) || seen.has(key(next))) continue;
      seen.add(key(next));
      prev.set(key(next), { from: key(cur), dir });
      queue.push(next);
    }
  }
  return null;
}

const CONFIG: Record<Level, { size: number; rocks: [number, number]; min: number; max: number; slack: number }> = {
  1: { size: 3, rocks: [0, 1], min: 2, max: 4, slack: 2 },
  2: { size: 4, rocks: [2, 3], min: 3, max: 5, slack: 1 },
  3: { size: 5, rocks: [4, 6], min: 5, max: 8, slack: 0 },
};

function generate(level: Level, rng: Rng): RobotQuestion {
  const cfg = CONFIG[level];
  const cells: Cell[] = [];
  for (let y = 0; y < cfg.size; y++) for (let x = 0; x < cfg.size; x++) cells.push({ x, y });

  for (let attempt = 0; attempt < 300; attempt++) {
    const [start, goal] = rng.sample(cells, 2);
    const rockCount = rng.int(cfg.rocks[0], cfg.rocks[1]);
    const rocks = rng.sample(
      cells.filter((c) => !same(c, start) && !same(c, goal)),
      rockCount,
    );
    const base = { size: cfg.size, start, goal, rocks };
    const path = shortestPath(base);
    if (!path || path.length < cfg.min || path.length > cfg.max) continue;
    if (level >= 2) {
      // rocks must actually matter: they sit in the start-goal box or force a detour
      const manhattan = Math.abs(start.x - goal.x) + Math.abs(start.y - goal.y);
      const inBox = rocks.some(
        (r) =>
          r.x >= Math.min(start.x, goal.x) &&
          r.x <= Math.max(start.x, goal.x) &&
          r.y >= Math.min(start.y, goal.y) &&
          r.y <= Math.max(start.y, goal.y),
      );
      if (path.length === manhattan && !inBox) continue;
    }
    return finish(level, base, path, cfg.slack);
  }

  // Fallback: an empty board is always solvable.
  const start = { x: 0, y: 0 };
  const goal = { x: Math.min(2, cfg.size - 1), y: 1 };
  const base = { size: cfg.size, start, goal, rocks: [] as Cell[] };
  return finish(level, base, shortestPath(base)!, cfg.slack);
}

function finish(
  level: Level,
  base: { size: number; start: Cell; goal: Cell; rocks: Cell[] },
  path: Dir[],
  slack: number,
): RobotQuestion {
  return {
    id: crypto.randomUUID?.() ?? String(Math.random()),
    gameId: 'codeRobot',
    level,
    ...base,
    maxMoves: path.length + slack,
    solution: path,
    prompt: { key: 'prompt.robot' },
    hint: { key: 'hint.robot' },
    explain: { key: 'explain.robot', vars: { path: path.map((d) => ARROWS[d]).join(' ') } },
    signature: `${base.size}:${base.start.x}${base.start.y}>${base.goal.x}${base.goal.y}:${base.rocks
      .map((r) => `${r.x}${r.y}`)
      .join(',')}`,
    family: `L${level}`,
  };
}

export const codeRobotGame: Game<RobotQuestion> = {
  id: 'codeRobot',
  emoji: '🤖',
  color: 'from-emerald-400 to-teal-600',
  titleKey: 'game.robot.title',
  descKey: 'game.robot.desc',
  skillKey: 'skill.robot',
  generate,
};
