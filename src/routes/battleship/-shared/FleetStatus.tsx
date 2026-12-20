import { FLEET, type Ship, type ShipId } from "$/games/battleship/game";

/** The five ships as small pip strips. Red pips = hits taken (only known for your own ships); a sunk ship is struck through. */
export function FleetStatus({
  sunk,
  ships,
}: {
  sunk: ShipId[];
  ships?: Ship[];
}) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs font-bold">
      {FLEET.map((f) => {
        const isSunk = sunk.includes(f.id);
        const hits = isSunk
          ? f.length
          : (ships?.find((s) => s.id === f.id)?.hits.length ?? 0);
        return (
          <li key={f.id} className="flex items-center gap-1">
            <span className={isSunk ? "line-through opacity-60" : ""}>
              {f.name}
            </span>
            <span aria-hidden className="flex gap-0.5">
              {Array.from({ length: f.length }, (_, i) => (
                <span
                  key={i}
                  className={`size-2 rounded-sm ${i < hits ? "bg-[var(--color-peg-1)]" : "bg-fg/40"}`}
                />
              ))}
            </span>
            {isSunk && <span className="sr-only">(sunk)</span>}
          </li>
        );
      })}
    </ul>
  );
}
