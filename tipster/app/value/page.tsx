import Link from "next/link";
import { fixtures } from "@/lib/providers/oddspapi";
import { Top, Badge } from "@/components/Ui";
import { timeOf } from "@/lib/data";
export const revalidate = 3600;
export default async function Value() {
  let list: Awaited<ReturnType<typeof fixtures>> = [], err = "";
  try { list = await fixtures(); } catch (e) { err = (e as Error).message; }
  return (<>
    <Top />
    <div className="hero"><small>Value Scanner · Stake-Quoten</small><h1>Premier League</h1></div>
    <div className="note" style={{ marginBottom: 10 }}><Badge t="LIVE" /> Quoten von Stake über OddsPapi. Gratis-Kontingent: 250 Abrufe im Monat, deshalb werden Quoten erst beim Öffnen eines Spiels geladen (je 3 Stunden zwischengespeichert). Weitere Ligen folgen, sobald ihre Kennungen geprüft sind.</div>
    {err && <div className="note"><Badge t="NICHT VERFÜGBAR" /> {err.includes("KEY fehlt") ? "Der OddsPapi-Schlüssel ist in diesem Vercel-Projekt noch nicht hinterlegt (Settings → Environment Variables → ODDSPAPI_KEY, danach Redeploy)." : err}</div>}
    {!err && !list.length && <div className="note">Keine Spiele in den nächsten 7 Tagen.</div>}
    {list.map((f) => (<Link key={f.id} href={`/value/${f.id}`} className="card"><div className="row"><b>{f.home} – {f.away}</b><span className="mu">{new Date(f.start).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "Europe/Berlin" })} {timeOf(f.start)}</span></div></Link>))}
  </>);
}
