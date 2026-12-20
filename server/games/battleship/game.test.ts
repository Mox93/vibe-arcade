import { expect, test } from "bun:test";
import {
  FLEET,
  SIZE,
  confirmPlacement,
  fireShot,
  join,
  newRoom,
  placeShip,
  randomFleet,
  randomizeFleet,
  removeShip,
  requestRematch,
  shipCells,
  view,
  type Room,
} from "./game";

// Fixed layout used by most tests: ship k sits horizontally on row k (carrier 0-4, battleship 10-13,
// cruiser 20-22, submarine 30-32, destroyer 40-41). Every cell >= 50 is open water.
const placeAll = (r: Room, idx: number) =>
  FLEET.forEach((f, k) => placeShip(r, idx, f.id, k * 10, "h"));
const placing = () => {
  const r = newRoom("T");
  const a = join(r, "A");
  const b = join(r, "B");
  return { r, a, b };
};
function battle(first: 0 | 1 = 0) {
  const t = placing();
  placeAll(t.r, 0);
  placeAll(t.r, 1);
  confirmPlacement(t.r, 0);
  confirmPlacement(t.r, 1);
  t.r.turn = first;
  return t;
}
const cells = (r: Room, idx: number) =>
  r.players[idx].ships.flatMap((s) => s.cells);
/** Run `fn`, expect it to throw, and check the room did not change. */
function rejects(r: Room, fn: () => void, msg?: string) {
  const before = JSON.stringify(r);
  expect(fn).toThrow(msg);
  expect(JSON.stringify(r)).toBe(before);
}

// ---- placement ----

test("valid horizontal and vertical placement", () => {
  const { r } = placing();
  placeShip(r, 0, "carrier", 0, "h");
  placeShip(r, 0, "battleship", 5, "v");
  expect(r.players[0].ships.find((s) => s.id === "carrier")!.cells).toEqual([
    0, 1, 2, 3, 4,
  ]);
  expect(r.players[0].ships.find((s) => s.id === "battleship")!.cells).toEqual([
    5, 15, 25, 35,
  ]);
});

test("placement outside the board or with bad input is rejected", () => {
  const { r } = placing();
  rejects(r, () => placeShip(r, 0, "carrier", 6, "h"), "fit"); // runs off the right edge
  rejects(r, () => placeShip(r, 0, "carrier", 60, "v"), "fit"); // runs off the bottom
  rejects(r, () => placeShip(r, 0, "carrier", 100, "h"), "coordinate");
  rejects(r, () => placeShip(r, 0, "carrier", -1, "h"), "coordinate");
  rejects(r, () => placeShip(r, 0, "carrier", 1.5, "h"), "coordinate");
  rejects(r, () => placeShip(r, 0, "carrier", "3", "h"), "coordinate");
  rejects(r, () => placeShip(r, 0, "carrier", 0, "x"), "orientation");
  rejects(r, () => placeShip(r, 0, "raft", 0, "h"), "Unknown ship");
});

test("ships cannot overlap but may touch, including diagonally", () => {
  const { r } = placing();
  placeShip(r, 0, "carrier", 0, "h");
  rejects(r, () => placeShip(r, 0, "battleship", 2, "v"), "overlap");
  placeShip(r, 0, "battleship", 10, "h"); // touches the carrier along its whole length
  placeShip(r, 0, "cruiser", 25, "h"); // touches the battleship's end only diagonally
  expect(r.players[0].ships).toHaveLength(3);
});

test("placing a ship twice keeps one copy (it moves); a bad move changes nothing", () => {
  const { r } = placing();
  placeShip(r, 0, "carrier", 0, "h");
  placeShip(r, 0, "carrier", 50, "v");
  const carriers = r.players[0].ships.filter((s) => s.id === "carrier");
  expect(carriers).toHaveLength(1);
  expect(carriers[0].cells).toEqual([50, 60, 70, 80, 90]);
  placeShip(r, 0, "battleship", 10, "h");
  rejects(r, () => placeShip(r, 0, "carrier", 11, "h"), "overlap"); // would land on the battleship
  expect(r.players[0].ships.find((s) => s.id === "carrier")!.cells).toEqual([
    50, 60, 70, 80, 90,
  ]);
});

test("removeShip frees the ship and rejects unplaced ones", () => {
  const { r } = placing();
  placeShip(r, 0, "cruiser", 0, "h");
  removeShip(r, 0, "cruiser");
  expect(r.players[0].ships).toHaveLength(0);
  rejects(r, () => removeShip(r, 0, "cruiser"), "not placed");
});

test("incomplete fleets cannot be confirmed", () => {
  const { r } = placing();
  placeShip(r, 0, "carrier", 0, "h");
  rejects(r, () => confirmPlacement(r, 0), "all five");
  expect(r.players[0].ready).toBe(false);
});

const isValidFleet = (ships: ReturnType<typeof randomFleet>) => {
  expect(ships.map((s) => s.id).sort()).toEqual(FLEET.map((f) => f.id).sort());
  const all = ships.flatMap((s) => s.cells);
  expect(new Set(all).size).toBe(17);
  for (const s of ships) {
    expect(s.length).toBe(FLEET.find((f) => f.id === s.id)!.length);
    const o = s.cells[1] - s.cells[0] === 1 ? "h" : "v";
    expect(shipCells(s.cells[0], s.length, o)).toEqual(s.cells); // consecutive and on the board
  }
};

test("randomized fleets are always valid, and differ between calls", () => {
  const { r } = placing();
  const seen = new Set<string>();
  for (let i = 0; i < 100; i++) {
    randomizeFleet(r, 0);
    isValidFleet(r.players[0].ships);
    if (i < 5) seen.add(JSON.stringify(r.players[0].ships));
  }
  expect(seen.size).toBeGreaterThan(1);
  isValidFleet(randomFleet());
}, 10_000);

test("randomize replaces a partly placed fleet and can be confirmed", () => {
  const { r } = placing();
  placeShip(r, 0, "carrier", 0, "h");
  randomizeFleet(r, 0);
  confirmPlacement(r, 0);
  expect(r.players[0].ready).toBe(true);
});

test("placement is locked after confirmation and outside the placement phase", () => {
  const { r } = placing();
  randomizeFleet(r, 0);
  confirmPlacement(r, 0);
  rejects(r, () => placeShip(r, 0, "carrier", 0, "h"), "locked");
  rejects(r, () => removeShip(r, 0, "carrier"), "locked");
  rejects(r, () => randomizeFleet(r, 0), "locked");
  const solo = newRoom("S");
  join(solo, "A");
  rejects(solo, () => placeShip(solo, 0, "carrier", 0, "h"), "placement");
});

// ---- gameplay ----

test("hit, miss, and turn alternation", () => {
  const { r } = battle(0);
  expect(fireShot(r, 0, 0)).toEqual({ cell: 0, result: "hit" });
  expect(r.turn).toBe(1);
  expect(fireShot(r, 1, 99)).toEqual({ cell: 99, result: "miss" });
  expect(r.turn).toBe(0);
  expect(r.turnNumber).toBe(2);
  expect(r.players[1].ships[0].hits).toEqual([0]);
});

test("rejected shots: repeat, out of bounds, out of turn, before battle", () => {
  const { r } = battle(0);
  rejects(r, () => fireShot(r, 1, 0), "Not your turn");
  for (const bad of [100, -1, 1.5, "5", undefined, null])
    rejects(r, () => fireShot(r, 0, bad), "coordinate");
  fireShot(r, 0, 0);
  fireShot(r, 1, 99);
  rejects(r, () => fireShot(r, 0, 0), "Already");
  expect(r.turn).toBe(0);
  const { r: early } = placing();
  rejects(early, () => fireShot(early, 0, 0), "not in progress");
});

test("a double-submitted shot only counts once", () => {
  const { r } = battle(0);
  fireShot(r, 0, 0);
  rejects(r, () => fireShot(r, 0, 1), "Not your turn");
  expect(r.turnNumber).toBe(1);
});

test("sinking a ship is reported, and sunk ships become public", () => {
  const { r } = battle(0);
  fireShot(r, 0, 40);
  fireShot(r, 1, 99);
  expect(view(r, 0).players[1].ships).toEqual([]); // damaged but afloat: still hidden
  const shot = fireShot(r, 0, 41);
  expect(shot).toEqual({ cell: 41, result: "hit", sunk: "destroyer" });
  expect(r.last).toEqual({ ...shot, by: 0 });
  const v = view(r, 0).players[1];
  expect(v.sunk).toEqual(["destroyer"]);
  expect(v.ships.map((s) => s.id)).toEqual(["destroyer"]);
});

test("sinking the whole fleet wins and ends the game", () => {
  const { r } = battle(0);
  const targets = cells(r, 1);
  targets.forEach((c, k) => {
    fireShot(r, 0, c);
    if (r.phase === "battle") fireShot(r, 1, 50 + k); // player 1 only ever misses
  });
  expect(r.phase).toBe("finished");
  expect(r.winner).toBe(0);
  rejects(r, () => fireShot(r, 1, 60), "not in progress");
  rejects(r, () => fireShot(r, 0, 99), "not in progress");
});

// ---- multiplayer & visibility ----

test("battle starts only after both players confirm", () => {
  const { r } = placing();
  placeAll(r, 0);
  placeAll(r, 1);
  confirmPlacement(r, 0);
  expect(r.phase).toBe("placement");
  confirmPlacement(r, 1);
  expect(r.phase).toBe("battle");
  expect([0, 1]).toContain(r.turn);
});

test("players see their own ships but never the opponent's during a match", () => {
  const { r } = placing();
  placeAll(r, 0);
  placeAll(r, 1);
  expect(view(r, 0).players[0].ships).toHaveLength(5);
  expect(view(r, 0).players[1].ships).toEqual([]);
  confirmPlacement(r, 0);
  confirmPlacement(r, 1);
  r.turn = 0;
  fireShot(r, 0, 0); // a hit on an unsunk ship reveals only the shot, not the ship
  const v = view(r, 0);
  expect(v.players[1].ships).toEqual([]);
  expect(v.players[0].shotsFired).toEqual([{ cell: 0, result: "hit" }]);
  expect(view(r, 1).players[1].ships).toHaveLength(5);
  expect(view(r, 1).players[0].ships).toEqual([]);
});

test("the full board is revealed only after the game finishes", () => {
  const { r } = battle(0);
  cells(r, 1).forEach((c, k) => {
    fireShot(r, 0, c);
    if (r.phase === "battle") fireShot(r, 1, 50 + k);
  });
  expect(view(r, 0).players[1].ships).toHaveLength(5);
  expect(view(r, 1).players[0].ships).toHaveLength(5);
});

test("reconnecting restores the same seat and view", () => {
  const { r, a } = battle(0);
  fireShot(r, 0, 0);
  const before = JSON.stringify(view(r, 0).players[0].ships);
  a.connected = false;
  expect(join(r, "", a.token).id).toBe(a.id);
  expect(a.connected).toBe(true);
  expect(JSON.stringify(view(r, 0).players[0].ships)).toBe(before);
  expect(view(r, 0).players[1].shotsFired).toHaveLength(0);
  expect(view(r, 0).players[0].shotsFired).toHaveLength(1);
});

test("join: capacity and nickname", () => {
  const { r } = placing();
  expect(() => join(r, "C")).toThrow("Room full");
  expect(() => join(newRoom("U"), "   ")).toThrow("Nickname required");
});

test("rematch needs both players, then returns to a clean placement phase", () => {
  const { r } = battle(0);
  rejects(r, () => requestRematch(r, 0), "not over");
  cells(r, 1).forEach((c, k) => {
    fireShot(r, 0, c);
    if (r.phase === "battle") fireShot(r, 1, 50 + k);
  });
  requestRematch(r, 0);
  expect(r.phase).toBe("finished");
  requestRematch(r, 1);
  expect(r.phase).toBe("placement");
  expect(r.winner).toBeUndefined();
  expect(
    r.players.every(
      (p) => !p.ready && p.ships.length === 0 && p.shotsFired.length === 0,
    ),
  ).toBe(true);
});

test("board constants", () => {
  expect(SIZE).toBe(10);
  expect(FLEET.reduce((n, f) => n + f.length, 0)).toBe(17);
});
