"use client";
import { useEffect, useState } from "react";
import { useLinkStatus } from "next/link";
const SAY = "v-say";
/** Ansage für Vorlesehilfen. Die Region dafür steht dauerhaft im Layout (Nudge): Nur eine Region, die schon da ist, wird verlässlich vorgelesen. */
function say(text: string) { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(SAY, { detail: text })); }
/** Sicherheitsnetz für ausstehende Wechsel: Solange einer aussteht, stößt ein Zähler die Darstellung alle 400 ms an.
 *  Grund (tests/v6-navigation.test.ts): Ein Wechsel kann in React hängen bleiben, obwohl seine Daten da sind, und geht erst mit der nächsten Aktualisierung weiter.
 *  Ohne diesen Anstoß war das die Uhr der Seite, also bis zu 30 Sekunden später. Ein Anstoß dieser Art unterbricht einen Wechsel nicht, der gerade gezeichnet wird.
 *  Immer in einem kleinen Blatt aufrufen (Pending, NudgeWhile), damit nur dieses Blatt neu gezeichnet wird. */
export function useNudge(pending: boolean) {
  const [, tick] = useState(0);
  useEffect(() => { if (!pending) return; const i = setInterval(() => tick((n) => n + 1), 400); return () => clearInterval(i); }, [pending]);
}
/** Blatt für Bausteine mit eigenem Wechsel über den Router (router.push in einer Transition): stößt an, ohne den Baustein selbst neu zu zeichnen. */
export function NudgeWhile({ on }: { on: boolean }) { useNudge(on); return null; }
/** Hängt im Layout: dasselbe Netz für alles ohne angetippten Link (Aktualisierungen, nachgeladene Abschnitte), einmal pro Sekunde und nur solange die Seite sichtbar ist.
 *  Dazu die eine, dauerhaft vorhandene Region für Ansagen an Vorlesehilfen. */
export function Nudge() {
  const [, tick] = useState(0), [msg, setMsg] = useState("");
  useEffect(() => {
    const i = setInterval(() => { if (!document.hidden) tick((n) => n + 1); }, 1000), on = (e: Event) => setMsg(String((e as CustomEvent).detail ?? ""));
    window.addEventListener(SAY, on);
    return () => { clearInterval(i); window.removeEventListener(SAY, on); };
  }, []);
  return <div className="sr" role="status" aria-live="polite" data-live>{msg}</div>;
}
/** Rückmeldung nach dem Antippen: Der Link trägt sofort die Marke v-pend (die Navigation färbt den Eintrag damit um). Dauert das Laden länger als 150 ms,
 *  läuft ein schmaler Balken und Vorlesehilfen hören „Lädt“. Die alte Ansicht bleibt bis zum Wechsel stehen. Wird von components/Link.tsx in jeden Link gesetzt. */
export default function Pending() {
  const { pending } = useLinkStatus();
  const [late, setLate] = useState(false);
  useEffect(() => { if (!pending) { setLate(false); return; } const t = setTimeout(() => setLate(true), 150); return () => clearTimeout(t); }, [pending]);
  useEffect(() => { if (!late) return; say("Lädt"); return () => say(""); }, [late]);
  useNudge(pending);
  return pending ? <i className={late ? "v-pend on" : "v-pend"} aria-hidden="true" /> : null;
}
