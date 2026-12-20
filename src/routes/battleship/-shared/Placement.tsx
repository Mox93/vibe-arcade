import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import {
  FLEET,
  SIZE,
  layout,
  orientationOf,
  type Orientation,
  type ShipId,
} from "$/games/battleship/game";
import { bob } from "~/lib/motion";
import { battleshipClient, type BattleshipView } from "./client";
import { Grid, type CellView } from "./Grid";

const send = battleshipClient.send;

/** In-bounds part of a ship footprint, used to show *why* a spot is invalid. */
const clipped = (start: number, length: number, o: Orientation) =>
  Array.from({ length }, (_, k) => {
    const x = (start % SIZE) + (o === "h" ? k : 0);
    const y = Math.floor(start / SIZE) + (o === "v" ? k : 0);
    return x < SIZE && y < SIZE ? y * SIZE + x : -1;
  }).filter((c) => c >= 0);

export function Placement({ st }: { st: BattleshipView }) {
  const reduce = useReducedMotion();
  const me = st.players[st.you];
  const opp = st.players[1 - st.you];
  const mine = me.ships;
  const [sel, setSel] = useState<ShipId>(FLEET[0].id);
  const [pendingO, setPendingO] = useState<Orientation>("h"); // orientation for a ship that isn't placed yet
  const [hover, setHover] = useState<number | null>(null);

  const cur = mine.find((s) => s.id === sel);
  const orient = cur ? orientationOf(cur) : pendingO;
  const length = FLEET.find((f) => f.id === sel)!.length;
  const owner = new Map<number, ShipId>();
  mine.forEach((s) => s.cells.forEach((c) => owner.set(c, s.id)));
  const complete = mine.length === FLEET.length;

  const oppLine = (
    <p className="text-center font-bold opacity-70">
      {opp.nickname}: {opp.ready ? "ready!" : "placing ships…"}
    </p>
  );

  if (me.ready)
    return (
      <>
        <motion.div
          {...bob(reduce)}
          className="border-fg/15 bg-card rounded-2xl border-4 p-4 text-center"
        >
          <p className="text-lg font-extrabold">
            Fleet locked in! Waiting for {opp.nickname}…
          </p>
        </motion.div>
        <Grid label="Your fleet" cell={(i) => ({ ship: owner.has(i) })} />
        {oppLine}
      </>
    );

  // Preview of where the selected ship would go (local only; the server decides).
  const marks = new Map<number, "ok" | "bad">();
  if (hover != null) {
    const ok = layout(mine, sel, hover, orient);
    (ok ?? clipped(hover, length, orient)).forEach((c) =>
      marks.set(c, ok ? "ok" : "bad"),
    );
  }
  const cell = (i: number): CellView => ({
    ship: owner.has(i),
    mark: marks.get(i) ?? (owner.get(i) === sel ? "target" : undefined),
  });

  const onCell = (i: number) => {
    setHover(null);
    const other = owner.get(i);
    if (other === sel) return;
    if (other) return setSel(other); // tap another placed ship to pick it up
    if (!layout(mine, sel, i, orient)) return;
    send({ type: "ship:place", ship: sel, cell: i, orientation: orient });
    if (!cur)
      setSel(
        FLEET.find((f) => f.id !== sel && !mine.some((s) => s.id === f.id))
          ?.id ?? sel,
      ); // on to the next unplaced ship
  };
  const rotate = () => {
    const next: Orientation = orient === "h" ? "v" : "h";
    if (!cur) return setPendingO(next);
    if (layout(mine, sel, cur.cells[0], next))
      send({
        type: "ship:place",
        ship: sel,
        cell: cur.cells[0],
        orientation: next,
      });
  };

  return (
    <>
      <p className="text-center text-lg font-bold">
        Pick a ship, then tap the board to place it
      </p>
      <div
        role="radiogroup"
        aria-label="Ships"
        className="grid grid-cols-5 gap-1.5"
      >
        {FLEET.map((f) => {
          const on = sel === f.id;
          const placed = mine.some((s) => s.id === f.id);
          return (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setSel(f.id)}
              className={`bg-card text-fg min-h-11 rounded-2xl border-4 px-1 py-1 text-center text-[11px] leading-tight font-extrabold ${on ? "border-candy-pink ring-candy-yellow ring-4" : "border-fg/15"}`}
            >
              <span className="block">{f.name}</span>
              <span className="block opacity-70">
                {f.length} {placed ? "✓" : ""}
              </span>
            </button>
          );
        })}
      </div>
      <Grid
        label="Your board"
        cell={cell}
        onCell={onCell}
        onHover={setHover}
        onLeave={() => setHover(null)}
      />
      <div className="flex gap-2">
        <button className="btn bg-neutral-btn flex-1 !px-2" onClick={rotate}>
          Rotate
        </button>
        <button
          className="btn bg-neutral-btn flex-1 !px-2"
          disabled={!cur}
          onClick={() => send({ type: "ship:remove", ship: sel })}
        >
          Remove
        </button>
      </div>
      <div className="flex gap-2">
        <button
          className="btn bg-candy-yellow !text-candy-ink flex-1 !px-2"
          onClick={() => send({ type: "fleet:randomize" })}
        >
          Randomize
        </button>
        <button
          className="btn bg-candy-pink flex-1 !px-2"
          disabled={!complete}
          onClick={() => send({ type: "fleet:confirm" })}
        >
          Ready
        </button>
      </div>
      {oppLine}
    </>
  );
}
