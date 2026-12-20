import { useReducedMotion } from "motion/react";
import { flipIn } from "~/lib/motion";
import { Peg } from "./Peg";

export function CodeReveal({
  name,
  secret,
  color,
  winner,
}: {
  name: string;
  secret: number[];
  color: string;
  winner: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <div
      className={`border-fg/15 bg-card relative overflow-hidden rounded-2xl border-4 p-3 text-center ${winner ? "ring-candy-yellow ring-4" : ""}`}
    >
      <p className="font-extrabold" style={{ color }}>
        {name}'s code
      </p>
      <div className="mt-2 flex justify-center gap-2">
        {secret.map((c, i) => (
          <Peg key={i} n={c} size="sm" entrance={flipIn(reduce, i, 0.25)} />
        ))}
      </div>
      {winner && (
        <span className="shimmer pointer-events-none absolute inset-0" />
      )}
    </div>
  );
}
