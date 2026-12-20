"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { gateRuns } from "@/lib/publicPreview";

/** Navigation, Schein-Leiste und Dialoge (erste Abfrage der Sportarten, Bestätigung für fremde Seiten) erscheinen nur, wo die Zugangsprüfung gelaufen ist.
 *  Also nicht auf der Zugangsseite und nicht auf Pfaden, die die Prüfung auslässt (zum Beispiel eine nicht vorhandene Adresse mit Bild-Endung). */
export default function AppControls({ children }: { children: ReactNode }) {
  const path = usePathname();
  return gateRuns(path) ? <>{children}</> : null;
}
