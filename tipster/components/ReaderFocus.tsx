"use client";
import { useEffect } from "react";
/** Auf schmalen Bildschirmen ersetzt die geöffnete Meldung die Liste: Die Ansicht springt nach oben und der Fokus geht auf die Überschrift, damit klar ist, dass sich der Inhalt geändert hat. */
export default function ReaderFocus({ k }: { k: string }) {
  useEffect(() => {
    if (window.matchMedia("(min-width:760px)").matches) return;
    window.scrollTo(0, 0);
    document.getElementById("nr-h")?.focus({ preventScroll: true });
  }, [k]);
  return null;
}
