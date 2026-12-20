import { Connecting } from "~/components/Connecting";
import { ErrorNote } from "~/components/ErrorNote";
import { InviteLobby } from "~/components/InviteLobby";
import { BackLink } from "~/components/BackLink";
import { useStartSound } from "~/lib/sounds";
import { useRoomSession } from "~/lib/useRoomSession";
import { Finished } from "./Finished";
import { Play } from "./Play";
import { Setup } from "./Setup";
import { duelClient } from "./client";
import { duelSounds } from "./sounds";

/** Thin container, like BingoRoom: picks the screen for the current phase. */
export function DuelRoom({ code }: { code: string }) {
  const { state: st, error } = useRoomSession(duelClient, "duel", code);
  useStartSound(duelSounds, st?.status === "playing");

  if (!st)
    return (
      <div className="space-y-4 pt-4">
        <BackLink />
        <Connecting error={error} />
      </div>
    );

  return (
    <div className="space-y-4 pt-4">
      <BackLink />
      <ErrorNote>{error}</ErrorNote>
      {st.status === "lobby" && <InviteLobby game="duel" code={st.code} />}
      {st.status === "setup" && <Setup key={st.slots} st={st} />}
      {st.status === "playing" && <Play key={st.slots} st={st} />}
      {st.status === "finished" && st.result && <Finished st={st} />}
    </div>
  );
}
