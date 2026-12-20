import { motion, useReducedMotion } from "motion/react";
import { Fragment } from "react";
import { SIZE, cellLabel } from "$/games/battleship/game";
import { place } from "~/lib/motion";

export type CellView = {
  ship?: boolean;
  shot?: "hit" | "miss";
  sunk?: boolean;
  /** ok/bad = placement preview, target = selected shot or ship. */
  mark?: "ok" | "bad" | "target";
};

const COLS = "ABCDEFGHIJ".split("");
const RED = "bg-[var(--color-peg-1)]";

function face(c: CellView) {
  if (c.mark === "ok") return "border-transparent bg-candy-yellow";
  if (c.mark === "bad") return `border-transparent ${RED} opacity-60`;
  if (c.shot === "hit")
    return c.sunk
      ? "border-transparent bg-fg text-card"
      : `border-transparent ${RED} text-white`;
  if (c.shot === "miss") return "border-fg/30 bg-fg/25 text-fg";
  if (c.ship) return "border-transparent bg-candy-teal";
  return "border-fg/15 bg-card";
}
const glyph = (c: CellView) =>
  c.shot === "hit"
    ? "✖"
    : c.shot === "miss"
      ? "●"
      : c.mark === "target" && !c.ship
        ? "◎"
        : "";
const describe = (c: CellView) =>
  c.shot === "hit"
    ? c.sunk
      ? "sunk ship"
      : "hit"
    : c.shot === "miss"
      ? "miss"
      : c.ship
        ? "ship"
        : "open water";

/** 10×10 board with A–J / 1–10 labels. Cells are buttons only when `onCell` is given and the cell isn't already shot. */
export function Grid({
  label,
  cell,
  onCell,
  onHover,
  onLeave,
  disabled,
}: {
  label: string;
  cell: (i: number) => CellView;
  onCell?: (i: number) => void;
  onHover?: (i: number) => void;
  onLeave?: () => void;
  disabled?: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <div
      role="group"
      aria-label={label}
      onMouseLeave={onLeave}
      className="grid gap-0.5"
      style={{ gridTemplateColumns: `1.25rem repeat(${SIZE}, minmax(0, 1fr))` }}
    >
      <span />
      {COLS.map((c) => (
        <span
          key={c}
          aria-hidden
          className="text-center text-xs font-extrabold opacity-70"
        >
          {c}
        </span>
      ))}
      {Array.from({ length: SIZE }, (_, y) => (
        <Fragment key={y}>
          <span
            aria-hidden
            className="grid place-items-center text-xs font-extrabold opacity-70"
          >
            {y + 1}
          </span>
          {Array.from({ length: SIZE }, (_, x) => {
            const i = y * SIZE + x;
            const c = cell(i);
            const live = !!onCell && !disabled && !c.shot;
            return (
              <button
                key={i}
                type="button"
                disabled={!live}
                aria-label={`${cellLabel(i)}: ${describe(c)}`}
                onClick={() => onCell?.(i)}
                onMouseEnter={onHover ? () => onHover(i) : undefined}
                className={`relative grid aspect-square place-items-center rounded-md border-2 text-sm leading-none font-extrabold ${face(c)} ${c.mark === "target" ? "ring-candy-yellow z-10 ring-4" : ""} ${live ? "cursor-pointer" : ""}`}
              >
                {c.shot ? (
                  <motion.span
                    aria-hidden
                    {...place(reduce)}
                    className={c.shot === "miss" ? "text-[9px]" : ""}
                  >
                    {glyph(c)}
                  </motion.span>
                ) : (
                  <span aria-hidden>{glyph(c)}</span>
                )}
              </button>
            );
          })}
        </Fragment>
      ))}
    </div>
  );
}
