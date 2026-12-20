import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/quoridor")({
  head: () => ({ meta: [{ title: "Quoridor" }] }),
  component: () => (
    <div className="theme-quoridor min-h-screen">
      <main className="mx-auto max-w-md p-4">
        <Outlet />
      </main>
    </div>
  ),
});
