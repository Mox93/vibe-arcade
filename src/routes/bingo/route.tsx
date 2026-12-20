import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/bingo")({
  head: () => ({ meta: [{ title: "Candy Bingo" }] }),
  component: () => (
    <div className="theme-bingo min-h-screen">
      <main className="mx-auto max-w-md p-4">
        <Outlet />
      </main>
    </div>
  ),
});
