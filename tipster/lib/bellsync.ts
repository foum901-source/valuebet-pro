// Glocke (V7): Merken auf dem Gerät und Einrichten der Benachrichtigung sind zwei getrennte Dinge.
// Das Merken gilt sofort (Meine Tipps). Die Benachrichtigung hat einen eigenen Zustand, der nur aus einer echten Serverantwort entsteht.
// Ein Serverfehler wird nie als Erfolg angezeigt. Bei schnellem mehrfachem Antippen gewinnt der letzte Wunsch: Es läuft immer höchstens
// eine Anfrage je Event, danach wird der neueste Wunsch nachgeschickt, falls er sich geändert hat.

/** lokal: nur in der App gemerkt (Gast, Demo, Event begonnen, keine Benachrichtigung möglich).
 *  einrichten: Anfrage läuft. aktiv: gespeichert, Telegram verbunden und der Erinnerungsdienst läuft.
 *  bereit: gespeichert und Telegram verbunden, aber der Erinnerungsdienst ist noch nicht eingeschaltet (Betreiber).
 *  verbindung: gespeichert, aber ohne Telegram-Verknüpfung, also nicht zustellbar. fehler: nicht eingerichtet. aus: abgemeldet.
 *  abmeldefehler: Glocke in der App aus, aber die Abmeldung am Server ist gescheitert, die Erinnerung kann also noch kommen. */
export type BellSync = "lokal" | "einrichten" | "aktiv" | "bereit" | "verbindung" | "fehler" | "aus" | "abmeldefehler";
export const BELL_SYNC_KEY = "tp_bellsync", BELL_SYNC_EVENT = "tp-bellsync";

/** Antwort der Schnittstelle, wie der Client sie sieht. status 0 = keine Verbindung. */
export type SendResult = { status: number; ok: boolean; telegram?: boolean | null; zustellung?: boolean; text?: string };

/** Zustand aus einer Antwort. Nur ok mit bestätigter Verknüpfung und laufendem Dienst heißt aktiv. */
export function stateFrom(on: boolean, r: SendResult): BellSync {
  if (!r.ok) return on ? "fehler" : "abmeldefehler";
  if (!on) return "aus";
  if (r.telegram === true) return r.zustellung ? "aktiv" : "bereit";
  return "verbindung"; // false: nicht verknüpft; null/undefined: Verknüpfung nicht prüfbar, also nicht als zustellbar zeigen
}

/** Text für die kurze Bestätigung. Nie Erfolg, wo keiner ist. */
export function syncText(s: BellSync, failText?: string): string {
  switch (s) {
    case "einrichten": return "Gemerkt unter Meine Tipps. Benachrichtigung wird eingerichtet …";
    case "aktiv": return "Benachrichtigung eingerichtet. Du bekommst die Erinnerung per Telegram.";
    case "bereit": return "Gemerkt und für Telegram gespeichert. Erinnerungen werden zugestellt, sobald der Erinnerungsdienst läuft.";
    case "verbindung": return "Gemerkt unter Meine Tipps. Für Benachrichtigungen verbinde Telegram in den Einstellungen.";
    case "fehler": return `Benachrichtigung nicht eingerichtet${failText ? `: ${failText}` : "."} Das Event bleibt unter Meine Tipps gemerkt.`;
    case "aus": return "Glocke aus. Stern und Tipp bleiben erhalten.";
    case "abmeldefehler": return `Abmelden fehlgeschlagen${failText ? `: ${failText}` : ""}. Die Erinnerung kann noch kommen. Tippe die Glocke erneut an, um es noch einmal zu versuchen.`;
    case "lokal": return "Gemerkt unter Meine Tipps. Für dieses Event gibt es keine Benachrichtigung.";
  }
}

/** Kurzer Status für die Liste in Meine Tipps. */
export const syncLabel: Record<BellSync, string> = {
  lokal: "Nur in der App gemerkt", einrichten: "Wird eingerichtet", aktiv: "Telegram-Erinnerung aktiv", bereit: "Gespeichert, Zustellung noch nicht aktiv",
  verbindung: "Telegram verbinden", fehler: "Einrichten fehlgeschlagen", aus: "Glocke aus", abmeldefehler: "Abmelden fehlgeschlagen",
};

type Entry = { want: boolean; tried: boolean | null; busy: boolean };
/** Warteschlange je Event: höchstens eine Anfrage gleichzeitig, der letzte Wunsch wird immer zuletzt geschickt. */
export function createBellQueue(send: (id: string, on: boolean) => Promise<SendResult>, onState: (id: string, s: BellSync, r?: SendResult) => void) {
  const q = new Map<string, Entry>();
  async function run(id: string) {
    const e = q.get(id)!;
    if (e.busy) return;
    e.busy = true;
    try {
      while (e.tried !== e.want) {
        const on = e.want; e.tried = on;
        onState(id, "einrichten");
        let r: SendResult;
        try { r = await send(id, on); } catch { r = { status: 0, ok: false, text: "Keine Verbindung" }; }
        if (e.want !== on) continue; // Wunsch hat sich während der Anfrage geändert: neuesten nachschicken, Zwischenstand nicht melden
        onState(id, stateFrom(on, r), r);
      }
    } finally { e.busy = false; }
  }
  return {
    request(id: string, on: boolean) { const e = q.get(id) ?? { want: on, tried: null, busy: false }; e.want = on; q.set(id, e); return run(id); },
    /** Nach einem Fehler erneut versuchen (gleicher Wunsch). */
    retry(id: string) { const e = q.get(id); if (!e || e.busy) return Promise.resolve(); e.tried = null; return run(id); },
    /** Wunsch setzen und auf jeden Fall (erneut) schicken, auch wenn er schon einmal geschickt wurde. */
    force(id: string, on: boolean) { const e = q.get(id) ?? { want: on, tried: null, busy: false }; e.want = on; if (!e.busy) e.tried = null; q.set(id, e); return run(id); },
    pending(id: string) { return !!q.get(id)?.busy; },
  };
}

/** Gespeicherte Zustände (dieses Gerät), defensiv gelesen. "einrichten" überlebt kein Neuladen: Dann ist unklar, ob die Anfrage ankam. */
export function parseSync(raw: string | null): Record<string, BellSync> {
  const ok: BellSync[] = ["lokal", "aktiv", "bereit", "verbindung", "fehler", "abmeldefehler"];
  try {
    const v = JSON.parse(raw ?? "{}");
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: Record<string, BellSync> = {};
    for (const [k, s] of Object.entries(v).slice(0, 600)) if (/^[a-z0-9._-]{1,40}:[a-z0-9._-]{1,40}$/i.test(k) && ok.includes(s as BellSync)) out[k] = s as BellSync;
    return out;
  } catch { return {}; }
}
