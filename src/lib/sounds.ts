import { useEffect, useRef } from "react";

/**
 * Tiny SFX player shared by every game. Each game calls `createSounds` with a
 * name → url map and gets its own audio cache.
 */
export function createSounds<N extends string>(urls: Record<N, string>) {
  const cache = new Map<N, HTMLAudioElement>();
  const audio = (name: N) => {
    let a = cache.get(name);
    if (!a) {
      a = new Audio(urls[name]);
      a.preload = "auto";
      cache.set(name, a);
    }
    return a;
  };
  return {
    /** Play an SFX. Safe to call before a user gesture — failures are ignored. */
    play(name: N) {
      if (typeof window === "undefined") return;
      try {
        const a = audio(name);
        a.currentTime = 0;
        void a.play().catch(() => {});
      } catch {
        /* autoplay / missing file */
      }
    },
    /** Warm the audio elements so the first play is less likely to hitch. */
    preload() {
      if (typeof window === "undefined") return;
      (Object.keys(urls) as N[]).forEach((name) => audio(name));
    },
  };
}

/** The sound set every game uses so far (files live in public/sounds/duel/). */
export const STANDARD_SOUNDS = {
  start: "/sounds/duel/start.wav",
  submit: "/sounds/duel/submit.wav",
  win: "/sounds/duel/win.wav",
  lose: "/sounds/duel/lose.wav",
} as const;
export type StandardSound = keyof typeof STANDARD_SOUNDS;

/** Preloads on mount and plays "start" when `playing` turns true (not on every state refresh). */
export function useStartSound(
  sounds: { play(name: "start"): void; preload(): void },
  playing: boolean,
) {
  const was = useRef(false);
  useEffect(() => {
    sounds.preload();
  }, [sounds]);
  useEffect(() => {
    if (playing && !was.current) sounds.play("start");
    was.current = playing;
  }, [playing, sounds]);
}
