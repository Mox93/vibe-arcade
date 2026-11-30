import { createFileRoute } from "@tanstack/react-router";
import { GameHome } from "~/components/GameHome";
import { bingoClient } from "~/games/bingo/client";
import { GAMES } from "~/lib/games";

export const Route = createFileRoute("/bingo/")({ component: () => <GameHome game={GAMES[0]} client={bingoClient} /> });
