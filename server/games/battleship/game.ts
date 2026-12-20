import { GameError } from "../../core";

export const SIZE = 10;

/** The classic fleet: 5 ships, 17 cells. */
export const FLEET = [
  { id: "carrier", name: "Carrier", length: 5 },
  { id: "battleship", name: "Battleship", length: 4 },
  { id: "cruiser", name: "Cruiser", length: 3 },
  { id: "submarine", name: "Submarine", length: 3 },
  { id: "destroyer", name: "Destroyer", length: 2 },
] as const;

export type ShipId = (typeof FLEET)[number]["id"];
export type Orientation = "h" | "v";
/** A coordinate is a cell index 0..99, row-major: A1 = 0, J1 = 9, A2 = 10, J10 = 99. */
export type Cell = number;

export type Ship = { id: ShipId; length: number; cells: Cell[]; hits: Cell[] };
export type Shot = { cell: Cell; result: "hit" | "miss"; sunk?: ShipId };
export type Player = {
  id: string;
  token: string;
  nickname: string;
  connected: boolean;
  ready: boolean;
  rematch?: boolean;
  ships: Ship[];
  shotsFired: Shot[];
  shotsReceived: Cell[];
};
export type Room = {
  code: string;
  phase: "lobby" | "placement" | "battle" | "finished";
  players: Player[];
  turn: 0 | 1;
  turnNumber: number;
  winner?: 0 | 1;
  last?: Shot & { by: 0 | 1 };
};

export const newRoom = (code: string): Room => ({
  code,
  phase: "lobby",
  players: [],
  turn: 0,
  turnNumber: 0,
});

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
    ready: false,
    ships: [],
    shotsFired: [],
    shotsReceived: [],
  };
  room.players.push(p);
  if (room.players.length === 2) room.phase = "placement";
  return p;
}

// ---- geometry (shared with the client for placement previews) ----

export const isCell = (c: unknown): c is Cell =>
  Number.isInteger(c) && (c as number) >= 0 && (c as number) < SIZE * SIZE;
export const cellLabel = (c: Cell) =>
  `${"ABCDEFGHIJ"[c % SIZE]}${Math.floor(c / SIZE) + 1}`;
export const shipName = (id: ShipId) => FLEET.find((f) => f.id === id)!.name;
export const isSunk = (s: Ship) => s.hits.length === s.length;
export const orientationOf = (s: Ship): Orientation =>
  s.cells[1] - s.cells[0] === 1 ? "h" : "v";

/** Cells a ship would cover from `start`, or null when it would leave the board. */
export function shipCells(
  start: Cell,
  length: number,
  o: Orientation,
): Cell[] | null {
  const x = start % SIZE,
    y = Math.floor(start / SIZE);
  if (o === "h" ? x + length > SIZE : y + length > SIZE) return null;
  return Array.from({ length }, (_, i) => start + (o === "h" ? i : i * SIZE));
}

/** Cells for placing (or moving) ship `id`, or null if out of bounds or overlapping another ship. */
export function layout(
  ships: Ship[],
  id: ShipId,
  start: Cell,
  o: Orientation,
): Cell[] | null {
  const cells = shipCells(start, FLEET.find((f) => f.id === id)!.length, o);
  if (!cells) return null;
  const taken = new Set(
    ships.filter((s) => s.id !== id).flatMap((s) => s.cells),
  );
  return cells.some((c) => taken.has(c)) ? null : cells;
}

/** A complete random fleet (largest ships first, so it always succeeds quickly). */
export function randomFleet(rng: () => number = Math.random): Ship[] {
  for (;;) {
    const ships: Ship[] = [];
    for (const f of FLEET) {
      let cells: Cell[] | null = null;
      for (let t = 0; t < 200 && !cells; t++)
        cells = layout(
          ships,
          f.id,
          Math.floor(rng() * SIZE * SIZE),
          rng() < 0.5 ? "h" : "v",
        );
      if (!cells) break;
      ships.push({ id: f.id, length: f.length, cells, hits: [] });
    }
    if (ships.length === FLEET.length) return ships;
  }
}

// ---- placement ----

function editable(room: Room, idx: number): Player {
  if (room.phase !== "placement") throw new GameError("Not in placement");
  const p = room.players[idx];
  if (p.ready) throw new GameError("Fleet already locked in");
  return p;
}

/** Place a ship, or move it when it is already placed. Nothing changes if the new spot is invalid. */
export function placeShip(
  room: Room,
  idx: number,
  id: unknown,
  start: unknown,
  o: unknown,
) {
  const p = editable(room, idx);
  const def = FLEET.find((f) => f.id === id);
  if (!def) throw new GameError("Unknown ship");
  if (!isCell(start)) throw new GameError("Invalid coordinate");
  if (o !== "h" && o !== "v") throw new GameError("Invalid orientation");
  if (!shipCells(start, def.length, o))
    throw new GameError("Ship doesn't fit on the board");
  const cells = layout(p.ships, def.id, start, o);
  if (!cells) throw new GameError("Ships can't overlap");
  p.ships = [
    ...p.ships.filter((s) => s.id !== def.id),
    { id: def.id, length: def.length, cells, hits: [] },
  ];
}

export function removeShip(room: Room, idx: number, id: unknown) {
  const p = editable(room, idx);
  if (!p.ships.some((s) => s.id === id))
    throw new GameError("Ship is not placed");
  p.ships = p.ships.filter((s) => s.id !== id);
}

export function randomizeFleet(room: Room, idx: number, rng?: () => number) {
  editable(room, idx).ships = randomFleet(rng);
}

export function confirmPlacement(room: Room, idx: number) {
  const p = editable(room, idx);
  if (p.ships.length !== FLEET.length)
    throw new GameError("Place all five ships first");
  p.ready = true;
  if (room.players.length === 2 && room.players.every((x) => x.ready)) {
    room.phase = "battle";
    room.turnNumber = 0;
    room.turn = Math.random() < 0.5 ? 0 : 1;
  }
}

// ---- battle ----

export function fireShot(room: Room, idx: number, cell: unknown): Shot {
  if (room.phase !== "battle") throw new GameError("Game is not in progress");
  if (room.turn !== idx) throw new GameError("Not your turn");
  if (!isCell(cell)) throw new GameError("Invalid coordinate");
  const me = room.players[idx],
    foe = room.players[1 - idx];
  if (me.shotsFired.some((s) => s.cell === cell))
    throw new GameError("Already fired there");

  const ship = foe.ships.find((s) => s.cells.includes(cell));
  const shot: Shot = { cell, result: ship ? "hit" : "miss" };
  if (ship) {
    ship.hits.push(cell);
    if (isSunk(ship)) shot.sunk = ship.id;
  }
  me.shotsFired.push(shot);
  foe.shotsReceived.push(cell);
  room.turnNumber++;
  room.last = { ...shot, by: idx as 0 | 1 };
  if (foe.ships.every(isSunk)) {
    room.phase = "finished";
    room.winner = idx as 0 | 1;
  } else room.turn = (1 - idx) as 0 | 1; // turns alternate after every valid shot, hit or miss
  return shot;
}

export function requestRematch(room: Room, idx: number) {
  if (room.phase !== "finished") throw new GameError("Game is not over");
  room.players[idx].rematch = true;
  if (room.players.length === 2 && room.players.every((p) => p.rematch)) {
    for (const p of room.players) {
      p.ships = [];
      p.shotsFired = [];
      p.shotsReceived = [];
      p.ready = false;
      p.rematch = false;
    }
    room.phase = "placement";
    room.turnNumber = 0;
    room.winner = undefined;
    room.last = undefined;
  }
}

/**
 * Sanitized per-player state. Your own ships are always included; the opponent's only once they
 * are sunk (public knowledge), or all of them after the game ends. Shots and results are public.
 */
export function view(room: Room, you: number) {
  const done = room.phase === "finished";
  return {
    code: room.code,
    phase: room.phase,
    turn: room.turn,
    turnNumber: room.turnNumber,
    winner: room.winner,
    last: room.last,
    you,
    players: room.players.map((p, i) => ({
      nickname: p.nickname,
      ready: p.ready,
      connected: p.connected,
      rematch: !!p.rematch,
      ships: done || i === you ? p.ships : p.ships.filter(isSunk),
      sunk: p.ships.filter(isSunk).map((s) => s.id),
      shotsFired: p.shotsFired,
    })),
  };
}

export type BattleshipView = ReturnType<typeof view>;
