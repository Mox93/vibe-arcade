import { Link } from "@tanstack/react-router";
export const BackLink = () => (
  <Link
    to="/"
    className="inline-block rounded-full bg-fg/10 px-3 py-1 text-sm font-bold no-underline"
  >
    ← All games
  </Link>
);
