import { expect, test } from "bun:test";
import { diceLayout, pipKinds, pipLabel } from "./pips";

test("pips are ordered exact, misplaced, unused and always total long", () => {
  expect(pipKinds(2, 1, 4)).toEqual(["exact", "exact", "misplaced", "unused"]);
  expect(pipKinds(0, 0, 5)).toEqual(Array(5).fill("unused"));
  expect(pipKinds(4, 0, 4)).toEqual(Array(4).fill("exact"));
  expect(pipKinds(1, 4, 5)).toHaveLength(5);
  expect(pipLabel(2, 1)).toBe("2 exact, 1 misplaced");
});

test("dice layout: four = 2x2 block, five = corners + center of a 3x3", () => {
  expect(diceLayout(4)).toEqual({ side: 2, cells: [0, 1, 2, 3] });
  expect(diceLayout(5)).toEqual({ side: 3, cells: [0, 2, 4, 6, 8] });
  for (const n of [4, 5]) {
    const { side, cells } = diceLayout(n);
    expect(new Set(cells).size).toBe(n);
    expect(cells.every((c) => c < side * side)).toBe(true);
  }
});
