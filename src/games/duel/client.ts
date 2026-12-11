import type { DuelView } from "$/games/duel/game";
import { createGameClient } from "~/lib/socket";

export type { DuelView };
export const duelClient = createGameClient<DuelView>("duel");
