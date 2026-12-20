import { GameError, type GameServer } from "../../core";
import {
  type Room,
  newRoom,
  join,
  submitSecret,
  submitGuess,
  requestRematch,
  view,
} from "./game";

const seat = (room: Room, pid: string) =>
  room.players.findIndex((p) => p.id === pid);

export const duel: GameServer<Room, ReturnType<typeof view>> = {
  id: "duel",
  newRoom: (code, opts) => newRoom(code, opts?.slots === 5 ? 5 : 4),
  join,
  leave(room, pid) {
    const p = room.players.find((x) => x.id === pid);
    if (p) p.connected = false;
  },
  view: (room, pid) => view(room, seat(room, pid)),
  handle(room, pid, m) {
    const i = seat(room, pid);
    switch (m.type) {
      case "secret:submit":
        return void submitSecret(room, i, m.secret);
      case "guess:submit":
        return void submitGuess(room, i, m.guess);
      case "game:rematch":
        return void requestRematch(room, i, m.slots);
      default:
        throw new GameError("Unknown message");
    }
  },
};
