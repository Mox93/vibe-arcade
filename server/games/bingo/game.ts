import { GameError } from "../../core";

export type Phase = "lobby" | "setup" | "playing" | "finished";
export interface Player {
  id: string;
  name: string;
  token: string;
  board: number[] | null;
  ready: boolean;
  connected: boolean;
  rematch?: boolean;
}
export interface Room {
  code: string;
  phase: Phase;
  players: Player[];
  calledNumbers: number[];
  turnPlayerId: string | null;
  winnerId: string | "draw" | null;
}

export { GameError };
const rid = () => crypto.randomUUID();

// 12 lines: 5 rows, 5 columns, 2 diagonals (indices into the 25-cell board)
export const LINES: number[][] = [
  ...[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => r * 5 + c)),
  ...[0, 1, 2, 3, 4].map((c) => [0, 1, 2, 3, 4].map((r) => r * 5 + c)),
  [0, 6, 12, 18, 24],
  [4, 8, 12, 16, 20],
];

export const completedLines = (board: number[], called: Set<number>) =>
  LINES.filter((l) => l.every((i) => called.has(board[i])));

export function isPermutation(b: unknown): b is number[] {
  return (
    Array.isArray(b) &&
    b.length === 25 &&
    new Set(b).size === 25 &&
    b.every((n) => Number.isInteger(n) && n >= 1 && n <= 25)
  );
}

export const newRoom = (code: string): Room => ({
  code,
  phase: "lobby",
  players: [],
  calledNumbers: [],
  turnPlayerId: null,
  winnerId: null,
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
  const nick = name.trim().slice(0, 16);
  if (!nick) throw new GameError("Nickname required");
  const p: Player = {
    id: rid(),
    name: nick,
    token: rid(),
    board: null,
    ready: false,
    connected: true,
  };
  room.players.push(p);
  if (room.players.length === 2) room.phase = "setup";
  return p;
}

const player = (room: Room, id: string) => {
  const p = room.players.find((x) => x.id === id);
  if (!p) throw new GameError("Unknown player");
  return p;
};

export function submitBoard(room: Room, id: string, board: unknown) {
  if (room.phase !== "setup") throw new GameError("Not in setup");
  if (!isPermutation(board))
    throw new GameError("Board must use each number 1-25 once");
  const p = player(room, id);
  p.board = board;
  p.ready = false;
}

export function setReady(room: Room, id: string) {
  if (room.phase !== "setup") throw new GameError("Not in setup");
  const p = player(room, id);
  if (!p.board) throw new GameError("Submit a board first");
  p.ready = true;
  if (room.players.length === 2 && room.players.every((x) => x.ready)) {
    room.phase = "playing";
    room.calledNumbers = [];
    room.turnPlayerId = room.players[Math.random() < 0.5 ? 0 : 1].id;
  }
}

export function pick(room: Room, id: string, n: unknown) {
  if (room.phase !== "playing") throw new GameError("Game not in progress");
  if (room.players.some((p) => !p.connected))
    throw new GameError("Waiting for opponent to reconnect");
  if (room.turnPlayerId !== id) throw new GameError("Not your turn");
  if (!Number.isInteger(n) || (n as number) < 1 || (n as number) > 25)
    throw new GameError("Invalid number");
  if (room.calledNumbers.includes(n as number))
    throw new GameError("Already called");
  room.calledNumbers.push(n as number);

  const called = new Set(room.calledNumbers);
  const done = room.players.filter(
    (p) => completedLines(p.board!, called).length >= 5,
  );
  if (done.length === 2) {
    room.phase = "finished";
    room.winnerId = "draw";
    room.turnPlayerId = null;
  } else if (done.length === 1) {
    room.phase = "finished";
    room.winnerId = done[0].id;
    room.turnPlayerId = null;
  } else room.turnPlayerId = room.players.find((p) => p.id !== id)!.id;
}

export function rematch(room: Room, id: string) {
  if (room.phase !== "finished") throw new GameError("Game not finished");
  player(room, id).rematch = true;
  if (room.players.length < 2 || !room.players.every((p) => p.rematch)) return;
  room.phase = "setup";
  room.calledNumbers = [];
  room.turnPlayerId = null;
  room.winnerId = null;
  room.players.forEach((p) => {
    p.board = null;
    p.ready = false;
    p.rematch = false;
  });
}

/** Per-player view: the opponent's board stays hidden until the game ends. */
export function viewFor(room: Room, viewerId: string) {
  const called = new Set(room.calledNumbers);
  return {
    code: room.code,
    phase: room.phase,
    calledNumbers: room.calledNumbers,
    turnPlayerId: room.turnPlayerId,
    winnerId: room.winnerId,
    you: viewerId,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      ready: p.ready,
      connected: p.connected,
      hasBoard: !!p.board,
      rematch: !!p.rematch,
      lines: p.board ? completedLines(p.board, called).length : 0,
      board: p.id === viewerId || room.phase === "finished" ? p.board : null,
      winningLines:
        room.phase === "finished" && p.board
          ? completedLines(p.board, called)
          : undefined,
    })),
  };
}
