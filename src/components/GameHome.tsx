import { useEffect, type ReactNode } from "react";
import { BackLink } from "./BackLink";
import { JoinByCode } from "./JoinByCode";
import { NameForm } from "./NameForm";
import type { GameInfo } from "~/lib/games";
import type { GameClient } from "~/lib/socket";
import { useGameNav } from "~/lib/useRoomSession";

/** A game's landing page: create a room, or join one by code. */
export function GameHome<V>({
  game,
  client,
  extra,
  createOptions,
}: {
  game: GameInfo;
  client: GameClient<V>;
  /** Extra controls rendered above the Create button (e.g. a board-size picker). */
  extra?: ReactNode;
  createOptions?: object;
}) {
  const { error } = client.useGame();
  const { toRoom } = useGameNav(game.id);
  useEffect(() => {
    client.leave();
  }, [client]); // coming back here means we left any previous room
  const create = async (name: string) => {
    try {
      toRoom(await client.createRoom(name, createOptions));
    } catch {
      /* shown via `error` */
    }
  };
  return (
    <div className="space-y-6 pt-4">
      <BackLink />
      <h1
        className="text-center text-5xl font-extrabold"
        style={{ color: "var(--title)" }}
      >
        {game.emoji}
        <br />
        {game.title}
      </h1>
      <div className="space-y-4 rounded-3xl bg-white/25 p-4">
        {extra}
        <NameForm cta="Create room" onSubmit={create} error={error} />
        <p className="text-center text-sm font-bold opacity-70">
          or join a friend
        </p>
        <JoinByCode game={game.id} />
      </div>
    </div>
  );
}
