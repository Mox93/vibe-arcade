import { motion, useReducedMotion } from "motion/react";
import { bob } from "~/lib/motion";
import { Builder } from "./Builder";
import { Peg } from "./Peg";
import { duelClient, type DuelView } from "./client";
import { isEmpty, isFull } from "./draft";
import { useDraft } from "./useDraft";

const send = duelClient.send;

export function Setup({ st }: { st: DuelView }) {
  const reduce = useReducedMotion();
  const me = st.players[st.you];
  const opp = st.players[1 - st.you];
  const { draft, flip, dispatch } = useDraft(st.slots);
  const full = isFull(draft);
  const lock = () =>
    full && send({ type: "secret:submit", secret: draft.slots });
  const oppLine = (
    <p className="text-center font-bold opacity-70">
      {opp.nickname}: {opp.ready ? "ready!" : "building…"}
    </p>
  );

  if (me.ready)
    return (
      <>
        <motion.div
          {...bob(reduce)}
          className="border-fg/15 bg-card space-y-3 rounded-2xl border-4 p-4 text-center"
        >
          <p className="text-lg font-extrabold">
            Code locked in! Waiting for {opp.nickname}…
          </p>
          <div className="flex justify-center gap-2">
            {(me.secret ?? []).map((c, i) => (
              <Peg key={i} n={c} size="sm" />
            ))}
          </div>
        </motion.div>
        {oppLine}
      </>
    );

  return (
    <>
      <p className="text-center text-lg font-bold">
        Tap a slot, then pick a candy to build your secret code
      </p>
      <Builder
        draft={draft}
        flip={flip}
        dispatch={dispatch}
        colors={st.slots + 1}
        full={full}
        onEnter={lock}
        actions={
          <>
            <button
              className="btn bg-candy-yellow !text-candy-ink flex-1 !px-2"
              onClick={() => dispatch({ type: "random" })}
            >
              Randomize
            </button>
            <button
              className="btn bg-neutral-btn flex-1 !px-2"
              disabled={isEmpty(draft)}
              onClick={() => dispatch({ type: "clear" })}
            >
              Clear
            </button>
            <button
              className="btn bg-candy-pink flex-1 !px-2"
              disabled={!full}
              onClick={lock}
            >
              Ready
            </button>
          </>
        }
      />
      {oppLine}
    </>
  );
}
