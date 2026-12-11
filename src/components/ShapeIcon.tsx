import type { ColorName, ShapeName } from '../games/oddOneOut/generator';

export const COLOR_HEX: Record<ColorName, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#22c55e',
  yellow: '#facc15',
  purple: '#a855f7',
  orange: '#f97316',
};

const PATHS: Record<ShapeName, string> = {
  circle: 'M50 8a42 42 0 1 0 0.01 0z',
  square: 'M12 12h76v76H12z',
  triangle: 'M50 8 L94 90 H6 Z',
  star: 'M50 6 L62 37 L95 39 L69 60 L78 92 L50 74 L22 92 L31 60 L5 39 L38 37 Z',
  heart: 'M50 90 C10 58 4 34 22 20 C36 10 48 18 50 28 C52 18 64 10 78 20 C96 34 90 58 50 90 Z',
};

/** A flat SVG shape. `size` is the pixel box; shapes are drawn with a dark outline so they read on any background. */
export default function ShapeIcon({
  shape,
  color,
  size = 80,
}: {
  shape: ShapeName;
  color: ColorName;
  size?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <path d={PATHS[shape]} fill={COLOR_HEX[color]} stroke="#1e1b4b" strokeWidth="5" strokeLinejoin="round" />
    </svg>
  );
}
