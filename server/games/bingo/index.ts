import { GameError, type GameServer } from "../../core";
import {
  type Room,
  newRoom,
  join,
  submitBoard,
  setReady,
  pick,
  rematch,
  viewFor,
} from "./game";

export const bingo: GameServer<Room, ReturnType<typeof viewFor>> = {
  id: "bingo",
  newRoom: (code) => newRoom(code),
  join,
  leave(room, pid) {
    const p = room.players.find((x) => x.id === pid);
    if (p) p.connected = false; // pause; seat is kept for reconnect
  },
  view: viewFor,
  handle(room, pid, m) {
    switch (m.type) {
      case "board:submit":
        return void submitBoard(room, pid, m.board);
      case "board:ready": {
        const before = room.phase;
        setReady(room, pid);
        return before !== room.phase
          ? { extra: { type: "game:started" } }
          : undefined;
      }
      case "game:pick":
        pick(room, pid, m.number);
        return { extra: { type: "number:called", number: m.number, by: pid } };
      case "game:rematch":
        return void rematch(room, pid);
      default:
        throw new GameError("Unknown message");
    }
  },
};
