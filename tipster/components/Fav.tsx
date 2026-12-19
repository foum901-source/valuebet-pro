"use client";
import { useEffect, useState, type ReactNode } from "react";
import { FAV_KEY, FAVONLY_KEY, FAV_EVENT, parseFavs, toggleFav } from "@/lib/favs";

function read() { try { return { favs: parseFavs(localStorage.getItem(FAV_KEY)), only: localStorage.getItem(FAVONLY_KEY) === "1" }; } catch { return { favs: [] as string[], only: false }; } }
function useFavs() {
  const [s, set] = useState<{ favs: string[]; only: boolean; ready: boolean }>({ favs: [], only: false, ready: false });
  useEffect(() => { const u = () => set({ ...read(), ready: true }); u(); window.addEventListener(FAV_EVENT, u); window.addEventListener("storage", u); return () => { window.removeEventListener(FAV_EVENT, u); window.removeEventListener("storage", u); }; }, []);
  return s;
}
function write(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* Speicher gesperrt: Funktion einfach ohne Wirkung */ } window.dispatchEvent(new Event(FAV_EVENT)); }

export function FavStar({ slug }: { slug: string }) {
  const { favs } = useFavs(), on = favs.includes(slug);
  return <button type="button" aria-pressed={on} aria-label={on ? "Aus Favoriten entfernen" : "Zu Favoriten hinzufügen"} onClick={(e) => { e.preventDefault(); e.stopPropagation(); write(FAV_KEY, JSON.stringify(toggleFav(favs, slug))); }}
    style={{ background: "none", border: 0, fontSize: 20, lineHeight: 1, padding: "4px 8px", cursor: "pointer", color: on ? "var(--gold)" : "var(--mu, #8a8f98)" }}>{on ? "★" : "☆"}</button>;
}
export function FavOnlyPill() {
  const { only, favs } = useFavs();
  return <button type="button" aria-pressed={only} onClick={() => write(FAVONLY_KEY, only ? "0" : "1")} className={`pill ${only ? "on" : ""}`}>★ Favoriten ({favs.length})</button>;
}
/** Blendet den Wettbewerb aus, wenn "nur Favoriten" aktiv ist und er kein Favorit ist. */
export function FavSection({ slug, children }: { slug: string; children: ReactNode }) {
  const { favs, only, ready } = useFavs();
  if (ready && only && !favs.includes(slug)) return null;
  return <>{children}</>;
}
/** Hinweis, wenn "nur Favoriten" aktiv ist, aber keine der gezeigten Ligen ein Favorit ist. */
export function FavEmpty({ slugs }: { slugs: string[] }) {
  const { favs, only, ready } = useFavs();
  if (!ready || !only || slugs.some((s) => favs.includes(s))) return null;
  return <div className="note">{favs.length ? "Keine Spiele deiner Favoriten in dieser Ansicht." : "Noch keine Favoriten gesetzt: Tippe bei einer Liga auf ☆."}</div>;
}
