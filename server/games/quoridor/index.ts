import { GameError, type GameServer } from "../../core";
import {
  type Room,
  newRoom,
  join,
  movePawn,
  placeWall,
  requestRematch,
  view,
} from "./game";

const seat = (room: Room, pid: string) =>
  room.players.findIndex((p) => p.id === pid);

export const quoridor: GameServer<Room, ReturnType<typeof view>> = {
  id: "quoridor",
  newRoom: (code) => newRoom(code),
  join,
  leave(room, pid) {
    const p = room.players.find((x) => x.id === pid);
    if (p) p.connected = false; // seat is kept for reconnect; play pauses until they're back
  },
  view: (room, pid) => view(room, seat(room, pid)),
  handle(room, pid, m) {
    const i = seat(room, pid);
    switch (m.type) {
      case "pawn:move": {
        const { from, to } = movePawn(room, i, m.destination);
        const extra: object[] = [{ type: "pawn:moved", by: pid, from, to }];
        if (room.phase === "finished")
          extra.push({
            type: "game:finished",
            winner: room.players[room.winner!].id,
          });
        return { extra };
      }
      case "wall:place": {
        const wall = placeWall(room, i, {
          x: m.x,
          y: m.y,
          orientation: m.orientation,
        });
        return { extra: { type: "wall:placed", by: pid, wall } };
      }
      case "game:rematch": {
        const before = room.phase;
        requestRematch(room, i);
        return before !== room.phase
          ? { extra: { type: "game:started" } }
          : undefined;
      }
      default:
        throw new GameError("Unknown message");
    }
  },
};
