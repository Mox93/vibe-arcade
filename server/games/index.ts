import type { GameServer } from "../core";
import { battleship } from "./battleship";
import { bingo } from "./bingo";
import { duel } from "./duel";
import { quoridor } from "./quoridor";

/** Add a new game here (plus its client routes and an entry in src/lib/games.ts). */
export const games: Record<string, GameServer> = {
  [bingo.id]: bingo,
  [duel.id]: duel,
  [battleship.id]: battleship,
  [quoridor.id]: quoridor,
};
