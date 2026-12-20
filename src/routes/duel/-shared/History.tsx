import { useEffect, useRef, useState } from "react";
import { GuessRow } from "./GuessRow";
import { PLAYER_COLORS } from "./players";
import type { DuelView } from "./client";

/** Segmented tabs (You / opponent) over each player's guesses, newest first. */
export function History({
  players,
  me,
  canCopy,
  drag,
  onCopy,
  onPickColor,
}: {
  players: DuelView["players"];
  me: number;
  canCopy: boolean;
  drag?: boolean;
  onCopy?: (guess: number[]) => void;
  onPickColor?: (c: number) => void;
}) {
  const order = [me, 1 - me];
  const [tab, setTab] = useState(0);
  const oppCount = players[1 - me].guesses.length;
  const [seen, setSeen] = useState(oppCount);
  useEffect(() => {
    if (tab === 1) setSeen(oppCount);
  }, [tab, oppCount]);
  const initial = useRef(order.map((i) => players[i].guesses.length)); // rows present on mount don't animate

  return (
    <section className="space-y-3">
      <div role="tablist" className="bg-fg/10 flex rounded-2xl p-1">
        {order.map((pi, t) => {
          const active = tab === t;
          return (
            <button
              key={pi}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t)}
              className={`min-h-11 min-w-0 flex-1 truncate rounded-xl px-2 font-extrabold ${active ? "text-white shadow-[0_3px_0_rgba(43,27,77,.35)]" : ""}`}
              style={active ? { background: PLAYER_COLORS[pi] } : undefined}
            >
              {t === 0 ? "You" : players[pi].nickname}
              {t === 1 && tab === 0 && oppCount > seen && (
                <span
                  role="img"
                  aria-label="new guess"
                  className="bg-candy-yellow ml-1.5 inline-block size-2.5 rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>
      {order.map((pi, t) => {
        const gs = players[pi].guesses;
        return (
          <ul key={pi} role="tabpanel" hidden={tab !== t} className="space-y-2">
            {gs.length === 0 && (
              <li className="text-center font-bold opacity-70">
                No guesses yet
              </li>
            )}
            {gs
              .map((_, k) => gs.length - 1 - k)
              .map((k) => (
                <GuessRow
                  key={k}
                  index={k + 1}
                  {...gs[k]}
                  canCopy={canCopy}
                  drag={drag}
                  animate={k >= initial.current[t]}
                  onCopy={() => onCopy?.(gs[k].guess)}
                  onPickColor={onPickColor}
                />
              ))}
          </ul>
        );
      })}
      {canCopy && (
        <p className="text-center text-sm font-bold opacity-70">
          Tap a row to copy it into your slots
        </p>
      )}
    </section>
  );
}
