"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
/** Nach unten ziehen am Seitenanfang lädt die Seite neu (router.refresh). Ohne Touch-Gerät ohne Wirkung. */
export default function PullToRefresh() {
  const r = useRouter(), y0 = useRef<number | null>(null), [pull, setPull] = useState(0), [busy, setBusy] = useState(false);
  useEffect(() => {
    const start = (e: TouchEvent) => { y0.current = window.scrollY <= 0 ? e.touches[0].clientY : null; };
    const move = (e: TouchEvent) => { if (y0.current === null) return; const d = e.touches[0].clientY - y0.current; setPull(d > 0 ? Math.min(d * 0.5, 90) : 0); };
    const end = () => { if (y0.current !== null && pull >= 60 && !busy) { setBusy(true); r.refresh(); setTimeout(() => setBusy(false), 1200); } y0.current = null; setPull(0); };
    window.addEventListener("touchstart", start, { passive: true }); window.addEventListener("touchmove", move, { passive: true }); window.addEventListener("touchend", end);
    return () => { window.removeEventListener("touchstart", start); window.removeEventListener("touchmove", move); window.removeEventListener("touchend", end); };
  }, [pull, busy, r]);
  if (!pull && !busy) return null;
  return <div className="ptr" style={{ height: busy ? 44 : pull }} role="status" aria-live="polite">{busy ? "Aktualisiere …" : pull >= 60 ? "Loslassen zum Aktualisieren" : "Ziehen zum Aktualisieren"}</div>;
}
