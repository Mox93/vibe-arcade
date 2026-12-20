import { createFileRoute } from "@tanstack/react-router";
import { QuoridorRoom } from "./-shared/QuoridorRoom";

export const Route = createFileRoute("/quoridor/room/$code")({
  component: () => <QuoridorRoom code={Route.useParams().code} />,
});
