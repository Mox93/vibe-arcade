/** Shared contract between the socket hub (server/index.ts) and every game. */
export class GameError extends Error {}

export interface Seat {
  id: string;
  token: string;
}

export interface GameServer<R = any, V = unknown> {
  /** URL-safe id, also the first path segment on the client (/bingo, /duel). */
  id: string;
  newRoom(code: string, options?: any): R;
  /** Join as a new player, or reclaim a seat when `token` matches. */
  join(room: R, name: string, token?: string): Seat;
  /** Called when a player's socket closes; the seat is kept for reconnects. */
  leave(room: R, playerId: string): void;
  /** Apply a client message. Throw GameError to report a problem to the sender. */
  handle(
    room: R,
    playerId: string,
    msg: any,
  ): { extra?: object | object[] } | void;
  /** Per-player sanitized view (hide secrets/opponent data here). */
  view(room: R, playerId: string): V;
}
