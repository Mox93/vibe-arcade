import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/duel")({
  head: () => ({ meta: [{ title: "Color Code Duel" }] }),
  component: () => (
    <div className="theme-duel min-h-screen">
      <main className="mx-auto max-w-md p-4">
        <Outlet />
      </main>
    </div>
  ),
});
