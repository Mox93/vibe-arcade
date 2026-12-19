import { createFileRoute } from "@tanstack/react-router";
import { BattleshipRoom } from "~/games/battleship/BattleshipRoom";

export const Route = createFileRoute("/battleship/room/$code")({ component: () => <BattleshipRoom code={Route.useParams().code} /> });
