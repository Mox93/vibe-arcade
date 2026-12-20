import { test, expect } from "bun:test";
import {
  newRoom,
  join,
  submitBoard,
  setReady,
  pick,
  rematch,
  viewFor,
  GameError,
} from "./game";

const seq = Array.from({ length: 25 }, (_, i) => i + 1);
const rev = [...seq].reverse();
function ready() {
  const r = newRoom("TEST");
  const a = join(r, "A");
  const b = join(r, "B");
  submitBoard(r, a.id, seq);
  submitBoard(r, b.id, rev);
  setReady(r, a.id);
  setReady(r, b.id);
  return { r, a, b };
}

test("validates boards and room capacity", () => {
  const r = newRoom("T");
  const a = join(r, "A");
  join(r, "B");
  expect(() => join(r, "C")).toThrow("Room full");
  expect(() => submitBoard(r, a.id, [1, 1, ...seq.slice(2)])).toThrow(
    GameError,
  );
});

test("turn order, repeat picks, hidden boards", () => {
  const { r, a, b } = ready();
  const first = r.turnPlayerId!,
    second = first === a.id ? b.id : a.id;
  expect(() => pick(r, second, 1)).toThrow("Not your turn");
  pick(r, first, 1);
  expect(() => pick(r, second, 1)).toThrow("Already called");
  expect(viewFor(r, a.id).players.find((p) => p.id === b.id)!.board).toBeNull();
});

test("first to 5 lines wins, reveal + rematch", () => {
  const { r, a, b } = ready();
  // calling 1..25 in order completes lines for A (rows) far before B's reverse-ordered board
  let n = 1;
  while (r.phase === "playing") pick(r, r.turnPlayerId!, n++);
  expect(r.phase).toBe("finished");
  expect(r.winnerId).not.toBeNull();
  expect(viewFor(r, a.id).players.every((p) => p.board)).toBe(true);
  rematch(r, a.id);
  expect(r.phase).toBe("finished"); // waits for the opponent
  rematch(r, b.id);
  expect(r.phase).toBe("setup");
  expect(r.players[0].board).toBeNull();
});

test("reconnect via token and pause on disconnect", () => {
  const { r, a } = ready();
  a.connected = false;
  expect(() => pick(r, r.turnPlayerId!, 3)).toThrow("reconnect");
  expect(join(r, "", a.token).id).toBe(a.id);
});
