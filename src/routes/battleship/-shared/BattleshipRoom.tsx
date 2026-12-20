import { Connecting } from "~/components/Connecting";
import { ErrorNote } from "~/components/ErrorNote";
import { InviteLobby } from "~/components/InviteLobby";
import { BackLink } from "~/components/BackLink";
import { useStartSound } from "~/lib/sounds";
import { useRoomSession } from "~/lib/useRoomSession";
import { Battle } from "./Battle";
import { Placement } from "./Placement";
import { battleshipClient } from "./client";
import { battleshipSounds } from "./sounds";

/** Thin container, like DuelRoom: picks the screen for the current phase. */
export function BattleshipRoom({ code }: { code: string }) {
  const { state: st, error } = useRoomSession(
    battleshipClient,
    "battleship",
    code,
  );
  useStartSound(battleshipSounds, st?.phase === "battle");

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
      {st.phase === "lobby" && <InviteLobby game="battleship" code={st.code} />}
      {st.phase === "placement" && <Placement st={st} />}
      {(st.phase === "battle" || st.phase === "finished") && <Battle st={st} />}
    </div>
  );
}
