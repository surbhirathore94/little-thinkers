import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import BigButton from '../../components/BigButton';
import { useI18n } from '../../i18n';
import { sfx } from '../../i18n/sfx';
import type { PlayProps } from '../types';
import { ARROWS, simulate, type Cell, type Dir, type RobotQuestion } from './generator';

const STEP_MS = 480;

/** D-pad layout: up on top, left / down / right underneath. */
const PAD: (Dir | null)[][] = [
  [null, 'U', null],
  ['L', 'D', 'R'],
];

export default function RobotPlay({ question: q, locked, onAttempt }: PlayProps<RobotQuestion>) {
  const { t } = useI18n();
  const [program, setProgram] = useState<Dir[]>([]);
  const [pos, setPos] = useState<Cell>(q.start);
  const [running, setRunning] = useState(false);
  const [bumpAt, setBumpAt] = useState<Cell | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      timers.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(
      window.setTimeout(() => {
        if (alive.current) fn();
      }, ms),
    );
  };

  const busy = running || locked;

  const add = (d: Dir) => {
    if (busy || program.length >= q.maxMoves) return;
    sfx.click();
    setNote(null);
    setProgram((p) => [...p, d]);
  };

  const removeAt = (i: number) => {
    if (busy) return;
    setProgram((p) => p.filter((_, idx) => idx !== i));
  };

  const run = () => {
    if (busy) return;
    if (program.length === 0) {
      setNote(t('robot.empty'));
      return;
    }
    setNote(null);
    setRunning(true);
    setPos(q.start);
    const res = simulate(q, program);
    res.trace.slice(1).forEach((cell, i) => {
      later(() => {
        setPos(cell);
        if (res.bumps.includes(i)) {
          sfx.bump();
          setBumpAt(cell);
          later(() => setBumpAt(null), 350);
        } else {
          sfx.step();
        }
      }, (i + 1) * STEP_MS);
    });
    const end = (res.trace.length - 1) * STEP_MS + 450;
    later(() => {
      setRunning(false);
      if (res.reached) {
        onAttempt(true);
      } else {
        onAttempt(false, 'robot.missed');
        later(() => setPos(q.start), 700);
      }
    }, end);
  };

  const isRock = (x: number, y: number) => q.rocks.some((r) => r.x === x && r.y === y);

  return (
    <div className="flex flex-col items-center gap-5">
      {/* board */}
      <div
        className="grid aspect-square w-full max-w-[340px] gap-1 rounded-3xl bg-emerald-200 p-2 shadow-inner"
        style={{ gridTemplateColumns: `repeat(${q.size}, minmax(0, 1fr))` }}
        role="img"
        aria-label="board"
      >
        {Array.from({ length: q.size * q.size }, (_, n) => {
          const x = n % q.size;
          const y = Math.floor(n / q.size);
          const robotHere = pos.x === x && pos.y === y;
          const isGoal = q.goal.x === x && q.goal.y === y;
          const bump = bumpAt && bumpAt.x === x && bumpAt.y === y;
          return (
            <div
              key={n}
              className={`relative flex items-center justify-center rounded-xl text-3xl sm:text-4xl ${
                (x + y) % 2 === 0 ? 'bg-emerald-50' : 'bg-lime-50'
              }`}
            >
              {isRock(x, y) && <span aria-hidden="true">🪨</span>}
              {isGoal && !(robotHere && locked) && <span aria-hidden="true">⭐</span>}
              {robotHere && (
                <motion.span
                  layout
                  className="absolute inset-0 flex items-center justify-center"
                  animate={locked ? { scale: [1, 1.3, 1], rotate: [0, -12, 12, 0] } : {}}
                  transition={{ duration: 0.6 }}
                  aria-hidden="true"
                >
                  {locked ? '🥳' : bump ? '😵' : '🤖'}
                </motion.span>
              )}
            </div>
          );
        })}
      </div>

      {/* program slots */}
      <div className="flex min-h-[64px] flex-wrap items-center justify-center gap-2" aria-label="program">
        {Array.from({ length: q.maxMoves }, (_, i) => {
          const d = program[i];
          return (
            <button
              key={i}
              type="button"
              disabled={busy || !d}
              onClick={() => removeAt(i)}
              className={`flex h-14 w-14 items-center justify-center rounded-2xl text-3xl ${
                d ? 'bg-white shadow-[0_4px_0_#c4b5fd]' : 'border-4 border-dashed border-violet-300 bg-white/50'
              }`}
            >
              {d ? ARROWS[d] : ''}
            </button>
          );
        })}
      </div>

      {note && (
        <p className="rounded-2xl bg-amber-100 px-4 py-2 text-lg font-bold text-amber-900" role="status">
          {note}
        </p>
      )}

      {/* arrow pad */}
      <div className="grid grid-cols-3 gap-2" role="group">
        {PAD.flat().map((d, i) =>
          d ? (
            <motion.button
              key={i}
              type="button"
              whileTap={{ scale: 0.9 }}
              disabled={busy || program.length >= q.maxMoves}
              onClick={() => add(d)}
              aria-label={d}
              className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-100 text-4xl shadow-[0_5px_0_#7dd3fc] disabled:opacity-40 sm:h-20 sm:w-20"
            >
              {ARROWS[d]}
            </motion.button>
          ) : (
            <span key={i} />
          ),
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <BigButton variant="ghost" disabled={busy || program.length === 0} onClick={() => setProgram((p) => p.slice(0, -1))}>
          ↩️ {t('robot.undo')}
        </BigButton>
        <BigButton variant="ghost" disabled={busy || program.length === 0} onClick={() => setProgram([])}>
          🗑️ {t('robot.clear')}
        </BigButton>
        <BigButton variant="success" disabled={busy} onClick={run}>
          ▶️ {t('robot.go')}
        </BigButton>
      </div>
    </div>
  );
}
