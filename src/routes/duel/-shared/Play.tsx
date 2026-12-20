import { Builder } from "./Builder";
import { CoinFlip } from "./CoinFlip";
import { History } from "./History";
import { LastResult } from "./LastResult";
import { TurnStatus } from "./TurnStatus";
import { duelClient, type DuelView } from "./client";
import { isEmpty, isFull } from "./draft";
import { PLAYER_COLORS } from "./players";
import { playDuelSound } from "./sounds";
import { useDraft } from "./useDraft";
import { useFinePointer } from "./useFinePointer";
import { useShake } from "~/lib/motion";

const send = duelClient.send;
type PlayerView = DuelView["players"][number];

function Chip({ p, i, me }: { p: PlayerView; i: number; me: number }) {
  const color = PLAYER_COLORS[i];
  const g = p.guesses.length;
  return (
    <div
      className={`min-w-0 font-extrabold ${i === 1 ? "text-right" : ""}`}
      style={{ color }}
    >
      <div className="truncate text-lg">
        {p.nickname}
        {i === me ? " (you)" : ""}
        {!p.connected && " · offline"}
      </div>
      <div className="text-sm">
        {g} {g === 1 ? "guess" : "guesses"}
      </div>
      <div className="bg-fg/10 mt-1 h-2 rounded-full">
        <div
          className="h-2 rounded-full transition-all"
          style={{ width: `${Math.min(100, g * 10)}%`, background: color }}
        />
      </div>
    </div>
  );
}

export function Play({ st }: { st: DuelView }) {
  const me = st.you;
  const pl = st.players;
  const opp = pl[1 - me];
  const mine = st.turn === me;
  const equalizer = st.firstSolver !== undefined;
  const { draft, flip, dispatch } = useDraft(st.slots);
  const { controls, shake } = useShake();
  const fine = useFinePointer();
  const full = isFull(draft);
  const myLast = pl[me].guesses.at(-1);
  const oppLast = opp.guesses.at(-1);
  const fresh =
    st.round === 1 && pl[0].guesses.length + pl[1].guesses.length === 0;

  const submit = () => {
    if (!mine) return;
    if (!full) return shake();
    playDuelSound("submit");
    send({ type: "guess:submit", guess: draft.slots });
    dispatch({ type: "clear" });
  };

  return (
    <>
      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3">
        <Chip p={pl[0]} i={0} me={me} />
        <div className="pt-1 text-center text-lg font-extrabold">
          Round {st.round}
        </div>
        <Chip p={pl[1]} i={1} me={me} />
      </div>
      <TurnStatus
        me={me}
        turn={st.turn}
        names={pl.map((p) => p.nickname)}
        equalizer={equalizer}
      />
      {oppLast && (
        <p className="sr-only" aria-live="polite">
          {opp.nickname} guessed: {oppLast.exact} exact, {oppLast.misplaced}{" "}
          misplaced
        </p>
      )}
      {fresh && (
        <CoinFlip firstName={pl[st.first].nickname} firstIndex={st.first} />
      )}
      <LastResult
        last={myLast}
        count={pl[me].guesses.length}
        total={st.slots}
      />
      <Builder
        draft={draft}
        flip={flip}
        dispatch={dispatch}
        colors={st.slots + 1}
        full={full}
        onEnter={submit}
        inactive={!mine}
        shakeControls={controls}
        actions={
          <>
            <button
              className="btn bg-neutral-btn flex-1 !px-2"
              disabled={isEmpty(draft)}
              onClick={() => dispatch({ type: "clear" })}
            >
              Clear
            </button>
            <button
              className="btn bg-candy-pink flex-1 !px-2 aria-disabled:opacity-50"
              aria-disabled={!full}
              onClick={submit}
            >
              Submit guess
            </button>
          </>
        }
      />
      <History
        players={pl}
        me={me}
        canCopy={mine}
        drag={mine && fine}
        onCopy={(guess) => dispatch({ type: "load", guess })}
        onPickColor={(color) => dispatch({ type: "put", color })}
      />
    </>
  );
}
