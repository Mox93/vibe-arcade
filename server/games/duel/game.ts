import { GameError } from "../../core";

export type Guess = { guess: number[]; exact: number; misplaced: number };
export type Player = {
  id: string;
  token: string;
  nickname: string;
  secret?: number[];
  ready: boolean;
  connected: boolean;
  guesses: Guess[];
  rematch?: boolean;
};
export type Room = {
  code: string;
  slots: 4 | 5;
  status: "lobby" | "setup" | "playing" | "finished";
  players: Player[];
  turn: 0 | 1;
  first: 0 | 1;
  round: number;
  firstSolver?: 0 | 1;
  rematchSlots?: 4 | 5;
  result?: { type: "win" | "draw"; winner?: 0 | 1 };
};

export const newRoom = (code: string, slots: 4 | 5 = 4): Room => ({
  code,
  slots,
  status: "lobby",
  players: [],
  turn: 0,
  first: 0,
  round: 0,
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
    ready: false,
    connected: true,
    guesses: [],
  };
  room.players.push(p);
  if (room.players.length === 2) room.status = "setup";
  return p;
}

export function score(secret: number[], guess: number[]) {
  let exact = 0;
  const s: Record<number, number> = {},
    g: Record<number, number> = {};
  for (let i = 0; i < secret.length; i++) {
    if (secret[i] === guess[i]) exact++;
    else {
      s[secret[i]] = (s[secret[i]] || 0) + 1;
      g[guess[i]] = (g[guess[i]] || 0) + 1;
    }
  }
  let misplaced = 0;
  for (const c in g) misplaced += Math.min(g[c], s[c] || 0);
  return { exact, misplaced };
}

export const valid = (seq: unknown, slots: number) =>
  Array.isArray(seq) &&
  seq.length === slots &&
  seq.every((n) => Number.isInteger(n) && n >= 1 && n <= slots + 1);

export function submitSecret(room: Room, idx: number, secret: number[]) {
  if (room.status !== "setup") throw new GameError("Not in setup");
  if (!valid(secret, room.slots)) throw new GameError("Invalid secret");
  const p = room.players[idx];
  if (p.ready) throw new GameError("Already locked in");
  p.secret = secret;
  p.ready = true;
  if (room.players.length === 2 && room.players.every((x) => x.ready)) {
    room.status = "playing";
    room.round = 1;
    room.first = room.turn = Math.random() < 0.5 ? 0 : 1;
  }
}

export function requestRematch(room: Room, idx: number, slots?: number) {
  if (room.status !== "finished") throw new GameError("Game is not over");
  // The first player to ask proposes the size; the other just accepts.
  if (!room.players.some((p) => p.rematch))
    room.rematchSlots = slots === 5 ? 5 : slots === 4 ? 4 : room.slots;
  room.players[idx].rematch = true;
  if (room.players.length === 2 && room.players.every((p) => p.rematch)) {
    for (const p of room.players) {
      p.secret = undefined;
      p.ready = false;
      p.guesses = [];
      p.rematch = false;
    }
    room.slots = room.rematchSlots ?? room.slots;
    room.rematchSlots = undefined;
    room.status = "setup";
    room.round = 0;
    room.firstSolver = undefined;
    room.result = undefined;
  }
}

const finish = (room: Room, result: Room["result"]) => {
  room.status = "finished";
  room.result = result;
};

export function submitGuess(room: Room, idx: number, guess: number[]) {
  if (room.status !== "playing") throw new GameError("Game is not in progress");
  if (room.turn !== idx) throw new GameError("Not your turn");
  if (!valid(guess, room.slots)) throw new GameError("Invalid guess");
  const fb = score(room.players[1 - idx].secret!, guess);
  room.players[idx].guesses.push({ guess, ...fb });
  const solved = fb.exact === room.slots;
  if (room.firstSolver !== undefined) {
    // This was the equalizer guess.
    finish(
      room,
      solved ? { type: "draw" } : { type: "win", winner: room.firstSolver },
    );
  } else if (solved) {
    if (idx === room.first) {
      room.firstSolver = idx;
      room.turn = (1 - idx) as 0 | 1;
    } else finish(room, { type: "win", winner: idx as 0 | 1 });
  } else {
    room.turn = (1 - idx) as 0 | 1;
    if (idx !== room.first) room.round++;
  }
}

/** Sanitized state: secrets only revealed to their owner, or to everyone once finished. */
export function view(room: Room, you: number) {
  const done = room.status === "finished";
  return {
    code: room.code,
    slots: room.slots,
    status: room.status,
    turn: room.turn,
    first: room.first,
    round: room.round,
    firstSolver: room.firstSolver,
    rematchSlots: room.rematchSlots,
    result: room.result,
    you,
    players: room.players.map((p, i) => ({
      nickname: p.nickname,
      ready: p.ready,
      connected: p.connected,
      guesses: p.guesses,
      rematch: !!p.rematch,
      secret: done || i === you ? p.secret : undefined,
    })),
  };
}

export type DuelView = ReturnType<typeof view>;
