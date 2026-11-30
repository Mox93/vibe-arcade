import { useSyncExternalStore } from "react";

interface Snapshot<V> {
  state: V | null;
  error: string | null;
  joined: { code: string; playerId: string } | null;
}
interface Pending {
  resolve: (code: string) => void;
  reject: (e: Error) => void;
}

const clients: { leave(): void }[] = [];
/** Drop every game connection (used when the player goes back to the game list). */
export const leaveAll = () => clients.forEach((c) => c.leave());

/**
 * One WebSocket client per game. Handles seat persistence (so a refresh or dropped
 * connection reclaims the same seat), queueing, auto-reconnect and React subscription.
 * `V` is the game's per-player view type, as sent by the server in `room:state`.
 */
export function createGameClient<V>(gameId: string) {
  const empty: Snapshot<V> = { state: null, error: null, joined: null };
  let snap = empty;
  const subs = new Set<() => void>();
  const set = (p: Partial<Snapshot<V>>) => {
    snap = { ...snap, ...p };
    subs.forEach((f) => f());
  };
  let ws: WebSocket | null = null;
  let queue: object[] = [];
  let pending: Pending | null = null;
  let pendingName = "";

  const seatKey = (code: string) => `${gameId}:seat:${code.toUpperCase()}`;
  const savedSeat = (code: string): { token: string; name: string } | null => {
    try {
      return JSON.parse(localStorage.getItem(seatKey(code)) ?? "null");
    } catch {
      return null;
    }
  };

  function connect() {
    if (ws && ws.readyState <= 1) return;
    const sock = (ws = new WebSocket(
      `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`,
    ));
    sock.onopen = () => {
      queue.forEach((m) => sock.send(JSON.stringify(m)));
      queue = [];
    };
    sock.onclose = () => {
      if (ws !== sock) return; // replaced or deliberately closed by leave()
      ws = null;
      if (snap.joined) setTimeout(rejoin, 1000); // auto-reconnect
    };
    sock.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.type === "room:state") set({ state: m.state, error: null });
      else if (m.type === "error") {
        set({ error: m.message });
        pending?.reject(new Error(m.message));
        pending = null;
      } else if (m.type === "room:joined") {
        const prev = savedSeat(m.code);
        try {
          localStorage.setItem(
            seatKey(m.code),
            JSON.stringify({ token: m.token, name: prev?.name ?? pendingName }),
          );
        } catch {}
        set({ joined: { code: m.code, playerId: m.playerId } });
        pending?.resolve(m.code);
        pending = null;
      }
    };
  }

  function send(msg: object) {
    connect();
    if (ws?.readyState === 1) ws.send(JSON.stringify(msg));
    else queue.push(msg);
  }
  function rejoin() {
    const code = snap.joined?.code;
    if (!code) return;
    const s = savedSeat(code);
    if (s)
      send({
        type: "room:join",
        game: gameId,
        code,
        name: s.name,
        token: s.token,
      });
  }
  const request = (msg: object, name: string) =>
    new Promise<string>((resolve, reject) => {
      pendingName = name;
      pending = { resolve, reject };
      send(msg);
    });

  const client = {
    send,
    /** Resolves with the new room's code once the server has seated us. */
    createRoom: (name: string, options?: object) =>
      request({ type: "room:create", game: gameId, name, options }, name),
    joinRoom: (code: string, name: string) =>
      request({ type: "room:join", game: gameId, code, name }, name),
    /** Reclaim a saved seat (refresh / reconnect). Returns false when there is none. */
    resume(code: string) {
      const s = savedSeat(code);
      if (!s) return false;
      send({
        type: "room:join",
        game: gameId,
        code,
        name: s.name,
        token: s.token,
      });
      return true;
    },
    clearError: () => set({ error: null }),
    /** Close the connection and forget the current room (the saved seat stays for later). */
    leave() {
      const sock = ws;
      ws = null;
      queue = [];
      pending = null;
      snap = empty;
      subs.forEach((f) => f());
      sock?.close();
    },
    useGame: () =>
      useSyncExternalStore(
        (f) => {
          subs.add(f);
          return () => subs.delete(f);
        },
        () => snap,
        () => snap,
      ),
  };
  clients.push(client);
  return client;
}
export type GameClient<V> = ReturnType<typeof createGameClient<V>>;
