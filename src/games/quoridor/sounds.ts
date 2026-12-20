import { STANDARD_SOUNDS, createSounds } from "~/lib/sounds";

export const quoridorSounds = createSounds(STANDARD_SOUNDS);
/** Play a Quoridor SFX. Safe to call before a user gesture — failures are ignored. */
export const playQuoridorSound = quoridorSounds.play;
