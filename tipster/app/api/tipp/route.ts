import { who, nickMap, mutedUntil, addStrike, hoursText } from "@/lib/community";
import { canTip } from "@/lib/ev";
import { rest } from "@/lib/db";
import { findMatchForAction, SourceDown } from "@/lib/data";
import { isFixtureId, votingOpen } from "@/lib/votes";
import { isTipPick, outcomeOf, type TipPick } from "@/lib/tippspiel";
import { hasInsult, hasLink } from "@/lib/moderation";
import { hiddenFor } from "@/lib/social/core";
export const dynamic = "force-dynamic";
type T = { device_id: string; pick: TipPick; reason: string | null; copied_from: string | null; kickoff: string };
const NAME = { H: "Heimsieg", D: "Unentschieden", A: "Auswärtssieg" } as const;
/** Person hinter einem Namen, nur wenn ihre Tipps öffentlich sind und keine Blockierung besteht (für Liken und Übernehmen). */
async function publicTipper(nick: unknown, me: string): Promise<{ device_id: string }[]> {
  const r = await rest<{ device_id: string; tips_public: boolean | null; is_private: boolean | null }[]>(`profiles?nick=eq.${encodeURIComponent(String(nick ?? "").slice(0, 20))}&select=device_id,tips_public,is_private&limit=1`);
  const p = r[0]; if (!p || p.tips_public !== true || p.is_private === true) return [];
  return (await hiddenFor(me)).has(p.device_id) ? [] : [{ device_id: p.device_id }];
}
/** Öffentliche Tipps zu einem Spiel mit Name, Begründung, Likes und Übernahmen. Keine Geräte-IDs nach außen. */
export async function GET(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const url = new URL(req.url), f = url.searchParams.get("f");
  if (url.searchParams.get("mine") === "1") {
    // Meine Tipps: nur die eigenen Tipps dieses Geräts, mit Auswertung, sobald das Ergebnis feststeht. Keine fremden Daten.
    try {
      const mine = await rest<{ fixture_id: string; pick: TipPick; kickoff: string; home: string | null; away: string | null; league: string | null }[]>(`tips?device_id=eq.${d.id}&select=fixture_id,pick,kickoff,home,away,league&order=kickoff.desc&limit=100`);
      const ids = mine.map((t) => t.fixture_id).filter(isFixtureId);
      const done = ids.length ? await rest<{ fixture_id: string; selection: string; status: string }[]>(`predictions?fixture_id=in.(${ids.map((i) => `"${i}"`).join(",")})&market=eq.Ergebnis&status=in.(gewonnen,verloren)&select=fixture_id,selection,status&limit=1000`).catch(() => []) : [];
      return Response.json({ aktiv: true, tips: mine.map((t) => { const o = outcomeOf(done.filter((r) => r.fixture_id === t.fixture_id)); return { f: t.fixture_id, pick: t.pick, kickoff: t.kickoff, home: t.home, away: t.away, league: t.league, status: o ? (o === t.pick ? "richtig" : "falsch") : "offen" }; }) });
    } catch { return Response.json({ aktiv: false }); }
  }
  if (!isFixtureId(f)) return Response.json({ text: "Ungültiges Spiel." }, { status: 400 });
  try {
    const q = encodeURIComponent(f);
    const [tips, likes, prof] = await Promise.all([rest<T[]>(`tips?fixture_id=eq.${q}&select=device_id,pick,reason,copied_from,kickoff&order=created_at.asc&limit=200`), rest<{ author_id: string; voter_id: string }[]>(`tip_likes?fixture_id=eq.${q}&select=author_id,voter_id&limit=2000`), rest<{ nick: string }[]>(`profiles?device_id=eq.${d.id}&select=nick&limit=1`)]);
    // Tipps sind standardmäßig privat (V7.1): sichtbar nur die eigenen und die von Personen mit öffentlichen Tipps und öffentlichem Profil, nie über eine Blockierung hinweg.
    const authors = [...new Set(tips.map((t) => t.device_id))].filter((x) => /^[0-9a-f-]{36}$/i.test(x));
    const [pv, hidden] = await Promise.all([authors.length ? rest<{ device_id: string; tips_public: boolean | null; is_private: boolean | null }[]>(`profiles?device_id=in.(${authors.join(",")})&select=device_id,tips_public,is_private&limit=300`) : [], hiddenFor(d.id)]);
    const visible = (id: string) => id === d.id || (!hidden.has(id) && pv.some((p) => p.device_id === id && p.tips_public === true && p.is_private !== true));
    const shown = tips.filter((t) => visible(t.device_id));
    const nicks = await nickMap(shown.map((t) => t.device_id));
    const out = shown.map((t) => ({ nick: nicks.get(t.device_id) ?? "Gast", pick: t.pick, reason: t.reason, mine: t.device_id === d.id, copied: !!t.copied_from, likes: likes.filter((l) => l.author_id === t.device_id).length, liked: likes.some((l) => l.author_id === t.device_id && l.voter_id === d.id), copies: tips.filter((x) => x.copied_from === t.device_id).length }));
    const privat = tips.length - shown.length;
    return Response.json({ aktiv: true, nick: prof[0]?.nick ?? null, tips: out.sort((a, b) => b.likes + b.copies - (a.likes + a.copies)), privat });
  } catch { return Response.json({ aktiv: false }); }
}
export async function POST(req: Request) {
  const d = await who(); if (!d) return Response.json({ text: "Kein Zugang." }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  if (!isFixtureId(b.f)) return Response.json({ text: "Ungültiges Spiel." }, { status: 400 });
  try {
    const mine = await rest<{ nick: string }[]>(`profiles?device_id=eq.${d.id}&select=nick&limit=1`);
    if (!mine[0]) return Response.json({ text: "Wähle zuerst einen Namen (Seite Tippspiel)." }, { status: 409 });
    const q = encodeURIComponent(b.f);
    if (b.a === "like") {
      const author = await publicTipper(b.nick, d.id);
      const a = author[0]?.device_id; if (!a || a === d.id) return Response.json({ text: "Eigene Tipps kannst du nicht liken." }, { status: 400 });
      const has = await rest<unknown[]>(`tips?device_id=eq.${a}&fixture_id=eq.${q}&select=device_id&limit=1`);
      if (!has.length) return Response.json({ text: "Dieser Tipp existiert nicht." }, { status: 404 });
      const ex = await rest<unknown[]>(`tip_likes?author_id=eq.${a}&fixture_id=eq.${q}&voter_id=eq.${d.id}&select=voter_id&limit=1`);
      if (ex.length) await rest(`tip_likes?author_id=eq.${a}&fixture_id=eq.${q}&voter_id=eq.${d.id}`, { method: "DELETE", prefer: "return=minimal" });
      else await rest("tip_likes", { method: "POST", prefer: "resolution=ignore-duplicates,return=minimal", body: JSON.stringify({ author_id: a, fixture_id: b.f, voter_id: d.id }) });
      return Response.json({ ok: true });
    }
    const m = await findMatchForAction(b.f, b.d).catch((e) => { if (e instanceof SourceDown) return "down" as const; throw e; });
    if (m === "down") return Response.json({ text: "Die Spieldaten sind gerade nicht erreichbar. Bitte gleich noch einmal versuchen." }, { status: 503 });
    if (!m?.model || !canTip(m) || !votingOpen(m.state, m.kickoff)) return Response.json({ text: "Tippen ist nur vor Anpfiff und nur bei Spielen mit auswertbarer Modellrechnung möglich (nicht bei niedriger Datenqualität)." }, { status: 409 });
    let pick: unknown = b.pick, reason: string | null = null, copiedFrom: string | null = null;
    if (b.a === "copy") {
      const author = await publicTipper(b.nick, d.id);
      const a = author[0]?.device_id; if (!a || a === d.id) return Response.json({ text: "Diesen Tipp kannst du nicht übernehmen." }, { status: 400 });
      const t = await rest<{ pick: string }[]>(`tips?device_id=eq.${a}&fixture_id=eq.${q}&select=pick&limit=1`);
      pick = t[0]?.pick; copiedFrom = a;
    } else if (typeof b.reason === "string" && b.reason.trim()) {
      const rt = b.reason.trim().slice(0, 140); reason = rt;
      const until = await mutedUntil(d.id);
      if (until) return Response.json({ text: `Du bist stummgeschaltet (noch ${hoursText(until)}).` }, { status: 403 });
      if (hasInsult(rt) || hasLink(rt)) {
        const s = await addStrike(d.id);
        return Response.json({ text: `Abgelehnt: Beleidigungen und Links sind nicht erlaubt. Verwarnung ${Math.min(s.strikes, 3)} von 3, Pause ${hoursText(s.until)}.` }, { status: 422 });
      }
    }
    if (!isTipPick(pick)) return Response.json({ text: "Ungültiger Tipp." }, { status: 400 });
    const prob = m.model.picks.find((p) => p.pick === NAME[pick])?.prob;
    if (!(typeof prob === "number" && prob > 0 && prob <= 1)) return Response.json({ text: "Für dieses Spiel gibt es keine Modellwerte." }, { status: 409 });
    await rest("tips?on_conflict=device_id,fixture_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: JSON.stringify({ device_id: d.id, fixture_id: b.f, pick, prob, reason, kickoff: m.kickoff, home: m.home, away: m.away, league: m.league, copied_from: copiedFrom }) });
    return Response.json({ ok: true });
  } catch { return Response.json({ text: "Tippspiel ist gerade nicht verfügbar." }, { status: 503 }); }
}
