import { GameError, type GameServer } from "../../core";
import {
  type Room,
  newRoom,
  join,
  placeShip,
  removeShip,
  randomizeFleet,
  confirmPlacement,
  fireShot,
  requestRematch,
  view,
} from "./game";

const seat = (room: Room, pid: string) =>
  room.players.findIndex((p) => p.id === pid);

export const battleship: GameServer<Room, ReturnType<typeof view>> = {
  id: "battleship",
  newRoom: (code) => newRoom(code),
  join,
  leave(room, pid) {
    const p = room.players.find((x) => x.id === pid);
    if (p) p.connected = false; // seat is kept for reconnect; the state snapshot is re-sent on rejoin
  },
  view: (room, pid) => view(room, seat(room, pid)),
  handle(room, pid, m) {
    const i = seat(room, pid);
    switch (m.type) {
      case "ship:place":
        return void placeShip(room, i, m.ship, m.cell, m.orientation);
      case "ship:remove":
        return void removeShip(room, i, m.ship);
      case "fleet:randomize":
        return void randomizeFleet(room, i);
      case "fleet:confirm": {
        const before = room.phase;
        confirmPlacement(room, i);
        return before !== room.phase
          ? { extra: { type: "game:started" } }
          : undefined;
      }
      case "shot:fire": {
        const shot = fireShot(room, i, m.cell); // public info only
        return { extra: { type: "shot:fired", by: pid, ...shot } };
      }
      case "game:rematch":
        return void requestRematch(room, i);
      default:
        throw new GameError("Unknown message");
    }
  },
};
