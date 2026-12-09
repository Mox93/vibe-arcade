import { useCallback, useEffect, useState } from "react";

/** localStorage-backed state. Starts at `init` (SSR-safe), then loads the saved value. */
export function usePref<T>(key: string, init: T) {
  const [v, setV] = useState<T>(init);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw == null) return;
      const parsed = JSON.parse(raw);
      setV(typeof init === "boolean" ? (Boolean(parsed) as T) : parsed); // old values were "0"/"1"
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = useCallback(
    (next: T | ((p: T) => T)) => {
      const val = typeof next === "function" ? (next as (p: T) => T)(v) : next;
      setV(val);
      try {
        localStorage.setItem(key, JSON.stringify(val));
      } catch {}
    },
    [key, v],
  );
  return [v, set] as const;
}
