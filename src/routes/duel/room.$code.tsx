import { createFileRoute } from "@tanstack/react-router";
import { DuelRoom } from "~/games/duel/DuelRoom";

export const Route = createFileRoute("/duel/room/$code")({ component: () => <DuelRoom code={Route.useParams().code} /> });
