"use client";
import Link from "@/components/Link";
import { useCallback, useEffect, useState } from "react";
const KEY = "tp_bell_min";
const defMin = () => { try { const n = Number(localStorage.getItem(KEY)); return Number.isFinite(n) && n >= 1 && n <= 180 ? n : 30; } catch { return 30; } };
type S = { aktiv: boolean; telegram?: boolean; zustellung?: boolean; reminders?: { fixture_id: string; minutes: number }[] };
/** Glocke am Spiel: Erinnerung per Telegram X Minuten vor Anpfiff (1 bis 180). Ohne Telegram-Verknüpfung gibt es keine Zustellung. */
export default function Bell({ fixture, kickoff }: { fixture: string; kickoff?: string }) {
  const [s, setS] = useState<S | null>(null), [min, setMin] = useState("30"), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => fetch(`/api/glocke?f=${encodeURIComponent(fixture)}`, { cache: "no-store" }).then((r) => r.json()).then(setS).catch(() => setS({ aktiv: false })), [fixture]);
  useEffect(() => { setMin(String(defMin())); load(); }, [load]);
  if (!s?.aktiv) return null;
  const mine = s.reminders?.[0];
  const act = async (body: object) => { setBusy(true); setMsg(""); const r = await fetch("/api/glocke", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ f: fixture, d: kickoff ? new Date(kickoff).toISOString().slice(0, 10).replaceAll("-", "") : undefined, ...body }) }).catch(() => null); if (!r?.ok) setMsg((await r?.json().catch(() => null))?.text ?? "Das hat nicht geklappt."); await load(); setBusy(false); };
  return (<div className="card"><div className="row"><b>Erinnerung</b>{mine ? <span className="mu">{mine.minutes} Min. vor Anpfiff</span> : <span className="mu">aus</span>}</div>
    <div style={{ display: "flex", gap: 8, marginTop: 8, alignItems: "center" }}>
      <input inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} aria-label="Minuten vor Anpfiff" style={{ width: 70, padding: 10, borderRadius: 12, border: "1px solid var(--bd)", background: "var(--s1)", color: "var(--tx)", fontSize: 16 }} /><span className="mu">Min. vorher</span>
      <button type="button" className="pill on" disabled={busy} onClick={() => { try { localStorage.setItem(KEY, min); } catch { /* ohne Speicher */ } act({ minutes: min }); }}>{mine ? "Ändern" : "Erinnern"}</button>
      {mine && <button type="button" className="pill" disabled={busy} onClick={() => act({ off: true })}>Aus</button>}</div>
    {msg && <div style={{ marginTop: 8, color: "var(--bad)" }} role="alert">{msg}</div>}
    {!s.telegram && <div className="mu" style={{ marginTop: 8 }}>Zugestellt wird per Telegram. Verknüpfe es einmal unter <Link href="/einstellungen" style={{ color: "var(--gold)", fontWeight: 600 }}>Einstellungen</Link>. Push auf dem iPad gibt es noch nicht.</div>}
    {s.telegram && mine && !s.zustellung && <div className="mu" style={{ marginTop: 8 }}>Gespeichert. Zugestellt wird, sobald der Erinnerungsdienst läuft.</div>}</div>);
}
