export type Pip = "exact" | "misplaced" | "unused";

/** Always `total` pips: exact first, then misplaced, then unused. */
export const pipKinds = (exact: number, misplaced: number, total: number): Pip[] =>
  Array.from({ length: total }, (_, i) => (i < exact ? "exact" : i < exact + misplaced ? "misplaced" : "unused"));

export const pipLabel = (exact: number, misplaced: number) => `${exact} exact, ${misplaced} misplaced`;
