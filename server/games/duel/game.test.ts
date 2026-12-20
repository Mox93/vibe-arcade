import { expect, test } from "bun:test";
import {
  score,
  submitGuess,
  submitSecret,
  view,
  newRoom,
  join,
  type Room,
} from "./game";

const mk = (): Room => {
  const r: Room = {
    code: "R",
    slots: 4,
    status: "setup",
    turn: 0,
    first: 0,
    round: 1,
    players: [0, 1].map((i) => ({
      id: "i" + i,
      token: "t" + i,
      nickname: "p" + i,
      ready: false,
      connected: true,
      guesses: [],
    })),
  };
  submitSecret(r, 0, [1, 2, 3, 4]);
  submitSecret(r, 1, [5, 5, 1, 2]);
  r.first = r.turn = 0;
  return r;
};

test("score handles repeats", () => {
  expect(score([1, 1, 2, 3], [1, 2, 1, 1])).toEqual({ exact: 1, misplaced: 2 });
  expect(score([1, 2, 3, 4], [1, 2, 3, 4])).toEqual({ exact: 4, misplaced: 0 });
});

test("first solver wins if equalizer fails", () => {
  const r = mk();
  submitGuess(r, 0, [5, 5, 1, 2]);
  expect(r.turn).toBe(1);
  submitGuess(r, 1, [1, 1, 1, 1]);
  expect(r.result).toEqual({ type: "win", winner: 0 });
});

test("equalizer solve is a draw", () => {
  const r = mk();
  submitGuess(r, 0, [5, 5, 1, 2]);
  submitGuess(r, 1, [1, 2, 3, 4]);
  expect(r.result).toEqual({ type: "draw" });
});

test("second player solving first wins outright", () => {
  const r = mk();
  submitGuess(r, 0, [1, 1, 1, 1]);
  submitGuess(r, 1, [1, 2, 3, 4]);
  expect(r.result).toEqual({ type: "win", winner: 1 });
});

test("turn order and secrecy enforced", () => {
  const r = mk();
  expect(() => submitGuess(r, 1, [1, 1, 1, 1])).toThrow();
  expect(view(r, 1).players[0].secret).toBeUndefined();
});

test("rematch resets once both players agree", async () => {
  const { requestRematch } = await import("./game");
  const r = mk();
  submitGuess(r, 0, [5, 5, 1, 2]);
  submitGuess(r, 1, [1, 2, 3, 4]);
  requestRematch(r, 0);
  expect(r.status).toBe("finished");
  requestRematch(r, 1);
  expect(r.status).toBe("setup");
  expect(
    r.players.every((p) => !p.ready && p.guesses.length === 0 && !p.secret),
  ).toBe(true);
});

test("rematch uses the size the first requester picked", async () => {
  const { requestRematch } = await import("./game");
  const r = mk();
  submitGuess(r, 0, [5, 5, 1, 2]);
  submitGuess(r, 1, [1, 2, 3, 4]);
  requestRematch(r, 1, 5);
  requestRematch(r, 0, 4);
  expect(r.slots).toBe(5);
  expect(r.status).toBe("setup");
});

test("join: capacity, nickname, and seat reclaim by token", () => {
  const r = newRoom("T");
  const a = join(r, "A");
  expect(r.status).toBe("lobby");
  const b = join(r, "B");
  expect(r.status).toBe("setup");
  expect(() => join(r, "C")).toThrow("Room full");
  a.connected = false;
  expect(join(r, "", a.token).id).toBe(a.id);
  expect(a.connected).toBe(true);
  expect(b.id).not.toBe(a.id);
  expect(() => join(newRoom("U"), "   ")).toThrow("Nickname required");
});
