import type { ServerWebSocket } from "bun";
import { GameError, type GameServer } from "./core";
import { games } from "./games";

/** One entry per live room, whatever game it belongs to. Codes are unique across games. */
interface Entry {
  game: GameServer;
  room: any;
  code: string;
  seats: Map<string, ServerWebSocket<Ctx>>;
}
type Ctx = { entry?: Entry; pid?: string };
const rooms = new Map<string, Entry>();

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ"; // no I/L/O
const genCode = () => {
  let c: string;
  do
    c = Array.from(
      { length: 4 },
      () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)],
    ).join("");
  while (rooms.has(c));
  return c;
};

const send = (ws: ServerWebSocket<Ctx>, msg: object) =>
  ws.send(JSON.stringify(msg));
const broadcast = (e: Entry, extra?: object | object[]) => {
  const extras = Array.isArray(extra) ? extra : extra ? [extra] : [];
  for (const [pid, ws] of e.seats) {
    send(ws, { type: "room:state", state: e.game.view(e.room, pid) });
    extras.forEach((x) => send(ws, x));
  }
};

function seat(
  ws: ServerWebSocket<Ctx>,
  e: Entry,
  name: unknown,
  token?: string,
) {
  const p = e.game.join(e.room, String(name ?? ""), token);
  ws.data.entry = e;
  ws.data.pid = p.id;
  e.seats.set(p.id, ws);
  send(ws, {
    type: "room:joined",
    game: e.game.id,
    code: e.code,
    playerId: p.id,
    token: p.token,
  });
  broadcast(e, { type: "player:joined", playerId: p.id });
}

function handle(ws: ServerWebSocket<Ctx>, m: any) {
  switch (m.type) {
    case "room:create": {
      const game = games[String(m.game)];
      if (!game) throw new GameError("Unknown game");
      const code = genCode();
      const e: Entry = {
        game,
        code,
        room: game.newRoom(code, m.options),
        seats: new Map(),
      };
      rooms.set(code, e);
      return seat(ws, e, m.name);
    }
    case "room:join": {
      const e = rooms.get(String(m.code ?? "").toUpperCase());
      if (!e) throw new GameError("Room not found");
      if (m.game && m.game !== e.game.id)
        throw new GameError(`That room is for ${e.game.id}, not ${m.game}`);
      return seat(ws, e, m.name, m.token);
    }
  }
  const { entry, pid } = ws.data;
  if (!entry || !pid) throw new GameError("Join a room first");
  const result = entry.game.handle(entry.room, pid, m);
  broadcast(entry, result?.extra);
}

Bun.serve<Ctx>({
  port: Number(process.env.PORT ?? 3001),
  fetch(req, server) {
    if (
      new URL(req.url).pathname === "/ws" &&
      server.upgrade(req, { data: {} })
    )
      return;
    return new Response("Game server running", { status: 200 });
  },
  websocket: {
    message(ws, raw) {
      try {
        handle(ws, JSON.parse(String(raw)));
      } catch (e) {
        send(ws, {
          type: "error",
          message: e instanceof GameError ? e.message : "Bad request",
        });
      }
    },
    close(ws) {
      const { entry, pid } = ws.data;
      if (!entry || !pid || entry.seats.get(pid) !== ws) return;
      entry.seats.delete(pid);
      entry.game.leave(entry.room, pid);
      broadcast(entry, { type: "player:left", playerId: pid });
    },
  },
});
console.log(
  "Game server on :" +
    (process.env.PORT ?? 3001) +
    " — " +
    Object.keys(games).join(", "),
);
