export type DuelSound = "start" | "submit" | "win" | "lose";

const urls: Record<DuelSound, string> = {
  start: "/sounds/duel/start.wav",
  submit: "/sounds/duel/submit.wav",
  win: "/sounds/duel/win.wav",
  lose: "/sounds/duel/lose.wav",
};

const cache = new Map<DuelSound, HTMLAudioElement>();

function audio(name: DuelSound) {
  let a = cache.get(name);
  if (!a) {
    a = new Audio(urls[name]);
    a.preload = "auto";
    cache.set(name, a);
  }
  return a;
}

/** Play a duel SFX. Safe to call before a user gesture — failures are ignored. */
export function playDuelSound(name: DuelSound) {
  if (typeof window === "undefined") return;
  try {
    const a = audio(name);
    a.currentTime = 0;
    void a.play().catch(() => {});
  } catch {
    /* autoplay / missing file */
  }
}

/** Warm the audio elements so the first play is less likely to hitch. */
export function preloadDuelSounds() {
  if (typeof window === "undefined") return;
  (Object.keys(urls) as DuelSound[]).forEach((name) => audio(name));
}
