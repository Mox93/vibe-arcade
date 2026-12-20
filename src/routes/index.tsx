import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { GAMES, type GameInfo } from "~/lib/games";
import { leaveAll } from "~/lib/socket";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Game Arcade" }] }),
  component: Listing,
});

function Listing() {
  useEffect(() => leaveAll(), []); // back on the list = out of any room
  return (
    <div className="theme-arcade min-h-screen">
      <main className="mx-auto max-w-md space-y-6 p-4 pt-10">
        <header className="text-center">
          <h1 className="text-6xl leading-none font-extrabold">
            Game
            <br />
            Arcade
          </h1>
          <p className="mt-3 text-lg font-bold opacity-80">
            Pick a game, share the room code, play a friend.
          </p>
        </header>
        <ul className="space-y-4">
          {GAMES.map((g) => (
            <li key={g.id}>
              <GameCard game={g} />
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}

function GameCard({ game }: { game: GameInfo }) {
  const style = {
    background: `linear-gradient(135deg, ${game.from}, ${game.to})`,
  };
  const body = (
    <>
      <span className="text-5xl" aria-hidden>
        {game.emoji}
      </span>
      <span className="block text-2xl font-extrabold">{game.title}</span>
      <span className="block font-semibold opacity-90">{game.tagline}</span>
      <span className="mt-1 flex gap-2 text-sm font-bold">
        <span className="rounded-full bg-black/25 px-3 py-1">
          👥 {game.players}
        </span>
        <span className="rounded-full bg-black/25 px-3 py-1">
          ⏱ {game.duration}
        </span>
      </span>
    </>
  );
  const cls =
    "flex flex-col gap-1 rounded-3xl p-5 text-white no-underline shadow-[0_6px_0_rgba(0,0,0,.35)] transition-transform hover:-translate-y-1 active:translate-y-1 active:shadow-none";
  // Explicit branches keep each `to` a literal so the router can type-check it.
  return game.id === "bingo" ? (
    <Link to="/bingo" className={cls} style={style}>
      {body}
    </Link>
  ) : game.id === "duel" ? (
    <Link to="/duel" className={cls} style={style}>
      {body}
    </Link>
  ) : game.id === "battleship" ? (
    <Link to="/battleship" className={cls} style={style}>
      {body}
    </Link>
  ) : (
    <Link to="/quoridor" className={cls} style={style}>
      {body}
    </Link>
  );
}
