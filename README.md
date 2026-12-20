# Game Arcade

Candy Bingo + Color Code Duel + Battleship + Quoridor in one project, with a game listing page at `/`.

```
bun install
bun run dev:server   # game server (WebSocket) on :3001
bun run dev          # web app on :3000, proxies /ws to the game server
bun test             # game logic tests
```

## Layout

- `server/index.ts` – one WebSocket hub for every game (rooms, seats, reconnect, broadcast)
- `server/core.ts` – the `GameServer` interface each game implements
- `server/games/<game>/` – pure game logic (`game.ts`), its tests, and the adapter (`index.ts`)
- `src/lib/socket.ts` – generic client: `createGameClient("<game>")`
- `src/lib/games.ts` – catalog that drives the listing page
- `src/components/` – shared UI (NameForm, GameHome, GameJoin, InviteLobby, …)
- `src/routes/<game>/-shared/` – game-specific UI, client and hooks (the `-` prefix keeps TanStack Router from treating them as routes)
- `src/routes/` – `/`, `/bingo/*`, `/duel/*`, `/battleship/*`, `/quoridor/*`

## Adding a game

1. `server/games/<id>/` implementing `GameServer`, register it in `server/games/index.ts`
2. `src/routes/<id>/` routes, with the UI + client in `src/routes/<id>/-shared/`
3. Add an entry to `src/lib/games.ts`
