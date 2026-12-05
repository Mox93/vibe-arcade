import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/duel")({
  head: () => ({ meta: [{ title: "Color Code Duel" }] }),
  component: () => (
    <div className="theme-duel duel min-h-screen overflow-x-hidden">
      <main className="mx-auto max-w-lg px-3 py-3 sm:px-4 min-[720px]:max-w-3xl">
        <Outlet />
      </main>
    </div>
  ),
});
