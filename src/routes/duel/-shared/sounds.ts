import { STANDARD_SOUNDS, createSounds } from "~/lib/sounds";

export const duelSounds = createSounds(STANDARD_SOUNDS);
/** Play a duel SFX. Safe to call before a user gesture — failures are ignored. */
export const playDuelSound = duelSounds.play;
