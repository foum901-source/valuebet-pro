// Gruppen: jeder Nutzer mit Profil kann gründen, ohne Freigabe durch den Betreiber. Öffentlich (beitreten), privat (Anfrage, Bestätigung),
// geschlossen (nur Einladung). Gründer und Gruppen-Admins verwalten; Moderatoren blenden Beiträge aus. Rangliste aus echten Tipps der Mitglieder.
import { rest } from "@/lib/db";
import { me, needProfile, json, fail, notify, profilesOf, logMod, NICK } from "@/lib/social/core";
import { cleanText } from "@/lib/social/guard";
import { membership, canManage, canSeeGroup, GROUP_COLS, type GroupRow, type Member } from "@/lib/social/posts";
import { hasInsult, hasLink } from "@/lib/moderation";
import { isSport } from "@/lib/sport";
import { loadScored } from "@/lib/ranking";
export const dynamic = "force-dynamic";
const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32);
const code = () => Array.from(crypto.getRandomValues(new Uint8Array(16))).map((b) => "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"[b % 57]).join("");
async function byRef(slug: unknown): Promise<GroupRow | null> {
  if (typeof slug !== "string" || !/^[a-z0-9-]{3,40}$/.test(slug)) return null;
  return (await rest<GroupRow[]>(`groups?slug=eq.${slug}&deleted_at=is.null&select=${GROUP_COLS}&limit=1`))[0] ?? null;
}
const pub = (g: GroupRow) => ({ name: g.name, slug: g.slug, description: g.description, rules: g.rules, sport: g.sport, visibility: g.visibility, avatar: g.avatar, cover: g.cover, seit: g.created_at });

export async function GET(req: Request) {
  const m = await me().catch(() => undefined);
  if (m === undefined) return json({ aktiv: false });
  if (!m) return fail("Kein Zugang.", 401);
  const sp = new URL(req.url).searchParams, id = m.d.id;
  try {
    const slug = sp.get("slug");
    if (slug) {
      const g = await byRef(slug);
      if (!g) return fail("Diese Gruppe gibt es nicht.", 404);
      const mem = await membership(g.id, id), see = await canSeeGroup(g, id);
      const members = await rest<Member[]>(`group_members?group_id=eq.${g.id}&select=group_id,device_id,role,status&limit=1000`);
      const active = members.filter((x) => x.status === "active");
      const base = { aktiv: true, gruppe: pub(g), mitglieder: active.length, ich: mem ? { rolle: mem.role, status: mem.status } : null, sichtbar: see };
      if (!see) return json(base); // Private und geschlossene Gruppen: nur Name, Beschreibung, Art und Mitgliederzahl
      const pm = await profilesOf(members.map((x) => x.device_id));
      const list = (st: string) => members.filter((x) => x.status === st).map((x) => ({ nick: pm.get(x.device_id)?.nick ?? null, avatar: pm.get(x.device_id)?.avatar ?? null, rolle: x.role })).filter((x) => x.nick);
      // Gruppen-Rangliste: Punkte der aktiven Mitglieder aus ausgewerteten Tipps (dieselbe Rechnung wie die große Rangliste)
      let rangliste: { nick: string; punkte: number; richtig: number; tipps: number }[] = [];
      try {
        const { scored } = await loadScored(), ids = new Set(active.map((x) => x.device_id));
        const agg = new Map<string, { punkte: number; richtig: number; tipps: number }>();
        for (const s of scored) if (ids.has(s.tip.device_id)) { const a = agg.get(s.tip.device_id) ?? { punkte: 0, richtig: 0, tipps: 0 }; a.tipps++; if (s.correct) { a.richtig++; a.punkte += s.points; } agg.set(s.tip.device_id, a); }
        rangliste = [...agg.entries()].map(([d, a]) => ({ nick: pm.get(d)?.nick ?? "", ...a })).filter((x) => x.nick).sort((a, b) => b.punkte - a.punkte).slice(0, 20);
      } catch { /* ohne ausgewertete Tipps bleibt die Rangliste leer */ }
      return json({ ...base, liste: list("active"), anfragen: canManage(mem) ? list("requested") : [], eingeladen: canManage(mem) ? list("invited") : [], rangliste,
        einladungen: canManage(mem) ? (await rest<{ code: string; expires_at: string; uses: number; max_uses: number }[]>(`group_invites?group_id=eq.${g.id}&expires_at=gt.${new Date().toISOString()}&select=code,expires_at,uses,max_uses&limit=20`)) : [] });
    }
    if (sp.get("einladung")) {
      const c = sp.get("einladung")!; if (!/^[A-Za-z0-9_-]{12,40}$/.test(c)) return fail("Ungültige Einladung.", 400);
      const inv = (await rest<{ group_id: string; expires_at: string; uses: number; max_uses: number }[]>(`group_invites?code=eq.${c}&select=group_id,expires_at,uses,max_uses&limit=1`))[0];
      if (!inv || Date.parse(inv.expires_at) <= Date.now() || inv.uses >= inv.max_uses) return fail("Diese Einladung ist abgelaufen.", 410);
      const g = (await rest<GroupRow[]>(`groups?id=eq.${inv.group_id}&deleted_at=is.null&select=${GROUP_COLS}&limit=1`))[0];
      if (!g) return fail("Diese Gruppe gibt es nicht mehr.", 404);
      return json({ aktiv: true, gruppe: pub(g), ich: (await membership(g.id, id)) ? true : false });
    }
    // Übersicht: meine Gruppen und öffentliche zum Entdecken (mit echten Mitgliederzahlen)
    const mine = await rest<Member[]>(`group_members?device_id=eq.${id}&select=group_id,device_id,role,status&limit=200`);
    const pubs = await rest<GroupRow[]>(`groups?visibility=eq.public&deleted_at=is.null&select=${GROUP_COLS}&order=created_at.desc&limit=60`);
    const mineGroups = mine.length ? await rest<GroupRow[]>(`groups?id=in.(${mine.map((x) => x.group_id).join(",")})&deleted_at=is.null&select=${GROUP_COLS}&limit=200`) : [];
    const all = [...new Map([...mineGroups, ...pubs].map((g) => [g.id, g])).values()];
    const cnt = all.length ? await rest<{ group_id: string }[]>(`group_members?group_id=in.(${all.map((g) => g.id).join(",")})&status=eq.active&select=group_id&limit=10000`) : [];
    const card = (g: GroupRow) => ({ ...pub(g), mitglieder: cnt.filter((c) => c.group_id === g.id).length, ich: mine.find((x) => x.group_id === g.id) ? { rolle: mine.find((x) => x.group_id === g.id)!.role, status: mine.find((x) => x.group_id === g.id)!.status } : null });
    return json({ aktiv: true, meine: mineGroups.map(card), entdecken: pubs.filter((g) => !mine.some((x) => x.group_id === g.id)).map(card).sort((a, b) => b.mitglieder - a.mitglieder) });
  } catch { return json({ aktiv: false }); }
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const r = await needProfile(); if (r instanceof Response) return r;
  const id = r.d.id;
  try {
    if (b.a === "create") {
      const name = cleanText(b.name, 50); if (name.length < 3) return fail("Der Gruppenname braucht mindestens 3 Zeichen.", 400);
      const description = cleanText(b.description, 500) || null, rules = cleanText(b.rules, 1000) || null;
      if ([name, description ?? "", rules ?? ""].some((x) => hasInsult(x) || hasLink(x))) return fail("Name, Beschreibung und Regeln dürfen keine Beleidigungen oder Links enthalten.", 422);
      const visibility = ["public", "private", "closed"].includes(b.visibility) ? b.visibility : "public";
      const sport = isSport(b.sport) ? b.sport : null;
      const owned = await rest<unknown[]>(`groups?owner_id=eq.${id}&deleted_at=is.null&select=id&limit=11`);
      if (owned.length >= 10) return fail("Du kannst höchstens zehn Gruppen gründen.", 429);
      let slug = slugify(name); if (slug.length < 3) slug = `gruppe-${slug}`.slice(0, 32);
      for (let i = 0; i < 5 && (await rest<unknown[]>(`groups?slug=eq.${slug}&select=id&limit=1`)).length; i++) slug = `${slugify(name).slice(0, 27)}-${Math.floor(1000 + Math.random() * 9000)}`;
      const g = (await rest<GroupRow[]>("groups", { method: "POST", prefer: "return=representation", body: JSON.stringify({ name, slug, description, rules, visibility, sport, owner_id: id, avatar: typeof b.avatar === "string" && /^c[0-9]:[^\s]{1,8}$/u.test(b.avatar) ? b.avatar : null }) }))?.[0];
      if (!g) return fail("Die Gruppe konnte nicht angelegt werden.", 503);
      await rest("group_members", { method: "POST", prefer: "return=minimal", body: JSON.stringify({ group_id: g.id, device_id: id, role: "owner", status: "active" }) });
      return json({ ok: true, slug: g.slug });
    }
    if (b.a === "accept_invite") {
      if (typeof b.code !== "string" || !/^[A-Za-z0-9_-]{12,40}$/.test(b.code)) return fail("Ungültige Einladung.", 400);
      const read = async () => (await rest<{ group_id: string; expires_at: string; uses: number; max_uses: number; created_by: string | null }[]>(`group_invites?code=eq.${b.code}&select=group_id,expires_at,uses,max_uses,created_by&limit=1`))[0];
      let inv = await read();
      if (!inv || Date.parse(inv.expires_at) <= Date.now() || inv.uses >= inv.max_uses) return fail("Diese Einladung ist abgelaufen.", 410);
      const g = (await rest<GroupRow[]>(`groups?id=eq.${inv.group_id}&select=id,slug,visibility,deleted_at&limit=1`))[0];
      if (!g || g.deleted_at) return fail("Diese Gruppe gibt es nicht mehr.", 410);
      const ex = await membership(inv.group_id, id);
      if (ex?.status === "active") return json({ ok: true, schon: true });
      // Wer Links erstellt hat, muss noch berechtigt sein: in nicht öffentlichen Gruppen nur Gründer und Admins, sonst ein aktives Mitglied.
      const cm = inv.created_by ? await membership(inv.group_id, inv.created_by) : null;
      if (!cm || cm.status !== "active" || (g.visibility !== "public" && !canManage(cm))) return fail("Diese Einladung gilt nicht mehr.", 410);
      // Aus der Gruppe Entfernte kommen nicht per Link zurück, nur mit direkter Einladung.
      const removed = await rest<unknown[]>(`moderation_logs?action=eq.gruppe_remove&target_type=eq.group_member&target_id=eq.${g.id}:${id}&select=id&limit=1`).catch(() => []);
      if (removed.length && ex?.status !== "invited") return fail("Du wurdest aus dieser Gruppe entfernt. Eine Rückkehr geht nur mit direkter Einladung.", 403);
      // Nutzung zuerst atomar zählen (nur wenn noch Platz ist), dann beitreten. Zwei gleichzeitige Annahmen können max_uses nicht überschreiten.
      for (let i = 0; i < 3; i++) {
        const got = await rest<unknown[]>(`group_invites?code=eq.${b.code}&uses=eq.${inv.uses}&uses=lt.${inv.max_uses}`, { method: "PATCH", prefer: "return=representation", body: JSON.stringify({ uses: inv.uses + 1 }) });
        if (got.length) break;
        inv = await read();
        if (!inv || inv.uses >= inv.max_uses || i === 2) return fail("Diese Einladung ist abgelaufen.", 410);
      }
      await rest("group_members?on_conflict=group_id,device_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: JSON.stringify({ group_id: inv.group_id, device_id: id, role: ex?.role ?? "member", status: "active" }) });
      return json({ ok: true, slug: g.slug });
    }
    const g = await byRef(b.slug); if (!g) return fail("Diese Gruppe gibt es nicht.", 404);
    const mem = await membership(g.id, id);
    const target = async () => { if (typeof b.nick !== "string" || !NICK.test(b.nick)) return null; return (await rest<{ device_id: string }[]>(`profiles?nick=eq.${encodeURIComponent(b.nick)}&select=device_id&limit=1`))[0]?.device_id ?? null; };
    const managers = async () => (await rest<{ device_id: string }[]>(`group_members?group_id=eq.${g.id}&status=eq.active&role=in.(owner,admin)&select=device_id&limit=50`)).map((x) => x.device_id);
    switch (b.a) {
      case "join": {
        if (mem?.status === "active") return json({ ok: true, status: "active" });
        if (mem?.status === "invited") { await rest(`group_members?group_id=eq.${g.id}&device_id=eq.${id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ status: "active" }) }); return json({ ok: true, status: "active" }); }
        if (g.visibility === "closed") return fail("Diese Gruppe ist geschlossen. Beitritt nur mit Einladung.", 403);
        const status = g.visibility === "public" ? "active" : "requested";
        await rest("group_members?on_conflict=group_id,device_id", { method: "POST", prefer: "resolution=ignore-duplicates,return=minimal", body: JSON.stringify({ group_id: g.id, device_id: id, role: "member", status }) });
        if (status === "requested") for (const x of await managers()) await notify(x, "group_request", id, "group", g.slug, `group_request:${g.id}`);
        return json({ ok: true, status });
      }
      case "leave": {
        if (!mem) return json({ ok: true });
        if (mem.role === "owner") return fail("Als Gründer übergib die Gruppe zuerst oder lösche sie.", 409);
        await rest(`group_members?group_id=eq.${g.id}&device_id=eq.${id}`, { method: "DELETE", prefer: "return=minimal" });
        return json({ ok: true });
      }
      case "approve": case "decline": case "remove": case "role": case "invite_user": {
        if (!canManage(mem)) return fail("Nur Gründer und Gruppen-Admins.", 403);
        const t = await target(); if (!t) return fail("Dieses Profil gibt es nicht.", 404);
        const tm = await membership(g.id, t);
        if (b.a === "invite_user") {
          if (tm?.status === "active") return json({ ok: true, schon: true });
          await rest("group_members?on_conflict=group_id,device_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: JSON.stringify({ group_id: g.id, device_id: t, role: "member", status: tm?.status === "requested" ? "active" : "invited" }) });
          await notify(t, "group_invite", id, "group", g.slug, `group_invite:${g.id}`);
          return json({ ok: true });
        }
        if (!tm) return fail("Diese Person ist nicht in der Gruppe.", 404);
        if (tm.role === "owner") return fail("Der Gründer lässt sich nicht ändern.", 403);
        if (b.a === "approve") { if (tm.status !== "requested") return fail("Keine offene Anfrage.", 409); await rest(`group_members?group_id=eq.${g.id}&device_id=eq.${t}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ status: "active" }) }); await notify(t, "group_invite", id, "group", g.slug, `group_ok:${g.id}`); }
        else if (b.a === "role") { if (!["admin", "mod", "member"].includes(b.role)) return fail("Ungültige Rolle.", 400); if ((b.role === "admin" || tm.role === "admin") && mem!.role !== "owner") return fail("Admins ernennt und ändert nur der Gründer.", 403); await rest(`group_members?group_id=eq.${g.id}&device_id=eq.${t}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ role: b.role }) }); }
        else {
          if (tm.role === "admin" && mem!.role !== "owner") return fail("Admins entfernt nur der Gründer.", 403);
          await rest(`group_members?group_id=eq.${g.id}&device_id=eq.${t}`, { method: "DELETE", prefer: "return=minimal" });
          if (b.a === "remove") { await rest(`group_invites?group_id=eq.${g.id}&created_by=eq.${t}`, { method: "DELETE", prefer: "return=minimal" }).catch(() => {}); await logMod(id, "gruppe_remove", "group_member", `${g.id}:${t}`); }
        }
        if (b.a !== "remove") await logMod(id, `gruppe_${b.a}`, "group", g.id, typeof b.role === "string" ? b.role : null);
        return json({ ok: true });
      }
      case "invite_link": {
        if (!canManage(mem) && !(g.visibility === "public" && mem?.status === "active")) return fail("Einladungslinks erstellen Gründer und Gruppen-Admins.", 403);
        const c = code(), days = Math.min(30, Math.max(1, Number(b.tage) || 7));
        await rest("group_invites", { method: "POST", prefer: "return=minimal", body: JSON.stringify({ code: c, group_id: g.id, created_by: id, expires_at: new Date(Date.now() + days * 864e5).toISOString(), max_uses: Math.min(500, Math.max(1, Number(b.max) || 20)) }) });
        return json({ ok: true, code: c });
      }
      case "update": {
        if (!canManage(mem)) return fail("Nur Gründer und Gruppen-Admins.", 403);
        const patch: Record<string, unknown> = {};
        if (b.description !== undefined) patch.description = cleanText(b.description, 500) || null;
        if (b.rules !== undefined) patch.rules = cleanText(b.rules, 1000) || null;
        if (["public", "private", "closed"].includes(b.visibility) && mem!.role === "owner") patch.visibility = b.visibility;
        if (Object.values(patch).some((x) => typeof x === "string" && (hasInsult(x) || hasLink(x)))) return fail("Keine Beleidigungen oder Links.", 422);
        await rest(`groups?id=eq.${g.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify(patch) });
        // Neue Sichtbarkeit: alte Einladungslinks verlieren ihre Gültigkeit.
        if (patch.visibility && patch.visibility !== g.visibility) await rest(`group_invites?group_id=eq.${g.id}`, { method: "DELETE", prefer: "return=minimal" }).catch(() => {});
        return json({ ok: true });
      }
      case "delete": {
        if (mem?.role !== "owner") return fail("Nur der Gründer kann die Gruppe löschen.", 403);
        await rest(`groups?id=eq.${g.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ deleted_at: new Date().toISOString() }) });
        await logMod(id, "gruppe_loeschen", "group", g.id);
        return json({ ok: true });
      }
      default: return fail("Unbekannte Aktion.", 400);
    }
  } catch { return fail("Gruppen sind gerade nicht verfügbar.", 503); }
}
