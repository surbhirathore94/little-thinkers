import { motion } from 'framer-motion';

interface Props {
  text?: string;
  mood?: 'happy' | 'think' | 'cheer';
  /** optional extra control shown next to the bubble, e.g. a speaker button */
  action?: React.ReactNode;
}

const FACE = { happy: '🦉', think: '🤔', cheer: '🥳' } as const;

/** Pip the owl with a speech bubble. */
export default function Mascot({ text, mood = 'happy', action }: Props) {
  return (
    <div className="flex items-center gap-3">
      <motion.div
        key={mood}
        initial={{ scale: 0.6, rotate: -10 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 14 }}
        className="animate-floaty flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-white text-5xl shadow-md"
        aria-hidden="true"
      >
        {FACE[mood]}
      </motion.div>
      {text && (
        <div className="relative flex-1 rounded-3xl rounded-bl-md bg-white px-4 py-3 text-lg font-bold leading-snug text-violet-900 shadow-md">
          <div className="flex items-start gap-2">
            <span className="flex-1">{text}</span>
            {action}
          </div>
        </div>
      )}
    </div>
  );
}
