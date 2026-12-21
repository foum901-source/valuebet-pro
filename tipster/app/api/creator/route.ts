// Creator: Bewerbung (jede Person mit Profil), eigener Stand, Prüfung durch Moderation (freigeben, ablehnen, verifizieren), Creator-Liste und Dashboard-Zahlen.
// Normale Communitys darf jeder gründen; die offizielle Verifizierung bleibt ein eigenes Verfahren. Bezahlte Creator-Kanäle sind aus.
import { rest } from "@/lib/db";
import { me, needProfile, json, fail, notify, logMod, canModerate, canAdmin, profilesOf, UUID } from "@/lib/social/core";
import { cleanText } from "@/lib/social/guard";
import { hasInsult } from "@/lib/moderation";
export const dynamic = "force-dynamic";
type App = { id: string; device_id: string; name: string; sport: string; channel: string | null; sample: string; wish: string | null; contact: string; status: string; note: string | null; created_at: string; decided_at: string | null };
const COLS = "id,device_id,name,sport,channel,sample,wish,contact,status,note,created_at,decided_at";
export async function GET(req: Request) {
  const m = await me().catch(() => undefined);
  if (m === undefined) return json({ aktiv: false });
  if (!m) return fail("Kein Zugang.", 401);
  const sp = new URL(req.url).searchParams;
  try {
    if (sp.get("pruefen") === "1") {
      if (!canModerate(m.role)) return fail("Nur für Moderation.", 403);
      const rows = await rest<App[]>(`creator_applications?select=${COLS}&order=created_at.desc&limit=100`);
      const pm = await profilesOf(rows.map((r) => r.device_id));
      return json({ aktiv: true, bewerbungen: rows.map((r) => ({ ...r, device_id: undefined, profil: pm.get(r.device_id)?.nick ?? null })) });
    }
    const mine = await rest<App[]>(`creator_applications?device_id=eq.${m.d.id}&select=${COLS}&order=created_at.desc&limit=5`);
    const creators = await rest<{ device_id: string; nick: string; avatar: string | null; verified: boolean; bio: string | null; fav_sports: string[] }[]>(`profiles?role=eq.creator&is_private=eq.false&select=device_id,nick,avatar,verified,bio,fav_sports&order=verified.desc,created_at.asc&limit=100`);
    const fol = creators.length ? await rest<{ followee_id: string }[]>(`follows?followee_id=in.(${creators.map((c) => c.device_id).join(",")})&select=followee_id&limit=10000`) : [];
    let dashboard = null;
    if (m.p?.role === "creator") {
      // Dashboard nur aus gespeicherten Zahlen: Follower, Beiträge, Reaktionen und Kommentare der letzten 30 Tage
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const posts = await rest<{ id: string }[]>(`posts?author_id=eq.${m.d.id}&deleted_at=is.null&created_at=gte.${since}&select=id&limit=500`);
      const ids = posts.map((p) => p.id);
      const [re, co] = ids.length ? await Promise.all([rest<{ device_id: string }[]>(`post_reactions?post_id=in.(${ids.slice(0, 200).join(",")})&select=device_id&limit=10000`), rest<{ device_id: string }[]>(`comments?post_id=in.(${ids.slice(0, 200).join(",")})&deleted_at=is.null&select=device_id&limit=10000`)]) : [[], []];
      dashboard = { follower: fol.filter((f) => f.followee_id === m.d.id).length, beitraege30: ids.length, reaktionen30: re.length, kommentare30: co.length, erreichtePersonen30: new Set([...re, ...co].map((x) => x.device_id)).size };
    }
    return json({ aktiv: true, rolle: m.p?.role ?? null, verifiziert: m.p?.verified ?? false, bewerbung: mine[0] ? { status: mine[0].status, note: mine[0].note, at: mine[0].created_at } : null, dashboard,
      creator: creators.map((c) => ({ nick: c.nick, avatar: c.avatar, verified: c.verified, bio: c.bio, sport: c.fav_sports, follower: fol.filter((f) => f.followee_id === c.device_id).length })) });
  } catch { return json({ aktiv: false }); }
}
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const r = await needProfile(); if (r instanceof Response) return r;
  try {
    if (b.a === "apply") {
      if (r.p?.role === "creator") return fail("Du bist schon Creator.", 409);
      const app = { name: cleanText(b.name, 60), sport: cleanText(b.sport, 60), channel: cleanText(b.channel, 200) || null, sample: cleanText(b.sample, 2000), wish: cleanText(b.wish, 500) || null, contact: cleanText(b.contact, 120) };
      if (app.name.length < 2 || app.sport.length < 2 || app.sample.length < 20 || app.contact.length < 3) return fail("Bitte Name, Sportbereich, Kontakt und einen Beispielinhalt (mindestens 20 Zeichen) angeben.", 400);
      if (Object.values(app).some((x) => typeof x === "string" && hasInsult(x))) return fail("Bitte ohne Beleidigungen.", 422);
      try { await rest("creator_applications", { method: "POST", prefer: "return=minimal", body: JSON.stringify({ device_id: r.d.id, ...app }) }); }
      catch (e) { if (/HTTP 409/.test((e as Error).message)) return fail("Deine Bewerbung wird schon geprüft.", 409); throw e; }
      return json({ ok: true });
    }
    if (b.a === "decide") {
      if (!canModerate(r.role)) return fail("Nur für Moderation.", 403);
      if (typeof b.id !== "string" || !UUID.test(b.id) || !["approved", "rejected"].includes(b.status)) return fail("Ungültig.", 400);
      if (b.verify && !canAdmin(r.role)) return fail("Verifizieren dürfen nur Admins.", 403);
      const app = (await rest<App[]>(`creator_applications?id=eq.${b.id}&select=${COLS}&limit=1`))[0];
      if (!app || app.status !== "pending") return fail("Diese Bewerbung ist schon entschieden.", 409);
      const note = cleanText(b.note, 300) || null;
      await rest(`creator_applications?id=eq.${b.id}&status=eq.pending`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ status: b.status, note, decided_by: r.d.id, decided_at: new Date().toISOString() }) });
      if (b.status === "approved") await rest(`profiles?device_id=eq.${app.device_id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ role: "creator", verified: !!b.verify }) });
      await logMod(r.d.id, b.status === "approved" ? (b.verify ? "creator_verifiziert" : "creator_freigabe") : "creator_ablehnung", "application", b.id, note);
      await notify(app.device_id, "moderation", r.d.id, "application", b.id, `creator:${b.id}`);
      return json({ ok: true });
    }
    if (b.a === "verify") {
      if (!canAdmin(r.role)) return fail("Verifizieren dürfen nur Admins.", 403);
      const t = (await rest<{ device_id: string; role: string }[]>(`profiles?nick=eq.${encodeURIComponent(String(b.nick ?? ""))}&select=device_id,role&limit=1`))[0];
      if (!t || t.role !== "creator") return fail("Nur Creator lassen sich verifizieren.", 409);
      await rest(`profiles?device_id=eq.${t.device_id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ verified: b.on !== false }) });
      await logMod(r.d.id, b.on !== false ? "creator_verifiziert" : "verifizierung_entzogen", "profile", t.device_id);
      return json({ ok: true });
    }
    return fail("Unbekannte Aktion.", 400);
  } catch { return fail("Creator-Bereich ist gerade nicht verfügbar.", 503); }
}
