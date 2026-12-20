import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import type { GameClient } from "./socket";
import type { GameInfo } from "./games";

type GameId = GameInfo["id"];

/** Typed navigation between a game's pages (kept explicit so the router can check every path). */
export function useGameNav(game: GameId) {
  const nav = useNavigate();
  return {
    toRoom: (code: string) =>
      nav(
        game === "bingo"
          ? { to: "/bingo/room/$code", params: { code } }
          : game === "duel"
            ? { to: "/duel/room/$code", params: { code } }
            : game === "battleship"
              ? { to: "/battleship/room/$code", params: { code } }
              : { to: "/quoridor/room/$code", params: { code } },
      ),
    toJoin: (code: string) =>
      nav(
        game === "bingo"
          ? { to: "/bingo/join/$code", params: { code } }
          : game === "duel"
            ? { to: "/duel/join/$code", params: { code } }
            : game === "battleship"
              ? { to: "/battleship/join/$code", params: { code } }
              : { to: "/quoridor/join/$code", params: { code } },
      ),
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
