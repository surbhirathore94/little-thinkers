import { motion } from 'framer-motion';
import { useState } from 'react';
import type { PlayProps } from '../types';
import type { PatternQuestion } from './generator';
import { sfx } from '../../i18n/sfx';

/** A token is an emoji, "emoji|l" / "emoji|s" for size, or an emoji repeated N times. */
function Token({ token, small = false }: { token: string; small?: boolean }) {
  const [glyph, size] = token.split('|');
  const count = [...glyph].length;
  let font = small ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-5xl';
  if (size === 'l') font = small ? 'text-4xl sm:text-5xl' : 'text-5xl sm:text-6xl';
  if (size === 's') font = small ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl';
  if (count > 1) font = count >= 5 ? 'text-base sm:text-lg' : count === 4 ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl';
  return (
    <span className={`${font} flex max-w-full flex-wrap items-center justify-center break-all leading-none`} aria-hidden="true">
      {glyph}
    </span>
  );
}

export default function PatternsPlay({ question: q, locked, onAttempt }: PlayProps<PatternQuestion>) {
  const [wrong, setWrong] = useState<string[]>([]);

  const pick = (option: string) => {
    if (locked || wrong.includes(option)) return;
    if (option === q.answer) {
      onAttempt(true);
    } else {
      setWrong((w) => [...w, option]);
      onAttempt(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-8">
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-3xl bg-white/80 p-3 shadow-inner sm:gap-3 sm:p-4">
        {q.sequence.map((tok, i) => {
          const isBlank = tok === null;
          return (
            <div
              key={i}
              className={`flex h-14 w-14 items-center justify-center rounded-2xl sm:h-20 sm:w-20 ${
                isBlank && !locked
                  ? 'border-4 border-dashed border-violet-400 bg-violet-50 text-3xl font-extrabold text-violet-400'
                  : 'bg-white shadow'
              }`}
            >
              {isBlank ? (
                locked ? (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 12 }}>
                    <Token token={q.answer} />
                  </motion.div>
                ) : (
                  '?'
                )
              ) : (
                <Token token={tok} />
              )}
            </div>
          );
        })}
      </div>

      <div className="grid w-full max-w-xl grid-cols-2 gap-4 sm:grid-cols-4" role="group">
        {q.options.map((opt) => {
          const isWrong = wrong.includes(opt);
          const isAnswer = locked && opt === q.answer;
          return (
            <motion.button
              key={opt}
              type="button"
              disabled={locked || isWrong}
              onClick={() => {
                sfx.click();
                pick(opt);
              }}
              whileTap={{ scale: 0.92 }}
              animate={isWrong ? { x: [0, -8, 8, -6, 6, 0] } : {}}
              transition={{ duration: 0.4 }}
              className={`flex min-h-[88px] items-center justify-center rounded-3xl border-4 p-2 shadow-[0_6px_0_#c4b5fd] ${
                isAnswer
                  ? 'border-emerald-500 bg-emerald-100'
                  : isWrong
                    ? 'border-slate-200 bg-slate-100 opacity-40 shadow-none'
                    : 'border-violet-200 bg-white'
              }`}
            >
              <Token token={opt} />
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
