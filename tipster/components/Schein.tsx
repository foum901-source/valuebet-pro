"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "@/components/Link";
import { SLIP_KEY, SLIPS_KEY, SLIP_EVENT, MAX_LEGS, MAX_SLIPS, parseLegs, parseSlips, toggleLeg, totalOdds, saveDraft, type Leg, type Slip } from "@/lib/schein";
const readLegs = () => { try { return parseLegs(localStorage.getItem(SLIP_KEY)); } catch { return [] as Leg[]; } };
const readSlips = () => { try { return parseSlips(localStorage.getItem(SLIPS_KEY)); } catch { return [] as Slip[]; } };
const storageError = "Änderung nicht gespeichert. Prüfe, ob dein Browser lokalen Speicher zulässt und noch Platz frei ist.";
const changed = () => window.dispatchEvent(new Event(SLIP_EVENT));
function write(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { return false; }
  changed();
  return true;
}
const NOTICE = "tp-schein-hinweis";
const warn = (message: string) => window.dispatchEvent(new CustomEvent(NOTICE, { detail: message }));
function useSlip() {
  const [s, set] = useState<{ legs: Leg[]; slips: Slip[] }>({ legs: [], slips: [] });
  useEffect(() => { const u = () => set({ legs: readLegs(), slips: readSlips() }); u(); window.addEventListener(SLIP_EVENT, u); window.addEventListener("storage", u); return () => { window.removeEventListener(SLIP_EVENT, u); window.removeEventListener("storage", u); }; }, []);
  return s;
}
/** Eine Quote auf der Spielkarte: Tippen legt den Ausgang auf den Schein (nochmal tippen entfernt ihn). Die Karte klappt dabei nicht auf. */
export function QuoteCell({ leg, children }: { leg: Leg; children: ReactNode }) {
  const { legs } = useSlip(), on = legs.some((l) => l.id === leg.id && l.pick === leg.pick);
  const flip = (e: React.SyntheticEvent) => {
    e.preventDefault(); e.stopPropagation();
    let current: Leg[];
    try { current = parseLegs(localStorage.getItem(SLIP_KEY)); } catch { warn(storageError); return; }
    const previous = current.find((l) => l.id === leg.id);
    if (previous?.pick !== leg.pick && Date.parse(leg.kickoff) <= Date.now()) {
      warn("Die Anstoßzeit ist vorbei. Du kannst diese Quote nicht mehr hinzufügen."); return;
    }
    if (!previous && current.length >= MAX_LEGS) { warn(`Maximal ${MAX_LEGS} Spiele pro Schein. Entferne zuerst ein Spiel.`); return; }
    const next = toggleLeg(current, leg);
    if (next === current) { warn("Diese Quote ist nicht verfügbar."); return; }
    warn(write(SLIP_KEY, next) ? "" : storageError);
  };
  return <button type="button" className={`c3 qb${on ? " on" : ""}`} aria-pressed={on} aria-label={`${leg.pick} ${on ? "vom Schein entfernen" : "auf den Schein legen"}`} onClick={flip}>{children}</button>;
}
/** Kleine Leiste mit Anzahl und Gesamtquote, sobald etwas auf dem Schein liegt. */
export function SlipBar() {
  const { legs } = useSlip(), t = totalOdds(legs);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let timer: number | undefined;
    const show = (event: Event) => {
      window.clearTimeout(timer);
      setNotice((event as CustomEvent<string>).detail);
      timer = window.setTimeout(() => setNotice(""), 6000);
    };
    window.addEventListener(NOTICE, show);
    return () => { window.removeEventListener(NOTICE, show); window.clearTimeout(timer); };
  }, []);
  if (notice) return <div className="slipbar" role="alert" style={{ maxWidth: "calc(100vw - 90px)" }}>{notice}</div>;
  if (!legs.length || t === undefined) return null;
  return <Link href="/scheine" className="slipbar" aria-label="Zum Schein">Schein · {legs.length} {legs.length === 1 ? "Spiel" : "Spiele"} · Modellquote {t.toFixed(2)}</Link>;
}
const when = (iso: string) => new Date(iso).toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
export function SlipPanel() {
  const { legs, slips } = useSlip(), [name, setName] = useState(""), t = totalOdds(legs);
  const [message, setMessage] = useState("");
  const save = (k: string, v: unknown) => setMessage(write(k, v) ? "" : storageError);
  const store = () => {
    if (!legs.length) return;
    const result = saveDraft({ id: `s${Date.now().toString(36)}`, name: name.trim().slice(0, 40) || "Mein Schein", legs, savedAt: new Date().toISOString() });
    if (result === "failed") { setMessage(storageError); return; }
    changed();
    if (result === "changed") { setMessage("Der Entwurf hat sich geändert. Prüfe die Auswahl und speichere erneut."); return; }
    if (result === "full") { setMessage(`Du hast bereits ${MAX_SLIPS} Scheine gespeichert. Lösche zuerst einen alten Schein.`); return; }
    setName("");
    setMessage(result === "savedWithDraft" ? "Schein gespeichert. Der aktuelle Entwurf wurde nicht geleert. Bitte nicht erneut speichern." : "Schein gespeichert.");
  };
  return (<>
    <div className="note" style={{ marginBottom: 12 }}>Rechenhilfe mit fairen Modellquoten (keine Marktquoten, keine Wettplattform). Achtung: Die Gesamtquote ist das Produkt der Einzelquoten. Ihr Kehrwert schätzt die Wahrscheinlichkeit, dass alle Tipps eintreffen, wenn die Spiele unabhängig sind. Das ist eine grobe Annahme und keine geprüfte Wahrscheinlichkeit. Die Quoten gelten zum Zeitpunkt des Hinzufügens, nicht live. Keine Wettempfehlung.</div>
    <h2>Aktueller Schein</h2>
    {!legs.length && <div className="note">Noch leer. Tippe auf einer Spielkarte auf eine Quote, um den Ausgang hierher zu legen.</div>}
    {legs.map((l) => <div className="card" key={l.id}><div className="row"><div><b>{l.title}</b><div className="mu">{l.pick} · Anstoß {when(l.kickoff)}{Date.parse(l.kickoff) < Date.now() ? " · schon angepfiffen" : ""}</div></div><span style={{ display: "flex", alignItems: "center", gap: 8 }}><b className="q" title="Faire Modellquote beim Hinzufügen">{l.odds.toFixed(2)}</b><button type="button" className="pill" aria-label={`${l.title} entfernen`} onClick={() => save(SLIP_KEY, legs.filter((x) => x.id !== l.id))}>×</button></span></div></div>)}
    {t !== undefined && <div className="card"><div className="row"><b>Gesamt-Modellquote ({legs.length} {legs.length === 1 ? "Spiel" : "Spiele"})</b><b className="pc">{t.toFixed(2)}</b></div>
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}><input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Name des Scheins (optional)" aria-label="Name des Scheins" style={{ flex: 1, minWidth: 0, padding: 10, borderRadius: 12, border: "1px solid var(--bd)", background: "var(--s1)", color: "var(--tx)" }} /><button type="button" className="pill on" onClick={store}>Speichern</button><button type="button" className="pill" onClick={() => save(SLIP_KEY, [])}>Leeren</button></div></div>}
    <div role="status">{message && <div className="note">{message}</div>}</div>
    <h2>Meine gespeicherten Scheine</h2>
    {!slips.length && <div className="note">Noch nichts gespeichert. Gespeicherte Scheine liegen nur auf diesem Gerät.</div>}
    {slips.map((s) => <div className="card" key={s.id}><div className="row"><div><b>{s.name}</b><div className="mu">gespeichert {when(s.savedAt)}</div></div><b className="pc">{totalOdds(s.legs)?.toFixed(2)}</b></div>
      {s.legs.map((l) => <div className="row mu" key={l.id} style={{ marginTop: 4 }}><span>{l.title} · {l.pick}{Date.parse(l.kickoff) < Date.now() ? " · abgelaufen" : ""}</span><span>{l.odds.toFixed(2)}</span></div>)}
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}><button type="button" className="pill" onClick={() => save(SLIP_KEY, s.legs)}>Als aktuellen Schein laden</button><button type="button" className="pill" onClick={() => save(SLIPS_KEY, slips.filter((x) => x.id !== s.id))}>Löschen</button></div></div>)}
  </>);
}
