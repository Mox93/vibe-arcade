import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { flipIn, place } from "~/lib/motion";
import { Peg } from "./Peg";

const over = "outline-4 outline-dashed outline-candy-yellow";

/** The N code slots. Roving tab order; arrows move, taps select/clear, pegs can be dropped on (fine pointers). */
export function SlotRow({
  slots, sel, nums, flipKey, fine, onSelect, onMove, onDropPeg,
}: {
  slots: (number | null)[];
  sel: number;
  nums: boolean;
  flipKey: number;
  fine: boolean;
  onSelect: (i: number) => void;
  onMove: (i: number) => void;
  onDropPeg: (i: number, color: number) => void;
}) {
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const seen = useRef(flipKey);
  const flipping = flipKey !== seen.current; // true only on the render right after Randomize
  useEffect(() => {
    seen.current = flipKey;
  });
  const [hot, setHot] = useState(-1);
  const n = slots.length;

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const j = (sel + (e.key === "ArrowRight" ? 1 : -1) + n) % n;
    onMove(j);
    requestAnimationFrame(() => root.current?.querySelectorAll<HTMLButtonElement>("button")[j]?.focus());
  };
  const drop = (e: DragEvent, i: number) => {
    setHot(-1);
    const [t, c] = e.dataTransfer.getData("text/plain").split(":");
    if (t === "c") {
      e.preventDefault();
      e.stopPropagation();
      onDropPeg(i, +c);
    }
  };

  return (
    <div
      ref={root}
      role="group"
      aria-label="Code slots"
      onKeyDown={onKeyDown}
      className="grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
    >
      {slots.map((c, i) => (
        <div
          key={`${flipKey}-${i}`}
          className={`rounded-full ${hot === i ? over : ""}`}
          onDragOver={fine ? (e) => e.preventDefault() : undefined}
          onDragEnter={fine ? () => setHot(i) : undefined}
          onDragLeave={fine ? () => setHot(-1) : undefined}
          onDrop={fine ? (e) => drop(e, i) : undefined}
        >
          <Peg
            n={c}
            nums={nums}
            selected={i === sel}
            tabIndex={i === sel ? 0 : -1}
            entrance={flipping ? flipIn(reduce, i) : place(reduce)}
            onClick={() => onSelect(i)}
          />
        </div>
      ))}
    </div>
  );
}
