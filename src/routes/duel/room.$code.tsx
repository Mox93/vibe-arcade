import { createFileRoute } from "@tanstack/react-router";
import { DuelRoom } from "./-shared/DuelRoom";

export const Route = createFileRoute("/duel/room/$code")({
  component: () => <DuelRoom code={Route.useParams().code} />,
});
