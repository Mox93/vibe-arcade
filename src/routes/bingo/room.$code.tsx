import { createFileRoute } from "@tanstack/react-router";
import { BingoRoom } from "~/games/bingo/BingoRoom";

export const Route = createFileRoute("/bingo/room/$code")({ component: () => <BingoRoom code={Route.useParams().code} /> });
