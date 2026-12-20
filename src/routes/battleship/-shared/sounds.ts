import { STANDARD_SOUNDS, createSounds } from "~/lib/sounds";

export const battleshipSounds = createSounds(STANDARD_SOUNDS);
/** Play a Battleship SFX. Safe to call before a user gesture — failures are ignored. */
export const playBattleshipSound = battleshipSounds.play;
