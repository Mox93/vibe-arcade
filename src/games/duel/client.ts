import type { DuelView } from "@server/games/duel/game";
import { createGameClient } from "~/lib/socket";

export type { DuelView };
export const duelClient = createGameClient<DuelView>("duel");
