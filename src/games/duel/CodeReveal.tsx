import { useReducedMotion } from "motion/react";
import { flipIn } from "~/lib/motion";
import { Peg } from "./Peg";

export function CodeReveal({ name, secret, color, nums, winner }: { name: string; secret: number[]; color: string; nums: boolean; winner: boolean }) {
  const reduce = useReducedMotion();
  return (
    <div className={`relative overflow-hidden rounded-2xl border-4 border-candy-ink/15 bg-white p-3 text-center ${winner ? "ring-4 ring-candy-yellow" : ""}`}>
      <p className="font-extrabold" style={{ color }}>
        {name}'s code
      </p>
      <div className="mt-2 flex justify-center gap-2">
        {secret.map((c, i) => (
          <Peg key={i} n={c} size="sm" nums={nums} entrance={flipIn(reduce, i, 0.25)} />
        ))}
      </div>
      {winner && <span className="shimmer pointer-events-none absolute inset-0" />}
    </div>
  );
}
