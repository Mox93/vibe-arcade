import confetti from "canvas-confetti";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import {
  WALLS_PER_PLAYER,
  getLegalMoves,
  makeWall,
  wallError,
  type WallOrientation,
} from "$/games/quoridor/game";
import { bob, pulse } from "~/lib/motion";
import { Board, PLAYER_COLORS } from "./Board";
import { quoridorClient, type QuoridorView } from "./client";
import { playQuoridorSound } from "./sounds";

const send = quoridorClient.send;
const CONFETTI = ["#ff4fa3", "#14c9b8", "#ffd23f"];

type Mode = "move" | "wall";

/** Game screen for both the playing and finished phases. */
export function Play({ st }: { st: QuoridorView }) {
  const reduce = useReducedMotion();
  const me = st.you;
  const [mp, op] = [st.players[me], st.players[1 - me]];
  const finished = st.phase === "finished";
  const paused = !finished && st.players.some((p) => !p.connected);
  const myTurn = st.turn === me && !finished && !paused;

  const [mode, setMode] = useState<Mode>("move");
  const [orientation, setOrientation] = useState<WallOrientation>("horizontal");
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => setAnchor(null), [st.turnNumber, mode, orientation]); // the server confirmed an action

  const canWall = mp.wallsRemaining > 0;
  const wallMode = mode === "wall" && myTurn && canWall;
  const moves = myTurn && mode === "move" ? getLegalMoves(st, me) : [];
  const wall =
    anchor && wallMode ? makeWall(orientation, anchor.x, anchor.y) : null;
  const err = wall ? wallError(st, me, wall) : null;

  // Once per game end (keyed on primitives so rematch clicks / reconnects don't refire it).
  const key = `${finished}:${st.winner}:${me}`;
  useEffect(() => {
    if (!finished) return;
    const won = st.winner === me;
    playQuoridorSound(won ? "win" : "lose");
    if (won)
      confetti({
        particleCount: 160,
        spread: 90,
        origin: { y: 0.6 },
        shapes: ["star"],
        colors: CONFETTI,
        disableForReducedMotion: true,
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const status = paused
    ? "Waiting for opponent to reconnect…"
    : myTurn
      ? mode === "move"
        ? "Your turn: move your pawn"
        : canWall
          ? "Your turn: place a wall"
          : "You're out of walls"
      : `${op.nickname}'s turn`;

  return (
    <>
      <div className="grid grid-cols-2 items-start gap-3">
        {st.players.map((p, i) => (
          <div
            key={i}
            className={`min-w-0 font-extrabold ${i === 1 ? "text-right" : ""}`}
            style={{ color: PLAYER_COLORS[i] }}
          >
            <div className="truncate text-lg">
              {p.nickname}
              {i === me ? " (you)" : ""}
              {!p.connected && " · offline"}
            </div>
            <div className="text-sm">
              {p.wallsRemaining} {p.wallsRemaining === 1 ? "wall" : "walls"}{" "}
              left
            </div>
            <div
              aria-hidden
              className={`mt-1 flex gap-0.5 ${i === 1 ? "justify-end" : ""}`}
            >
              {Array.from({ length: WALLS_PER_PLAYER }, (_, k) => (
                <span
                  key={k}
                  className="h-2 w-1.5 rounded-sm"
                  style={{
                    background:
                      k < p.wallsRemaining
                        ? PLAYER_COLORS[i]
                        : "color-mix(in srgb, currentColor 15%, transparent)",
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {finished ? (
        <motion.p
          initial={reduce ? false : { scale: 0 }}
          animate={reduce ? {} : { scale: 1, y: [0, -12, 0] }}
          transition={{
            scale: { type: "spring" },
            y: { repeat: Infinity, duration: 1 },
          }}
          className="text-center text-4xl font-extrabold"
        >
          {st.winner === me
            ? "You win! 🏆"
            : `${st.players[st.winner ?? 0].nickname} wins!`}
        </motion.p>
      ) : (
        <div aria-live="polite" className="text-center">
          <motion.p
            key={`${st.turn}-${paused}`}
            {...pulse(reduce, myTurn)}
            className="text-xl font-extrabold"
          >
            {status}
          </motion.p>
        </div>
      )}

      <Board
        players={st.players}
        walls={st.walls}
        you={me}
        moves={moves}
        onMove={(destination) => {
          playQuoridorSound("submit");
          send({ type: "pawn:move", destination });
        }}
        wallMode={wallMode}
        preview={wall ? { wall, ok: !err } : null}
        onAnchor={(x, y) => setAnchor({ x, y })}
      />

      {!finished && (
        <div
          className={`space-y-3 transition-opacity ${myTurn ? "" : "opacity-60"}`}
        >
          <div
            role="radiogroup"
            aria-label="Action"
            className="bg-fg/10 flex rounded-2xl p-1"
          >
            {(["move", "wall"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                disabled={!myTurn || (m === "wall" && !canWall)}
                onClick={() => setMode(m)}
                className={`min-h-11 flex-1 rounded-xl px-2 font-extrabold disabled:opacity-50 ${mode === m ? "bg-candy-pink text-white shadow-[0_3px_0_rgba(43,27,77,.35)]" : ""}`}
              >
                {m === "move" ? "Move pawn" : "Place wall"}
              </button>
            ))}
          </div>
          {wallMode && (
            <>
              <p
                className="min-h-6 text-center text-sm font-bold"
                role="status"
              >
                {!anchor
                  ? "Tap a dot on the board to preview a wall"
                  : (err ?? "Looks good!")}
              </p>
              <div className="flex gap-2">
                <button
                  className="btn bg-neutral-btn flex-1 px-2!"
                  onClick={() =>
                    setOrientation((o) =>
                      o === "horizontal" ? "vertical" : "horizontal",
                    )
                  }
                >
                  Rotate ({orientation === "horizontal" ? "━" : "┃"})
                </button>
                <button
                  className="btn bg-candy-pink flex-1 px-2!"
                  disabled={!wall || !!err}
                  onClick={() => {
                    if (!wall || err) return;
                    playQuoridorSound("submit");
                    send({
                      type: "wall:place",
                      x: wall.x,
                      y: wall.y,
                      orientation: wall.orientation,
                    });
                  }}
                >
                  Place wall
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {finished &&
        (mp.rematch ? (
          <div className="space-y-3">
            <motion.p
              {...bob(reduce)}
              className="text-center text-lg font-extrabold"
            >
              Waiting for {op.nickname}…
            </motion.p>
            <button className="btn bg-candy-teal w-full" disabled>
              Rematch
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {op.rematch && (
              <p className="text-center text-lg font-extrabold">
                {op.nickname} wants a rematch!
              </p>
            )}
            <button
              className="btn bg-candy-teal w-full"
              onClick={() => send({ type: "game:rematch" })}
            >
              {op.rematch ? "Accept rematch" : "Rematch"}
            </button>
          </div>
        ))}
    </>
  );
}
