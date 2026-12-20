import Link from "@/components/Link";
import { cookies } from "next/headers";
import { Top } from "@/components/Ui";
import Age from "@/components/Age";
import NewsReader, { type ReadItem } from "@/components/NewsReader";
import ScopeBar from "@/components/ScopeBar";
import { EditSportsChip } from "@/components/SportPicker";
import { SIcon } from "@/components/SportIcon";
import { getToday, why } from "@/lib/data";
import { sportOfSlug, stateOf } from "@/lib/ev";
import { matchHref } from "@/lib/matchLink";
import { readMine } from "@/lib/mine";
import { dedupeNews, isNewsKey, matchFor, newsKey, newsSports, newsTabs, pickLead, pickNews, relatedNews, teamTokens, type TeamRef } from "@/lib/news";
import { allOn, mineLabel, visibleSports } from "@/lib/prefs";
import { newsStamped } from "@/lib/providers/espn";
import { DE_SPORTS, deNewsStamped, feedsFor } from "@/lib/providers/rss";
import { isSport, sportLabel, type SportKey } from "@/lib/sport";
import { TZ_COOKIE, validTz, whenIn } from "@/lib/tz";
const list = (a: string[]) => a.join(", ").replace(/, ([^,]*)$/, " und $1");
/** Nachrichten, passend zur persönlichen Sportauswahl. Jede Meldung öffnet zuerst in der App (schmal statt der Liste, breit rechts daneben): mit Quelle, Zeitpunkt, Datenstand
 *  und der passenden Partie. Den ganzen Artikel gibt es nur bei der Quelle, und dorthin geht es erst nach ausdrücklicher Bestätigung. */
export default async function Nachrichten({ searchParams }: { searchParams: Promise<{ s?: string; l?: string; m?: string; alle?: string }> }) {
  const sp = await searchParams, { mine } = await readMine(), tz = validTz((await cookies()).get(TZ_COOKIE)?.value), now = new Date();
  // Erst steht fest, welche Sportart gezeigt wird (ausdrücklich gewählt, ältere Adresse mit nur "l", sonst die erste eigene mit Quelle). Liegt sie außerhalb der eigenen Auswahl, gilt der Schalter "Alle".
  const flag = sp.alle === "1", pick = pickNews(sp.s, sp.l, visibleSports(mine, flag), DE_SPORTS), all = allOn(mine, flag, pick?.sport ?? (isSport(sp.s) ? sp.s : "alle"));
  const vis = visibleSports(mine, all), withNews = newsSports(DE_SPORTS), chips = vis.filter((k) => withNews.includes(k)), noNews = vis.filter((k) => !withNews.includes(k));
  // Adressen dieser Seite. Der Schalter "Alle Sportarten" (alle=1) wandert mit, solange er an ist.
  const mk = (a: boolean) => (s: SportKey, l?: string, m?: string) => { const q = new URLSearchParams({ s }); if (l && l !== newsTabs(s, DE_SPORTS)[0]?.id) q.set("l", l); if (m) q.set("m", m); if (mine && a) q.set("alle", "1"); return `/nachrichten?${q}`; };
  const href = mk(all);
  if (!pick) return (<>
    <Top />
    <div className="hero"><small>Nachrichten</small><h1>Noch keine Quelle</h1></div>
    <ScopeBar mine={mine} all={all} hrefAll="/nachrichten?alle=1" hrefMine="/nachrichten" />
    <div className="v-empty"><b>Für {list(noNews.map(sportLabel))} gibt es noch keine Nachrichtenquelle</b>Wir zeigen nur Meldungen, deren Quelle wir nennen können. Für diese Sportarten ist noch keine angebunden.{mine && <><br /><Link className="btn ghost" href="/nachrichten?alle=1">Nachrichten aller Sportarten zeigen</Link></>}</div>
  </>);
  const { sport, tab } = pick, tabs = newsTabs(sport, DE_SPORTS);
  let raw: ReadItem[] = [], err = "", fetchedAt = "", errs: string[] = [];
  try {
    if (tab.kind === "de") { const r = await deNewsStamped(sport); raw = r.items.map((n) => ({ ...n, key: newsKey(n.id) })); errs = r.errors; fetchedAt = r.fetchedAt; }
    else { const r = await newsStamped(tab.slug!); raw = r.items.map((n) => ({ key: newsKey(`espn:${n.id}`), id: `espn:${n.id}`, headline: n.headline, teaser: n.teaser, image: n.image, url: n.url, published: n.published, source: n.byline ? `ESPN · ${n.byline}` : "ESPN", sport })); fetchedAt = r.fetchedAt; }
  } catch (e) { err = why(e); }
  const today = await getToday().catch(() => null);
  const refs: TeamRef[] = (today?.matches ?? []).filter((m) => sportOfSlug(m.slug) === sport).map((m) => ({ id: m.id, home: m.home, away: m.away, kickoff: m.kickoff, state: stateOf(m), href: matchHref(m) }));
  const tokens = teamTokens(refs.flatMap((m) => [m.home, m.away])), items = dedupeNews(raw), { lead, rest } = pickLead(items);
  const open = isNewsKey(sp.m) ? items.find((n) => n.key === sp.m) : undefined, gone = isNewsKey(sp.m) && !open && !err, cur = open ?? lead;
  const when = (n: ReadItem) => `${whenIn(n.published, tz, now)} Uhr`;
  const ev = (n: ReadItem) => { const m = matchFor(n.headline, n.published, refs, tokens); return m ? <Link href={m.href} prefetch={false} className="v-evlink" aria-label={`Automatisch zugeordnete Partie: ${m.home} gegen ${m.away}`} title="Automatisch nach dem Vereinsnamen zugeordnet"><SIcon n={sport} size={16} /><span>{m.home} gegen {m.away}</span><i>{m.state === "live" ? "läuft" : m.state === "pause" ? "Pause" : m.state === "post" ? "beendet" : m.state === "verlegt" ? "verlegt" : m.state === "abgesagt" ? "abgesagt" : whenIn(m.kickoff, tz, now)}</i></Link> : null; };
  const srcNames = tab.kind === "de" ? [...new Set(feedsFor(sport).map((f) => f.name))] : ["ESPN"];
  // Schalter der Sportleiste: von "Meine" auf "Alle" und zurück. Zurück führt zur eigenen Sportart, wenn die gerade gezeigte nicht dazugehört.
  const flipHref = () => (all ? (mine?.includes(sport) ? mk(false)(sport, tab.id) : "/nachrichten") : mk(true)(sport, tab.id));
  return (<div className={`v-npage${open ? " has-m" : ""}`}>
    <Top />
    <div className="v-nhead">
    <div className="hero"><small>Nachrichten · {sportLabel(sport)}</small><h1>{tab.kind === "de" ? "Aus Deutschland" : tab.label}</h1></div>
    {/* Sportleiste wie in Heute: zuerst die eigenen Sportarten mit Quelle, der letzte Eintrag schaltet zwischen "Alle" und "Nur meine" (ändert die Auswahl nicht). */}
    <nav className="v-sports" aria-label="Sportart">
      <EditSportsChip label={mine ? `Meine Sportarten ändern (${mineLabel(mine)})` : "Meine Sportarten wählen"} />
      {chips.map((k) => <Link key={k} href={href(k)} prefetch={false} className={`v-sp${k === sport ? " on" : ""}`} aria-current={k === sport ? "page" : undefined} data-sport={k}><SIcon n={k} />{sportLabel(k)}</Link>)}
      {mine && <Link href={flipHref()} prefetch={false} scroll={false} className="v-sp" data-scope-flip="1">{all ? <><SIcon n="profil" />Nur meine</> : <><SIcon n="alle" />Alle</>}</Link>}</nav>
    {tabs.length > 1 && <div className="scroll" style={{ marginBottom: 12 }}>{tabs.map((t) => <Link key={t.id} href={href(sport, t.id)} prefetch={false} className={`pill ${t.id === tab.id ? "on" : ""}`} aria-current={t.id === tab.id ? "page" : undefined}>{t.label}</Link>)}</div>}
    {mine && !all && noNews.length > 0 && <div className="note" style={{ marginBottom: 8 }}>Für {list(noNews.map(sportLabel))} gibt es noch keine Nachrichtenquelle.</div>}
    </div>
    {err && <div className="note"><b>NICHT VERFÜGBAR:</b> Die Nachrichten konnten nicht geladen werden ({err}).</div>}
    {errs.map((e) => <div key={e} className="note" style={{ marginBottom: 8 }}><b>NICHT VERFÜGBAR:</b> {e}</div>)}
    {gone && <div className="note" role="status" style={{ marginBottom: 8 }}>Diese Meldung steht nicht mehr im Feed der Quelle. Hier sind die aktuellen Meldungen.</div>}
    {!err && !lead && <div className="v-empty"><b>Zurzeit keine Meldungen</b>Die Quelle liefert gerade nichts. Spielstände findest du unter Heute und Live.</div>}
    <div className="v-nsplit">
      <div className="v-nlist">
        {lead && <article className="v-leadwrap"><Link href={href(sport, tab.id, lead.key)} scroll={false} prefetch={false} className={`v-lead${lead.image ? "" : " noimg"}`} aria-current={cur?.key === lead.key ? "true" : undefined}>
          {lead.image && <img src={lead.image} alt="" referrerPolicy="no-referrer" />}
          <span className="tx"><b>{lead.headline}</b>{lead.teaser && <span className="ts">{lead.teaser}</span>}<small>{lead.source} · <Age iso={lead.published} label="" /></small></span></Link>{ev(lead)}</article>}
        {rest.length > 0 && <section className="v-blk" aria-label="Weitere Meldungen"><div className="v-blk-h">Weitere Meldungen<span className="n">{rest.length}</span></div>
          {rest.map((n) => <div key={n.id} className="v-nr"><Link href={href(sport, tab.id, n.key)} scroll={false} prefetch={false} className="v-newsrow" aria-current={cur?.key === n.key ? "true" : undefined}>
            {n.image ? <img src={n.image} alt="" loading="lazy" referrerPolicy="no-referrer" width={96} height={64} /> : <span className="ph" aria-hidden="true"><SIcon n="news" size={22} /></span>}
            <span><b>{n.headline}</b><small>{n.source} · <Age iso={n.published} label="" /></small></span></Link>{ev(n)}</div>)}</section>}
      </div>
      {cur && <aside className="v-nread" aria-label="Geöffnete Meldung"><NewsReader item={cur} explicit={!!open} when={when(cur)} fetchedAt={fetchedAt} listHref={href(sport, tab.id)} match={ev(cur)}
        related={relatedNews(cur, items, tokens).map((r) => ({ href: href(sport, tab.id, r.key), headline: r.headline, source: r.source }))} /></aside>}
    </div>
    <div className="v-src">Überschrift, Kurztext und Bild kommen von {list(srcNames)}{tab.kind === "espn" ? " (Englisch)" : ""}. Wir entfernen Formatierung, kürzen lange Texte und lassen sehr kurze oder doppelte Kurztexte weg. Sonst ändern wir nichts und schreiben nichts dazu. Jede Meldung öffnet zuerst hier in der App. Zum ganzen Artikel geht es nur auf der Seite der Quelle und erst nach deiner Bestätigung. Oben steht die neueste Meldung mit Bild, das ist keine Wertung der Redaktion. Die Partie unter einer Meldung wird automatisch nach dem Vereinsnamen in der Überschrift gewählt, und nur, wenn ihr Beginn höchstens 36 Stunden von der Meldung entfernt liegt. Im Einzelfall kann eine andere Partie gemeint sein.{!mine && noNews.length > 0 ? ` Für ${list(noNews.map(sportLabel))} gibt es noch keine Nachrichtenquelle.` : ""} {fetchedAt && <Age iso={fetchedAt} label="Abgerufen" maxMinutes={30} />}</div>
  </div>);
}
