/** Pure draft-editing logic (no React). A draft is N slots (null = empty) plus the selected slot. */
export type Draft = { slots: (number | null)[]; sel: number };

export const emptyDraft = (n: number): Draft => ({
  slots: Array(n).fill(null),
  sel: 0,
});
export const clear = emptyDraft;
export const isFull = (d: Draft) => d.slots.every((c) => c != null);
export const isEmpty = (d: Draft) => d.slots.every((c) => c == null);

/** Fill the selected slot, then move to the next empty slot (wrapping). Stays put when none are empty. */
export function put(d: Draft, color: number): Draft {
  const slots = [...d.slots];
  slots[d.sel] = color;
  const n = slots.length;
  let sel = d.sel;
  for (let k = 1; k < n; k++) {
    const j = (d.sel + k) % n;
    if (slots[j] == null) {
      sel = j;
      break;
    }
  }
  return { slots, sel };
}

export const select = (d: Draft, i: number): Draft => ({ ...d, sel: i });

/** Tap an unselected slot to select it; tap the selected, filled slot to clear it. */
export function tapSlot(d: Draft, i: number): Draft {
  if (i === d.sel && d.slots[i] != null) {
    const slots = [...d.slots];
    slots[i] = null;
    return { slots, sel: i };
  }
  return select(d, i);
}

/** Set a slot directly (drag & drop), without moving the selection. */
export function setSlot(d: Draft, i: number, color: number): Draft {
  const slots = [...d.slots];
  slots[i] = color;
  return { ...d, slots };
}

export function clearSlot(d: Draft): Draft {
  const slots = [...d.slots];
  slots[d.sel] = null;
  return { ...d, slots };
}

export const randomize = (
  n: number,
  rng: () => number = Math.random,
): Draft => ({
  slots: Array.from({ length: n }, () => 1 + Math.floor(rng() * (n + 1))),
  sel: 0,
});

export const load = (guess: number[]): Draft => ({ slots: [...guess], sel: 0 });
