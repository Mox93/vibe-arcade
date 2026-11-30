import { createFileRoute } from "@tanstack/react-router";
import { GameJoin } from "~/components/GameJoin";
import { bingoClient } from "~/games/bingo/client";
import { GAMES } from "~/lib/games";

export const Route = createFileRoute("/bingo/join/$code")({ component: Join });

function Join() {
  const { code } = Route.useParams();
  return <GameJoin game={GAMES[0]} client={bingoClient} code={code} />;
}
