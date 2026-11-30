import type { GameServer } from "../core";
import { bingo } from "./bingo";
import { duel } from "./duel";

/** Add a new game here (plus its client routes and an entry in src/lib/games.ts). */
export const games: Record<string, GameServer> = { [bingo.id]: bingo, [duel.id]: duel };
