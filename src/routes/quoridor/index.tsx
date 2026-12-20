import { createFileRoute } from "@tanstack/react-router";
import { GameHome } from "~/components/GameHome";
import { quoridorClient } from "./-shared/client";
import { GAMES } from "~/lib/games";

export const Route = createFileRoute("/quoridor/")({
  component: () => <GameHome game={GAMES[3]} client={quoridorClient} />,
});
