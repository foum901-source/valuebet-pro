import Link from "@/components/Link";
import Age from "@/components/Age";
import { SIcon } from "@/components/SportIcon";
import { getLocalDay } from "@/lib/data";
import { buildStories, KIND_LABEL, type Story } from "@/lib/redaktion";
import { flagOf } from "@/lib/guete";
import { LEAGUES } from "@/lib/leagues";
import type { SportKey } from "@/lib/sport";
import { shiftYmd, ymdIn } from "@/lib/tz";
/** Eigene Redaktion: Meldungen aus den Spieldaten von heute und gestern, nur für die übergebenen Sportarten, pro Wettbewerb höchstens zehn.
 *  Jede Meldung klappt in der App auf und zeigt zu jedem Satz die Datenpunkte, aus denen er entstanden ist. */
export default async function Redaktion({ sports, tz, nowMs, max = 12, slugs }: { sports: readonly SportKey[]; tz: string; nowMs: number; max?: number; slugs?: (slug: string) => boolean }) {
  const today = ymdIn(new Date(nowMs), tz);
  const days = await Promise.all([getLocalDay(shiftYmd(today, -1), tz), getLocalDay(today, tz)].map((p) => p.catch(() => null)));
  const seen = new Set<string>(), ms = days.flatMap((d) => d?.matches ?? []).filter((m) => !seen.has(m.id) && !!seen.add(m.id));
  const stories = buildStories(ms, { tz, nowMs, sports, slugs }).slice(0, max);
  return (<section className="v-redak" aria-label="Aus unserer Redaktion">
    <div className="v-redak-h"><SIcon n="redaktion" /><b>Aus unserer Redaktion</b><span className="n">{stories.length}</span></div>
    <p className="mu">Automatisch aus Spieldaten geschrieben, ohne fremde Artikel und ohne Sprachmodell. Unter jeder Meldung stehen die Daten, aus denen jeder Satz entstanden ist.</p>
    {stories.length === 0 ? <p className="v-redak-empty">Für heute und gestern gibt es in diesen Sportarten noch keine beendeten oder berechneten Spiele.</p>
      : <div className="v-redak-list">{stories.map((s) => <StoryCard key={s.id} s={s} tz={tz} />)}</div>}
  </section>);
}
function StoryCard({ s, tz }: { s: Story; tz: string }) {
  const lg = LEAGUES.find((l) => l.slug === s.slug), flag = lg ? flagOf(lg.country) : "";
  return (<details className="v-story" data-sport={s.sport} data-kind={s.kind}>
    <summary><span className="k">{KIND_LABEL[s.kind]} · {flag && <span aria-hidden="true">{flag} </span>}{s.league}</span><b>{s.headline}</b><span className="l1">{s.lines[0]?.text}</span></summary>
    <div className="b">
      {s.lines.map((l, i) => <div key={i} className="ln"><p>{l.text}</p><ul aria-label="Belege">{l.facts.map((f, j) => <li key={j}><span>{f.label}</span>{f.value}</li>)}</ul></div>)}
      <div className="v-src">Quelle der Daten: {s.source}. {s.asOf ? <Age iso={s.asOf} label="Datenstand" maxMinutes={60 * 24} /> : "Datenstand nicht übermittelt."} Text automatisch erstellt am {new Date().toLocaleDateString("de-DE", { timeZone: tz })}.</div>
      {s.href && <Link href={s.href} prefetch={false} className="btn ghost" style={{ marginTop: 8 }}>Zum Match Center</Link>}
    </div>
  </details>);
}
