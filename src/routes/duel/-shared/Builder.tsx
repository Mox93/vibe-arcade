import type { useAnimationControls } from "motion/react";
import { motion } from "motion/react";
import { useState, type Dispatch, type DragEvent, type ReactNode } from "react";
import { Palette } from "./Palette";
import { SlotRow } from "./SlotRow";
import type { Draft } from "./draft";
import { builderKeys, type DraftAction } from "./useDraft";
import { useFinePointer } from "./useFinePointer";

/** The white card with slots, palette and an action row. Shared by Setup and Play. */
export function Builder({
  draft,
  flip,
  dispatch,
  colors,
  full,
  onEnter,
  inactive,
  shakeControls,
  actions,
}: {
  draft: Draft;
  flip: number;
  dispatch: Dispatch<DraftAction>;
  colors: number;
  full: boolean;
  onEnter: () => void;
  inactive?: boolean;
  shakeControls?: ReturnType<typeof useAnimationControls>;
  actions: ReactNode;
}) {
  const fine = useFinePointer();
  const [over, setOver] = useState(false);
  const dropGuess = (e: DragEvent) => {
    setOver(false);
    const d = e.dataTransfer.getData("text/plain");
    if (d.startsWith("g:")) {
      e.preventDefault();
      dispatch({ type: "load", guess: d.slice(2).split(",").map(Number) });
    }
  };
  return (
    <div
      inert={inactive}
      onKeyDown={builderKeys({ colors, dispatch, full, onEnter })}
      onDragOver={fine ? (e) => e.preventDefault() : undefined}
      onDragEnter={fine ? () => setOver(true) : undefined}
      onDragLeave={
        fine
          ? (e) =>
              !e.currentTarget.contains(e.relatedTarget as Node) &&
              setOver(false)
          : undefined
      }
      onDrop={fine ? dropGuess : undefined}
      className={`bg-card space-y-3 rounded-2xl border-4 p-3 transition-opacity ${inactive ? "opacity-60" : ""} ${over ? "outline-candy-yellow border-transparent outline-4 outline-dashed" : "border-fg/15"}`}
    >
      <motion.div animate={shakeControls}>
        <SlotRow
          slots={draft.slots}
          sel={draft.sel}
          flipKey={flip}
          fine={fine}
          onSelect={(i) => dispatch({ type: "tap", i })}
          onMove={(i) => dispatch({ type: "select", i })}
          onDropPeg={(i, color) => dispatch({ type: "set", i, color })}
        />
      </motion.div>
      <Palette
        colors={colors}
        fine={fine}
        onPick={(color) => dispatch({ type: "put", color })}
      />
      <div className="flex gap-2" data-actions>
        {actions}
      </div>
    </div>
  );
}
