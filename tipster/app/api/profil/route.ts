// Eigenes Profil lesen und ändern (Name, Bio, Profilbild aus Farbe und Zeichen, Lieblingsvereine und Sportarten, Privatsphäre, Benachrichtigungen),
// fremdes Profil lesen (?nick=) mit Beziehung, Zahlen und Privatsphäre. Nichts wird erfunden: alle Zahlen kommen aus gespeicherten Daten.
import { rest } from "@/lib/db";
import { validNick, hasInsult, hasLink } from "@/lib/moderation";
import { me, json, fail, PROFILE_COLS, NICK, hiddenFor, type Profile } from "@/lib/social/core";
import { cleanText } from "@/lib/social/guard";
import { areFriends } from "@/lib/social/posts";
import { balanceOf, premiumUntil } from "@/lib/economy";
import { isSport } from "@/lib/sport";
export const dynamic = "force-dynamic";
const NOTIFY = ["reply", "reaction", "mention", "follow", "friend_request", "friend_accept", "group_invite", "group_request", "group_post", "duel_result", "tip_result", "creator_post"];
const AVATAR = /^c[0-9]:[^\s]{1,8}$/u;
async function counts(id: string) {
  const [fol, ing, posts, fr] = await Promise.all([
    rest<unknown[]>(`follows?followee_id=eq.${id}&select=follower_id&limit=10000`), rest<unknown[]>(`follows?follower_id=eq.${id}&select=followee_id&limit=10000`),
    rest<unknown[]>(`posts?author_id=eq.${id}&group_id=is.null&deleted_at=is.null&hidden=eq.false&select=id&limit=10000`),
    rest<unknown[]>(`friendships?status=eq.accepted&or=(low_id.eq.${id},high_id.eq.${id})&select=low_id&limit=10000`),
  ]);
  return { follower: fol.length, folgt: ing.length, beitraege: posts.length, freunde: fr.length };
}
export async function GET(req: Request) {
  const m = await me().catch(() => undefined);
  if (m === undefined) return json({ aktiv: false });
  if (!m) return fail("Kein Zugang.", 401);
  const nick = new URL(req.url).searchParams.get("nick");
  try {
    if (!nick) {
      const [c, bal, prem, items] = await Promise.all([counts(m.d.id), balanceOf(m.d.id).catch(() => null), premiumUntil(m.d.id), rest<{ item_id: string; expires_at: string | null; equipped: boolean }[]>(`user_items?device_id=eq.${m.d.id}&select=item_id,expires_at,equipped&limit=100`).catch(() => [])]);
      return json({ aktiv: true, nick: m.p?.nick ?? null, profil: m.p, admin: m.d.is_admin, rolle: m.role, zahlen: c, credits: bal, premiumBis: prem, gegenstaende: items.filter((i) => !i.expires_at || Date.parse(i.expires_at) > Date.now()) });
    }
    if (!NICK.test(nick)) return fail("Ungültig.", 400);
    const p = (await rest<Profile[]>(`profiles?nick=eq.${encodeURIComponent(nick)}&select=${PROFILE_COLS}&limit=1`))[0];
    if (!p || (await hiddenFor(m.d.id)).has(p.device_id)) return fail("Dieses Profil gibt es nicht.", 404);
    const self = p.device_id === m.d.id, friend = !self && (await areFriends(p.device_id, m.d.id));
    const [c, follows, req2, blocked, items] = await Promise.all([counts(p.device_id), rest<unknown[]>(`follows?follower_id=eq.${m.d.id}&followee_id=eq.${p.device_id}&select=follower_id&limit=1`),
      rest<{ status: string; requested_by: string }[]>(`friendships?low_id=eq.${m.d.id < p.device_id ? m.d.id : p.device_id}&high_id=eq.${m.d.id < p.device_id ? p.device_id : m.d.id}&select=status,requested_by&limit=1`),
      rest<{ kind: string }[]>(`blocks?blocker_id=eq.${m.d.id}&blocked_id=eq.${p.device_id}&select=kind&limit=2`), rest<{ item_id: string; expires_at: string | null; equipped: boolean }[]>(`user_items?device_id=eq.${p.device_id}&equipped=eq.true&select=item_id,expires_at,equipped&limit=20`).catch(() => [])]);
    const open = !p.is_private || self || friend;
    // Tipps sind privat, bis die Person sie bewusst veröffentlicht.
    const tips = open && (self || p.tips_public) ? await rest<{ fixture_id: string; pick: string; kickoff: string; home: string | null; away: string | null }[]>(`tips?device_id=eq.${p.device_id}&select=fixture_id,pick,kickoff,home,away&order=kickoff.desc&limit=20`) : null;
    return json({ aktiv: true, profil: { nick: p.nick, avatar: p.avatar, bio: open ? p.bio : null, fav_teams: open ? p.fav_teams : [], fav_sports: open ? p.fav_sports : [], privat: p.is_private, creator: p.role === "creator", verified: p.verified, seit: p.created_at, tipsOeffentlich: p.tips_public },
      offen: open, selbst: self, zahlen: c, beziehung: { folge: follows.length > 0, freund: friend, anfrage: req2[0]?.status === "pending" ? (req2[0].requested_by === m.d.id ? "gesendet" : "erhalten") : null, blockiert: blocked.some((x) => x.kind === "block"), stumm: blocked.some((x) => x.kind === "mute") },
      abzeichen: items.filter((i) => !i.expires_at || Date.parse(i.expires_at) > Date.now()).map((i) => i.item_id), tipps: tips });
  } catch { return json({ aktiv: false }); }
}
export async function POST(req: Request) {
  const m = await me().catch(() => undefined);
  if (m === undefined) return fail("Profil ist gerade nicht verfügbar.", 503);
  if (!m) return fail("Kein Zugang.", 401);
  const b = await req.json().catch(() => ({}));
  try {
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (b.nick !== undefined) {
      const nick = typeof b.nick === "string" ? b.nick.trim() : "";
      if (!validNick(nick)) return fail("Name: 2 bis 20 Zeichen, Buchstaben, Zahlen, Leerzeichen, _ oder -. Reservierte Namen wie Admin oder Host und Beleidigungen sind nicht erlaubt.", 400);
      const taken = await rest<{ device_id: string }[]>(`profiles?nick=ilike.${encodeURIComponent(nick.replace(/[%*]/g, "").replace(/_/g, "\\_"))}&select=device_id&limit=1`);
      if (taken[0] && taken[0].device_id !== m.d.id) return fail("Dieser Name ist schon vergeben.", 409);
      patch.nick = nick;
    } else if (!m.p) return fail("Wähle zuerst einen Namen.", 409);
    if (b.bio !== undefined) { const bio = cleanText(b.bio, 280); if (bio && (hasInsult(bio) || hasLink(bio))) return fail("Die Biografie darf keine Beleidigungen oder Links enthalten.", 422); patch.bio = bio || null; }
    if (b.avatar !== undefined) { if (b.avatar !== null && (typeof b.avatar !== "string" || !AVATAR.test(b.avatar))) return fail("Ungültiges Profilbild.", 400); patch.avatar = b.avatar; }
    if (b.fav_teams !== undefined) { const t = (Array.isArray(b.fav_teams) ? b.fav_teams : []).map((x: unknown) => cleanText(x, 40)).filter(Boolean).slice(0, 10); if (t.some((x: string) => hasInsult(x) || hasLink(x))) return fail("Ungültiger Vereinsname.", 422); patch.fav_teams = [...new Set(t)]; }
    if (b.fav_sports !== undefined) patch.fav_sports = [...new Set((Array.isArray(b.fav_sports) ? b.fav_sports : []).filter(isSport))].slice(0, 7);
    if (typeof b.is_private === "boolean") patch.is_private = b.is_private;
    if (typeof b.tips_public === "boolean") patch.tips_public = b.tips_public;
    if (b.notify && typeof b.notify === "object") patch.notify = Object.fromEntries(NOTIFY.filter((k) => typeof b.notify[k] === "boolean").map((k) => [k, b.notify[k]]));
    if (m.p) await rest(`profiles?device_id=eq.${m.d.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify(patch) });
    else await rest("profiles?on_conflict=device_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: JSON.stringify({ device_id: m.d.id, ...patch }) });
    return json({ ok: true, nick: patch.nick ?? m.p?.nick });
  } catch (e) { if (/HTTP 409/.test((e as Error).message)) return fail("Dieser Name ist schon vergeben.", 409); return fail("Profil ist gerade nicht verfügbar.", 503); }
}
