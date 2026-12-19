"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MERK_KEY, RECENT_KEY, SAVED_EVENT, MAX_MERK, MAX_RECENT, parseSaved, pushRecent, toggleSaved, type SavedMatch } from "@/lib/saved";

function read(key: string, max: number): SavedMatch[] { try { return parseSaved(localStorage.getItem(key), max); } catch { return []; } }
function write(key: string, v: SavedMatch[]) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* Speicher gesperrt: ohne Wirkung */ } window.dispatchEvent(new Event(SAVED_EVENT)); }
function useSaved(key: string, max: number) {
  const [l, set] = useState<SavedMatch[] | null>(null);
  useEffect(() => { const u = () => set(read(key, max)); u(); window.addEventListener(SAVED_EVENT, u); window.addEventListener("storage", u); return () => { window.removeEventListener(SAVED_EVENT, u); window.removeEventListener("storage", u); }; }, [key, max]);
  return l;
}
const when = (iso: string) => new Date(iso).toLocaleString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });

/** Stern am Spiel: merkt es in der eigenen Merkliste (nur dieses Gerät). */
export function SaveStar({ item }: { item: SavedMatch }) {
  const l = useSaved(MERK_KEY, MAX_MERK), on = !!l?.some((x) => x.id === item.id);
  return <button type="button" aria-pressed={on} aria-label={on ? "Aus Merkliste entfernen" : "Spiel merken"} onClick={(e) => { e.preventDefault(); e.stopPropagation(); write(MERK_KEY, toggleSaved(read(MERK_KEY, MAX_MERK), item)); }}
    style={{ background: "none", border: 0, fontSize: 19, lineHeight: 1, padding: "2px 6px", cursor: "pointer", color: on ? "var(--gold)" : "var(--mu)" }}>{on ? "★" : "☆"}</button>;
}
/** Trägt das gerade geöffnete Spiel in "Zuletzt angesehen" ein. Zeigt nichts an. */
export function RecentTrack({ item }: { item: SavedMatch }) {
  useEffect(() => { write(RECENT_KEY, pushRecent(read(RECENT_KEY, MAX_RECENT), item)); }, [item.id, item.title, item.kickoff]);
  return null;
}
export function RecentBar() {
  const l = useSaved(RECENT_KEY, MAX_RECENT);
  if (!l?.length) return null;
  return <><div className="mu" style={{ margin: "4px 0" }}>Zuletzt angesehen</div><div className="scroll">{l.map((x) => <Link key={x.id} href={`/spiel/${encodeURIComponent(x.id)}`} className="pill">{x.title}</Link>)}</div></>;
}
export function MerkList() {
  const l = useSaved(MERK_KEY, MAX_MERK);
  if (l === null) return <div className="note">Lädt …</div>;
  if (!l.length) return <div className="note">Noch nichts gemerkt. Tippe bei einem Spiel auf ☆, dann steht es hier. Die Liste liegt nur auf diesem Gerät.</div>;
  const sorted = [...l].sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff));
  return <>{sorted.map((x) => <div key={x.id} className="card row"><Link href={`/spiel/${encodeURIComponent(x.id)}`} style={{ flex: 1 }}><b>{x.title}</b><div className="mu">{when(x.kickoff)}</div></Link><SaveStar item={x} /></div>)}
    <div className="mu" style={{ marginTop: 8 }}>Spiele, die schon vorbei sind oder nicht mehr geladen werden, öffnen eine Hinweisseite. Entferne sie mit dem Stern.</div></>;
}
