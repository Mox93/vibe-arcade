import { motion } from "motion/react";
import { useEffect, useState } from "react";
import type { GameInfo } from "~/lib/games";

/** "Waiting for player 2" screen: big room code plus a copyable invite link. */
export function InviteLobby({
  game,
  code,
}: {
  game: GameInfo["id"];
  code: string;
}) {
  const [copied, setCopied] = useState(false);
  const [link, setLink] = useState("");
  useEffect(
    () => setLink(`${location.origin}/${game}/join/${code}`),
    [game, code],
  );
  return (
    <div className="space-y-6 pt-10 text-center">
      <p className="text-xl font-bold">Share this code</p>
      <motion.div
        animate={{ y: [0, -12, 0] }}
        transition={{ repeat: Infinity, duration: 1.2 }}
        className="text-5xl font-extrabold tracking-widest sm:text-7xl md:text-8xl"
        style={{ color: "var(--title)" }}
      >
        {code}
      </motion.div>
      <button
        className="btn"
        onClick={async () => {
          await navigator.clipboard.writeText(link);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? "Copied! 🎉" : "Copy invite link"}
      </button>
      <p className="font-bold opacity-70">Waiting for player 2…</p>
    </div>
  );
}
