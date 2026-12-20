import type { QuoridorView } from "$/games/quoridor/game";
import { createGameClient } from "~/lib/socket";

export type { QuoridorView };
export type PlayerView = QuoridorView["players"][number];
export const quoridorClient = createGameClient<QuoridorView>("quoridor");
