"use client";
// Fan Credits: Kontostand, Shop, Verlauf, wie man verdient. Einlösen ist atomar; jeder Kaufversuch hat einen eigenen Schlüssel.
import { useCallback, useEffect, useState } from "react";
import { toast } from "@/components/Viewer";
import { api } from "@/components/social/ui";
type Item = { id: string; name: string; kind: string; cost: number; text: string; besitzt: boolean; premiumDays?: number; available?: false };
type D = { balance: number; verlauf: { delta: number; grund: string; created_at: string }[]; shop: Item[]; verdienen: { id: string; delta: number; cap: number; label: string }[]; gegenstaende: { item_id: string; equipped: boolean }[]; premiumBis: string | null };
const key = () => Array.from(crypto.getRandomValues(new Uint8Array(12))).map((b) => b.toString(36).padStart(2, "0")).join("").slice(0, 20);
export default function Shop() {
  const [d, setD] = useState<D | null>(null), [err, setErr] = useState(false), [busy, setBusy] = useState<string | null>(null);
  const load = useCallback(async () => { const r = await api<D>("/api/credits"); if (r.ok) { setD(r.j); setErr(false); } else setErr(true); }, []);
  useEffect(() => { load(); }, [load]);
  if (err) return <div className="note">Credits sind gerade nicht erreichbar. <button type="button" className="v-act" onClick={load}>Erneut laden</button></div>;
  if (!d) return <div className="v-skel big" />;
  const buy = async (it: Item) => {
    if (!confirm(`${it.name} für ${it.cost} Credits einlösen?`)) return;
    setBusy(it.id); const r = await api<{ balance?: number }>("/api/credits", "POST", { item: it.id, key: key() }); setBusy(null);
    if (r.ok) { toast(`Eingelöst: ${it.name}`); load(); } else toast(r.j.text ?? "Nicht eingelöst.");
  };
  const equip = async (it: Item, on: boolean) => { const r = await api("/api/credits", "POST", { a: "equip", item: it.id, on }); if (r.ok) { toast(on ? "Angelegt" : "Abgelegt"); load(); } else toast(r.j.text ?? "Das hat nicht geklappt."); };
  return <>
    <section className="v-credit"><span className="mu">Dein Kontostand</span><b className="v-num">{d.balance}</b><span className="mu">Fan Credits{d.premiumBis ? ` · PRO AI aktiv bis ${new Date(d.premiumBis).toLocaleString("de-DE", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}` : ""}</span></section>
    <h2 className="v-h2">Einlösen</h2>
    <div className="v-shop">{d.shop.map((it) => { const eq = d.gegenstaende.find((g) => g.item_id === it.id)?.equipped; return <div key={it.id} className="v-shopi"><b>{it.name}</b><small className="mu">{it.text}</small><div className="row"><span className="v-num">{it.cost}</span>
      {it.available === false ? <span className="mu">Noch nicht verfügbar</span> : it.besitzt && !it.premiumDays && it.kind !== "analyse" ? <button type="button" className="btn ghost" onClick={() => equip(it, !eq)}>{eq ? "Ablegen" : "Anlegen"}</button>
        : <button type="button" className="btn" disabled={busy === it.id || d.balance < it.cost} onClick={() => buy(it)}>{d.balance < it.cost ? `Noch ${it.cost - d.balance}` : busy === it.id ? "Löst ein …" : "Einlösen"}</button>}</div></div>; })}</div>
    <h2 className="v-h2">So verdienst du Credits</h2>
    <ul className="v-earn">{d.verdienen.map((e) => <li key={e.id}><span>{e.label}</span><b>+{e.delta}</b><small className="mu">bis {e.cap} pro Tag</small></li>)}</ul>
    <h2 className="v-h2">Verlauf</h2>
    {d.verlauf.length ? <ul className="v-ledger">{d.verlauf.map((v, i) => <li key={i}><span>{v.grund}</span><b className={v.delta > 0 ? "plus" : "minus"}>{v.delta > 0 ? "+" : ""}{v.delta}</b><small className="mu">{new Date(v.created_at).toLocaleDateString("de-DE", { day: "numeric", month: "short" })}</small></li>)}</ul> : <p className="v-empty">Noch keine Buchungen.</p>}
    <p className="mu">Credits haben keinen Geldwert: Sie lassen sich nicht kaufen, nicht auszahlen und nicht einsetzen. Premium aus Credits verlängert immer ab dem Ende eines bestehenden Zugangs.</p>
  </>;
}
