"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Eingeloggte Navigation und lokale Inhalte gehören nicht auf die Zugangsseite. */
export default function AppControls({ children }: { children: ReactNode }) {
  const path = usePathname();
  return path === "/zugang" || path.startsWith("/zugang/") ? null : <>{children}</>;
}
