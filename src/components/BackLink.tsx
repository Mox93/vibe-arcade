import { Link } from "@tanstack/react-router";
export const BackLink = () => (
  <Link
    to="/"
    className="bg-fg/10 inline-block rounded-full px-3 py-1 text-sm font-bold no-underline"
  >
    ← All games
  </Link>
);
