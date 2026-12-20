import { useState } from "react";
import { useGameNav } from "~/lib/useRoomSession";
import type { GameInfo } from "~/lib/games";

export function JoinByCode({ game }: { game: GameInfo["id"] }) {
  const [code, setCode] = useState("");
  const { toJoin } = useGameNav(game);
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (code.trim()) toJoin(code.trim().toUpperCase());
      }}
    >
      <input
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        maxLength={4}
        placeholder="Room code"
        aria-label="Room code"
        className="border-fg/15 bg-card text-fg min-w-0 flex-1 rounded-2xl border-4 px-4 py-3 text-xl font-bold tracking-widest uppercase"
      />
      <button type="submit" className="btn" disabled={code.trim().length < 4}>
        Join
      </button>
    </form>
  );
}
