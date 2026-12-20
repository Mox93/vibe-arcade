import { createFileRoute } from "@tanstack/react-router";
import { QuoridorRoom } from "~/games/quoridor/QuoridorRoom";

export const Route = createFileRoute("/quoridor/room/$code")({ component: () => <QuoridorRoom code={Route.useParams().code} /> });
