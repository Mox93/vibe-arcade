import { createFileRoute } from "@tanstack/react-router";
import { GameJoin } from "~/components/GameJoin";
import { battleshipClient } from "~/games/battleship/client";
import { GAMES } from "~/lib/games";

export const Route = createFileRoute("/battleship/join/$code")({ component: Join });

function Join() {
  const { code } = Route.useParams();
  return <GameJoin game={GAMES[2]} client={battleshipClient} code={code} />;
}
