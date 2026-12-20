"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { SPORTS_COOKIE, normMine, serializeMine, type Mine } from "@/lib/prefs";
// Wer schaut zu: Gast der öffentlichen Vorschau oder freigegebenes Gerät. Gäste lösen keine gesperrten Schnittstellen aus.
// Dazu die persönliche Sportauswahl dieses Geräts (mine: null = alle). Sie kommt vom Server aus dem Cookie, damit der erste Aufbau schon passt.
type V = { guest: boolean; mine: Mine; chosen: boolean; saveMine: (m: Mine) => void };
const Ctx = createContext<V>({ guest: false, mine: null, chosen: true, saveMine: () => {} });
export const useViewer = () => useContext(Ctx);
export function ViewerProvider({ guest, mine: m0 = null, chosen: c0 = true, children }: { guest: boolean; mine?: Mine; chosen?: boolean; children: ReactNode }) {
  const router = useRouter(), key = serializeMine(m0);
  const [st, setSt] = useState<{ mine: Mine; chosen: boolean }>({ mine: normMine(m0), chosen: c0 });
  // Ändert sich die Auswahl auf dem Server (Neuladen, anderer Tab), zieht die Ansicht nach.
  useEffect(() => { setSt({ mine: key === "alle" ? null : normMine(key.split(".")), chosen: c0 }); }, [key, c0]);
  /** Speichert die Auswahl nur auf diesem Gerät (Cookie, nichts in der Datenbank). Die Ansicht wechselt sofort, die Serverteile der Seite werden danach neu geholt.
   *  Freigegebene Geräte lassen den Cookie zusätzlich vom Server setzen: Der hält ein Jahr, auch wo der Browser selbst gesetzte Cookies nach wenigen Tagen verwirft.
   *  Gäste der Vorschau rufen keine gesperrte Schnittstelle auf und speichern nur im Browser. */
  const saveMine = useCallback((m: Mine) => {
    const n = normMine(m), v = serializeMine(n);
    try { document.cookie = `${SPORTS_COOKIE}=${v}; path=/; max-age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`; } catch { /* ohne Cookie gilt die Wahl bis zum Neuladen */ }
    setSt({ mine: n, chosen: true });
    if (guest) { router.refresh(); return; }
    fetch("/api/auswahl", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ v }) }).catch(() => null).finally(() => router.refresh());
  }, [guest, router]);
  const value = useMemo(() => ({ guest, mine: st.mine, chosen: st.chosen, saveMine }), [guest, st, saveMine]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
/** Kurze Rückmeldung am unteren Rand (zum Beispiel nach dem Antippen der Glocke). */
export function toast(text: string) { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("v-toast", { detail: text })); }
export function Toaster() {
  const [t, setT] = useState("");
  useEffect(() => { let h: ReturnType<typeof setTimeout>; const on = (e: Event) => { setT(String((e as CustomEvent).detail ?? "")); clearTimeout(h); h = setTimeout(() => setT(""), 3200); }; window.addEventListener("v-toast", on); return () => { window.removeEventListener("v-toast", on); clearTimeout(h); }; }, []);
  return t ? <div className="v-toast" role="status" aria-live="polite">{t}</div> : null;
}
/** Tickt alle 30 s, damit "Daten verzögert" und Altersangaben ohne Neuladen stimmen. Startwert kommt vom Server, damit der erste Aufbau übereinstimmt. */
export function useNow(initial: number, everyMs = 30000): number {
  const [n, setN] = useState(initial);
  useEffect(() => { setN(Date.now()); const i = setInterval(() => setN(Date.now()), everyMs); return () => clearInterval(i); }, [everyMs]);
  return n;
}
/** true ab der Breite, in der Liste und geöffnetes Event nebeneinander stehen (wie im CSS: 760 px). */
export function useWide(): boolean {
  const [w, setW] = useState(false);
  useEffect(() => { const m = window.matchMedia("(min-width:760px)"), u = () => setW(m.matches); u(); m.addEventListener("change", u); return () => m.removeEventListener("change", u); }, []);
  return w;
}
