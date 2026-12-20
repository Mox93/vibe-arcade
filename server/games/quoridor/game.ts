import { GameError } from "../../core";

export const N = 9; // board is N x N cells
export const WALL_N = N - 1; // wall anchors live on an 8 x 8 grid of corners
export const WALLS_PER_PLAYER = 10;

export type Position = { x: number; y: number };
export type WallOrientation = "horizontal" | "vertical";
/**
 * A wall anchored at corner (x, y), 0..7. A horizontal wall sits between rows y and y+1 and spans
 * columns x and x+1. A vertical wall sits between columns x and x+1 and spans rows y and y+1.
 */
export type Wall = {
  id: string;
  x: number;
  y: number;
  orientation: WallOrientation;
};
export type Player = {
  id: string;
  token: string;
  nickname: string;
  connected: boolean;
  position: Position;
  wallsRemaining: number;
  rematch?: boolean;
};
export type Room = {
  code: string;
  phase: "lobby" | "playing" | "finished";
  players: Player[];
  turn: 0 | 1;
  turnNumber: number;
  walls: Wall[];
  winner?: 0 | 1;
};
/** The slice of state that geometry, movement and pathfinding need (a Room or a client view). */
export type Board = {
  walls: Wall[];
  players: { position: Position; wallsRemaining: number }[];
};

/** Player 1 (index 0) starts on row 0 and walks to row 8; player 2 does the opposite. */
export const startPosition = (idx: number): Position => ({
  x: 4,
  y: idx === 0 ? 0 : N - 1,
});
export const goalRow = (idx: number) => (idx === 0 ? N - 1 : 0);

export const newRoom = (code: string): Room => ({
  code,
  phase: "lobby",
  players: [],
  turn: 0,
  turnNumber: 0,
  walls: [],
});

function start(room: Room) {
  room.players.forEach((p, i) => {
    p.position = startPosition(i);
    p.wallsRemaining = WALLS_PER_PLAYER;
    p.rematch = false;
  });
  room.walls = [];
  room.turnNumber = 0;
  room.winner = undefined;
  room.turn = Math.random() < 0.5 ? 0 : 1;
  room.phase = "playing";
}

/** Join as a new player, or reclaim a seat when `token` matches an existing player. */
export function join(room: Room, name: string, token?: string): Player {
  const existing = token
    ? room.players.find((p) => p.token === token)
    : undefined;
  if (existing) {
    existing.connected = true;
    return existing;
  }
  if (room.players.length >= 2) throw new GameError("Room full");
  const nickname = name.trim().slice(0, 16);
  if (!nickname) throw new GameError("Nickname required");
  const p: Player = {
    id: crypto.randomUUID(),
    token: crypto.randomUUID(),
    nickname,
    connected: true,
    position: startPosition(room.players.length),
    wallsRemaining: WALLS_PER_PLAYER,
  };
  room.players.push(p);
  if (room.players.length === 2) start(room);
  return p;
}

// ---- geometry (pure; shared with the client for previews) ----

const int = (n: unknown, max: number): n is number =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max;
export const inBoard = (x: unknown, y: unknown) =>
  int(x, N - 1) && int(y, N - 1);
export const wallId = (o: WallOrientation, x: number, y: number) =>
  `${o === "horizontal" ? "h" : "v"}${x}${y}`;
export const makeWall = (
  orientation: WallOrientation,
  x: number,
  y: number,
): Wall => ({ id: wallId(orientation, x, y), x, y, orientation });

/** True when a wall sits on the edge between two orthogonally adjacent cells. */
export function blocked(walls: Wall[], a: Position, b: Position): boolean {
  if (a.x === b.x) {
    const y = Math.min(a.y, b.y);
    return walls.some(
      (w) =>
        w.orientation === "horizontal" &&
        w.y === y &&
        (w.x === a.x || w.x === a.x - 1),
    );
  }
  const x = Math.min(a.x, b.x);
  return walls.some(
    (w) =>
      w.orientation === "vertical" &&
      w.x === x &&
      (w.y === a.y || w.y === a.y - 1),
  );
}

/** Why `w` can't be added to `walls` on geometry alone (bounds, overlap, crossing), or null. */
export function wallGeometryError(walls: Wall[], w: Wall): string | null {
  if (w.orientation !== "horizontal" && w.orientation !== "vertical")
    return "Invalid orientation";
  if (!int(w.x, WALL_N - 1) || !int(w.y, WALL_N - 1))
    return "Wall must fit on the board";
  for (const o of walls) {
    if (o.x === w.x && o.y === w.y && o.orientation !== w.orientation)
      return "Walls can't cross";
    if (o.orientation !== w.orientation) continue;
    const overlap =
      w.orientation === "horizontal"
        ? o.y === w.y && Math.abs(o.x - w.x) <= 1
        : o.x === w.x && Math.abs(o.y - w.y) <= 1;
    if (overlap) return "Walls can't overlap";
  }
  return null;
}

// ---- movement ----

const DIRS: Position[] = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
];
const step = (p: Position, d: Position): Position => ({
  x: p.x + d.x,
  y: p.y + d.y,
});
const same = (a: Position, b: Position) => a.x === b.x && a.y === b.y;

/** Every cell the player may move to: steps, straight jumps, and diagonals when a jump is blocked. */
export function getLegalMoves(room: Board, idx: number): Position[] {
  const me = room.players[idx].position,
    foe = room.players[1 - idx].position;
  const open = (a: Position, b: Position) =>
    inBoard(b.x, b.y) && !blocked(room.walls, a, b);
  const out: Position[] = [];
  for (const d of DIRS) {
    const n = step(me, d);
    if (!open(me, n)) continue;
    if (!same(n, foe)) {
      out.push(n);
      continue;
    }
    const jump = step(n, d);
    if (open(n, jump)) {
      out.push(jump);
      continue;
    }
    for (const s of DIRS) {
      if (s.x * d.x + s.y * d.y !== 0) continue; // sidesteps only
      const side = step(n, s);
      if (open(n, side)) out.push(side);
    }
  }
  return out;
}

// ---- pathfinding ----

/** BFS over wall-free edges; pawns never block. */
export function pathExists(
  walls: Wall[],
  from: Position,
  goalY: number,
): boolean {
  const seen = new Set([from.y * N + from.x]);
  const queue = [from];
  for (let h = 0; h < queue.length; h++) {
    const c = queue[h];
    if (c.y === goalY) return true;
    for (const d of DIRS) {
      const n = step(c, d);
      if (!inBoard(n.x, n.y) || seen.has(n.y * N + n.x) || blocked(walls, c, n))
        continue;
      seen.add(n.y * N + n.x);
      queue.push(n);
    }
  }
  return false;
}

export const hasPathToGoal = (
  room: Board,
  idx: number,
  walls: Wall[] = room.walls,
) => pathExists(walls, room.players[idx].position, goalRow(idx));

/** Why player `idx` can't place `wall` right now (ignoring whose turn it is), or null if it's fine. */
export function wallError(room: Board, idx: number, wall: Wall): string | null {
  if (room.players[idx].wallsRemaining <= 0) return "No walls left";
  const geo = wallGeometryError(room.walls, wall);
  if (geo) return geo;
  const walls = [...room.walls, wall];
  if (!room.players.every((_, i) => hasPathToGoal(room, i, walls)))
    return "That wall would block a path to the goal";
  return null;
}
export const isValidWallPlacement = (room: Board, idx: number, wall: Wall) =>
  wallError(room, idx, wall) === null;

// ---- actions ----

function assertTurn(room: Room, idx: number) {
  if (room.phase !== "playing") throw new GameError("Game is not in progress");
  if (room.turn !== idx) throw new GameError("Not your turn");
  if (room.players.some((p) => !p.connected))
    throw new GameError("Waiting for opponent to reconnect");
}

export function movePawn(room: Room, idx: number, destination: unknown) {
  assertTurn(room, idx);
  const d = (destination ?? {}) as Record<string, unknown>;
  if (!inBoard(d.x, d.y)) throw new GameError("Invalid destination");
  const to: Position = { x: d.x as number, y: d.y as number };
  if (!getLegalMoves(room, idx).some((m) => same(m, to)))
    throw new GameError("Illegal move");
  const p = room.players[idx];
  const from = p.position;
  p.position = to;
  room.turnNumber++;
  if (to.y === goalRow(idx)) {
    room.phase = "finished";
    room.winner = idx as 0 | 1;
  } else room.turn = (1 - idx) as 0 | 1;
  return { from, to };
}

export function placeWall(room: Room, idx: number, input: unknown): Wall {
  assertTurn(room, idx);
  const m = (input ?? {}) as Record<string, unknown>;
  if (m.orientation !== "horizontal" && m.orientation !== "vertical")
    throw new GameError("Invalid orientation");
  if (!int(m.x, WALL_N - 1) || !int(m.y, WALL_N - 1))
    throw new GameError("Wall must fit on the board");
  const wall = makeWall(m.orientation, m.x, m.y);
  const err = wallError(room, idx, wall);
  if (err) throw new GameError(err);
  room.walls.push(wall);
  room.players[idx].wallsRemaining--;
  room.turnNumber++;
  room.turn = (1 - idx) as 0 | 1;
  return wall;
}

export function requestRematch(room: Room, idx: number) {
  if (room.phase !== "finished") throw new GameError("Game is not over");
  room.players[idx].rematch = true;
  if (room.players.length === 2 && room.players.every((p) => p.rematch))
    start(room);
}

/** Everything is public in Quoridor, so both players get the same board. */
export function view(room: Room, you: number) {
  return {
    code: room.code,
    phase: room.phase,
    turn: room.turn,
    turnNumber: room.turnNumber,
    winner: room.winner,
    walls: room.walls,
    you,
    players: room.players.map((p) => ({
      nickname: p.nickname,
      connected: p.connected,
      position: p.position,
      wallsRemaining: p.wallsRemaining,
      rematch: !!p.rematch,
    })),
  };
}

export type QuoridorView = ReturnType<typeof view>;
