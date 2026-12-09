const OPTIONS = [
  { slots: 4 as const, colors: 5 },
  { slots: 5 as const, colors: 6 },
];

/** Two big toggle tiles: 4 slots · 5 colors, or 5 slots · 6 colors. */
export function SizePicker({ value, onChange, disabled }: { value: 4 | 5; onChange: (v: 4 | 5) => void; disabled?: boolean }) {
  return (
    <div role="radiogroup" aria-label="Board size" className="flex gap-2">
      {OPTIONS.map((o) => {
        const on = value === o.slots;
        return (
          <button
            key={o.slots}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(o.slots)}
            className={`min-h-11 flex-1 rounded-2xl border-4 bg-white p-3 text-center font-extrabold text-candy-ink disabled:opacity-50 ${on ? "border-candy-pink ring-4 ring-candy-yellow" : "border-candy-ink/15"}`}
          >
            <span className="block text-xl">{o.slots} slots</span>
            <span className="block text-sm opacity-70">{o.colors} colors</span>
          </button>
        );
      })}
    </div>
  );
}
