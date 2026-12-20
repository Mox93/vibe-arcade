import { expect, test } from "bun:test";
import {
  blocked,
  getLegalMoves,
  hasPathToGoal,
  isValidWallPlacement,
  join,
  makeWall,
  movePawn,
  newRoom,
  placeWall,
  requestRematch,
  view,
  wallError,
  type Position,
  type Room,
  type WallOrientation,
} from "./game";

const mk = (): Room => {
  const r = newRoom("T");
  join(r, "A");
  join(r, "B");
  r.turn = 0;
  return r;
};
const key = (p: Position) => `${p.x},${p.y}`;
const moves = (r: Room, i: number) => getLegalMoves(r, i).map(key).sort();
const W = (o: WallOrientation, x: number, y: number) => ({
  orientation: o,
  x,
  y,
});
const put = (r: Room, o: WallOrientation, x: number, y: number) =>
  r.walls.push(makeWall(o, x, y));
const at = (r: Room, a: Position, b: Position) => {
  r.players[0].position = a;
  r.players[1].position = b;
};
/** Run `fn`, expect it to throw, and check the room did not change. */
function rejects(r: Room, fn: () => void, msg?: string) {
  const before = JSON.stringify(r);
  expect(fn).toThrow(msg);
  expect(JSON.stringify(r)).toBe(before);
}

// ---- board and geometry ----

test("starting positions and wall inventories", () => {
  const r = mk();
  expect(r.players[0].position).toEqual({ x: 4, y: 0 });
  expect(r.players[1].position).toEqual({ x: 4, y: 8 });
  expect(r.players.map((p) => p.wallsRemaining)).toEqual([10, 10]);
  expect(r.phase).toBe("playing");
});

test("horizontal walls block the two edges they cover", () => {
  const w = [makeWall("horizontal", 4, 3)];
  expect(blocked(w, { x: 4, y: 3 }, { x: 4, y: 4 })).toBe(true);
  expect(blocked(w, { x: 5, y: 4 }, { x: 5, y: 3 })).toBe(true);
  expect(blocked(w, { x: 3, y: 3 }, { x: 3, y: 4 })).toBe(false);
  expect(blocked(w, { x: 6, y: 3 }, { x: 6, y: 4 })).toBe(false);
  expect(blocked(w, { x: 4, y: 3 }, { x: 5, y: 3 })).toBe(false);
  expect(blocked(w, { x: 4, y: 2 }, { x: 4, y: 3 })).toBe(false);
});

test("vertical walls block the two edges they cover", () => {
  const w = [makeWall("vertical", 4, 3)];
  expect(blocked(w, { x: 4, y: 3 }, { x: 5, y: 3 })).toBe(true);
  expect(blocked(w, { x: 5, y: 4 }, { x: 4, y: 4 })).toBe(true);
  expect(blocked(w, { x: 4, y: 2 }, { x: 5, y: 2 })).toBe(false);
  expect(blocked(w, { x: 4, y: 5 }, { x: 5, y: 5 })).toBe(false);
  expect(blocked(w, { x: 3, y: 3 }, { x: 4, y: 3 })).toBe(false);
  expect(blocked(w, { x: 4, y: 3 }, { x: 4, y: 4 })).toBe(false);
});

test("walls must fit on the board and have a valid shape", () => {
  const r = mk();
  for (const [x, y] of [
    [8, 0],
    [0, 8],
    [-1, 0],
    [0, -1],
    [1.5, 1],
  ]) {
    rejects(r, () => placeWall(r, 0, W("horizontal", x, y)), "fit");
    rejects(r, () => placeWall(r, 0, W("vertical", x, y)), "fit");
  }
  rejects(
    r,
    () => placeWall(r, 0, { x: "1", y: 1, orientation: "horizontal" }),
    "fit",
  );
  rejects(
    r,
    () => placeWall(r, 0, W("diagonal" as WallOrientation, 1, 1)),
    "orientation",
  );
  rejects(r, () => placeWall(r, 0, null), "orientation");
  placeWall(r, 0, W("horizontal", 7, 7)); // the far corner is fine
});

test("walls cannot overlap, but can touch end to end", () => {
  const r = mk();
  placeWall(r, 0, W("horizontal", 3, 3));
  rejects(r, () => placeWall(r, 1, W("horizontal", 3, 3)), "overlap");
  rejects(r, () => placeWall(r, 1, W("horizontal", 4, 3)), "overlap");
  rejects(r, () => placeWall(r, 1, W("horizontal", 2, 3)), "overlap");
  placeWall(r, 1, W("horizontal", 5, 3)); // touches end to end
  placeWall(r, 0, W("vertical", 0, 0));
  rejects(r, () => placeWall(r, 1, W("vertical", 0, 1)), "overlap");
  placeWall(r, 1, W("vertical", 0, 2));
  expect(r.walls).toHaveLength(4);
});

test("walls cannot cross, but T-junctions are fine", () => {
  const r = mk();
  placeWall(r, 0, W("horizontal", 3, 3));
  rejects(r, () => placeWall(r, 1, W("vertical", 3, 3)), "cross");
  placeWall(r, 1, W("vertical", 3, 2)); // ends at the middle of the horizontal wall
  expect(r.walls).toHaveLength(2);
});

// ---- pawn movement ----

test("normal moves, including along the board edge", () => {
  const r = mk();
  expect(moves(r, 0)).toEqual(["3,0", "4,1", "5,0"]);
  expect(moves(r, 1)).toEqual(["3,8", "4,7", "5,8"]);
  at(r, { x: 0, y: 0 }, { x: 8, y: 8 });
  expect(moves(r, 0)).toEqual(["0,1", "1,0"]);
});

test("walls block movement", () => {
  const r = mk();
  put(r, "horizontal", 4, 0);
  expect(moves(r, 0)).toEqual(["3,0", "5,0"]);
  r.walls = [];
  put(r, "vertical", 4, 0);
  expect(moves(r, 0)).toEqual(["3,0", "4,1"]);
  rejects(r, () => movePawn(r, 0, { x: 5, y: 0 }), "Illegal");
});

test("invalid or illegal destinations are rejected", () => {
  const r = mk();
  for (const d of [
    { x: 4, y: -1 },
    { x: 9, y: 0 },
    { x: 4.5, y: 1 },
    { x: "4", y: 1 },
    null,
    undefined,
  ])
    rejects(r, () => movePawn(r, 0, d), "Invalid destination");
  rejects(r, () => movePawn(r, 0, { x: 4, y: 0 }), "Illegal"); // stay put
  rejects(r, () => movePawn(r, 0, { x: 4, y: 2 }), "Illegal"); // two steps
  rejects(r, () => movePawn(r, 0, { x: 5, y: 1 }), "Illegal"); // diagonal, no opponent adjacent
});

test("cannot move onto the opponent; jumps straight over instead", () => {
  const r = mk();
  at(r, { x: 4, y: 4 }, { x: 4, y: 5 });
  expect(moves(r, 0)).toEqual(["3,4", "4,3", "4,6", "5,4"]);
  rejects(r, () => movePawn(r, 0, { x: 4, y: 5 }), "Illegal");
  movePawn(r, 0, { x: 4, y: 6 });
  expect(r.players[0].position).toEqual({ x: 4, y: 6 });
});

test("a wall behind the opponent allows diagonals instead of the jump", () => {
  const r = mk();
  at(r, { x: 4, y: 4 }, { x: 4, y: 5 });
  put(r, "horizontal", 4, 5);
  expect(moves(r, 0)).toEqual(["3,4", "3,5", "4,3", "5,4", "5,5"]);
  rejects(r, () => movePawn(r, 0, { x: 4, y: 6 }), "Illegal");
});

test("the board edge behind the opponent allows diagonals", () => {
  const r = mk();
  at(r, { x: 4, y: 7 }, { x: 4, y: 8 });
  expect(moves(r, 0)).toEqual(["3,7", "3,8", "4,6", "5,7", "5,8"]);
});

test("walls can block a diagonal too", () => {
  const r = mk();
  at(r, { x: 4, y: 4 }, { x: 4, y: 5 });
  put(r, "horizontal", 4, 5);
  put(r, "vertical", 3, 5); // between (3,5) and (4,5)
  expect(moves(r, 0)).toEqual(["3,4", "4,3", "5,4", "5,5"]);
});

test("a wall between the pawns means they are not adjacent", () => {
  const r = mk();
  at(r, { x: 4, y: 4 }, { x: 4, y: 5 });
  put(r, "horizontal", 4, 4);
  expect(moves(r, 0)).toEqual(["3,4", "4,3", "5,4"]);
});

// ---- wall placement ----

test("placing a wall uses one from the inventory and passes the turn", () => {
  const r = mk();
  const w = placeWall(r, 0, W("horizontal", 4, 4));
  expect(w).toEqual({ id: "h44", x: 4, y: 4, orientation: "horizontal" });
  expect(r.walls).toEqual([w]);
  expect(r.players[0].wallsRemaining).toBe(9);
  expect(r.players[1].wallsRemaining).toBe(10);
  expect(r.turn).toBe(1);
  expect(r.turnNumber).toBe(1);
});

test("no walls left means no placement", () => {
  const r = mk();
  r.players[0].wallsRemaining = 0;
  rejects(r, () => placeWall(r, 0, W("horizontal", 4, 4)), "No walls");
  expect(isValidWallPlacement(r, 0, makeWall("horizontal", 4, 4))).toBe(false);
  expect(isValidWallPlacement(r, 1, makeWall("horizontal", 4, 4))).toBe(true);
});

test("a wall that seals a pawn in is rejected, for either player", () => {
  const r = mk();
  at(r, { x: 0, y: 0 }, { x: 8, y: 8 });
  put(r, "horizontal", 0, 0); // under (0,0) and (1,0)
  expect(hasPathToGoal(r, 0)).toBe(true);
  expect(wallError(r, 1, makeWall("vertical", 1, 0))).toContain("block"); // would box in cells (0,0),(1,0)
  r.turn = 1;
  rejects(r, () => placeWall(r, 1, W("vertical", 1, 0)), "block");
  expect(wallError(r, 1, makeWall("vertical", 1, 1))).toBeNull(); // the way out via (1,0)->(2,0) stays open

  // sealing the second player works the same way
  const s = mk();
  at(s, { x: 8, y: 0 }, { x: 8, y: 8 });
  put(s, "horizontal", 7, 7); // above (7,8) and (8,8)
  expect(wallError(s, 0, makeWall("vertical", 6, 7))).toContain("block"); // boxes in (7,8),(8,8)
});

test("a legal wall keeps both players' paths", () => {
  const r = mk();
  placeWall(r, 0, W("horizontal", 3, 0));
  placeWall(r, 1, W("horizontal", 3, 7));
  expect(hasPathToGoal(r, 0)).toBe(true);
  expect(hasPathToGoal(r, 1)).toBe(true);
});

test("pawns do not count as blockers for path validation", () => {
  const r = mk();
  at(r, { x: 0, y: 4 }, { x: 0, y: 5 });
  expect(hasPathToGoal(r, 0)).toBe(true);
});

test("a long wall corridor is fine while one gap remains", () => {
  const r = mk();
  [0, 2, 4, 6].forEach((x) => put(r, "horizontal", x, 3)); // columns 0..7 closed, column 8 open
  expect(hasPathToGoal(r, 0)).toBe(true);
  expect(hasPathToGoal(r, 1)).toBe(true);
  expect(wallError(r, 0, makeWall("vertical", 7, 3))).toBeNull(); // T-junction at the gap, still passable
  expect(wallError(r, 0, makeWall("horizontal", 7, 3))).toContain("overlap"); // the gap can't be closed directly
});

// ---- lifecycle ----

test("join: capacity, nickname, and seat reclaim by token", () => {
  const r = newRoom("T");
  const a = join(r, "A");
  expect(r.phase).toBe("lobby");
  const b = join(r, "  B  ");
  expect(b.nickname).toBe("B");
  expect(r.phase).toBe("playing");
  expect([0, 1]).toContain(r.turn);
  expect(() => join(r, "C")).toThrow("Room full");
  a.connected = false;
  expect(join(r, "", a.token).id).toBe(a.id);
  expect(a.connected).toBe(true);
  expect(() => join(newRoom("U"), "   ")).toThrow("Nickname required");
});

test("turns alternate and out-of-turn actions are rejected", () => {
  const r = mk();
  rejects(r, () => movePawn(r, 1, { x: 4, y: 7 }), "Not your turn");
  rejects(r, () => placeWall(r, 1, W("horizontal", 0, 0)), "Not your turn");
  movePawn(r, 0, { x: 4, y: 1 });
  expect(r.turn).toBe(1);
  placeWall(r, 1, W("horizontal", 0, 0));
  expect(r.turn).toBe(0);
  movePawn(r, 0, { x: 4, y: 2 });
  expect(r.turnNumber).toBe(3);
});

test("actions are rejected before the game starts and while someone is offline", () => {
  const lobby = newRoom("L");
  join(lobby, "A");
  expect(() => movePawn(lobby, 0, { x: 4, y: 1 })).toThrow("not in progress");
  const r = mk();
  r.players[1].connected = false;
  rejects(r, () => movePawn(r, 0, { x: 4, y: 1 }), "reconnect");
  r.players[1].connected = true;
  movePawn(r, 0, { x: 4, y: 1 });
});

test("reaching the goal row wins immediately and ends the game", () => {
  const r = mk();
  at(r, { x: 4, y: 7 }, { x: 0, y: 3 });
  movePawn(r, 0, { x: 4, y: 8 });
  expect(r.phase).toBe("finished");
  expect(r.winner).toBe(0);
  rejects(r, () => movePawn(r, 1, { x: 0, y: 2 }), "not in progress");
  rejects(r, () => placeWall(r, 1, W("horizontal", 0, 0)), "not in progress");

  const s = mk();
  at(s, { x: 0, y: 3 }, { x: 4, y: 1 });
  s.turn = 1;
  movePawn(s, 1, { x: 4, y: 0 });
  expect(s.winner).toBe(1);
});

test("a jump onto the goal row also wins", () => {
  const r = mk();
  at(r, { x: 4, y: 6 }, { x: 4, y: 7 });
  movePawn(r, 0, { x: 4, y: 8 });
  expect(r.winner).toBe(0);
});

test("rematch needs both players, then resets everything", () => {
  const r = mk();
  rejects(r, () => requestRematch(r, 0), "not over");
  placeWall(r, 0, W("horizontal", 0, 0));
  at(r, { x: 4, y: 7 }, { x: 0, y: 3 });
  r.turn = 0;
  movePawn(r, 0, { x: 4, y: 8 });
  requestRematch(r, 0);
  expect(r.phase).toBe("finished");
  requestRematch(r, 0); // asking twice doesn't start it
  expect(r.phase).toBe("finished");
  requestRematch(r, 1);
  expect(r.phase).toBe("playing");
  expect(r.walls).toEqual([]);
  expect(r.winner).toBeUndefined();
  expect(r.turnNumber).toBe(0);
  expect(r.players.map((p) => p.position)).toEqual([
    { x: 4, y: 0 },
    { x: 4, y: 8 },
  ]);
  expect(r.players.map((p) => p.wallsRemaining)).toEqual([10, 10]);
  expect(r.players.every((p) => !p.rematch)).toBe(true);
  expect(r.players.map((p) => p.nickname)).toEqual(["A", "B"]);
});

// ---- views ----

test("both players see the same public board; reconnecting restores it", () => {
  const r = mk();
  const a = r.players[0];
  placeWall(r, 0, W("vertical", 2, 2));
  const v0 = view(r, 0),
    v1 = view(r, 1);
  expect(v0.you).toBe(0);
  expect(v1.you).toBe(1);
  expect({ ...v0, you: 0 }).toEqual({ ...v1, you: 0 });
  expect(v0.walls).toHaveLength(1);
  a.connected = false;
  expect(join(r, "", a.token).id).toBe(a.id);
  expect(view(r, 0)).toEqual(v0);
  expect(JSON.stringify(v0)).not.toContain(a.token);
});
