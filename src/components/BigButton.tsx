import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { sfx } from '../i18n/sfx';

type Variant = 'primary' | 'secondary' | 'success' | 'warning' | 'ghost';

const STYLES: Record<Variant, string> = {
  primary: 'bg-violet-600 text-white shadow-[0_6px_0_#4c1d95]',
  secondary: 'bg-white text-violet-700 shadow-[0_6px_0_#c4b5fd] border-2 border-violet-200',
  success: 'bg-emerald-500 text-white shadow-[0_6px_0_#047857]',
  warning: 'bg-amber-400 text-amber-950 shadow-[0_6px_0_#b45309]',
  ghost: 'bg-white/60 text-violet-800 shadow-[0_4px_0_#ddd6fe]',
};

interface Props {
  children: ReactNode;
  onClick?: () => void;
  variant?: Variant;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
  /** play the soft click sound (default true) */
  sound?: boolean;
}

/** Big, chunky, thumb-friendly button (at least 56px tall). */
export default function BigButton({
  children,
  onClick,
  variant = 'primary',
  disabled,
  className = '',
  ariaLabel,
  sound = true,
}: Props) {
  return (
    <motion.button
      type="button"
      aria-label={ariaLabel}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.94, y: 3 }}
      onClick={() => {
        if (disabled) return;
        if (sound) sfx.click();
        onClick?.();
      }}
      className={`min-h-[56px] rounded-2xl px-6 py-3 text-xl font-extrabold transition-opacity ${STYLES[variant]} ${
        disabled ? 'cursor-not-allowed opacity-50' : ''
      } ${className}`}
    >
      {children}
    </motion.button>
  );
}
