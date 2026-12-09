import { Peg } from "./Peg";

export function Palette({ colors, nums, fine, onPick }: { colors: number; nums: boolean; fine: boolean; onPick: (c: number) => void }) {
  return (
    <div
      role="group"
      aria-label="Candy colors"
      className="grid gap-1.5"
      style={{ gridTemplateColumns: `repeat(${colors}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: colors }, (_, i) => (
        <div
          key={i}
          draggable={fine}
          onDragStart={
            fine
              ? (e) => {
                  e.dataTransfer.setData("text/plain", `c:${i + 1}`);
                  e.dataTransfer.effectAllowed = "copy";
                }
              : undefined
          }
        >
          <Peg n={i + 1} nums={nums} onClick={() => onPick(i + 1)} />
        </div>
      ))}
    </div>
  );
}
