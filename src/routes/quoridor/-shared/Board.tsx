import { motion, useReducedMotion } from "motion/react";
import {
  N,
  WALL_N,
  goalRow,
  type Position,
  type Wall,
} from "$/games/quoridor/game";
import { place } from "~/lib/motion";

export const PLAYER_COLORS = [
  "var(--color-candy-pink)",
  "var(--color-candy-teal)",
];

/** 17 tracks: odd ones are the thin gaps where walls live. */
const TRACKS = Array.from({ length: 2 * N - 1 }, (_, i) =>
  i % 2 ? "minmax(0,0.3fr)" : "minmax(0,1fr)",
).join(" ");

/** Position of a wall's grid area, in display coordinates (1-based grid lines). */
const wallArea = (w: Wall, dx: number, dy: number) =>
  w.orientation === "horizontal"
    ? { gridColumn: `${2 * dx + 1} / span 3`, gridRow: `${2 * dy + 2}` }
    : { gridColumn: `${2 * dx + 2}`, gridRow: `${2 * dy + 1} / span 3` };

/**
 * The 9x9 board. It's rotated 180° for player 1 so everyone's own pawn starts at the bottom;
 * `c` maps display<->board cells and `a` maps display<->board wall anchors (both are involutions).
 */
export function Board({
  players,
  walls,
  you,
  moves,
  onMove,
  wallMode,
  preview,
  onAnchor,
}: {
  players: { position: Position }[];
  walls: Wall[];
  you: number;
  /** Cells the player may step to right now (empty when it isn't their move). */
  moves: Position[];
  onMove: (p: Position) => void;
  wallMode: boolean;
  preview?: { wall: Wall; ok: boolean } | null;
  onAnchor: (x: number, y: number) => void;
}) {
  const reduce = useReducedMotion();
  const flip = you === 0;
  const c = (v: number) => (flip ? N - 1 - v : v);
  const a = (v: number) => (flip ? WALL_N - 1 - v : v);
  const canMove = new Set(moves.map((m) => `${m.x},${m.y}`));
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);

  return (
    <div
      role="group"
      aria-label="Quoridor board"
      className="bg-fg/10 relative grid aspect-square w-full touch-manipulation rounded-2xl p-2"
      style={{ gridTemplateColumns: TRACKS, gridTemplateRows: TRACKS }}
    >
      {range(N).flatMap((dy) =>
        range(N).map((dx) => {
          const x = c(dx),
            y = c(dy);
          const owner = players.findIndex(
            (p) => p.position.x === x && p.position.y === y,
          );
          const goalOf = [0, 1].find((i) => goalRow(i) === y);
          const can = canMove.has(`${x},${y}`);
          const cls =
            "relative grid place-items-center rounded-md border-2 border-fg/50 bg-card";
          const style = {
            gridColumn: 2 * dx + 1,
            gridRow: 2 * dy + 1,
            background:
              goalOf == null
                ? undefined
                : `color-mix(in srgb, ${PLAYER_COLORS[goalOf]} 16%, var(--color-card))`,
          };
          const pawn =
            owner >= 0 ? (
              <motion.span
                key={`${owner}-${x}-${y}`}
                {...place(reduce)}
                aria-hidden
                className={`size-[70%] rounded-full shadow-[0_3px_0_rgba(43,27,77,.3)] ${owner === you ? "ring-candy-yellow ring-4" : ""}`}
                style={{ background: PLAYER_COLORS[owner] }}
              />
            ) : can ? (
              <span
                aria-hidden
                className="bg-candy-yellow size-1/3 rounded-full"
              />
            ) : null;
          return can ? (
            <button
              key={`${dx}-${dy}`}
              type="button"
              aria-label={`Move to column ${x + 1}, row ${y + 1}`}
              onClick={() => onMove({ x, y })}
              className={`${cls} border-candy-yellow! ring-candy-yellow cursor-pointer ring-2`}
              style={style}
            >
              {pawn}
            </button>
          ) : (
            <div
              key={`${dx}-${dy}`}
              className={cls}
              style={style}
              role={owner >= 0 ? "img" : undefined}
              aria-label={
                owner >= 0
                  ? `${owner === you ? "Your" : "Opponent's"} pawn, column ${x + 1}, row ${y + 1}`
                  : undefined
              }
            >
              {pawn}
            </div>
          );
        }),
      )}

      {walls.map((w) => (
        <motion.div
          key={w.id}
          {...place(reduce)}
          role="img"
          aria-label={`${w.orientation} wall`}
          className="bg-fg z-10 rounded-full shadow-[0_2px_0_rgba(43,27,77,.3)]"
          style={wallArea(w, a(w.x), a(w.y))}
        />
      ))}

      {preview && (
        <div
          aria-hidden
          className={`z-10 rounded-full ${preview.ok ? "bg-candy-yellow" : "bg-[var(--color-peg-1)] opacity-70"}`}
          style={wallArea(preview.wall, a(preview.wall.x), a(preview.wall.y))}
        />
      )}

      {wallMode &&
        range(WALL_N).flatMap((dy) =>
          range(WALL_N).map((dx) => (
            <div
              key={`i${dx}-${dy}`}
              className="relative z-20"
              style={{ gridColumn: 2 * dx + 2, gridRow: 2 * dy + 2 }}
            >
              <button
                type="button"
                aria-label={`Wall corner, column ${a(dx) + 1}, row ${a(dy) + 1}`}
                onClick={() => onAnchor(a(dx), a(dy))}
                className="absolute top-1/2 left-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
              >
                <span aria-hidden className="bg-fg/60 size-2 rounded-full" />
              </button>
            </div>
          )),
        )}
    </div>
  );
}
