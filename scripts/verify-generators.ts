/* Verifies that every generated question is well-formed and has exactly one correct answer.
   Run with: npm run test:gen */
import { createRng } from '../src/engine/random';
import { nextQuestion } from '../src/engine/session';
import type { Level } from '../src/engine/types';
import { patternsGame, type PatternQuestion } from '../src/games/patterns/generator';
import { oddOneOutGame, oddIndices, type OddQuestion } from '../src/games/oddOneOut/generator';
import { codeRobotGame, shortestPath, simulate, type RobotQuestion } from '../src/games/codeRobot/generator';

const N = 3000;
const LEVELS: Level[] = [1, 2, 3];
let failures = 0;
const fail = (msg: string) => {
  failures++;
  if (failures <= 15) console.error('  FAIL:', msg);
};

const count = (token: string) => [...token].length;

function checkPattern(q: PatternQuestion) {
  const nulls = q.sequence.filter((t) => t === null).length;
  if (nulls !== 1 || q.sequence[q.hiddenIndex] !== null) fail(`pattern blank wrong ${q.signature}`);
  if (new Set(q.options).size !== q.options.length) fail(`pattern duplicate options ${q.signature}`);
  if (q.options.filter((o) => o === q.answer).length !== 1) fail(`pattern answer not exactly once ${q.signature}`);
  const expectedOptions = q.level === 1 ? 3 : 4;
  if (q.options.length !== expectedOptions) fail(`pattern option count ${q.options.length} ${q.signature}`);

  if (q.unit) {
    const p = q.unit.length;
    q.sequence.forEach((t, i) => {
      if (t !== null && t !== q.unit![i % p]) fail(`pattern cell ${i} breaks the rule ${q.signature}`);
    });
    if (q.answer !== q.unit[q.hiddenIndex % p]) fail(`pattern answer != rule ${q.signature}`);
    const witness = q.sequence.some((t, j) => j !== q.hiddenIndex && t !== null && j % p === q.hiddenIndex % p);
    if (!witness) fail(`pattern blank cannot be inferred ${q.signature}`);
    const periodsVisible = Math.floor((q.sequence.length - 1) / p);
    if (periodsVisible < 2) fail(`pattern shows fewer than 2 periods ${q.signature}`);
  } else if (q.kind === 'growing' || q.kind === 'shrinking') {
    const counts = q.sequence.slice(0, -1).map((t) => count(t as string));
    const step = q.kind === 'growing' ? 1 : -1;
    counts.forEach((c, i) => {
      if (i > 0 && c - counts[i - 1] !== step) fail(`numeric step wrong ${q.signature}`);
    });
    if (count(q.answer) !== counts[counts.length - 1] + step) fail(`numeric answer wrong ${q.signature}`);
    if (count(q.answer) < 1) fail(`numeric answer < 1 ${q.signature}`);
    if (q.options.some((o) => count(o) < 1)) fail(`numeric option < 1 ${q.signature}`);
  } else {
    fail(`unknown pattern kind ${q.kind}`);
  }
}

function checkOdd(q: OddQuestion) {
  const odd = oddIndices(q.items);
  if (odd.length !== 1 || odd[0] !== q.answerIndex) fail(`odd ambiguous: ${q.signature} -> [${odd}] vs ${q.answerIndex}`);
  if (q.signature === 'fallback') fail('odd generator hit fallback');
  const expectedN = q.level === 1 ? 4 : q.level === 2 ? (q.rule === 'category' ? 5 : 4) : 5;
  if (q.items.length !== expectedN) fail(`odd item count ${q.items.length} for ${q.rule} L${q.level}`);
  if (q.answerIndex < 0 || q.answerIndex >= q.items.length) fail('odd answerIndex out of range');
  if (q.rule === 'category' || q.rule === 'group') {
    const glyphs = q.items.map((i) => (i.kind === 'emoji' ? i.glyph : ''));
    if (new Set(glyphs).size !== glyphs.length) fail(`odd duplicate emoji ${q.signature}`);
  }
}

function checkRobot(q: RobotQuestion) {
  const sp = shortestPath(q);
  if (!sp) return fail(`robot unsolvable ${q.signature}`);
  if (sp.length !== q.solution.length) fail(`robot stored solution not shortest ${q.signature}`);
  if (!simulate(q, q.solution).reached) fail(`robot stored solution does not reach star ${q.signature}`);
  if (q.maxMoves < sp.length) fail(`robot too few slots ${q.signature}`);
  if (q.start.x === q.goal.x && q.start.y === q.goal.y) fail('robot start == goal');
  if (q.rocks.some((r) => (r.x === q.start.x && r.y === q.start.y) || (r.x === q.goal.x && r.y === q.goal.y))) {
    fail(`robot rock on start/goal ${q.signature}`);
  }
  const expectedSize = q.level === 1 ? 3 : q.level === 2 ? 4 : 5;
  if (q.size !== expectedSize) fail(`robot size ${q.size} at L${q.level}`);
  // A program one move short of the shortest can never work (sanity check on the simulator)
  if (sp.length > 1 && simulate(q, q.solution.slice(0, -1)).reached) fail(`robot reached with fewer moves ${q.signature}`);
}

function run<Q extends { signature: string; family: string }>(
  name: string,
  gen: (level: Level, rng: ReturnType<typeof createRng>) => Q,
  check: (q: Q) => void,
) {
  const before = failures;
  const t0 = Date.now();
  for (const level of LEVELS) {
    const rng = createRng(1000 + level);
    const sigs = new Set<string>();
    const families = new Set<string>();
    for (let i = 0; i < N; i++) {
      const q = gen(level, rng);
      check(q);
      sigs.add(q.signature);
      families.add(q.family);
    }
    console.log(
      `  ${name} L${level}: ${N} questions, ${sigs.size} distinct, families: ${[...families].sort().join(', ')}`,
    );
  }
  console.log(`${failures === before ? 'PASS' : 'FAIL'} ${name} (${Date.now() - t0}ms)\n`);
}

console.log('Verifying generators...\n');
run('patterns', patternsGame.generate, checkPattern);
run('oddOneOut', oddOneOutGame.generate, checkOdd);
run('codeRobot', codeRobotGame.generate, checkRobot);

// No back-to-back repeats through the session helper
{
  const before = failures;
  for (const game of [patternsGame, oddOneOutGame, codeRobotGame] as const) {
    for (const level of LEVELS) {
      const rng = createRng(7 + level);
      let last: string[] = [];
      let repeats = 0;
      for (let i = 0; i < 500; i++) {
        const q = nextQuestion(game as never, level, rng, last) as { signature: string };
        if (last.includes(q.signature)) repeats++;
        last = [q.signature, ...last].slice(0, 3);
      }
      if (repeats > 5) fail(`${game.id} L${level}: ${repeats} near-repeats in 500`);
    }
  }
  console.log(`${failures === before ? 'PASS' : 'FAIL'} no back-to-back repeats\n`);
}

if (failures > 0) {
  console.error(`\n${failures} failure(s).`);
  process.exit(1);
}
console.log('All generator checks passed.');
