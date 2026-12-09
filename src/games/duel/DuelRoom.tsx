import { useEffect, useRef } from "react";
import { Connecting } from "~/components/Connecting";
import { ErrorNote } from "~/components/ErrorNote";
import { InviteLobby } from "~/components/InviteLobby";
import { usePref } from "~/lib/usePref";
import { useRoomSession } from "~/lib/useRoomSession";
import { DisplayToggle } from "./DisplayToggle";
import { Finished } from "./Finished";
import { Play } from "./Play";
import { Setup } from "./Setup";
import { duelClient, type DuelView } from "./client";
import { playDuelSound, preloadDuelSounds } from "./sounds";

/** Thin container, like BingoRoom: picks the screen for the current phase. */
export function DuelRoom({ code }: { code: string }) {
  const { state: st, error } = useRoomSession(duelClient, "duel", code);
  const [nums, setNums] = usePref("duel:nums", false);
  const prevStatus = useRef<DuelView["status"] | undefined>(undefined);

  useEffect(() => {
    preloadDuelSounds();
  }, []);

  // Start SFX only on status transitions (not every room:state refresh).
  useEffect(() => {
    const status = st?.status;
    const was = prevStatus.current;
    prevStatus.current = status;
    if (status === "playing" && was !== "playing") playDuelSound("start");
  }, [st?.status]);

  if (!st) return <Connecting error={error} />;
  return (
    <div className="space-y-4 pt-4">
      <ErrorNote>{error}</ErrorNote>
      {st.status === "lobby" && <InviteLobby game="duel" code={st.code} />}
      {st.status === "setup" && <Setup key={st.slots} st={st} nums={nums} />}
      {st.status === "playing" && <Play key={st.slots} st={st} nums={nums} />}
      {st.status === "finished" && st.result && <Finished st={st} nums={nums} />}
      {st.status !== "lobby" && <DisplayToggle nums={nums} onToggle={() => setNums((v) => !v)} />}
    </div>
  );
}
