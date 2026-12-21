import { cookies } from "next/headers";
import Link from "@/components/Link";
import { redirect } from "next/navigation";
import { Top } from "@/components/Ui";
import { rest } from "@/lib/db";
import { COOKIE, deviceByToken, active } from "@/lib/auth";
import { getToday } from "@/lib/data";
import { FEATURES } from "@/lib/features";
export const dynamic = "force-dynamic";
const count = async (table: string, filter = "") => { try { return (await rest<{ id?: unknown }[]>(`${table}?select=*${filter}&limit=5000`)).length; } catch { return null; } };
const fmt = (n: number | null) => (n === null ? "nicht abrufbar" : String(n));
/** Host-Übersicht: nur für Admin-Geräte. Zeigt ausschließlich vorhandene Daten, nichts Geschätztes. */
export default async function Host() {
  const me = await deviceByToken((await cookies()).get(COOKIE)?.value).catch(() => null);
  if (!active(me) || !me!.is_admin) redirect("/");
  const since = new Date(Date.now() - 7 * 86400e3).toISOString();
  const [dev, wait, adm, pred, chat7, tips, com, vote, rem] = await Promise.all([
    count("devices", "&status=eq.freigegeben"), count("devices", "&status=eq.wartet"), count("devices", "&is_admin=eq.true"),
    count("predictions"), count("chat_log", `&created_at=gte.${since}`), count("tips"), count("comments"), count("votes"), count("reminders"),
  ]);
  const t = await getToday().catch(() => null);
  const bySport: Record<string, number> = {};
  t?.matches.forEach((m) => { const k = m.slug === "nba" ? "Basketball" : m.slug === "nhl" ? "Eishockey" : "Fußball"; bySport[k] = (bySport[k] ?? 0) + 1; });
  const row = (k: string, v: string | number) => <div className="row" key={k}><span>{k}</span><b>{v}</b></div>;
  return (<><Top updatedAt={new Date().toISOString()} refresh="off" /><div className="hero"><small>Host</small><h1>Übersicht und Analyse</h1></div>
    <div className="grid2">
      <Link href="/admin" className="card"><b>Geräte und Zugang</b><div className="mu">{fmt(wait)} Anfrage(n) warten · {fmt(dev)} Geräte freigegeben</div></Link>
      <Link href="/funktionen" className="card"><b>Geplante Funktionen</b><div className="mu">{FEATURES.filter((f) => f.status === "aktiv").length} aktiv, {FEATURES.filter((f) => f.status === "demo").length} als Demo, {FEATURES.filter((f) => f.status === "vorbereitet").length} in Vorbereitung</div></Link>
    </div>
    <h2>Nutzung (aus der Datenbank)</h2>
    <div className="card">{row("Freigegebene Geräte", fmt(dev))}{row("Host-Geräte", fmt(adm))}{row("Chat-Anfragen, letzte 7 Tage", fmt(chat7))}{row("Abgegebene Tipps", fmt(tips))}{row("Kommentare", fmt(com))}{row("Community-Stimmen", fmt(vote))}{row("Erinnerungen (Glocke)", fmt(rem))}{row("Gespeicherte Modell-Prognosen", fmt(pred))}</div>
    <div className="note" style={{ marginTop: 10 }}>Besucherzahlen, Seitenaufrufe und Verweildauer werden <b>nicht</b> erfasst. Dafür fehlen Datenschutz-Entscheidung und Einwilligung. Vorschlag: erst nach der Anwaltsprüfung eine datensparsame Messung einbauen.</div>
    <h2>Daten heute</h2>
    <div className="card">{t ? <>{row("Spiele in der Tagesliste", t.matches.length)}{Object.entries(bySport).map(([k, v]) => row(k, v))}{row("Spiele mit Modellrechnung", t.matches.filter((m) => m.model).length)}{row("Quellenfehler", t.errors.length)}</> : <div className="mu">Spieldaten gerade nicht abrufbar.</div>}</div>
    {t && t.errors.length > 0 && <div className="note" style={{ marginTop: 10 }}>{t.errors.slice(0, 6).join(" · ")}</div>}
  </>);
}
