import type { viewFor } from "@server/games/bingo/game";
import { createGameClient } from "~/lib/socket";

export type RoomView = ReturnType<typeof viewFor>;
export type PlayerView = RoomView["players"][number];
export const bingoClient = createGameClient<RoomView>("bingo");
