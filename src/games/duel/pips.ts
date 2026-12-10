export type Pip = "exact" | "misplaced" | "unused";

/** Always `total` pips: exact first, then misplaced, then unused. */
export const pipKinds = (
  exact: number,
  misplaced: number,
  total: number,
): Pip[] =>
  Array.from({ length: total }, (_, i) =>
    i < exact ? "exact" : i < exact + misplaced ? "misplaced" : "unused",
  );

/**
 * Dice-style layout: 4 slots = a 2x2 block, 5 slots = the "five" face (corners + center of a 3x3).
 * `cells` are indices into the side x side grid, row by row; pip `i` (exact first, then
 * misplaced, then unused) goes in `cells[i]`.
 */
export const diceLayout = (total: number): { side: 2 | 3; cells: number[] } =>
  total === 5
    ? { side: 3, cells: [0, 2, 4, 6, 8] }
    : { side: 2, cells: [0, 1, 2, 3] };

export const pipLabel = (exact: number, misplaced: number) =>
  `${exact} exact, ${misplaced} misplaced`;
