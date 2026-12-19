"use client";
import { useEffect, useState } from "react";
const MAX = 500, key = (id: string) => `tp_note:${id}`;
/** Eigene Notiz zum Spiel. Bleibt nur auf diesem Gerät (localStorage). */
export default function NoteBox({ id }: { id: string }) {
  const [v, setV] = useState(""), [saved, setSaved] = useState(false);
  useEffect(() => { try { setV((localStorage.getItem(key(id)) ?? "").slice(0, MAX)); } catch { /* gesperrt */ } }, [id]);
  const save = (t: string) => { setV(t); try { if (t.trim()) localStorage.setItem(key(id), t); else localStorage.removeItem(key(id)); setSaved(true); setTimeout(() => setSaved(false), 1200); } catch { /* ohne Speicher keine Notiz */ } };
  return <div className="card"><textarea value={v} maxLength={MAX} rows={3} placeholder="Deine Gedanken zu diesem Spiel" aria-label="Eigene Notiz zum Spiel" onChange={(e) => save(e.target.value)}
    style={{ width: "100%", boxSizing: "border-box", background: "var(--s1)", color: "var(--tx)", border: "1px solid var(--bd)", borderRadius: 12, padding: 10, fontSize: 16, resize: "vertical" }} />
    <div className="mu" style={{ marginTop: 4 }}>{saved ? "Gespeichert" : `${v.length}/${MAX} · nur auf diesem Gerät, nicht für andere sichtbar`}</div></div>;
}
