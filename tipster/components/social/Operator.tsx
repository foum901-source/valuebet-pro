"use client";
// Betreiber-Dashboard: nur gezählte Werte; was nicht erfasst ist, steht als Hinweis da.
import { useEffect, useState } from "react";
import { api } from "@/components/social/ui";
type W = Record<string, number | null>;
const ROWS: [string, string, string?][] = [["freigegebeneGeraete", "Freigegebene Geräte"], ["profile", "Profile (Registrierte)"], ["aktivHeute", "Aktiv seit gestern"], ["aktiv7", "Aktiv in 7 Tagen"], ["aktiv30", "Aktiv in 30 Tagen"], ["bindung30", "Nutzerbindung (an 2+ Tagen aktiv)", "%"],
  ["neueGruppen7", "Neue Gruppen (7 Tage)"], ["gruppen", "Gruppen gesamt"], ["aktiveCommunitys7", "Aktive Communitys (7 Tage)"], ["beitraege7", "Beiträge (7 Tage)"], ["beitraege", "Beiträge gesamt"], ["kommentare7", "Kommentare (7 Tage)"], ["kommentare", "Kommentare gesamt"],
  ["creator", "Creator"], ["creatorVerifiziert", "davon verifiziert"], ["neueCreator30", "Neue Creator (30 Tage)"], ["offeneBewerbungen", "Offene Creator-Bewerbungen"], ["creditsVergeben30", "Vergebene Credits (30 Tage)"], ["creditsEingeloest30", "Eingelöste Credits (30 Tage)"],
  ["premiumAktiv", "Premium aktiv"], ["premiumTestzugaenge", "davon Testzugänge"], ["premiumBezahlt", "davon bezahlt"], ["kiKosten30Eur", "KI-Kosten (30 Tage)", "€"], ["kiTokens30", "KI-Tokens (30 Tage)"], ["datenanbieterKostenEur", "Datenanbieter-Kosten", "€"], ["offeneMeldungen", "Offene Moderationsmeldungen"]];
export default function Operator() {
  const [d, setD] = useState<{ ok: boolean; werte?: W; hinweise?: Record<string, string>; stand?: string } | null>(null);
  useEffect(() => { api<{ werte?: W; hinweise?: Record<string, string>; stand?: string }>("/api/betreiber").then((r) => setD({ ok: r.ok, ...r.j })); }, []);
  if (!d) return <div className="v-skel big" />;
  if (!d.ok || !d.werte) return <div className="note">Nur für Admins, oder gerade nicht erreichbar.</div>;
  return <><p className="mu">Stand {new Date(d.stand!).toLocaleString("de-DE")}</p>
    <div className="v-kpis wide">{ROWS.map(([k, l, u]) => <div key={k}><b className="v-num">{d.werte![k] === null || d.werte![k] === undefined ? "–" : `${d.werte![k]!.toLocaleString("de-DE")}${u ? ` ${u}` : ""}`}</b><span>{l}</span></div>)}</div>
    <h2 className="v-h2">Hinweise zur Erfassung</h2><ul className="v-free">{Object.entries(d.hinweise ?? {}).map(([k, v]) => <li key={k}>{v}</li>)}</ul></>;
}
