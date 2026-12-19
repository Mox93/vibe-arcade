# Vibe Arcade — Platform & Gamification Technical Specification

**Status:** Proposed
**Scope:** Platform foundations, guest identity, match history, progression, competitive ratings, leaderboards, and shared game experience
**Persistence:** PostgreSQL
**Initial identity model:** Anonymous guest profiles
**Initial game coverage:** All games registered in Vibe Arcade

---

## 1. Goals

Build a shared platform layer that provides persistent player identity, match records, statistics, progression, and competitive rankings without requiring individual games to implement these features independently.

### 1.1 Functional requirements

1. Players can use Vibe Arcade without registration.
2. Each guest has a persistent player identity across browser sessions on the same device.
3. Players can customize their nickname and avatar.
4. All games use the same match lifecycle and result-persistence pipeline.
5. Completed matches are recorded in PostgreSQL.
6. Players earn XP and unlock achievements.
7. Players have a level and a global XP ranking.
8. Each game has its own competitive rating and leaderboard.
9. Players can inspect their profiles, statistics, achievements, and match history.
10. Players can navigate back to the arcade from every game screen.
11. New games can integrate with the platform through a defined contract rather than implementing platform functionality themselves.

### 1.2 Non-goals

The initial implementation does not include:

- Mandatory registration or account authentication.
- Cross-device guest synchronization.
- Friends, private messaging, or social feeds.
- Tournaments or matchmaking queues.
- Paid features or monetization.
- Persistent recovery of an active game after a server restart.
- Complex competitive ranking systems such as Glicko-2 or TrueSkill.

The architecture should leave room for these features without requiring a redesign.

---

## 2. Architectural principles

### 2.1 Ownership boundaries

The platform owns:

- Player identity and profiles.
- Match lifecycle and persistence.
- Player statistics.
- XP and levels.
- Achievements.
- Competitive ratings.
- Leaderboards.
- Shared navigation and player-facing platform UI.

Individual games own:

- Game rules and mechanics.
- Game-specific room state.
- Valid player actions.
- Win, loss, and draw determination.
- Game-specific result metadata.
- Game-specific instructions and presentation.

A game must never directly update player XP, ratings, achievements, or aggregate statistics.

### 2.2 High-level architecture

```text
                    VIBE ARCADE
                         |
              +----------+----------+
              |                     |
          Frontend               Backend
              |                     |
      +-------+-------+     +-------+---------+
      |               |     |                 |
   Platform UI     Game UI  Platform Services  Game Servers
      |               |     |                 |
      |               |     +-----------------+
      |               |              |
      |               |         PostgreSQL
      |               |              |
      +-------+-------+--------------+
              |
        Shared contracts
```

The existing shared WebSocket server and `GameServer` abstraction should remain the foundation. Platform services should be introduced around them rather than replacing the game architecture.

### 2.3 Suggested backend modules

```text
server/
├── core.ts
├── index.ts
│
├── platform/
│   ├── identity/
│   │   ├── guest-service.ts
│   │   └── identity-middleware.ts
│   │
│   ├── matches/
│   │   ├── match-service.ts
│   │   ├── match-result-service.ts
│   │   └── match-lifecycle.ts
│   │
│   ├── progression/
│   │   ├── xp-service.ts
│   │   ├── level-service.ts
│   │   └── achievement-service.ts
│   │
│   ├── ratings/
│   │   ├── rating-service.ts
│   │   └── elo.ts
│   │
│   ├── statistics/
│   │   └── statistics-service.ts
│   │
│   └── leaderboards/
│       └── leaderboard-service.ts
│
├── persistence/
│   ├── database.ts
│   ├── repositories/
│   └── migrations/
│
└── games/
    ├── bingo/
    ├── duel/
    ├── battleship/
    └── ...
```

The exact directory names can follow existing conventions. The important part is maintaining the ownership boundaries.

---

## 3. Guest identity

### 3.1 Requirements

A guest player must have a persistent identity independent of any particular room or game.

The following concepts must remain separate:

- `playerId`: permanent identity of the guest profile.
- `sessionToken`: credential used to authenticate the guest.
- `seatToken`: credential used to recover a particular room seat.
- `roomCode`: identifier of a multiplayer room.

A player may participate in multiple matches while retaining the same player identity. A seat token must never be treated as a player ID.

### 3.2 Guest creation

On the first visit:

1. Frontend requests `POST /api/guest`.
2. Backend generates a UUID for the player.
3. Backend generates a cryptographically random session token.
4. Backend stores the player and a hash of the session token.
5. Backend returns the public player profile.
6. Backend sets the session token in an HTTP-only cookie.

Subsequent requests authenticate using the cookie.

Suggested cookie properties:

- `HttpOnly`
- `Secure` in production
- `SameSite=Lax`
- Restricted path
- Appropriate expiration

The raw session token must never be stored in PostgreSQL.

The WebSocket handshake must authenticate the same guest identity. Do not accept a client-provided `playerId` as proof of identity.

### 3.3 Session recovery

On application startup:

```text
GET /api/me
    |
    +-- Valid session --> Return existing profile
    |
    +-- Invalid/missing session --> Create guest
```

If the user clears browser data, the guest identity may be lost. This is an expected limitation of the initial guest-only model.

Do not expose an endpoint that allows a caller to retrieve or claim an arbitrary player ID without proving possession of its session credential.

### 3.4 Profile model

```typescript
interface PlayerProfile {
  id: string;
  nickname: string;
  avatarId: string | null;

  xp: number;
  level: number;

  createdAt: string;
  updatedAt: string;
}
```

Nickname requirements:

- Trim whitespace.
- Enforce a reasonable length, for example 2–20 characters.
- Reject empty values and unsupported control characters.
- Apply server-side validation.
- Do not require global nickname uniqueness in the initial release.

Nicknames are display names, not authentication credentials.

---

## 4. PostgreSQL data model

Use UUID primary keys, `TIMESTAMPTZ` timestamps, foreign keys, and migrations.

The database is the source of truth for persistent platform data.

### 4.1 `players`

Stores guest profiles.

| Column     | Type        | Notes       |
| ---------- | ----------- | ----------- |
| id         | UUID        | Primary key |
| nickname   | VARCHAR(20) | Required    |
| avatar_id  | TEXT        | Nullable    |
| total_xp   | BIGINT      | Default 0   |
| level      | INTEGER     | Default 1   |
| created_at | TIMESTAMPTZ | Required    |
| updated_at | TIMESTAMPTZ | Required    |

### 4.2 `guest_sessions`

Stores authentication credentials for guest profiles.

| Column     | Type        | Notes         |
| ---------- | ----------- | ------------- |
| id         | UUID        | Primary key   |
| player_id  | UUID        | FK to players |
| token_hash | TEXT        | Unique        |
| created_at | TIMESTAMPTZ | Required      |
| expires_at | TIMESTAMPTZ | Required      |
| revoked_at | TIMESTAMPTZ | Nullable      |

Index `player_id` and `expires_at`. Expired and revoked sessions should be periodically cleaned up.

### 4.3 `matches`

Stores platform-level match records.

| Column      | Type        | Notes                      |
| ----------- | ----------- | -------------------------- |
| id          | UUID        | Primary key                |
| game_id     | TEXT        | Registered game identifier |
| room_code   | TEXT        | Unique room identifier     |
| status      | TEXT        | Match lifecycle status     |
| result      | JSONB       | Normalized result          |
| started_at  | TIMESTAMPTZ | Nullable                   |
| finished_at | TIMESTAMPTZ | Nullable                   |
| created_at  | TIMESTAMPTZ | Required                   |

Suggested statuses:

```typescript
type MatchStatus =
  "waiting" | "active" | "completed" | "abandoned" | "expired" | "interrupted";
```

A match row should be created when a room is created. This allows the platform to track room lifecycle even if a match never reaches completion.

### 4.4 `match_players`

Stores the participants and their outcomes.

| Column            | Type    | Notes                        |
| ----------------- | ------- | ---------------------------- |
| match_id          | UUID    | FK to matches                |
| player_id         | UUID    | FK to players                |
| nickname_snapshot | TEXT    | Nickname at match time       |
| outcome           | TEXT    | Win, loss, draw, or none     |
| score             | JSONB   | Optional game-specific score |
| rating_before     | INTEGER | Nullable                     |
| rating_after      | INTEGER | Nullable                     |
| rating_delta      | INTEGER | Nullable                     |

Primary key: `(match_id, player_id)`.

The nickname snapshot ensures historical match records remain understandable even when players change their nicknames.

### 4.5 `player_stats`

Stores aggregate statistics per player and game.

| Column             | Type        | Notes           |
| ------------------ | ----------- | --------------- |
| player_id          | UUID        | FK to players   |
| game_id            | TEXT        | Game identifier |
| games_played       | INTEGER     | Default 0       |
| wins               | INTEGER     | Default 0       |
| losses             | INTEGER     | Default 0       |
| draws              | INTEGER     | Default 0       |
| current_win_streak | INTEGER     | Default 0       |
| best_win_streak    | INTEGER     | Default 0       |
| updated_at         | TIMESTAMPTZ | Required        |

Primary key: `(player_id, game_id)`.

Overall statistics can be derived by aggregating across games. Avoid storing redundant totals until query performance demonstrates a need.

### 4.6 `player_ratings`

Stores competitive ratings independently for each game.

| Column      | Type        | Notes           |
| ----------- | ----------- | --------------- |
| player_id   | UUID        | FK to players   |
| game_id     | TEXT        | Game identifier |
| rating      | INTEGER     | Default 1000    |
| games_rated | INTEGER     | Default 0       |
| updated_at  | TIMESTAMPTZ | Required        |

Primary key: `(player_id, game_id)`.

A player therefore has a separate rating for Battleship, Bingo, Quoridor, and every other rated game.

### 4.7 `xp_transactions`

XP must be represented as an auditable transaction ledger.

| Column     | Type        | Notes                  |
| ---------- | ----------- | ---------------------- |
| id         | UUID        | Primary key            |
| player_id  | UUID        | FK to players          |
| match_id   | UUID        | Nullable FK to matches |
| event_key  | TEXT        | Idempotency key        |
| amount     | INTEGER     | XP awarded             |
| reason     | TEXT        | Reward reason          |
| created_at | TIMESTAMPTZ | Required               |

Add a unique constraint on `event_key`.

The player's current XP is the accumulated result of these transactions. The `players.total_xp` column is a cached aggregate maintained in the same transaction for efficient reads.

### 4.8 `achievements`

Stores achievement definitions.

| Column      | Type    | Notes                    |
| ----------- | ------- | ------------------------ |
| id          | TEXT    | Stable identifier        |
| name        | TEXT    | Display name             |
| description | TEXT    | Display description      |
| icon        | TEXT    | Optional icon identifier |
| criteria    | JSONB   | Achievement condition    |
| is_active   | BOOLEAN | Default true             |

Achievement definitions should be seeded through migrations or a controlled seed process.

### 4.9 `player_achievements`

Stores unlocked achievements.

| Column         | Type        | Notes                  |
| -------------- | ----------- | ---------------------- |
| player_id      | UUID        | FK to players          |
| achievement_id | TEXT        | FK to achievements     |
| unlocked_at    | TIMESTAMPTZ | Required               |
| match_id       | UUID        | Nullable FK to matches |

Primary key: `(player_id, achievement_id)`.

### 4.10 Important indexes

At minimum:

```sql
CREATE INDEX idx_matches_game_finished
  ON matches (game_id, finished_at DESC)
  WHERE status = 'completed';

CREATE INDEX idx_match_players_player
  ON match_players (player_id, match_id);

CREATE INDEX idx_player_stats_game
  ON player_stats (game_id, wins DESC);

CREATE INDEX idx_player_ratings_game
  ON player_ratings (game_id, rating DESC);

CREATE INDEX idx_xp_transactions_player
  ON xp_transactions (player_id, created_at DESC);

CREATE INDEX idx_player_achievements_player
  ON player_achievements (player_id, unlocked_at DESC);
```

The XP leaderboard can initially query `players.total_xp`. Add pagination and deterministic tie-breaking.

---

## 5. Shared game integration contract

Every game must integrate with the platform through a shared contract.

Avoid having each game independently implement database operations or progression rules.

### 5.1 Normalized result

```typescript
type MatchOutcome = "win" | "loss" | "draw";

interface GameResult {
  status: "completed";

  winnerId: string | null;

  reason: "normal" | "forfeit" | "timeout";

  participants: Array<{
    playerId: string;
    outcome: MatchOutcome;
    score?: Record<string, unknown>;
  }>;

  metadata?: Record<string, unknown>;
}
```

`winnerId` is null for a draw.

Every participant must be represented exactly once. The server must validate that participant IDs correspond to actual room seats.

Game-specific metadata can be persisted as JSONB, but platform services must not depend on its internal structure.

### 5.2 Game definition

Extend the existing game-server abstraction rather than replacing it.

An illustrative contract:

```typescript
interface GameDefinition<TRoom> {
  id: string;

  metadata: GameMetadata;

  createRoom(options: CreateRoomOptions): TRoom;

  getResult(room: TRoom): GameResult | null;

  getAbandonmentResult?(room: TRoom, playerId: string): GameResult | null;

  getPlayerStats?(room: TRoom, playerId: string): Record<string, unknown>;
}
```

The exact types should be adapted to the existing generic `GameServer` interface.

### 5.3 Contract requirements

Every registered game must:

1. Have a stable unique `gameId`.
2. Expose a normalized result.
3. Identify all match participants.
4. Determine win/loss/draw outcomes on the server.
5. Declare whether it supports a forfeit result.
6. Provide enough information for the platform to process match completion.
7. Use the shared platform match lifecycle.

The game registry should be the source of truth for supported game IDs and metadata. Avoid maintaining separate manually synchronized game ID unions.

---

## 6. Match lifecycle and persistence

### 6.1 Lifecycle

```text
Room created
     |
     v
Match: waiting
     |
     v
Players join
     |
     v
Match: active
     |
     +--------------------------+
     |                          |
     v                          v
Game completes              Player leaves
     |                          |
     v                          v
Get normalized result      Apply game forfeit policy
     |                          |
     +------------+-------------+
                  |
                  v
          Persist final result
                  |
                  v
          Match: completed
                  |
                  v
       Update stats and ratings
                  |
                  v
           Award XP
                  |
                  v
        Evaluate achievements
                  |
                  v
       Publish result to clients
```

### 6.2 Match creation

When a room is created:

- Generate a match UUID.
- Insert a `matches` record with `waiting` status.
- Associate the room code and game ID.
- Add the creator to `match_players`.
- Associate the authenticated guest identity with the room seat.

When the second player joins, add the participant and transition the match to `active`.

The room code must remain separate from the match UUID.

### 6.3 Match completion

The game server must call a platform-level completion service when the game reaches a terminal state.

Suggested service:

```typescript
interface MatchCompletionService {
  completeMatch(
    matchId: string,
    result: GameResult,
  ): Promise<MatchCompletionSummary>;
}
```

The service must:

1. Load and lock the match record.
2. Verify the match is eligible for completion.
3. Validate the result and participant list.
4. Persist the normalized result.
5. Update participant outcomes.
6. Update player statistics.
7. Calculate competitive rating changes.
8. Create XP transactions.
9. Update total XP and levels.
10. Evaluate achievements.
11. Mark the match completed.
12. Commit all changes atomically.

All these operations must happen in one database transaction.

### 6.4 Idempotency

This is a critical requirement.

A result may be submitted more than once due to:

- Duplicate game events.
- Reconnection.
- Multiple server callbacks.
- Delayed asynchronous operations.
- A rematch or room transition.

The system must guarantee that a match can only be processed once.

Use:

- `SELECT ... FOR UPDATE` on the match row.
- A status check before processing.
- Unique constraints on XP transaction event keys.
- Unique constraints on achievement unlocks.
- Database transactions.

If a match is already completed, return its existing completion summary without changing any player data.

### 6.5 Abandoned and expired matches

Define consistent behavior:

| Situation                              | Match status                        |                    XP |  Rating |
| -------------------------------------- | ----------------------------------- | --------------------: | ------: |
| Room expires before match starts       | expired                             |                  None |    None |
| Both players disconnect and timeout    | abandoned                           |                  None |    None |
| Player forfeits during an active match | completed, if game supports forfeit | Normal result rewards | Updated |
| Server restarts during an active match | interrupted                         |                  None |    None |
| Normal game completion                 | completed                           |        Normal rewards | Updated |

A temporary disconnect must not immediately count as a forfeit.

Use a configurable reconnection grace period, initially 60 seconds. The game-specific forfeit policy determines whether a disconnected player eventually loses.

### 6.6 Room cleanup

Add:

- `createdAt`
- `startedAt`
- `lastActivityAt`
- `finishedAt`
- `expiresAt`

Suggested initial policies:

- Waiting rooms expire after 30 minutes without activity.
- Active rooms remain available while players are connected or within the reconnection grace period.
- Finished rooms are removed from memory after a short retention period, for example 5 minutes.
- The database match record remains available permanently unless a retention policy is introduced later.

These values should be configurable.

### 6.7 Active match recovery limitation

The initial implementation does not persist complete game state snapshots.

Therefore, after a process restart:

- In-memory room state is lost.
- Existing seat tokens cannot restore the lost game.
- Waiting and active database match records must be marked `interrupted` during startup recovery.
- Interrupted matches do not award XP or competitive rating.

This is an explicit initial limitation, not an accidental behavior.

Durable active-match recovery can be introduced later using versioned game-state snapshots.

---

## 7. XP and levels

### 7.1 Initial XP rules

Use the following starting values:

| Activity                             |        XP |
| ------------------------------------ | --------: |
| Complete a match                     |       +10 |
| Win a match                          | +15 bonus |
| Draw a match                         |  +5 bonus |
| First completed match of the UTC day |  +5 bonus |

Examples:

- Normal loss: 10 XP.
- Normal win: 25 XP.
- Draw: 15 XP.
- First match of the day and a win: 30 XP.

The first-match-of-the-day bonus must be awarded only once per player per UTC day.

### 7.2 Reward restrictions

Do not award XP for:

- Creating a room.
- Joining a room without completing a match.
- Repeatedly sending the same result.
- Abandoned matches.
- Interrupted matches.
- Invalid or unverified results.

Forfeits should use the same completion reward rules as other completed matches unless product balancing later changes this.

### 7.3 Level calculation

Use a centralized level calculation function.

Initial threshold proposal:

| Level | Total XP required |
| ----- | ----------------: |
| 1     |                 0 |
| 2     |               100 |
| 3     |               250 |
| 4     |               450 |
| 5     |               700 |

For subsequent levels, use a configurable progression formula rather than hardcoding every level.

The backend is authoritative for level calculation.

### 7.4 XP service

```typescript
interface XpReward {
  playerId: string;
  amount: number;
  reason: string;
  eventKey: string;
  matchId?: string;
}

interface XpService {
  award(reward: XpReward): Promise<void>;
}
```

The service must be transaction-aware. It must not independently commit when called from match completion.

---

## 8. Competitive ratings

XP ranking and competitive ranking are separate systems.

- XP measures platform activity and progression.
- Competitive rating measures performance within a particular game.

### 8.1 Initial algorithm

Use standard Elo as the initial rating algorithm.

Initial rating: `1000`

Initial K-factor: `32`

For a two-player match:

```typescript
expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));

expectedB = 1 - expectedA;
```

Actual score:

| Outcome | Score |
| ------- | ----: |
| Win     |     1 |
| Draw    |   0.5 |
| Loss    |     0 |

New rating:

```typescript
newRatingA = ratingA + K * (actualA - expectedA);

newRatingB = ratingB + K * (actualB - expectedB);
```

Round ratings to integers.

### 8.2 Rating rules

- Ratings are independent per game.
- All initial games participate in competitive ranking.
- A player receives an initial rating of 1000 when their first rated match is processed.
- Only completed matches affect ratings.
- Abandoned and interrupted matches do not affect ratings.
- A forfeit affects ratings only when the game adapter produces a valid forfeit result.
- Repeated result processing must not change ratings again.

For the initial release, rated games must provide a two-player result. If a future game introduces teams or more than two competitors, its rating model must be explicitly designed rather than applying the two-player formula incorrectly.

### 8.3 Rating history

The match participant record stores `rating_before`, `rating_after`, and `rating_delta`.

This is sufficient for the initial release to display rating changes in match history.

A dedicated rating-event ledger can be introduced later if more detailed rating auditing is required.

---

## 9. Achievements

### 9.1 Initial achievements

| ID          | Name        | Condition                                            |
| ----------- | ----------- | ---------------------------------------------------- |
| first-steps | First Steps | Complete your first match                            |
| competitor  | Competitor  | Win 10 matches                                       |
| regular     | Regular     | Complete 50 matches                                  |
| unstoppable | Unstoppable | Win 5 consecutive matches                            |
| explorer    | Explorer    | Complete at least one match in every registered game |
| rivalry     | Rivalry     | Play 10 completed matches against the same opponent  |

### 9.2 Achievement evaluation

Achievements are evaluated after match statistics have been updated.

The achievement service should receive a platform event:

```typescript
interface MatchCompletedEvent {
  matchId: string;
  gameId: string;
  participants: GameResult["participants"];
}
```

The service evaluates eligible achievements for affected players and inserts newly unlocked achievements.

The unique `(player_id, achievement_id)` constraint prevents duplicate unlocks.

### 9.3 Game-specific achievements

Support game-specific achievements without requiring changes to the platform achievement engine.

A game-specific achievement may use:

- `gameId`
- A registered condition identifier
- A validated condition configuration

Avoid executing arbitrary JavaScript or SQL from achievement definitions.

For the initial release, platform-wide achievements are required. Game-specific achievements can be added through the same mechanism.

---

## 10. Leaderboards

### 10.1 XP leaderboard

Global leaderboard ordered by:

1. Total XP descending.
2. Level descending.
3. Account creation time ascending.

Expose pagination.

### 10.2 Competitive leaderboards

Each game has a separate leaderboard ordered by:

1. Rating descending.
2. Rated matches played descending.
3. Stable player ID as final deterministic tie-breaker.

Do not combine ratings from different games into a single competitive leaderboard.

### 10.3 Initial API responses

```typescript
interface LeaderboardEntry {
  rank: number;
  playerId: string;
  nickname: string;
  avatarId: string | null;
  score: number;
}
```

The API should return the ranking type and game ID where applicable.

For the initial release, leaderboard pages should use database pagination rather than loading all players into memory.

---

## 11. Backend API

Use the existing HTTP server infrastructure where possible. These endpoints are proposed additions.

### 11.1 Identity and profile

| Method | Endpoint          | Purpose                 |
| ------ | ----------------- | ----------------------- |
| POST   | `/api/guest`      | Create a guest identity |
| GET    | `/api/me`         | Get current profile     |
| PATCH  | `/api/me/profile` | Update nickname/avatar  |

### 11.2 Match history

| Method | Endpoint           | Purpose                 |
| ------ | ------------------ | ----------------------- |
| GET    | `/api/me/matches`  | Paginated match history |
| GET    | `/api/matches/:id` | Get match details       |

Match history supports:

- Cursor pagination.
- Optional game filter.
- Optional outcome filter.
- Newest-first ordering.

Players can only access their own private match history through `/api/me/matches`.

### 11.3 Statistics and progression

| Method | Endpoint                | Purpose                  |
| ------ | ----------------------- | ------------------------ |
| GET    | `/api/me/stats`         | Overall statistics       |
| GET    | `/api/me/stats/:gameId` | Per-game statistics      |
| GET    | `/api/me/progression`   | XP and level information |
| GET    | `/api/me/achievements`  | Unlocked achievements    |

### 11.4 Leaderboards

| Method | Endpoint                            | Purpose                          |
| ------ | ----------------------------------- | -------------------------------- |
| GET    | `/api/leaderboards/xp`              | Global XP leaderboard            |
| GET    | `/api/leaderboards/ratings/:gameId` | Per-game competitive leaderboard |

### 11.5 API requirements

- Authenticate player-specific endpoints using the guest session.
- Validate all request parameters.
- Enforce pagination limits.
- Return consistent error responses.
- Never accept XP, ratings, outcomes, or winners from clients as authoritative values.
- Apply rate limits to guest creation and profile updates.
- Validate request origins for cookie-authenticated state-changing requests.

---

## 12. WebSocket integration

The existing shared WebSocket architecture should remain.

### 12.1 Connection identity

On connection:

1. Authenticate the guest session.
2. Resolve `playerId`.
3. Attach the identity to the server-side connection context.
4. Associate the player with the relevant room seat.

Never trust a player ID included in an incoming game message.

### 12.2 Existing room protocol

Keep existing game-specific message types where possible.

Introduce shared platform events for:

```typescript
type PlatformServerEvent =
  | {
      type: "match:completed";
      matchId: string;
      result: GameResult;
    }
  | {
      type: "player:progression-updated";
      xp: number;
      level: number;
    }
  | {
      type: "player:achievement-unlocked";
      achievementId: string;
    };
```

The event payloads are notifications, not authoritative records. The client can refresh the relevant HTTP resource after receiving an event.

### 12.3 Validation

All incoming messages must be validated at runtime.

Use the existing validation approach if one exists; otherwise, introduce a shared schema validation library.

Validate:

- Message type.
- Payload structure.
- Room membership.
- Player authorization.
- Allowed action for the current game phase.
- Message size and rate limits.

---

## 13. Frontend architecture

Introduce a shared platform shell and reusable platform screens.

### 13.1 Suggested structure

```text
src/
├── components/
│   ├── arcade/
│   │   ├── ArcadeHeader.tsx
│   │   ├── PlayerMenu.tsx
│   │   └── Navigation.tsx
│   │
│   ├── profile/
│   │   ├── PlayerSummary.tsx
│   │   ├── PlayerStats.tsx
│   │   ├── XpProgress.tsx
│   │   └── AchievementList.tsx
│   │
│   ├── matches/
│   │   ├── MatchHistory.tsx
│   │   ├── MatchResult.tsx
│   │   └── MatchSummary.tsx
│   │
│   └── leaderboards/
│       └── Leaderboard.tsx
│
├── routes/
│   ├── index.tsx
│   ├── profile.tsx
│   ├── history.tsx
│   ├── leaderboard.tsx
│   └── ...
│
├── lib/
│   ├── api/
│   ├── identity.ts
│   └── platform.ts
│
└── games/
    ├── bingo/
    ├── duel/
    ├── battleship/
    └── ...
```

Adapt this to the existing routing conventions.

### 13.2 Shared arcade header

The shared header should appear on:

- Game listing.
- Game landing pages.
- Invite lobby.
- Active match screens.
- Finished match screens.
- Player profile and history screens.

It should provide:

- Arcade home navigation.
- Player identity/menu.
- XP and level summary.
- Access to profile and match history.

The header must work on narrow mobile layouts.

### 13.3 Navigation and leaving matches

Separate navigation from room lifecycle actions.

- Navigating to the game list does not automatically mean the player has forfeited.
- Leaving an active match is an explicit game action.
- Returning to the arcade should be available from every room screen.
- The browser Back button must have predictable behavior.
- A confirmation should be shown before abandoning an active match when the game supports forfeits.

The existing `BackLink` should be reused or generalized. The room components for Bingo, Duel, and Battleship must render the shared navigation.

### 13.4 Shared match result screen

Every game should use a shared result component after completion.

It should display:

- Win, loss, or draw.
- Participants.
- Game name.
- Match duration.
- XP earned.
- Current level and progress.
- Rating change.
- Newly unlocked achievements.
- Rematch action, where supported.
- Return to arcade action.

Game-specific result details can be rendered in a dedicated slot.

### 13.5 Profile screen

The profile should show:

- Nickname and avatar.
- Current level.
- Total XP.
- XP progress to the next level.
- Overall games played, wins, losses, and draws.
- Per-game statistics.
- Per-game competitive ratings.
- Unlocked achievements.
- Recent matches.

### 13.6 Match history screen

Support:

- Recent matches.
- Game filters.
- Outcome indicators.
- Opponent nicknames.
- Match date.
- XP gained.
- Rating change.
- Match detail navigation.

---

## 14. Game onboarding and experience improvements

All games should provide a consistent experience.

Required initial improvements:

- Instructions accessible before starting.
- Clear loading and joining states.
- Connection and reconnection indicators.
- Clear error messages and recovery actions.
- Responsive layouts.
- Consistent finished-match experience.
- Shared navigation.

The following can be implemented after the core platform work:

- First-time tutorials.
- Game categories and discovery.
- Sound preferences.
- Reduced-motion preferences.
- Advanced player statistics.

Game-specific instructions remain owned by each game. The platform owns their presentation and navigation.

---

## 15. Security and data integrity

The backend is authoritative for all competitive and progression data.

Required protections:

1. Guest sessions use unpredictable credentials.
2. Session tokens are stored hashed.
3. Player IDs are resolved server-side.
4. Seat tokens are separate from guest credentials.
5. Clients cannot submit authoritative match outcomes.
6. Match completion is idempotent.
7. XP and rating changes happen inside database transactions.
8. All WebSocket messages are runtime-validated.
9. Room actions require valid membership and authorization.
10. Profile updates are rate-limited.
11. Database queries use parameterized statements.
12. Nicknames and other user-controlled text are safely rendered.

Do not expose session tokens, token hashes, or private authentication data in logs.

---

## 16. Testing strategy

### 16.1 Unit tests

**Identity**

- Guest creation.
- Session validation.
- Expired session rejection.
- Session revocation.
- Nickname validation.

**Progression**

- XP calculation.
- First-match-of-day bonus.
- Level calculation.
- Duplicate XP prevention.
- Achievement condition evaluation.

**Ratings**

- Win calculation.
- Loss calculation.
- Draw calculation.
- Rating initialization.
- Repeated result prevention.

**Statistics**

- Win/loss/draw counters.
- Win streak updates.
- Best streak updates.
- Per-game aggregation.

### 16.2 Integration tests

**Database**

- Guest creation and session persistence.
- Match creation.
- Participant association.
- Match completion transaction.
- Rollback on failed completion.
- Duplicate completion requests.
- Achievement unlock uniqueness.
- Concurrent completion attempts.

**WebSocket**

- Guest authentication.
- Room creation and joining.
- Seat recovery.
- Invalid message rejection.
- Unauthorized action rejection.
- Disconnect and reconnect.
- Forfeit behavior.
- Room expiration.

### 16.3 End-to-end tests

At minimum:

1. New visitor receives a guest identity.
2. Refreshing the browser retains the identity.
3. Player changes nickname.
4. Player creates a room.
5. Another guest joins.
6. Players complete a match.
7. Match appears in both players' histories.
8. XP and ratings update correctly.
9. Achievement unlocks appear.
10. Leaderboards reflect the updates.
11. Returning to the arcade works from every game phase.
12. Repeated result events do not duplicate rewards.

### 16.4 Regression requirement

Every registered game must pass the shared platform integration test suite.

Adding a new game should require implementing its game contract and tests, not rewriting platform services.

---

## 17. Implementation phases

### Phase 1 — Platform foundations

**Objective:** Establish identity, persistence, and a consistent match lifecycle.

Tasks:

- [ ] Add PostgreSQL connection and migration infrastructure.
- [ ] Create the initial database schema.
- [ ] Implement guest identity and session authentication.
- [ ] Integrate guest identity with WebSocket connections.
- [ ] Separate player IDs from room seat tokens.
- [ ] Introduce the normalized game result contract.
- [ ] Add match creation and participant persistence.
- [ ] Implement match completion and idempotency.
- [ ] Implement room expiration and disconnect policies.
- [ ] Add shared arcade navigation.
- [ ] Add database and WebSocket integration tests.
- [ ] Integrate Bingo, Duel, and Battleship.

**Acceptance criteria:**

- Guest identity survives browser refreshes.
- All existing games use the same identity model.
- Completed matches survive server restarts.
- Match completion cannot be processed twice.
- Room cleanup works without affecting completed match history.
- Players can return to the arcade from every game screen.

### Phase 2 — Player progression

**Objective:** Make player activity persistent and visible.

Tasks:

- [ ] Implement XP transaction ledger.
- [ ] Implement level calculation.
- [ ] Implement first-match-of-day bonus.
- [ ] Implement player statistics.
- [ ] Implement achievement definitions and evaluation.
- [ ] Add profile API.
- [ ] Add match history API.
- [ ] Build player profile screen.
- [ ] Build match history screen.
- [ ] Build shared match result screen.
- [ ] Integrate progression events with all games.

**Acceptance criteria:**

- Every completed match awards the correct XP.
- XP is never duplicated.
- Levels are calculated consistently.
- Statistics are correct per player and per game.
- Achievements unlock exactly once.
- Match history shows correct outcomes and rewards.
- The match result screen works across all games.

### Phase 3 — Competitive ranking and leaderboards

**Objective:** Introduce a competitive ranking system independent of XP.

Tasks:

- [ ] Implement Elo calculation.
- [ ] Persist per-game ratings.
- [ ] Store rating changes in match participant records.
- [ ] Add global XP leaderboard.
- [ ] Add per-game rating leaderboards.
- [ ] Add leaderboard pagination.
- [ ] Build leaderboard UI.
- [ ] Add concurrent rating-update tests.

**Acceptance criteria:**

- Every initial game has an independent rating.
- Ratings update only after valid completed matches.
- Draws are handled correctly.
- Duplicate match processing cannot change ratings twice.
- XP and competitive leaderboards remain separate.
- Leaderboard ordering is deterministic.

### Phase 4 — Experience and polish

**Objective:** Improve discovery, accessibility, and retention.

Tasks:

- [ ] Add game instructions and onboarding.
- [ ] Add game categories and discovery.
- [ ] Add sound preferences.
- [ ] Add reduced-motion preferences.
- [ ] Improve loading and connection states.
- [ ] Add advanced statistics.
- [ ] Add game-specific achievements.
- [ ] Improve mobile and tablet layouts.

**Acceptance criteria:**

- All games have accessible instructions.
- Shared preferences are consistent across games.
- Core platform screens work on supported screen sizes.
- New games can provide their own onboarding and achievements without modifying the platform's core architecture.

---

## 18. Recommended implementation order

Although the roadmap has four phases, some work should be sequenced more tightly:

1. PostgreSQL schema and migration infrastructure.
2. Guest identity and WebSocket authentication.
3. Shared game result contract.
4. Match creation, completion, and idempotency.
5. Room lifecycle and navigation.
6. Integration of all existing games.
7. XP, levels, and statistics.
8. Achievements and profile/history UI.
9. Elo ratings and leaderboards.
10. Experience improvements.

This order establishes the data and identity foundations before building UI that depends on them.

---

## 19. Definition of done

The platform foundation is considered complete when:

- Every player has a persistent guest identity.
- Every game uses the shared identity and match contracts.
- All completed matches are stored in PostgreSQL.
- Match completion is transactional and idempotent.
- Player statistics are available across all games.
- XP and levels work across all games.
- Achievements unlock reliably.
- Competitive ratings are maintained independently per game.
- XP and rating leaderboards are available.
- Shared navigation and match results are used by every game.
- Platform-level integration and end-to-end tests pass.

---

## 20. Key architectural decisions summary

| Concern                      | Decision                          |
| ---------------------------- | --------------------------------- |
| Identity                     | Anonymous guest profiles          |
| Authentication               | Random guest session credential   |
| Database                     | PostgreSQL                        |
| Player ID                    | UUID, independent of room seat    |
| Match persistence            | Platform-level normalized records |
| Active room state            | In-memory initially               |
| Match recovery after restart | Mark interrupted; no rewards      |
| XP                           | Shared across all games           |
| Levels                       | Based on total XP                 |
| Competitive rating           | Elo, separate per game            |
| XP leaderboard               | Global                            |
| Competitive leaderboard      | Per game                          |
| Achievements                 | Platform-wide initially           |
| Game integration             | Shared typed game contract        |
| Match processing             | Transactional and idempotent      |
| Authority                    | Server authoritative              |

**Core principle:** Games own their rules. The platform owns players, matches, progression, ratings, and the shared experience.
