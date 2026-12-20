import { createFileRoute } from "@tanstack/react-router";
import { GameJoin } from "~/components/GameJoin";
import { duelClient } from "./-shared/client";
import { GAMES } from "~/lib/games";

export const Route = createFileRoute("/duel/join/$code")({ component: Join });

function Join() {
  const { code } = Route.useParams();
  return <GameJoin game={GAMES[1]} client={duelClient} code={code} />;
}
