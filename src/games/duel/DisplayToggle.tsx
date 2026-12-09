export function DisplayToggle({ nums, onToggle }: { nums: boolean; onToggle: () => void }) {
  return (
    <div className="text-center">
      <button type="button" onClick={onToggle} className="min-h-11 rounded-full bg-black/10 px-4 text-sm font-bold">
        {nums ? "Show colors" : "Show numbers"}
      </button>
    </div>
  );
}
