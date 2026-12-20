import { Connecting } from "~/components/Connecting";
import { ErrorNote } from "~/components/ErrorNote";
import { InviteLobby } from "~/components/InviteLobby";
import { BackLink } from "~/components/BackLink";
import { useStartSound } from "~/lib/sounds";
import { useRoomSession } from "~/lib/useRoomSession";
import { Play } from "./Play";
import { quoridorClient } from "./client";
import { quoridorSounds } from "./sounds";

/** Thin container, like BattleshipRoom: picks the screen for the current phase. */
export function QuoridorRoom({ code }: { code: string }) {
  const { state: st, error } = useRoomSession(quoridorClient, "quoridor", code);
  useStartSound(quoridorSounds, st?.phase === "playing");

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
      {st.phase === "lobby" && <InviteLobby game="quoridor" code={st.code} />}
      {st.phase !== "lobby" && <Play st={st} />}
    </div>
  );
}
