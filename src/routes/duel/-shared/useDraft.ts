import { useReducer, type Dispatch, type KeyboardEvent } from "react";
import * as D from "./draft";

type State = { draft: D.Draft; flip: number };
export type DraftAction =
  | { type: "put"; color: number }
  | { type: "tap"; i: number }
  | { type: "select"; i: number }
  | { type: "set"; i: number; color: number }
  | { type: "clearSlot" }
  | { type: "clear" }
  | { type: "random" }
  | { type: "load"; guess: number[] };

function reducer(s: State, a: DraftAction): State {
  const n = s.draft.slots.length;
  switch (a.type) {
    case "put":
      return { ...s, draft: D.put(s.draft, a.color) };
    case "tap":
      return { ...s, draft: D.tapSlot(s.draft, a.i) };
    case "select":
      return { ...s, draft: D.select(s.draft, a.i) };
    case "set":
      return { ...s, draft: D.setSlot(s.draft, a.i, a.color) };
    case "clearSlot":
      return { ...s, draft: D.clearSlot(s.draft) };
    case "clear":
      return { ...s, draft: D.clear(n) };
    case "random":
      return { draft: D.randomize(n), flip: s.flip + 1 };
    case "load":
      return { ...s, draft: D.load(a.guess) };
  }
}

/** Draft state for N slots. Phases mount fresh components, so each phase/size starts clean. */
export function useDraft(n: number) {
  const [s, dispatch] = useReducer(reducer, n, (n): State => ({
    draft: D.emptyDraft(n),
    flip: 0,
  }));
  return { draft: s.draft, flip: s.flip, dispatch };
}

/** Keyboard shortcuts for a builder: 1..N+1 place, Backspace clears, Enter submits when full. */
export function builderKeys(o: {
  colors: number;
  dispatch: Dispatch<DraftAction>;
  full: boolean;
  onEnter: () => void;
}) {
  return (e: KeyboardEvent<HTMLElement>) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key)) {
      const color = +e.key;
      if (color <= o.colors) {
        e.preventDefault();
        o.dispatch({ type: "put", color });
      }
    } else if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      o.dispatch({ type: "clearSlot" });
    } else if (e.key === "Enter" && o.full) {
      if ((e.target as HTMLElement).closest("[data-actions]")) return; // let buttons behave normally
      e.preventDefault();
      o.onEnter();
    }
  };
}
