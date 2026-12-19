import { createFileRoute } from "@tanstack/react-router";
import { GameHome } from "~/components/GameHome";
import { battleshipClient } from "~/games/battleship/client";
import { GAMES } from "~/lib/games";

export const Route = createFileRoute("/battleship/")({ component: () => <GameHome game={GAMES[2]} client={battleshipClient} /> });
