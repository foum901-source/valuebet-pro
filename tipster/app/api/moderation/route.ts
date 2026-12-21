// Moderation: gemeldete Inhalte prüfen, ausblenden oder wieder einblenden, verwarnen, befristet sperren (Stummschaltung),
// dauerhaft sperren (nur Admin), Rollen vergeben (nur Admin), Protokoll. Jede Entscheidung wird protokolliert.
import { rest } from "@/lib/db";
import { me, json, fail, logMod, canModerate, canAdmin, profilesOf, notify, outranks, platformRole, type Profile } from "@/lib/social/core";
import { cleanText } from "@/lib/social/guard";
import { addStrike } from "@/lib/community";
export const dynamic = "force-dynamic";
type Rep = { id: number; target_type: string; target_id: string; reporter_id: string; reason: string | null; status: string; created_at: string };
async function contentOf(type: string, id: string): Promise<{ text: string | null; author: string | null; hidden: boolean } | null> {
  if (type === "comment") { const c = (await rest<{ body: string; device_id: string; hidden: boolean }[]>(`comments?id=eq.${id}&select=body,device_id,hidden&limit=1`))[0]; return c ? { text: c.body, author: c.device_id, hidden: c.hidden } : null; }
  if (type === "post") { const p = (await rest<{ body: string; author_id: string | null; hidden: boolean }[]>(`posts?id=eq.${id}&select=body,author_id,hidden&limit=1`))[0]; return p ? { text: p.body, author: p.author_id, hidden: p.hidden } : null; }
  if (type === "profile") { const p = (await rest<{ nick: string; bio: string | null }[]>(`profiles?device_id=eq.${id}&select=nick,bio&limit=1`))[0]; return p ? { text: `${p.nick}: ${p.bio ?? ""}`, author: id, hidden: false } : null; }
  if (type === "group") { const g = (await rest<{ name: string; description: string | null; owner_id: string; deleted_at: string | null }[]>(`groups?id=eq.${id}&select=name,description,owner_id,deleted_at&limit=1`))[0]; return g ? { text: `${g.name}: ${g.description ?? ""}`, author: g.owner_id, hidden: !!g.deleted_at } : null; }
  return null;
}
export async function GET(req: Request) {
  const m = await me().catch(() => undefined);
  if (m === undefined) return json({ aktiv: false });
  if (!m) return fail("Kein Zugang.", 401);
  if (!canModerate(m.role)) return fail("Nur für Moderation.", 403);
  try {
    if (new URL(req.url).searchParams.get("protokoll") === "1") {
      const logs = await rest<{ id: number; actor_id: string | null; action: string; target_type: string; target_id: string; reason: string | null; created_at: string }[]>(`moderation_logs?select=id,actor_id,action,target_type,target_id,reason,created_at&order=created_at.desc&limit=100`);
      const pm = await profilesOf(logs.map((l) => l.actor_id).filter((x): x is string => !!x));
      return json({ aktiv: true, protokoll: logs.map((l) => ({ ...l, actor_id: undefined, von: l.actor_id ? pm.get(l.actor_id)?.nick ?? "Admin" : null })) });
    }
    const reps = await rest<Rep[]>(`reports?status=eq.open&select=id,target_type,target_id,reporter_id,reason,status,created_at&order=created_at.asc&limit=300`);
    // Gleiche Ziele zusammenfassen: eine Karte je Inhalt mit Anzahl und Gründen
    const groups = new Map<string, Rep[]>();
    for (const r of reps) { const k = `${r.target_type}:${r.target_id}`; groups.set(k, [...(groups.get(k) ?? []), r]); }
    const items = [];
    for (const [k, rs] of groups) {
      const [type, id] = [rs[0].target_type, rs[0].target_id], c = await contentOf(type, id).catch(() => null);
      items.push({ key: k, typ: type, id, anzahl: rs.length, gruende: rs.map((x) => x.reason).filter(Boolean), seit: rs[0].created_at, text: c?.text ?? null, ausgeblendet: c?.hidden ?? false, autor: c?.author ? (await profilesOf([c.author])).get(c.author)?.nick ?? null : null });
    }
    return json({ aktiv: true, admin: canAdmin(m.role), meldungen: items.sort((a, b) => b.anzahl - a.anzahl) });
  } catch { return json({ aktiv: false }); }
}
export async function POST(req: Request) {
  const m = await me().catch(() => undefined);
  if (m === undefined) return fail("Gerade nicht verfügbar.", 503);
  if (!m) return fail("Kein Zugang.", 401);
  if (!canModerate(m.role)) return fail("Nur für Moderation.", 403);
  const b = await req.json().catch(() => ({})), reason = cleanText(b.reason, 300) || null;
  try {
    if (b.a === "decide") {
      if (!["comment", "post", "profile", "group"].includes(b.typ) || typeof b.id !== "string" || !/^[0-9a-f-]{36}$/i.test(b.id)) return fail("Ungültig.", 400);
      const c = await contentOf(b.typ, b.id); if (!c) return fail("Den Inhalt gibt es nicht mehr.", 404);
      const now = new Date().toISOString();
      if (b.entscheidung === "ausblenden" && (b.typ === "comment" || b.typ === "post")) await rest(`${b.typ === "comment" ? "comments" : "posts"}?id=eq.${b.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ hidden: true }) });
      if (b.entscheidung === "einblenden" && (b.typ === "comment" || b.typ === "post")) await rest(`${b.typ === "comment" ? "comments" : "posts"}?id=eq.${b.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ hidden: false }) });
      if (b.entscheidung === "ausblenden" && b.typ === "group") await rest(`groups?id=eq.${b.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ deleted_at: now }) });
      if (b.verwarnen && c.author) { await addStrike(c.author); await notify(c.author, "moderation", m.d.id, b.typ, b.id, `mod:${b.id}`); }
      await rest(`reports?target_type=eq.${b.typ}&target_id=eq.${b.id}&status=eq.open`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ status: b.entscheidung === "zurueckweisen" ? "rejected" : "done", decided_by: m.d.id, decided_at: now }) });
      await logMod(m.d.id, `meldung_${b.entscheidung}${b.verwarnen ? "_verwarnt" : ""}`, b.typ, b.id, reason);
      return json({ ok: true });
    }
    const t = (await rest<{ device_id: string }[]>(`profiles?nick=eq.${encodeURIComponent(String(b.nick ?? ""))}&select=device_id&limit=1`))[0];
    if (!t) return fail("Dieses Profil gibt es nicht.", 404);
    if (t.device_id === m.d.id) return fail("Nicht bei dir selbst.", 400);
    const [td, tp] = await Promise.all([rest<{ id: string; is_admin: boolean }[]>(`devices?id=eq.${t.device_id}&select=id,is_admin&limit=1`), rest<{ role: Profile["role"]; verified: boolean }[]>(`profiles?device_id=eq.${t.device_id}&select=role,verified&limit=1`)]);
    if (!outranks(m.role, platformRole(td[0] ?? { id: t.device_id, is_admin: false }, tp[0] ?? null))) return fail("Diese Person hat dieselbe oder eine höhere Rolle.", 403);
    if (b.a === "sperre_befristet") {
      const hours = Math.min(24 * 30, Math.max(1, Number(b.stunden) || 24)), until = new Date(Date.now() + hours * 3600e3).toISOString();
      const cur = (await rest<{ strikes: number; until: string | null }[]>(`penalties?device_id=eq.${t.device_id}&select=strikes,until&limit=1`))[0];
      const keep = cur?.until && cur.until > until ? cur.until : until; // eine laufende längere Sperre wird nie verkürzt
      await rest("penalties?on_conflict=device_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: JSON.stringify({ device_id: t.device_id, strikes: (cur?.strikes ?? 0) + 1, until: keep, updated_at: new Date().toISOString() }) });
      await logMod(m.d.id, `sperre_${hours}h`, "profile", t.device_id, reason);
      return json({ ok: true, bis: keep });
    }
    if (b.a === "sperre_aufheben") {
      await rest(`penalties?device_id=eq.${t.device_id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ until: null, updated_at: new Date().toISOString() }) });
      await logMod(m.d.id, "sperre_aufheben", "profile", t.device_id, reason);
      return json({ ok: true });
    }
    if (!canAdmin(m.role)) return fail("Nur für Admins.", 403);
    if (b.a === "sperre_dauerhaft") {
      // Dauerhafte Sperre: Gerät verliert den Zugang (devices.status). Schutz vor Mehrfachkonten: neue Geräte brauchen ohnehin eine Freigabe.
      const dev = (await rest<{ is_admin: boolean }[]>(`devices?id=eq.${t.device_id}&select=is_admin&limit=1`))[0];
      if (dev?.is_admin) return fail("Admins lassen sich nicht sperren.", 403);
      await rest(`devices?id=eq.${t.device_id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ status: "gesperrt", decided_at: new Date().toISOString() }) });
      await logMod(m.d.id, "sperre_dauerhaft", "profile", t.device_id, reason);
      return json({ ok: true });
    }
    if (b.a === "rolle") {
      if (!["user", "creator", "mod"].includes(b.rolle)) return fail("Ungültige Rolle.", 400);
      await rest(`profiles?device_id=eq.${t.device_id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ role: b.rolle, ...(b.rolle !== "creator" ? { verified: false } : {}) }) });
      await logMod(m.d.id, `rolle_${b.rolle}`, "profile", t.device_id, reason);
      return json({ ok: true });
    }
    return fail("Unbekannte Aktion.", 400);
  } catch { return fail("Moderation ist gerade nicht verfügbar.", 503); }
}
