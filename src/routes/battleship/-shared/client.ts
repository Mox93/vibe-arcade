import type { BattleshipView } from "$/games/battleship/game";
import { createGameClient } from "~/lib/socket";

export type { BattleshipView };
export type PlayerView = BattleshipView["players"][number];
export const battleshipClient = createGameClient<BattleshipView>("battleship");
