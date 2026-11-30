export function ErrorNote({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-xl bg-candy-yellow px-3 py-2 font-bold text-candy-ink"
    >
      {children}
    </p>
  );
}
