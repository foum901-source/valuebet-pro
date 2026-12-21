"use client";
// Gemeinsame Bausteine der Community: Profilbild, Zeitangabe, Schnittstellenaufruf, Teilen, Menü.
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "@/components/Link";
import { toast } from "@/components/Viewer";

export const AV_COLORS = ["#4B2A6B", "#B40756", "#1F6B3A", "#24508C", "#8A5A00", "#6B2A4B", "#2D6E73", "#5B3FA8", "#A33E1F", "#20152F"];
const hashOf = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
/** Profilbild: gespeicherte Farbe und Zeichen ("c3:⚽"), sonst Anfangsbuchstaben auf einer Farbe aus dem Namen. Kein Upload, keine fremden Bilder. */
export function Avatar({ nick, avatar, size = 40, ring }: { nick: string | null; avatar?: string | null; size?: number; ring?: string | null }) {
  const m = avatar ? /^c([0-9]):(.+)$/u.exec(avatar) : null;
  const color = AV_COLORS[m ? Number(m[1]) : hashOf(nick ?? "?") % AV_COLORS.length];
  const txt = m ? m[2] : (nick ?? "?").replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase() || "?";
  return <span className={`v-av${ring ? ` ring-${ring}` : ""}`} style={{ width: size, height: size, background: color, fontSize: size * (m ? 0.5 : 0.38) }} aria-hidden="true">{txt}</span>;
}
export const ago = (iso: string) => { const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000)); return m < 1 ? "gerade eben" : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : m < 10080 ? `vor ${Math.round(m / 1440)} Tg.` : new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "short" }); };
export type Res<T = Record<string, unknown>> = { ok: boolean; status: number; j: T & { text?: string } };
/** Aufruf der eigenen Schnittstellen. Netzwerkfehler werden zu status 0 mit verständlichem Text, nie zu einem Erfolg. */
export async function api<T = Record<string, unknown>>(path: string, method = "GET", body?: unknown): Promise<Res<T>> {
  try {
    const r = await fetch(path, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
    const j = (await r.json().catch(() => ({}))) as T & { text?: string };
    return { ok: r.ok && (j as { ok?: boolean; aktiv?: boolean }).aktiv !== false, status: r.status, j };
  } catch { return { ok: false, status: 0, j: { text: "Keine Verbindung. Nichts wurde gespeichert." } as T & { text?: string } }; }
}
export const EMOJIS = [["like", "👍", "Gefällt mir"], ["fire", "🔥", "Feuer"], ["shock", "😮", "Wow"], ["laugh", "😂", "Lachen"], ["sad", "😢", "Traurig"], ["clap", "👏", "Applaus"]] as const;
export const KIND_LABEL: Record<string, string> = { text: "Beitrag", prognose: "Prognose", analyse: "Analyse", umfrage: "Umfrage", hot_take: "Hot Take", bewertung: "Spielbewertung", spielerbewertung: "Spielerbewertung", vergleich: "Vergleich", reaktion: "Reaktion", frage: "Frage der App" };

/** Teilen: Systemdialog, sonst Link kopieren. */
export function ShareButton({ path, title, label = "Teilen" }: { path: string; title: string; label?: string }) {
  return <button type="button" className="v-act" onClick={async () => {
    const url = `${location.origin}${path}`;
    try { if (navigator.share) { await navigator.share({ title, url }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(url); toast("Link kopiert"); } catch { toast(url); }
  }}>{label}</button>;
}
/** Kleines Menü (⋯) mit Aktionen. Schließt bei Klick außerhalb und mit Escape. */
export function Menu({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: Event) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  return <div className="v-menu" ref={box}><button type="button" className="v-act ic" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>⋯</button>{open && <div className="v-menu-l" role="menu" onClick={() => setOpen(false)}>{children}</div>}</div>;
}
/** Text mit hervorgehobenen Erwähnungen, die zum Profil führen. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/((?:^|[^\w@])@[A-Za-z0-9ÄÖÜäöüß_.-]{2,20})/g);
  return <>{parts.map((p, i) => { const m = /^([^\w@]?)@([A-Za-z0-9ÄÖÜäöüß_.-]{2,20})$/.exec(p); return m ? <span key={i}>{m[1]}<Link href={`/u/${encodeURIComponent(m[2].replace(/[.]+$/, ""))}`} className="v-mention">@{m[2]}</Link></span> : <span key={i}>{p}</span>; })}</>;
}
export function NeedProfile({ what = "mitzumachen" }: { what?: string }) {
  return <div className="note">Wähle zuerst einen öffentlichen Namen, um {what}. <Link href="/profil#name" style={{ fontWeight: 600 }}>Namen wählen</Link></div>;
}
