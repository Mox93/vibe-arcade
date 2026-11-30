import { Link } from "@tanstack/react-router";

/** Shown until the first room state arrives; surfaces errors like "Room not found". */
export function Connecting({ error }: { error?: string | null }) {
  if (!error)
    return <p className="pt-20 text-center text-2xl font-bold">Connecting…</p>;
  return (
    <div className="space-y-4 pt-20 text-center">
      <p className="text-2xl font-bold">{error}</p>
      <Link to="/" className="btn inline-block no-underline">
        Back to games
      </Link>
    </div>
  );
}
