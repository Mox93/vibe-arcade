import { expect, test } from "bun:test";
import {
  clear,
  clearSlot,
  emptyDraft,
  isFull,
  load,
  put,
  randomize,
  select,
  setSlot,
  tapSlot,
} from "./draft";

test("put fills the selected slot and advances to the next empty one", () => {
  let d = emptyDraft(4);
  d = put(d, 3);
  expect(d).toEqual({ slots: [3, null, null, null], sel: 1 });
  d = put(select(d, 3), 2); // wraps around to slot 1
  expect(d.sel).toBe(1);
});

test("put skips filled slots and stays when full", () => {
  let d = load([1, 2, 3, 4]);
  d = { ...d, slots: [null, 2, null, 4], sel: 0 };
  d = put(d, 5);
  expect(d.sel).toBe(2);
  d = put(d, 5);
  expect(d.slots).toEqual([5, 2, 5, 4]);
  expect(d.sel).toBe(2);
});

test("tapSlot selects, then clears the selected filled slot", () => {
  let d = load([1, 2, 3, 4]);
  d = tapSlot(d, 2);
  expect(d.sel).toBe(2);
  expect(d.slots[2]).toBe(3);
  d = tapSlot(d, 2);
  expect(d.slots[2]).toBeNull();
  expect(d.sel).toBe(2);
  expect(tapSlot(d, 2).sel).toBe(2); // empty selected slot: just stays selected
});

test("clear, clearSlot, setSlot", () => {
  expect(clear(5)).toEqual({ slots: Array(5).fill(null), sel: 0 });
  const d = clearSlot({ slots: [1, 2, 3, 4], sel: 1 });
  expect(d.slots).toEqual([1, null, 3, 4]);
  expect(setSlot(d, 3, 6).slots[3]).toBe(6);
  expect(setSlot(d, 3, 6).sel).toBe(1);
});

test("randomize stays within 1..N+1 and fills every slot", () => {
  for (const n of [4, 5]) {
    for (let t = 0; t < 200; t++) {
      const d = randomize(n);
      expect(d.slots).toHaveLength(n);
      expect(
        d.slots.every((c) => Number.isInteger(c) && c! >= 1 && c! <= n + 1),
      ).toBe(true);
    }
  }
  expect(randomize(4, () => 0.999999).slots).toEqual([5, 5, 5, 5]);
  expect(randomize(4, () => 0).slots).toEqual([1, 1, 1, 1]);
});

test("load copies the guess and isFull works", () => {
  const g = [1, 2, 3, 4];
  const d = load(g);
  g[0] = 9;
  expect(d.slots[0]).toBe(1);
  expect(isFull(d)).toBe(true);
  expect(isFull(emptyDraft(4))).toBe(false);
});
