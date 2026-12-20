import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { completedLines } from "$/games/bingo/game";
import confetti from "canvas-confetti";
import { Connecting } from "~/components/Connecting";
import { BackLink } from "~/components/BackLink";
import { ErrorNote } from "~/components/ErrorNote";
import { InviteLobby } from "~/components/InviteLobby";
import { useStartSound } from "~/lib/sounds";
import { useRoomSession } from "~/lib/useRoomSession";
import { Board } from "./Board";
import { bingoClient, type PlayerView, type RoomView } from "./client";
import { bingoSounds } from "./sounds";

const COLORS = ["var(--color-candy-pink)", "var(--color-candy-teal)"];
const shuffle = () => {
  const a = Array.from({ length: 25 }, (_, i) => i + 1);
  for (let i = 24; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const send = bingoClient.send;

export function BingoRoom({ code }: { code: string }) {
  const { state, error } = useRoomSession(bingoClient, "bingo", code);
  useStartSound(bingoSounds, state?.phase === "playing");

  if (!state)
    return (
      <div className="space-y-4 pt-4">
        <BackLink />
        <Connecting error={error} />
      </div>
    );
  const me = state.players.find((p) => p.id === state.you)!;
  const opp = state.players.find((p) => p.id !== state.you);
  const myColor = COLORS[state.players.indexOf(me)];
  const paused =
    state.phase === "playing" && state.players.some((p) => !p.connected);

  return (
    <div className="space-y-4 pt-4">
      <BackLink />
      <ErrorNote>{error}</ErrorNote>
      {state.phase === "lobby" && (
        <InviteLobby game="bingo" code={state.code} />
      )}
      {state.phase === "setup" && <Setup me={me} opp={opp} color={myColor} />}
      {(state.phase === "playing" || state.phase === "finished") && (
        <Play
          state={state}
          me={me}
          opp={opp!}
          color={myColor}
          paused={paused}
        />
      )}
    </div>
  );
}

function Setup({
  me,
  opp,
  color,
}: {
  me: PlayerView;
  opp?: PlayerView;
  color: string;
}) {
  const [cells, setCells] = useState<(number | null)[]>(
    me.board ?? Array(25).fill(null),
  );
  const next = useMemo(() => {
    for (let n = 1; n <= 25; n++) if (!cells.includes(n)) return n;
    return null;
  }, [cells]);
  const full = next === null;
  const [shuffleKey, setShuffleKey] = useState(0);
  const update = (c: (number | null)[]) => {
    setCells(c);
    if (!c.includes(null)) send({ type: "board:submit", board: c });
  };
  return (
    <>
      <p className="text-center text-lg font-bold">
        Tap squares to place (tap again to undo){" "}
        <span style={{ color }}>{next ?? "✓"}</span>, or randomize.
      </p>
      <Board
        cells={cells}
        color={color}
        disabled={me.ready}
        placing
        shuffleKey={shuffleKey}
        onTap={(_, i) =>
          update(cells.map((c, j) => (j === i ? (c == null ? next : null) : c)))
        }
      />
      <div className="flex gap-2">
        <button
          className="btn bg-candy-yellow !text-candy-ink flex-1 !px-2"
          disabled={me.ready}
          onClick={() => {
            setShuffleKey((k) => k + 1);
            update(shuffle());
          }}
        >
          Randomize
        </button>
        <button
          className="btn bg-neutral-btn flex-1 !px-2"
          disabled={me.ready || cells.every((c) => c == null)}
          onClick={() => setCells(Array(25).fill(null))}
        >
          Clear
        </button>
        <button
          className="btn bg-candy-pink flex-1 !px-2"
          disabled={!full || me.ready}
          onClick={() => send({ type: "board:ready" })}
        >
          {me.ready ? "Ready ✓" : "Ready"}
        </button>
      </div>
      <p className="text-center font-bold opacity-70">
        {opp?.name}: {opp?.ready ? "ready!" : "building…"}
      </p>
    </>
  );
}

function Play({
  state,
  me,
  opp,
  color,
  paused,
}: {
  state: RoomView;
  me: PlayerView;
  opp: PlayerView;
  color: string;
  paused: boolean;
}) {
  const called = useMemo(
    () => new Set<number>(state.calledNumbers),
    [state.calledNumbers],
  );
  const myTurn = state.turnPlayerId === me.id;
  const finished = state.phase === "finished";
  const myLines = useMemo(
    () => new Set<number>(completedLines(me.board!, called).flat()),
    [me.board, called],
  );
  const prev = useRef({ me: me.lines, opp: opp.lines });
  useEffect(() => {
    if (
      (me.lines > prev.current.me || opp.lines > prev.current.opp) &&
      !finished
    )
      confetti({
        particleCount: 40,
        spread: 70,
        startVelocity: 25,
        scalar: 0.8,
        shapes: ["star"],
        colors: ["#ff4fa3", "#14c9b8", "#ffd23f"],
        origin: { y: 0.4 },
        disableForReducedMotion: true,
      });
    prev.current = { me: me.lines, opp: opp.lines };
  }, [me.lines, opp.lines, finished]);
  const last: number | undefined = state.calledNumbers.at(-1);
  useEffect(() => {
    if (!finished || !state.winnerId) return;
    bingoSounds.play(
      state.winnerId === "draw" || state.winnerId === me.id ? "win" : "lose",
    );
    confetti({
      particleCount: 160,
      spread: 90,
      origin: { y: 0.6 },
      disableForReducedMotion: true,
    });
  }, [finished, state.winnerId, me.id]);
  const winner =
    state.winnerId === "draw"
      ? "It's a draw!"
      : state.winnerId === me.id
        ? "You win! 🏆"
        : `${opp.name} wins!`;
  const win = (p: PlayerView) => new Set<number>((p.winningLines ?? []).flat());
  return (
    <>
      <div className="flex justify-between font-extrabold">
        {[me, opp].map((p, k) => (
          <div
            key={p.id}
            className="text-lg"
            style={{ color: COLORS[state.players.indexOf(p)] }}
          >
            {p.name}
            {k === 0 ? " (you)" : ""}: {p.lines}/5
            <div className="bg-fg/10 mt-1 h-2 w-28 rounded-full">
              <div
                className="h-2 rounded-full transition-all"
                style={{
                  width: `${p.lines * 20}%`,
                  background: COLORS[state.players.indexOf(p)],
                }}
              />
            </div>
          </div>
        ))}
      </div>
      {finished ? (
        <motion.p
          initial={{ scale: 0 }}
          animate={{ scale: 1, y: [0, -12, 0] }}
          transition={{
            scale: { type: "spring" },
            y: { repeat: Infinity, duration: 1 },
          }}
          className="text-center text-4xl font-extrabold"
        >
          {winner}
        </motion.p>
      ) : (
        <motion.p
          animate={myTurn ? { scale: [1, 1.08, 1] } : {}}
          transition={{ repeat: Infinity, duration: 1 }}
          className="text-center text-xl font-extrabold"
        >
          {paused
            ? "Waiting for opponent to reconnect…"
            : myTurn
              ? "Your turn — tap a number!"
              : `${opp.name}'s turn`}
        </motion.p>
      )}
      <div className="flex h-16 items-center justify-center">
        <AnimatePresence mode="wait">
          {last != null && (
            <motion.div
              key={last}
              initial={{ y: -50, scale: 0.4, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", bounce: 0.6 }}
              className="bg-candy-yellow text-candy-ink grid h-14 w-14 place-items-center rounded-full text-2xl font-extrabold shadow-[0_4px_0_rgba(43,27,77,.3)]"
            >
              {last}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <Board
        cells={me.board!}
        called={called}
        color={color}
        dim={!myTurn && !finished}
        highlight={myLines}
        disabled={!myTurn || paused || finished}
        onTap={(n) => {
          bingoSounds.play("submit");
          send({ type: "game:pick", number: n });
        }}
      />
      {finished && opp.board && (
        <>
          <p className="text-center font-bold">{opp.name}'s board</p>
          <Board
            cells={opp.board}
            called={called}
            color={COLORS[state.players.indexOf(opp)]}
            highlight={win(opp)}
          />
          <button
            className="btn bg-candy-teal w-full"
            disabled={me.rematch}
            onClick={() => send({ type: "game:rematch" })}
          >
            {me.rematch
              ? `Waiting for ${opp.name}…`
              : opp.rematch
                ? `Accept ${opp.name}'s rematch`
                : "Rematch"}
          </button>
        </>
      )}
    </>
  );
}
