"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
// Wer schaut zu: Gast der öffentlichen Vorschau oder freigegebenes Gerät. Gäste lösen keine gesperrten Schnittstellen aus.
const Ctx = createContext<{ guest: boolean }>({ guest: false });
export const useViewer = () => useContext(Ctx);
export function ViewerProvider({ guest, children }: { guest: boolean; children: ReactNode }) { return <Ctx.Provider value={{ guest }}>{children}</Ctx.Provider>; }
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
