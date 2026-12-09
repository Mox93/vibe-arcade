import { useEffect, useState } from "react";

/** True on devices with a mouse-like pointer, where HTML5 drag & drop works. */
export function useFinePointer() {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const m = matchMedia("(pointer: fine)");
    const f = () => setFine(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return fine;
}
