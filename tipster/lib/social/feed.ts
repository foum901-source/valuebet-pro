// Feed: Beiträge laden, Sichtbarkeit anwenden, echte Zahlen anhängen und nach Reiter ordnen. Nichts wird erfunden:
// Zählungen kommen nur aus gespeicherten Reaktionen, Kommentaren und Stimmen.
import { rest } from "@/lib/db";
import { hiddenFor, profilesOf, author } from "@/lib/social/core";
import { canSeeGroup, myGroupIds, type GroupRow } from "@/lib/social/posts";
import { sportOfSlug } from "@/lib/ev";

export type PostRow = { id: string; author_id: string | null; is_app: boolean; kind: string; body: string; group_id: string | null; poll_id: string | null; ref_fixture: string | null; ref_team: string | null; ref_league: string | null; pinned: boolean; hidden: boolean; edited_at: string | null; deleted_at: string | null; created_at: string };
export const POST_COLS = "id,author_id,is_app,kind,body,group_id,poll_id,ref_fixture,ref_team,ref_league,pinned,hidden,edited_at,deleted_at,created_at";
type Poll = { id: string; question: string; options: string[]; is_open: boolean; closes_at: string | null; fixture_id: string | null; claim: string | null; result: string | null; settled_at: string | null };
export type Tab = "fuerdich" | "folge" | "gruppen" | "trending" | "freunde";
export const TABS: Tab[] = ["fuerdich", "folge", "gruppen", "trending", "freunde"];

const chunks = <T,>(a: T[], n = 40) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
async function inList<T>(table: string, col: string, ids: string[], select: string, extra = ""): Promise<T[]> {
  const out: T[] = [];
  for (const c of chunks(ids)) out.push(...(await rest<T[]>(`${table}?${col}=in.(${c.join(",")})${extra}&select=${select}&limit=5000`)));
  return out;
}

/** Hängt Autor, Gruppe, Reaktionen, Kommentare, Speichern und Umfrage an. viewer bestimmt "meine" Angaben. */
export async function decorate(rows: PostRow[], viewer: string) {
  const ids = rows.map((p) => p.id);
  if (!ids.length) return [];
  const [reacts, comments, saves, profs, polls, groups] = await Promise.all([
    inList<{ post_id: string; device_id: string; emoji: string }>("post_reactions", "post_id", ids, "post_id,device_id,emoji"),
    inList<{ post_id: string; device_id: string }>("comments", "post_id", ids, "post_id,device_id", "&hidden=eq.false&deleted_at=is.null"),
    rest<{ post_id: string }[]>(`saves?device_id=eq.${viewer}&post_id=in.(${ids.slice(0, 200).join(",")})&select=post_id&limit=200`),
    profilesOf(rows.map((p) => p.author_id).filter((x): x is string => !!x)),
    (async () => { const pids = rows.map((p) => p.poll_id).filter((x): x is string => !!x); return pids.length ? inList<Poll>("polls", "id", pids, "id,question,options,is_open,closes_at,fixture_id,claim,result,settled_at") : []; })(),
    (async () => { const gids = [...new Set(rows.map((p) => p.group_id).filter((x): x is string => !!x))]; return gids.length ? inList<Pick<GroupRow, "id" | "name" | "slug" | "visibility">>("groups", "id", gids, "id,name,slug,visibility") : []; })(),
  ]);
  const votes = polls.length ? await inList<{ poll_id: string; device_id: string; option_idx: number }>("poll_votes", "poll_id", polls.map((p) => p.id), "poll_id,device_id,option_idx") : [];
  const saved = new Set(saves.map((s) => s.post_id));
  return rows.map((p) => {
    const r = reacts.filter((x) => x.post_id === p.id), c = comments.filter((x) => x.post_id === p.id), poll = polls.find((x) => x.id === p.poll_id), g = groups.find((x) => x.id === p.group_id);
    const pv = poll ? votes.filter((v) => v.poll_id === poll.id) : [];
    const closed = !!poll && (!poll.is_open || (!!poll.closes_at && Date.parse(poll.closes_at) <= Date.now()));
    const a = author(profs, p.author_id);
    return {
      id: p.id, kind: p.kind, body: p.body, at: p.created_at, edited: !!p.edited_at, pinned: p.pinned, app: p.is_app,
      author: p.is_app ? { nick: "ValueBet", avatar: null, creator: false, verified: true, app: true } : { ...a, app: false }, mine: p.author_id === viewer,
      group: g ? { name: g.name, slug: g.slug, visibility: g.visibility } : null,
      ref: { fixture: p.ref_fixture, team: p.ref_team, league: p.ref_league },
      reactions: Object.fromEntries(["like", "fire", "shock", "laugh", "sad", "clap"].map((e) => [e, r.filter((x) => x.emoji === e).length])),
      myReaction: r.find((x) => x.device_id === viewer)?.emoji ?? null, comments: c.length, saved: saved.has(p.id),
      participants: new Set([...r.map((x) => x.device_id), ...c.map((x) => x.device_id)]).size,
      poll: poll ? { id: poll.id, options: poll.options, counts: poll.options.map((_, i) => pv.filter((v) => v.option_idx === i).length), total: pv.length, mine: pv.find((v) => v.device_id === viewer)?.option_idx ?? null, closesAt: poll.closes_at, closed, duel: poll.claim ? { fixture: poll.fixture_id, claim: poll.claim, result: poll.result } : null } : null,
    };
  });
}
export type FeedPost = Awaited<ReturnType<typeof decorate>>[number];

/** Darüber spricht die Sportwelt: echte Beteiligung (verschiedene Personen), frisch, und ein kleiner Vorrang für die eigenen Sportarten. */
export function trendScore(p: FeedPost, now: number, mineSports?: Set<string>) {
  const hours = Math.max(0, (now - Date.parse(p.at)) / 3600e3);
  const sportBoost = mineSports && p.ref.league && mineSports.has(sportOfSlug(p.ref.league)) ? 1.2 : 1;
  return ((p.participants * 3 + p.comments + Object.values(p.reactions).reduce((a, b) => a + b, 0)) * sportBoost) / Math.pow(hours + 2, 1.3);
}

/** Lädt einen Reiter. Liefert nur Beiträge, die der Betrachter sehen darf, ohne Blockierte, ohne Ausgeblendete. */
export async function loadFeed(viewer: string, tab: Tab, opt: { before?: string; mineSports?: Set<string> } = {}) {
  const hidden = await hiddenFor(viewer), before = opt.before && Number.isFinite(Date.parse(opt.before)) ? `&created_at=lt.${new Date(opt.before).toISOString()}` : "";
  const groups = await myGroupIds(viewer);
  let rows: PostRow[] = [];
  const base = `hidden=eq.false&deleted_at=is.null&select=${POST_COLS}&order=created_at.desc`;
  if (tab === "folge") {
    const f = (await rest<{ followee_id: string }[]>(`follows?follower_id=eq.${viewer}&select=followee_id&limit=1000`)).map((x) => x.followee_id);
    rows = f.length ? (await Promise.all(chunks(f).map((c) => rest<PostRow[]>(`posts?author_id=in.(${c.join(",")})&group_id=is.null&${base}&limit=60${before}`)))).flat() : [];
  } else if (tab === "freunde") {
    const fr = await rest<{ low_id: string; high_id: string }[]>(`friendships?status=eq.accepted&or=(low_id.eq.${viewer},high_id.eq.${viewer})&select=low_id,high_id&limit=1000`);
    const ids = fr.map((x) => (x.low_id === viewer ? x.high_id : x.low_id));
    rows = ids.length ? (await Promise.all(chunks(ids).map((c) => rest<PostRow[]>(`posts?author_id=in.(${c.join(",")})&group_id=is.null&${base}&limit=60${before}`)))).flat() : [];
  } else if (tab === "gruppen") {
    rows = groups.length ? (await Promise.all(chunks(groups).map((c) => rest<PostRow[]>(`posts?group_id=in.(${c.join(",")})&${base}&limit=60${before}`)))).flat() : [];
  } else {
    const since = tab === "trending" ? `&created_at=gte.${new Date(Date.now() - 48 * 3600e3).toISOString()}` : "";
    rows = await rest<PostRow[]>(`posts?${base}&limit=150${since}${before}`);
  }
  rows = rows.filter((p) => !p.author_id || !hidden.has(p.author_id));
  // Sichtbarkeit: Gruppenbeiträge nur aus öffentlichen oder eigenen Gruppen; private Profile nur für Freunde
  const gids = [...new Set(rows.map((p) => p.group_id).filter((x): x is string => !!x))];
  const gmeta = gids.length ? await inList<Pick<GroupRow, "id" | "visibility" | "deleted_at">>("groups", "id", gids, "id,visibility,deleted_at") : [];
  const privAuthors = new Set((await inList<{ device_id: string; is_private: boolean }>("profiles", "device_id", [...new Set(rows.map((p) => p.author_id).filter((x): x is string => !!x))], "device_id,is_private")).filter((x) => x.is_private).map((x) => x.device_id));
  const friends = privAuthors.size ? new Set((await rest<{ low_id: string; high_id: string }[]>(`friendships?status=eq.accepted&or=(low_id.eq.${viewer},high_id.eq.${viewer})&select=low_id,high_id&limit=1000`)).map((x) => (x.low_id === viewer ? x.high_id : x.low_id))) : new Set<string>();
  rows = rows.filter((p) => {
    if (p.group_id) { const g = gmeta.find((x) => x.id === p.group_id); return !!g && !g.deleted_at && (g.visibility === "public" || groups.includes(g.id)); }
    if (p.author_id && p.author_id !== viewer && privAuthors.has(p.author_id)) return friends.has(p.author_id);
    return true;
  });
  const seen = new Set<string>(); rows = rows.filter((p) => !seen.has(p.id) && !!seen.add(p.id));
  rows.sort((a, b) => b.created_at.localeCompare(a.created_at)); // erst die neuesten, dann kürzen (Beiträge kommen blockweise je 40 Personen oder Gruppen)
  const out = await decorate(rows.slice(0, 150), viewer), now = Date.now();
  if (tab === "trending") return out.filter((p) => p.participants > 0).sort((a, b) => trendScore(b, now, opt.mineSports) - trendScore(a, now, opt.mineSports)).slice(0, 30);
  if (tab === "fuerdich") return out.sort((a, b) => trendScore(b, now, opt.mineSports) - trendScore(a, now, opt.mineSports) || b.at.localeCompare(a.at)).slice(0, 40);
  return out.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 40);
}
export { canSeeGroup };
