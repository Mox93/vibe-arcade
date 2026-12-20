import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { GameHome } from "~/components/GameHome";
import { duelClient } from "./-shared/client";
import { SizePicker } from "./-shared/SizePicker";
import { GAMES } from "~/lib/games";

export const Route = createFileRoute("/duel/")({ component: Home });

function Home() {
  const [slots, setSlots] = useState<4 | 5>(4);
  return (
    <GameHome
      game={GAMES[1]}
      client={duelClient}
      extra={<SizePicker value={slots} onChange={setSlots} />}
      createOptions={{ slots }}
    />
  );
}
