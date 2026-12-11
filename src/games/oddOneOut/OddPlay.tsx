import { motion } from 'framer-motion';
import { useState } from 'react';
import ShapeIcon from '../../components/ShapeIcon';
import type { PlayProps } from '../types';
import type { OddItem, OddQuestion } from './generator';
import { sfx } from '../../i18n/sfx';

function ItemView({ item }: { item: OddItem }) {
  if (item.kind === 'emoji') {
    return (
      <span className="text-6xl sm:text-7xl" aria-hidden="true">
        {item.glyph}
      </span>
    );
  }
  if (item.kind === 'shape') {
    return <ShapeIcon shape={item.shape} color={item.color} size={item.size === 'l' ? 88 : 44} />;
  }
  // group of N identical emoji inside a "box"
  return (
    <div className="flex max-w-[120px] flex-wrap items-center justify-center gap-1 text-3xl" aria-hidden="true">
      {Array.from({ length: item.count }, (_, i) => (
        <span key={i}>{item.glyph}</span>
      ))}
    </div>
  );
}

export default function OddPlay({ question: q, locked, onAttempt }: PlayProps<OddQuestion>) {
  const [wrong, setWrong] = useState<number[]>([]);

  const pick = (i: number) => {
    if (locked || wrong.includes(i)) return;
    if (i === q.answerIndex) {
      onAttempt(true);
    } else {
      setWrong((w) => [...w, i]);
      onAttempt(false);
    }
  };

  return (
    <div className="flex flex-wrap items-stretch justify-center gap-4" role="group">
      {q.items.map((item, i) => {
        const isWrong = wrong.includes(i);
        const isAnswer = locked && i === q.answerIndex;
        const dim = locked && !isAnswer;
        return (
          <motion.button
            key={i}
            type="button"
            disabled={locked || isWrong}
            onClick={() => {
              sfx.click();
              pick(i);
            }}
            whileTap={{ scale: 0.93 }}
            animate={isWrong ? { x: [0, -8, 8, -6, 6, 0] } : isAnswer ? { scale: [1, 1.12, 1] } : {}}
            transition={{ duration: 0.45 }}
            className={`flex h-32 w-32 items-center justify-center rounded-3xl border-4 p-2 sm:h-36 sm:w-36 ${
              isAnswer
                ? 'border-emerald-500 bg-emerald-100 shadow-[0_6px_0_#059669]'
                : isWrong
                  ? 'border-slate-200 bg-slate-100 opacity-40'
                  : dim
                    ? 'border-violet-100 bg-white opacity-50'
                    : 'border-violet-200 bg-white shadow-[0_6px_0_#c4b5fd]'
            }`}
          >
            <ItemView item={item} />
          </motion.button>
        );
      })}
    </div>
  );
}
