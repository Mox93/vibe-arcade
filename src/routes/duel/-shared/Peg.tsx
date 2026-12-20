import { motion, useReducedMotion, type MotionProps } from "motion/react";
import type { MouseEvent } from "react";
import { tap } from "~/lib/motion";

/** Candy flavors. Colors live in styles.css as --color-peg-N. */
export const PEGS = [
  { flavor: "Cherry", label: "Red", glyph: "text-white" },
  { flavor: "Orange", label: "Orange", glyph: "text-candy-ink" },
  { flavor: "Lemon", label: "Yellow", glyph: "text-candy-ink" },
  { flavor: "Lime", label: "Green", glyph: "text-candy-ink" },
  { flavor: "Blueberry", label: "Blue", glyph: "text-white" },
  { flavor: "Grape", label: "Purple", glyph: "text-white" },
] as const;

type Size = "lg" | "sm" | "xs";
const SIZE: Record<Size, { box: string; text: string }> = {
  lg: { box: "aspect-square w-full max-w-16 mx-auto", text: "text-2xl" },
  sm: { box: "size-9", text: "text-lg" },
  xs: { box: "size-7", text: "text-sm" },
};

interface PegProps {
  /** 1-based color number; omit/null for an empty slot. */
  n?: number | null;
  size?: Size;
  selected?: boolean;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  /** Entrance animation for the colored face (replayed whenever the color changes). */
  entrance?: MotionProps | false;
  tabIndex?: number;
  className?: string;
}

/** A "candy ball": button when interactive, labelled image when decorative. */
export function Peg({ n, size = "lg", selected, onClick, entrance = false, tabIndex, className = "" }: PegProps) {
  const reduce = useReducedMotion();
  const def = n ? PEGS[n - 1] : null;
  const s = SIZE[size];
  const label = def ? `${def.label}, number ${n}` : "Empty slot";
  const cls = `relative block shrink-0 rounded-full ${s.box} ${selected ? "ring-4 ring-candy-yellow" : ""} ${def ? "" : "border-4 border-fg/15 bg-card"} ${className}`;
  const face = def && (
    <motion.span
      key={n}
      {...(entrance || {})}
      className={`peg-face absolute inset-0 flex flex-col items-center justify-center rounded-full font-extrabold leading-none shadow-[0_4px_0_rgba(43,27,77,.3)] ${def.glyph}`}
      style={{ background: `var(--color-peg-${n})` }}
    >
      <span className={s.text}>{n}</span>
    </motion.span>
  );
  if (onClick)
    return (
      <motion.button
        type="button"
        aria-label={label}
        aria-pressed={selected}
        tabIndex={tabIndex}
        onClick={onClick}
        {...tap(reduce)}
        className={`${cls} cursor-pointer`}
      >
        {face}
      </motion.button>
    );
  return (
    <span role="img" aria-label={label} className={cls}>
      {face}
    </span>
  );
}
