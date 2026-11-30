import { BackLink } from "./BackLink";
import { NameForm } from "./NameForm";
import type { GameInfo } from "~/lib/games";
import type { GameClient } from "~/lib/socket";
import { useGameNav } from "~/lib/useRoomSession";

/** Landing page for an invite link: pick a nickname, then take the second seat. */
export function GameJoin<V>({
  game,
  client,
  code,
}: {
  game: GameInfo;
  client: GameClient<V>;
  code: string;
}) {
  const { error } = client.useGame();
  const { toRoom } = useGameNav(game.id);
  const join = async (name: string) => {
    try {
      toRoom(await client.joinRoom(code, name));
    } catch {
      /* shown via `error` */
    }
  };
  return (
    <div className="space-y-6 pt-4">
      <BackLink />
      <h1 className="text-center text-4xl font-extrabold">
        Join {game.title} room{" "}
        <span style={{ color: "var(--accent-2)" }}>{code.toUpperCase()}</span>
      </h1>
      <NameForm cta="Join game" onSubmit={join} error={error} />
    </div>
  );
}
