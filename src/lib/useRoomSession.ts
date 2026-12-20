import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import type { GameClient } from "./socket";
import type { GameInfo } from "./games";

type GameId = GameInfo["id"];
type GamePath = "room" | "join";

/** Typed navigation between a game's pages. */
export function useGameNav(game: GameId) {
  const navigate = useNavigate();

  const to = (path: GamePath, code: string) =>
    navigate({
      to: `/${game}/${path}/$code`,
      params: { code },
    });

  return {
    toRoom: (code: string) => to("room", code),
    toJoin: (code: string) => to("join", code),
  };
}

/**
 * Room-page plumbing shared by every game: reclaim the saved seat on mount, or send the
 * visitor to the game's join page when they have none.
 */
export function useRoomSession<V>(
  client: GameClient<V>,
  game: GameId,
  code: string,
) {
  const { toJoin } = useGameNav(game);
  useEffect(() => {
    if (!client.resume(code)) toJoin(code);
  }, [client, code]); // eslint-disable-line react-hooks/exhaustive-deps
  return client.useGame();
}
