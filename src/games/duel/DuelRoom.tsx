import confetti from "canvas-confetti";
import { useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { BackLink } from "~/components/BackLink";
import { Connecting } from "~/components/Connecting";
import { ErrorNote } from "~/components/ErrorNote";
import { InviteLobby } from "~/components/InviteLobby";
import { useRoomSession } from "~/lib/useRoomSession";
import { duelClient, type DuelView } from "./client";
import { Peg } from "./Peg";
import { playDuelSound, preloadDuelSounds } from "./sounds";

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
  const [order, setOrder] = useState<Record<number, number[]>>({});
  const [rematchSlots, setRematchSlots] = useState(0);
  const prevStatus = useRef<DuelView["status"] | undefined>(undefined);
  useEffect(() => {
    try {
      setNums(localStorage.getItem(NUMS_KEY) === "1");
    } catch {}
    preloadDuelSounds();
  }, []);

  const status = st?.status;
  useEffect(() => {
    setDraft(emptyDraft(n));
    setSel(0);
    setPop(-1);
    setOrder({});
  }, [status, n]);

  const result = st?.result,
    you = st?.you;
  // SFX + confetti only on status transitions (not every room:state refresh).
  useEffect(() => {
    const was = prevStatus.current;
    prevStatus.current = status;
    if (status === "playing" && was !== "playing") playDuelSound("start");
    if (status !== "finished" || was === "finished" || !result) return;
    if (result.type === "draw" || result.winner === you) playDuelSound("win");
    else playDuelSound("lose");
    if (reducedMotion()) return;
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
      } catch {}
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
    playDuelSound("submit");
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
    <div className={`slots ${shaking ? "shake" : ""}`}>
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

  const composer = (
    title: string,
    primary: { label: string; onClick: () => void },
    opts?: { extras?: ReactNode; docked?: boolean },
  ) => (
    <div className={`${opts?.docked ? "dock" : "card"} palp`}>
      <p>{title}</p>
      {slots}
      {palette}
      <div className="actions">
        <button type="button" className="dbtn ghost" onClick={clear}>
          Clear
        </button>
        <button type="button" className="dbtn ghost" onClick={randomize}>
          Randomize
        </button>
      </div>
      <button
        type="button"
        className="dbtn primary"
        disabled={!full}
        onClick={primary.onClick}
      >
        {primary.label}
      </button>
      {opts?.extras}
    </div>
  );

  // Mobile: you first. Desktop: seat order (class desktop-seats restores order).
  const seatOrder =
    me === 1 ? ([1, 0] as const) : ([0, 1] as const);

  const history = (p: PlayerView, i: number) => (
    <div
      className="col"
      data-seat={i}
      style={{ borderTop: `6px solid var(--p${i})` }}
    >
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
                ? "Tap to copy, or drag onto slots / another row"
                : "Drag onto another row to reorder"
            }
          >
            <span className="grip" aria-hidden>
              ⋮⋮
            </span>
            <span className="pegs">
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
            </span>
            <span
              className="fb-badge"
              title={`${g.exact} exact, ${g.misplaced} misplaced`}
            >
              <span className="n">
                <i className="fb ex" />
                {g.exact}
              </span>
              <span className="n">
                <i className="fb mi" />
                {g.misplaced}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );

  const histories = (
    <div className="cols you-first desktop-seats">
      {seatOrder.map((i) => {
        const p = pl[i];
        return p ? history(p, i) : null;
      })}
    </div>
  );

  const legend = (
    <p className="legend">
      <i className="fb ex" /> exact &nbsp; <i className="fb mi" /> misplaced
      <span className="hint-drag">
        <br />
        ↕ Drag rows to reorder (your view only).{" "}
        <button type="button" className="dbtn" onClick={() => setOrder({})}>
          Reset order
        </button>
      </span>
    </p>
  );

  const reveal = (p: PlayerView) => (
    <div className="card">
      <b>{p.nickname}&apos;s code</b>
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

  const composing = st.status === "playing" && mine;

  const header =
    st.status !== "lobby" ? (
      <div className="room-head">
        <BackLink />
        <span className="room-code">{st.code}</span>
        <button type="button" className="dbtn" onClick={toggleNums}>
          {nums ? "Colors" : "Numbers"}
        </button>
      </div>
    ) : null;

  return (
    <div className={`duel pt-1${composing ? " has-dock" : ""}`}>
      {header}
      <ErrorNote>{error}</ErrorNote>

      {st.status === "lobby" && <InviteLobby game="duel" code={st.code} />}

      {st.status === "setup" &&
        pl[me] &&
        (pl[me].ready ? (
          <div className="card">
            <p>
              Code locked in! Waiting for{" "}
              {pl[1 - me]?.nickname ?? "opponent"}…
            </p>
            <div className="bob slots">
              {(pl[me].secret ?? []).map((c, i) => (
                <Peg key={i} n={c} nums={nums} />
              ))}
            </div>
          </div>
        ) : (
          composer("Build your secret code", {
            label: "Ready!",
            onClick: submitSecret,
          })
        ))}


      {st.status === "playing" && renderPlaying()}

      {st.status === "finished" && st.result && renderFinished()}
    </div>
  );

  function renderPlaying() {
    const eq = st!.firstSolver !== undefined;
    const turnName = mine ? "Your turn" : `${pl[st!.turn]?.nickname ?? "…"}'s turn`;
    const fresh =
      st!.round === 1 &&
      (pl[0]?.guesses.length ?? 0) + (pl[1]?.guesses.length ?? 0) === 0;
    return (
      <>
        <div
          className={`banner ${eq ? "eq" : ""}`}
          style={{ background: `var(--p${st!.turn})` }}
        >
          {eq && <span className="chip eq-pill">Equalizer</span>}
          <span className="chip">{turnName}</span>
          <span className="chip">Round {st!.round}</span>
        </div>
        {fresh && (
          <>
            <div className="coin">🪙</div>
            <p>{pl[st!.first]?.nickname ?? "Someone"} goes first!</p>
          </>
        )}
        {!mine && (
          <p className="bob">
            Waiting for {pl[st!.turn]?.nickname ?? "opponent"}…
          </p>
        )}
        {legend}
        {histories}
        {mine &&
          composer(
            "Your guess",
            { label: "Submit guess", onClick: submitGuess },
            {
              docked: true,
              extras: (
                <>
                  <p className="hint hint-tap">Tap a history row to copy it.</p>
                  <p className="hint hint-drag">
                    Drag a past guess (or peg) into your slots, or tap a row to
                    copy.
                  </p>
                </>
              ),
            },
          )}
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
          <span className="chip">
            {r.type === "draw"
              ? "It's a draw!"
              : won
                ? "You cracked it — you win!"
                : `${pl[r.winner!]?.nickname ?? "Opponent"} wins`}
          </span>
        </div>
        <div className="cols desktop-seats">
          {pl[0] && <div data-seat="0">{reveal(pl[0])}</div>}
          {pl[1] && <div data-seat="1">{reveal(pl[1])}</div>}
        </div>
        {legend}
        {histories}
        <div className="card rematch">
          {pl[me]?.rematch ? (
            <p>Waiting for opponent… ({st!.rematchSlots} slots)</p>
          ) : opp?.rematch ? (
            <>
              <p>
                {opp.nickname} wants a rematch with {st!.rematchSlots} slots!
              </p>
              <button
                type="button"
                className="dbtn primary"
                onClick={() => send({ type: "game:rematch" })}
              >
                Accept rematch
              </button>
            </>
          ) : (
            <>
              <label>
                Next game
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
                </select>
              </label>
              <button
                type="button"
                className="dbtn primary"
                onClick={() => send({ type: "game:rematch", slots: next })}
              >
                Rematch
              </button>
            </>
          )}
        </div>
      </>
    );
  }
}
