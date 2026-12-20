"use client";
import { useState, type KeyboardEvent, type ReactNode } from "react";
export type TabDef = { key: string; label: string; node: ReactNode };
/** Reiter ohne Seitenwechsel: Der Inhalt wechselt sofort, der gewählte Reiter steht in der Adresse und übersteht Neuladen und Zurück. */
export function Tabs({ tabs, initial, param = "tab" }: { tabs: TabDef[]; initial?: string; param?: string }) {
  const [cur, setCur] = useState(tabs.some((t) => t.key === initial) ? initial! : tabs[0]?.key);
  if (!tabs.length) return null;
  const pick = (k: string) => { setCur(k); try { const u = new URL(window.location.href); u.searchParams.set(param, k); window.history.replaceState(null, "", u.pathname + u.search); } catch { /* ohne Adresszugriff bleibt nur der sichtbare Wechsel */ } };
  // Pfeiltasten wechseln den Reiter, wie es Vorleseprogramme und Tastaturnutzer erwarten; nur der aktive Reiter liegt in der Tab-Reihenfolge.
  const keys = (ev: KeyboardEvent<HTMLDivElement>) => {
    const i = tabs.findIndex((t) => t.key === cur), n = ev.key === "ArrowRight" ? (i + 1) % tabs.length : ev.key === "ArrowLeft" ? (i - 1 + tabs.length) % tabs.length : ev.key === "Home" ? 0 : ev.key === "End" ? tabs.length - 1 : -1;
    if (n < 0) return;
    ev.preventDefault(); pick(tabs[n].key); document.getElementById(`tab-${tabs[n].key}`)?.focus();
  };
  return (<>
    {tabs.length > 1 && <div className="v-tabsbar" role="tablist" onKeyDown={keys}>{tabs.map((t) => <button key={t.key} type="button" role="tab" id={`tab-${t.key}`} aria-selected={t.key === cur} aria-controls={`panel-${t.key}`} tabIndex={t.key === cur ? 0 : -1} className={`v-tab${t.key === cur ? " on" : ""}`} onClick={() => pick(t.key)}>{t.label}</button>)}</div>}
    {tabs.map((t) => <div key={t.key} role="tabpanel" id={`panel-${t.key}`} aria-labelledby={`tab-${t.key}`} hidden={t.key !== cur}>{t.node}</div>)}
  </>);
}
export const tabKey = (label: string) => label.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/[^a-z0-9]+/g, "-");
