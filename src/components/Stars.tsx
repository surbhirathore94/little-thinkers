import { motion } from 'framer-motion';

/** Row of stars, `earned` of `total` lit. When `animate` is set they pop in one by one. */
export default function Stars({
  earned,
  total = 3,
  size = 'text-5xl',
  animate = false,
}: {
  earned: number;
  total?: number;
  size?: string;
  animate?: boolean;
}) {
  return (
    <div className={`flex justify-center gap-2 ${size}`} role="img" aria-label={`${earned} / ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        const lit = i < earned;
        return (
          <motion.span
            key={i}
            initial={animate ? { scale: 0, rotate: -90 } : false}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: animate ? 0.3 + i * 0.25 : 0, type: 'spring', stiffness: 260, damping: 12 }}
            className={lit ? '' : 'opacity-25 grayscale'}
          >
            ⭐
          </motion.span>
        );
      })}
    </div>
  );
}
