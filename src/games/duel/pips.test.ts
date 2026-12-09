import { expect, test } from "bun:test";
import { pipKinds, pipLabel } from "./pips";

test("pips are ordered exact, misplaced, unused and always total long", () => {
  expect(pipKinds(2, 1, 4)).toEqual(["exact", "exact", "misplaced", "unused"]);
  expect(pipKinds(0, 0, 5)).toEqual(Array(5).fill("unused"));
  expect(pipKinds(4, 0, 4)).toEqual(Array(4).fill("exact"));
  expect(pipKinds(1, 4, 5)).toHaveLength(5);
  expect(pipLabel(2, 1)).toBe("2 exact, 1 misplaced");
});
