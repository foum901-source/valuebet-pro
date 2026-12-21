// Beziehungen: Folgen, Freundschaften (Anfrage, Annehmen, Ablehnen, Beenden), Blockieren und Stummschalten. Ziel immer per Profilname.
// GET: meine Freunde, offenen Anfragen, Folge-Listen, Blockierten.
import { rest } from "@/lib/db";
import { me, needProfile, json, fail, notify, pair, NICK, profilesOf } from "@/lib/social/core";
export const dynamic = "force-dynamic";
async function idOf(nick: unknown): Promise<string | null> {
  if (typeof nick !== "string" || !NICK.test(nick)) return null;
  return (await rest<{ device_id: string }[]>(`profiles?nick=eq.${encodeURIComponent(nick)}&select=device_id&limit=1`))[0]?.device_id ?? null;
}
export async function GET() {
  const m = await me().catch(() => undefined);
  if (m === undefined) return json({ aktiv: false });
  if (!m) return fail("Kein Zugang.", 401);
  try {
    const id = m.d.id;
    const [fr, fol, ing, bl] = await Promise.all([rest<{ low_id: string; high_id: string; status: string; requested_by: string }[]>(`friendships?or=(low_id.eq.${id},high_id.eq.${id})&select=low_id,high_id,status,requested_by&limit=1000`),
      rest<{ follower_id: string }[]>(`follows?followee_id=eq.${id}&select=follower_id&limit=1000`), rest<{ followee_id: string }[]>(`follows?follower_id=eq.${id}&select=followee_id&limit=1000`), rest<{ blocked_id: string; kind: string }[]>(`blocks?blocker_id=eq.${id}&select=blocked_id,kind&limit=1000`)]);
    const other = (f: { low_id: string; high_id: string }) => (f.low_id === id ? f.high_id : f.low_id);
    const ids = [...fr.map(other), ...fol.map((x) => x.follower_id), ...ing.map((x) => x.followee_id), ...bl.map((x) => x.blocked_id)];
    const pm = await profilesOf(ids), n = (x: string) => pm.get(x)?.nick ?? null, av = (x: string) => pm.get(x)?.avatar ?? null;
    const card = (x: string) => ({ nick: n(x), avatar: av(x) });
    return json({ aktiv: true, freunde: fr.filter((f) => f.status === "accepted").map((f) => card(other(f))).filter((x) => x.nick),
      anfragen: fr.filter((f) => f.status === "pending" && f.requested_by !== id).map((f) => card(other(f))).filter((x) => x.nick),
      gesendet: fr.filter((f) => f.status === "pending" && f.requested_by === id).map((f) => card(other(f))).filter((x) => x.nick),
      follower: fol.map((x) => card(x.follower_id)).filter((x) => x.nick), folgt: ing.map((x) => card(x.followee_id)).filter((x) => x.nick),
      blockiert: bl.filter((x) => x.kind === "block").map((x) => card(x.blocked_id)).filter((x) => x.nick), stumm: bl.filter((x) => x.kind === "mute").map((x) => card(x.blocked_id)).filter((x) => x.nick) });
  } catch { return json({ aktiv: false }); }
}
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const r = await needProfile(); if (r instanceof Response) return r;
  const id = r.d.id;
  try {
    const other = await idOf(b.nick);
    if (!other) return fail("Dieses Profil gibt es nicht.", 404);
    if (other === id) return fail("Das geht nicht mit dir selbst.", 400);
    const blockedByThem = (await rest<unknown[]>(`blocks?blocker_id=eq.${other}&blocked_id=eq.${id}&kind=eq.block&select=blocker_id&limit=1`)).length > 0;
    const pr = pair(id, other), fq = `friendships?low_id=eq.${pr.low_id}&high_id=eq.${pr.high_id}`;
    switch (b.a) {
      case "follow":
        if (blockedByThem) return fail("Dieses Profil gibt es nicht.", 404);
        await rest("follows?on_conflict=follower_id,followee_id", { method: "POST", prefer: "resolution=ignore-duplicates,return=minimal", body: JSON.stringify({ follower_id: id, followee_id: other }) });
        await notify(other, "follow", id, "profile", r.p!.nick, `follow:${other}`);
        return json({ ok: true, folge: true });
      case "unfollow":
        await rest(`follows?follower_id=eq.${id}&followee_id=eq.${other}`, { method: "DELETE", prefer: "return=minimal" });
        return json({ ok: true, folge: false });
      case "friend": {
        if (blockedByThem) return fail("Dieses Profil gibt es nicht.", 404);
        const ex = (await rest<{ status: string; requested_by: string }[]>(`${fq}&select=status,requested_by&limit=1`))[0];
        if (ex?.status === "accepted") return json({ ok: true, freund: true });
        if (ex && ex.requested_by !== id) { // Gegenanfrage: gleich annehmen
          await rest(fq, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ status: "accepted", accepted_at: new Date().toISOString() }) });
          await notify(other, "friend_accept", id, "profile", r.p!.nick);
          return json({ ok: true, freund: true });
        }
        if (!ex) {
          const open = await rest<unknown[]>(`friendships?requested_by=eq.${id}&status=eq.pending&created_at=gte.${new Date(Date.now() - 864e5).toISOString()}&select=low_id&limit=31`);
          if (open.length >= 30) return fail("Zu viele Anfragen heute. Morgen geht es weiter.", 429);
          await rest("friendships", { method: "POST", prefer: "return=minimal", body: JSON.stringify({ ...pr, requested_by: id }) });
          await notify(other, "friend_request", id, "profile", r.p!.nick);
        }
        return json({ ok: true, anfrage: "gesendet" });
      }
      case "accept": {
        const ex = (await rest<{ status: string; requested_by: string }[]>(`${fq}&select=status,requested_by&limit=1`))[0];
        if (!ex || ex.status !== "pending" || ex.requested_by === id) return fail("Keine offene Anfrage.", 409);
        await rest(fq, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ status: "accepted", accepted_at: new Date().toISOString() }) });
        await notify(other, "friend_accept", id, "profile", r.p!.nick);
        return json({ ok: true, freund: true });
      }
      case "decline": case "unfriend":
        await rest(fq, { method: "DELETE", prefer: "return=minimal" });
        return json({ ok: true, freund: false });
      case "block": case "mute": {
        await rest("blocks?on_conflict=blocker_id,blocked_id,kind", { method: "POST", prefer: "resolution=ignore-duplicates,return=minimal", body: JSON.stringify({ blocker_id: id, blocked_id: other, kind: b.a }) });
        if (b.a === "block") { // Blockieren trennt alle Verbindungen in beide Richtungen
          await rest(fq, { method: "DELETE", prefer: "return=minimal" });
          await rest(`follows?follower_id=eq.${id}&followee_id=eq.${other}`, { method: "DELETE", prefer: "return=minimal" });
          await rest(`follows?follower_id=eq.${other}&followee_id=eq.${id}`, { method: "DELETE", prefer: "return=minimal" });
        }
        return json({ ok: true });
      }
      case "unblock": case "unmute":
        await rest(`blocks?blocker_id=eq.${id}&blocked_id=eq.${other}&kind=eq.${b.a === "unblock" ? "block" : "mute"}`, { method: "DELETE", prefer: "return=minimal" });
        return json({ ok: true });
      default: return fail("Unbekannte Aktion.", 400);
    }
  } catch { return fail("Das hat gerade nicht geklappt.", 503); }
}
