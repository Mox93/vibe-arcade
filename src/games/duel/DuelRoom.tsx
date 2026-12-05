import confetti from "canvas-confetti";
import { useEffect, useState, type DragEvent } from "react";
import { Connecting } from "~/components/Connecting";
import { ErrorNote } from "~/components/ErrorNote";
import { InviteLobby } from "~/components/InviteLobby";
import { useRoomSession } from "~/lib/useRoomSession";
import { duelClient, type DuelView } from "./client";
import { Peg } from "./Peg";

type Draft = (number | null)[];
type PlayerView = DuelView["players"][number];
const send = duelClient.send;
const NUMS_KEY = "duel:nums";
const reducedMotion = () =>
  typeof matchMedia !== "undefined" &&
  matchMedia("(prefers-reduced-motion:reduce)").matches;
const emptyDraft = (n: number): Draft => Array(n).fill(null);
const over = (e: DragEvent, on: boolean) =>
  e.currentTarget.classList.toggle("over", on);

export function DuelRoom({ code }: { code: string }) {
  const { state: st, error } = useRoomSession(duelClient, "duel", code);

  const n = st?.slots ?? 4;
  const [draft, setDraft] = useState<Draft>(emptyDraft(n));
  const [sel, setSel] = useState(0);
  const [pop, setPop] = useState(-1);
  const [randKey, setRandKey] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [nums, setNums] = useState(false);
  const [order, setOrder] = useState<Record<number, number[]>>({}); // per-column history order (local view only)
  const [rematchSlots, setRematchSlots] = useState(0);
  useEffect(() => {
    try {
      setNums(localStorage.getItem(NUMS_KEY) === "1");
    } catch { }
  }, []);

  // Each new phase starts with a clean draft and history order.
  const status = st?.status;
  useEffect(() => {
    setDraft(emptyDraft(n));
    setSel(0);
    setPop(-1);
    setOrder({});
  }, [status, n]);

  // Confetti once when a game ends.
  const result = st?.result,
    you = st?.you;
  useEffect(() => {
    if (status !== "finished" || !result || reducedMotion()) return;
    if (result.type === "draw") {
      confetti({
        particleCount: 100,
        angle: 60,
        spread: 70,
        origin: { x: 0, y: 0.7 },
      });
      confetti({
        particleCount: 100,
        angle: 120,
        spread: 70,
        origin: { x: 1, y: 0.7 },
      });
    } else if (result.winner === you)
      confetti({ particleCount: 200, spread: 100, origin: { y: 0.6 } });
  }, [status, result, you]);

  if (!st) return <Connecting error={error} />;
  const me = st.you,
    pl = st.players,
    mine = st.status === "playing" && st.turn === me;
  const full = draft.every(Boolean);
  const toggleNums = () =>
    setNums((v) => {
      try {
        localStorage.setItem(NUMS_KEY, v ? "0" : "1");
      } catch { }
      return !v;
    });

  // ----- draft editing -----
  const put = (c: number) => {
    const d = [...draft];
    d[sel] = c;
    setDraft(d);
    setPop(sel);
    for (let k = 1; k <= n; k++) {
      const j = (sel + k) % n;
      if (!d[j]) {
        setSel(j);
        break;
      }
    }
  };
  const clear = () => {
    setDraft(emptyDraft(n));
    setSel(0);
    setPop(-1);
  };
  const randomize = () => {
    setDraft(
      Array.from({ length: n }, () => 1 + Math.floor(Math.random() * (n + 1))),
    );
    setPop(-1);
    setRandKey((k) => k + 1);
  };
  const shake = () => {
    setShaking(true);
    setTimeout(() => setShaking(false), 400);
  };
  const submitSecret = () =>
    full ? send({ type: "secret:submit", secret: draft }) : shake();
  const submitGuess = () => {
    if (!full) return shake();
    send({ type: "guess:submit", guess: draft });
    clear();
  };
  const loadRow = (i: number, k: number) => {
    if (mine) {
      setDraft([...pl[i].guesses[k].guess]);
      setSel(0);
      setPop(-1);
    }
  };

  // ----- drag & drop -----
  const dragPeg = (e: DragEvent, c: number) => {
    e.stopPropagation();
    e.dataTransfer.setData("text/plain", "c:" + c);
    e.dataTransfer.effectAllowed = "copy";
  };
  const dragRow = (e: DragEvent, i: number, k: number) => {
    e.dataTransfer.setData("text/plain", `r:${i}:${k}`);
    e.dataTransfer.effectAllowed = "copy";
  };
  const dropSlot = (e: DragEvent, idx: number) => {
    e.preventDefault();
    over(e, false);
    const [t, a, b] = e.dataTransfer.getData("text/plain").split(":");
    if (t === "c") {
      const d = [...draft];
      d[idx] = +a;
      setDraft(d);
      setPop(idx);
    } else if (t === "r") {
      const g = pl[+a]?.guesses[+b];
      if (g) {
        setDraft([...g.guess]);
        setPop(-1);
      }
    }
  };
  const orderFor = (i: number, len: number) => {
    const o = (order[i] ?? []).filter((k) => k < len);
    for (let k = 0; k < len; k++) if (!o.includes(k)) o.push(k);
    return o;
  };
  const dropRow = (e: DragEvent, i: number, k: number) => {
    over(e, false);
    const [t, a, b] = e.dataTransfer.getData("text/plain").split(":");
    if (t !== "r" || +a !== i) return;
    e.preventDefault();
    const o = orderFor(i, pl[i].guesses.length),
      from = o.indexOf(+b),
      to = o.indexOf(k);
    if (from !== to) {
      o.splice(from, 1);
      o.splice(to, 0, +b);
    }
    setOrder({ ...order, [i]: o });
  };

  // ----- pieces -----
  const slots = (
    <div className={shaking ? "shake" : ""}>
      {draft.map((c, i) => (
        <Peg
          key={`${randKey}-${i}`}
          n={c}
          nums={nums}
          sel={i === sel}
          pop={i === pop}
          style={
            randKey
              ? { animation: `duel-pop .4s ${i * 0.08}s both` }
              : undefined
          }
          onClick={() => {
            setSel(i);
            setPop(-1);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDragEnter={(e) => over(e, true)}
          onDragLeave={(e) => over(e, false)}
          onDrop={(e) => dropSlot(e, i)}
        />
      ))}
    </div>
  );
  const palette = (
    <div className="pal">
      {Array.from({ length: n + 1 }, (_, i) => (
        <Peg
          key={i}
          n={i + 1}
          nums={nums}
          onClick={() => put(i + 1)}
          draggable
          onDragStart={(e) => dragPeg(e, i + 1)}
        />
      ))}
    </div>
  );
  const history = (p: PlayerView, i: number) => (
    <div className="col" style={{ borderTop: `6px solid var(--p${i})` }}>
      <b>
        {p.nickname}
        {me === i ? " (you)" : ""}
        {!p.connected && " · offline"}
      </b>
      {p.guesses.length === 0 && (
        <div>
          <small>No guesses yet</small>
        </div>
      )}
      {orderFor(i, p.guesses.length).map((k) => {
        const g = p.guesses[k];
        return (
          <div
            key={k}
            className={`row ${mine ? "can" : ""}`}
            draggable
            onDragStart={(e) => dragRow(e, i, k)}
            onDragOver={(e) => e.preventDefault()}
            onDragEnter={(e) => over(e, true)}
            onDragLeave={(e) => over(e, false)}
            onDrop={(e) => dropRow(e, i, k)}
            onClick={mine ? () => loadRow(i, k) : undefined}
            title={
              mine
                ? "Drag onto your slots to copy it, onto another row to reorder, or tap to copy"
                : "Drag onto another row to reorder"
            }
          >
            <span style={{ opacity: 0.6, cursor: "grab" }}>⋮⋮</span>
            {g.guess.map((c, j) => (
              <Peg
                key={j}
                n={c}
                nums={nums}
                sm
                draggable={mine}
                onDragStart={mine ? (e) => dragPeg(e, c) : undefined}
              />
            ))}
            <span style={{ width: 70 }}>
              {Array.from({ length: g.exact }, (_, j) => (
                <i
                  key={j}
                  className="fb ex"
                  title="Exact: right color, right position"
                />
              ))}
              {Array.from({ length: g.misplaced }, (_, j) => (
                <i
                  key={j}
                  className="fb mi"
                  title="Misplaced: right color, wrong position"
                />
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
  const histories = (
    <div className="cols">{pl.map((p, i) => history(p, i))}</div>
  );
  const legend = (
    <p style={{ fontSize: ".9rem" }}>
      <i className="fb ex" /> exact: right color &amp; position &nbsp;{" "}
      <i className="fb mi" /> misplaced: right color, wrong position
      <br />↕ Drag history rows up or down to group similar guesses (only
      changes your own view).{" "}
      <button className="dbtn" onClick={() => setOrder({})}>
        ↺ Reset order
      </button>
    </p>
  );
  const reveal = (p: PlayerView) => (
    <div className="card">
      <b>{p.nickname}'s code</b>
      <br />
      {(p.secret ?? []).map((c, k) => (
        <span
          key={k}
          className="flip"
          style={{ animationDelay: `${k * 0.25}s` }}
        >
          <Peg n={c} nums={nums} />
        </span>
      ))}
    </div>
  );

  return (
    <div className="duel space-y-2 pt-2">
      <ErrorNote>{error}</ErrorNote>

      {st.status === "lobby" && <InviteLobby game="duel" code={st.code} />}

      {st.status === "setup" && pl[me] &&
        (pl[me].ready ? (
          <div className="card">
            <p>Code locked in! Waiting for {pl[1 - me]?.nickname ?? "opponent"}…</p>
            <div className="bob">
              {(pl[me].secret ?? []).map((c, i) => (
                <Peg key={i} n={c} nums={nums} />
              ))}
            </div>
          </div>
        ) : (
          <div className="card">
            <p>Build your secret code</p>
            {slots}
            {palette}
            <button className="dbtn" onClick={clear}>
              Clear
            </button>
            <button className="dbtn" onClick={randomize}>
              🎲 Randomize
            </button>
            <button className="dbtn" disabled={!full} onClick={submitSecret}>
              Ready!
            </button>
          </div>
        ))}

      {st.status === "playing" && renderPlaying()}

      {st.status === "finished" && st.result && renderFinished()}

      {st.status !== "lobby" && (
        <button className="dbtn" onClick={toggleNums}>
          {nums ? "🎨 Show colors" : "🔢 Show numbers"}
        </button>
      )}
    </div>
  );

  // Plain render helpers (not components) so drag targets keep their identity between renders.
  function renderPlaying() {
    const eq = st!.firstSolver !== undefined;
    const fresh =
      st!.round === 1 && pl[0].guesses.length + pl[1].guesses.length === 0;
    return (
      <>
        <div
          className={`banner ${eq ? "eq" : ""}`}
          style={{ background: `var(--p${st!.turn})` }}
        >
          {eq && "⚡ EQUALIZER! "}
          {mine ? "Your turn" : `${pl[st!.turn].nickname}'s turn`} · Round{" "}
          {st!.round}
        </div>
        {fresh && (
          <>
            <div className="coin">🪙</div>
            <p>{pl[st!.first].nickname} goes first!</p>
          </>
        )}
        {mine ? (
          <div className="card palp">
            {slots}
            {palette}
            <button className="dbtn" onClick={clear}>
              Clear
            </button>
            <button className="dbtn" disabled={!full} onClick={submitGuess}>
              Submit guess
            </button>
            <p style={{ fontSize: ".85rem", margin: 6 }}>
              💡 Drag a past guess (or a single peg) from the history into your
              slots, or tap a row to copy it.
            </p>
          </div>
        ) : (
          <p className="bob">Waiting for {pl[st!.turn].nickname}…</p>
        )}
        {legend}
        {histories}
      </>
    );
  }

  function renderFinished() {
    const r = st!.result!,
      won = r.winner === me,
      opp = pl[1 - me];
    const next = rematchSlots || st!.slots;
    return (
      <>
        <div
          className="banner"
          style={{
            background:
              r.type === "draw" ? "#8b5cf6" : won ? "#22c55e" : "#64748b",
          }}
        >
          {r.type === "draw"
            ? "🤝 It's a draw!"
            : won
              ? "🏆 You cracked it — you win!"
              : `😊 ${pl[r.winner!].nickname} wins. Good game!`}
        </div>
        <div className="cols">
          <div>{reveal(pl[0])}</div>
          <div>{reveal(pl[1])}</div>
        </div>
        {legend}
        {histories}
        {pl[me].rematch ? (
          <p>Waiting for opponent… ({st!.rematchSlots} slots)</p>
        ) : opp.rematch ? (
          <>
            <p>
              {opp.nickname} wants a rematch with {st!.rematchSlots} slots!
            </p>
            <button
              className="dbtn"
              onClick={() => send({ type: "game:rematch" })}
            >
              ✅ Accept rematch
            </button>
          </>
        ) : (
          <p>
            Next game:{" "}
            <select
              className="dselect"
              value={next}
              onChange={(e) => setRematchSlots(+e.target.value)}
            >
              {[4, 5].map((k) => (
                <option key={k} value={k}>
                  {k} slots · {k + 1} colors
                </option>
              ))}
            </select>{" "}
            <button
              className="dbtn"
              onClick={() => send({ type: "game:rematch", slots: next })}
            >
              🔄 Rematch
            </button>
          </p>
        )}
      </>
    );
  }
}
