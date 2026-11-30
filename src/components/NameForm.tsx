import { useEffect, useState } from "react";
import { ErrorNote } from "./ErrorNote";

const KEY = "nickname"; // shared by every game so you only type it once

export function NameForm({
  cta,
  onSubmit,
  error,
}: {
  cta: string;
  onSubmit: (name: string) => void | Promise<void>;
  error?: string | null;
}) {
  const [name, setName] = useState("");
  useEffect(() => {
    try {
      setName(localStorage.getItem(KEY) ?? "");
    } catch {}
  }, []);
  const submit = () => {
    try {
      localStorage.setItem(KEY, name.trim());
    } catch {}
    onSubmit(name);
  };
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) submit();
      }}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={16}
        placeholder="Your nickname"
        aria-label="Your nickname"
        className="w-full rounded-2xl border-4 border-candy-ink/15 bg-white px-4 py-3 text-xl font-bold text-candy-ink"
      />
      <ErrorNote>{error}</ErrorNote>
      <button type="submit" className="btn w-full" disabled={!name.trim()}>
        {cta}
      </button>
    </form>
  );
}
