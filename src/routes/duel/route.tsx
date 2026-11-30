import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/duel")({
  head: () => ({ meta: [{ title: "Color Code Duel" }] }),
  component: () => <div className="theme-duel duel min-h-screen"><main className="mx-auto max-w-3xl p-4"><Outlet /></main></div>,
});
