import type { HTMLAttributes } from "react";

export const COL = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#3b82f6",
  "#a855f7",
];
export const SHAPES = ["●", "■", "▲", "★", "◆", "⬢"];
export const NAMES = [
  "Red circle",
  "Orange square",
  "Yellow triangle",
  "Green star",
  "Blue diamond",
  "Purple hexagon",
];

interface PegProps extends Omit<HTMLAttributes<HTMLSpanElement>, "color"> {
  /** 1-based color number; omit/0 for an empty slot. */
  n?: number | null;
  /** Show the number instead of the color-blind-friendly shape. */
  nums?: boolean;
  sm?: boolean;
  sel?: boolean;
  pop?: boolean;
}

export function Peg({
  n,
  nums,
  sm,
  sel,
  pop,
  className = "",
  style,
  ...rest
}: PegProps) {
  const cls = `peg ${n ? "" : "empty"} ${sm ? "sm" : ""} ${sel ? "sel" : ""} ${pop ? "pop" : ""} ${className}`;
  if (!n)
    return (
      <span
        {...rest}
        className={cls}
        style={style}
        title="Empty slot: pick a color"
      />
    );
  return (
    <span
      {...rest}
      className={cls}
      title={`${NAMES[n - 1]} (number ${n})`}
      style={{ ["--c" as string]: COL[n - 1], ...style }}
    >
      {nums ? (
        n
      ) : (
        <>
          {SHAPES[n - 1]}
          <small>{n}</small>
        </>
      )}
    </span>
  );
}
