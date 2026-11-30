import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { GameHome } from "~/components/GameHome";
import { duelClient } from "~/games/duel/client";
import { GAMES } from "~/lib/games";

export const Route = createFileRoute("/duel/")({ component: Home });

function Home() {
  const [slots, setSlots] = useState(4);
  const picker = (
    <select className="dselect" value={slots} onChange={(e) => setSlots(+e.target.value)} aria-label="Board size">
      <option value={4}>4 slots · 5 colors</option>
      <option value={5}>5 slots · 6 colors</option>
    </select>
  );
  return <GameHome game={GAMES[1]} client={duelClient} extra={picker} createOptions={{ slots }} />;
}
