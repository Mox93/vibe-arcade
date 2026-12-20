import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/battleship")({
  head: () => ({ meta: [{ title: "Battleship" }] }),
  component: () => (
    <div className="theme-battleship min-h-screen">
      <main className="mx-auto max-w-md p-4">
        <Outlet />
      </main>
    </div>
  ),
});
