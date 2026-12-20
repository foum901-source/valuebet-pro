/** Ansicht für den Host: dieselbe App wahlweise als Free oder Premium ansehen. Gilt nur für freigegebene Host-Geräte, für alle anderen ändert sich nichts. */
export const VIEW_COOKIE = "tp_view";
export type View = "premium" | "free";
export const parseView = (v: unknown): View => (v === "free" ? "free" : "premium");
/** null = keine Überschreibung (echter Plan). Nur Hosts können überschreiben. */
export const effectiveView = (isHost: boolean, cookie: unknown): View | null => (isHost ? parseView(cookie) : null);
/** Welche Funktionen im Free-Plan gesperrt sind, rein für die Anzeige der Hinweise. */
export const LOCKED_IN_FREE = ["Marktquoten im Vergleich"] as const;
