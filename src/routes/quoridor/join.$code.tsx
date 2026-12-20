import { createFileRoute } from "@tanstack/react-router";
import { GameJoin } from "~/components/GameJoin";
import { quoridorClient } from "~/games/quoridor/client";
import { GAMES } from "~/lib/games";

export const Route = createFileRoute("/quoridor/join/$code")({ component: Join });

function Join() {
  const { code } = Route.useParams();
  return <GameJoin game={GAMES[3]} client={quoridorClient} code={code} />;
}
