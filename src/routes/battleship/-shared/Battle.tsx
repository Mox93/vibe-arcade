import confetti from "canvas-confetti";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import {
  cellLabel,
  isSunk,
  shipName,
  type Ship,
} from "$/games/battleship/game";
import { bob, dropIn, pulse } from "~/lib/motion";
import { battleshipClient, type BattleshipView } from "./client";
import { FleetStatus } from "./FleetStatus";
import { Grid, type CellView } from "./Grid";
import { playBattleshipSound } from "./sounds";

const send = battleshipClient.send;
const COLORS = ["var(--color-candy-pink)", "var(--color-candy-teal)"];
const CONFETTI = ["#ff4fa3", "#14c9b8", "#ffd23f"];

/** Battle and game-over screen: enemy waters (tap a cell, then Fire) above your own fleet. */
export function Battle({ st }: { st: BattleshipView }) {
  const reduce = useReducedMotion();
  const me = st.you;
  const [mp, op] = [st.players[me], st.players[1 - me]];
  const finished = st.phase === "finished";
  const myTurn = st.turn === me && !finished;
  const [target, setTarget] = useState<number | null>(null);
  const [firing, setFiring] = useState(false);
  useEffect(() => {
    setTarget(null);
    setFiring(false);
  }, [st.turnNumber]); // the server confirmed a shot

  // Once per game end (keyed on primitives so rematch clicks / reconnects don't refire it).
  const key = `${finished}:${st.winner}:${me}`;
  useEffect(() => {
    if (!finished) return;
    const won = st.winner === me;
    playBattleshipSound(won ? "win" : "lose");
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

  const byCell = (ships: Ship[]) => {
    const m = new Map<number, Ship>();
    ships.forEach((s) => s.cells.forEach((c) => m.set(c, s)));
    return m;
  };
  const myShips = byCell(mp.ships);
  const enemyShips = byCell(op.ships); // sunk ships only, until the game is over
  const myShots = new Map(mp.shotsFired.map((s) => [s.cell, s]));
  const theirShots = new Map(op.shotsFired.map((s) => [s.cell, s]));

  const enemyCell = (i: number): CellView => {
    const shot = myShots.get(i),
      ship = enemyShips.get(i);
    return {
      shot: shot?.result,
      sunk: !!shot && !!ship && isSunk(ship),
      ship: finished && !!ship && !shot, // revealed only after the game
      mark: target === i ? "target" : undefined,
    };
  };
  const ownCell = (i: number): CellView => {
    const shot = theirShots.get(i),
      ship = myShips.get(i);
    return {
      shot: shot?.result,
      sunk: !!shot && !!ship && isSunk(ship),
      ship: !!ship,
    };
  };

  const fire = () => {
    if (target == null || !myTurn || firing) return;
    setFiring(true);
    setTimeout(() => setFiring(false), 800); // guards double taps; the turn change resets it sooner
    playBattleshipSound("submit");
    send({ type: "shot:fire", cell: target });
  };

  const last = st.last;
  const who = last && (last.by === me ? "You" : st.players[last.by].nickname);
  const lastText =
    last &&
    (last.sunk
      ? `${who} sank the ${shipName(last.sunk)}! 💥`
      : last.result === "hit"
        ? `${who} hit ${cellLabel(last.cell)}!`
        : `${who} missed ${cellLabel(last.cell)}`);
  const winText =
    st.winner === me
      ? "You win! 🏆"
      : `${st.players[st.winner ?? 0].nickname} wins!`;

  return (
    <>
      <div className="grid grid-cols-2 items-start gap-3">
        {st.players.map((p, i) => {
          const sank = st.players[1 - i].sunk.length;
          return (
            <div
              key={i}
              className={`min-w-0 font-extrabold ${i === 1 ? "text-right" : ""}`}
              style={{ color: COLORS[i] }}
            >
              <div className="truncate text-lg">
                {p.nickname}
                {i === me ? " (you)" : ""}
                {!p.connected && " · offline"}
              </div>
              <div className="text-sm">sunk {sank}/5</div>
              <div className="bg-fg/10 mt-1 h-2 rounded-full">
                <div
                  className="h-2 rounded-full transition-all"
                  style={{ width: `${sank * 20}%`, background: COLORS[i] }}
                />
              </div>
            </div>
          );
        })}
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
          {winText}
        </motion.p>
      ) : (
        <div aria-live="polite" className="text-center">
          <motion.p
            key={st.turn}
            {...pulse(reduce, myTurn)}
            className="text-xl font-extrabold"
          >
            {myTurn ? "Your turn: pick a target!" : `${op.nickname}'s turn`}
          </motion.p>
        </div>
      )}

      <div className="flex h-12 items-center justify-center">
        <AnimatePresence mode="wait">
          {last && (
            <motion.div
              key={st.turnNumber}
              {...dropIn(reduce)}
              exit={{ opacity: 0 }}
              className="bg-candy-yellow text-candy-ink rounded-full px-4 py-2 text-center font-extrabold shadow-[0_4px_0_rgba(43,27,77,.3)]"
            >
              {lastText}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <section className="space-y-2">
        <h2 className="text-center font-extrabold">
          {finished ? `${op.nickname}'s fleet` : "Enemy waters"}
        </h2>
        <div
          className={`transition-opacity ${!myTurn && !finished ? "opacity-60" : ""}`}
        >
          <Grid
            label="Enemy waters"
            cell={enemyCell}
            onCell={setTarget}
            disabled={!myTurn}
          />
        </div>
        {!finished && (
          <button
            className="btn bg-candy-pink w-full"
            disabled={!myTurn || target == null || firing}
            onClick={fire}
          >
            {target == null ? "Pick a target" : `Fire at ${cellLabel(target)}!`}
          </button>
        )}
        <FleetStatus sunk={op.sunk} />
      </section>

      <section className="space-y-2">
        <h2 className="text-center font-extrabold">Your fleet</h2>
        <Grid label="Your fleet" cell={ownCell} />
        <FleetStatus sunk={mp.sunk} ships={mp.ships} />
      </section>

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
