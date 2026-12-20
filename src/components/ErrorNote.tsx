export function ErrorNote({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="bg-candy-yellow text-candy-ink rounded-xl px-3 py-2 font-bold"
    >
      {children}
    </p>
  );
}
