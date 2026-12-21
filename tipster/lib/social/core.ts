// Social-Kern (V7.1 bis V7.3): Identität, Rollen, Blockieren, Erwähnungen, Benachrichtigungen und Protokoll.
// Identität in der Testphase ist das freigegebene Gerät (devices.id). Alle Rechte prüft der Server; die Datenbank hat keine öffentlichen Regeln.
import { rest } from "@/lib/db";
import { who } from "@/lib/community";
import type { Device } from "@/lib/auth";

export type Profile = { device_id: string; nick: string; bio: string | null; avatar: string | null; fav_teams: string[]; fav_sports: string[]; is_private: boolean; tips_public: boolean; role: "user" | "creator" | "mod"; verified: boolean; notify: Record<string, boolean>; created_at: string };
export const PROFILE_COLS = "device_id,nick,bio,avatar,fav_teams,fav_sports,is_private,tips_public,role,verified,notify,created_at";
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const NICK = /^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,19}$/u;

/** Plattformrolle. Premium vergibt nie Rechte; Gruppenrollen gelten nur in ihrer Gruppe (siehe groupRole). */
export type PlatformRole = "gast" | "nutzer" | "creator" | "creator_verifiziert" | "moderator" | "admin" | "eigentuemer";
const OWNERS = () => (process.env.OWNER_DEVICE_IDS ?? "").split(",").map((s) => s.trim()).filter((s) => UUID.test(s));
export function platformRole(d: Pick<Device, "id" | "is_admin"> | null, p: Pick<Profile, "role" | "verified"> | null): PlatformRole {
  if (!d) return "gast";
  if (OWNERS().includes(d.id)) return "eigentuemer";
  if (d.is_admin) return "admin";
  if (p?.role === "mod") return "moderator";
  if (p?.role === "creator") return p.verified ? "creator_verifiziert" : "creator";
  return "nutzer";
}
const RANK: Record<PlatformRole, number> = { gast: 0, nutzer: 1, creator: 1, creator_verifiziert: 1, moderator: 2, admin: 3, eigentuemer: 4 };
/** Darf moderieren (Meldungen prüfen, ausblenden, verwarnen, befristet sperren). Dauerhaft sperren und Rollen vergeben: nur admin und Eigentümer. */
export const canModerate = (r: PlatformRole) => RANK[r] >= 2;
export const canAdmin = (r: PlatformRole) => RANK[r] >= 3;
/** Gemeldeter oder ausgeblendeter Inhalt: Bearbeiten gesperrt, damit die Moderation den gemeldeten Text sieht. */
export const underReview = async (type: "post" | "comment", id: string) => (await rest<unknown[]>(`reports?target_type=eq.${type}&target_id=eq.${id}&status=eq.open&select=id&limit=1`)).length > 0;
/** Moderationsaktionen gegen eine Person nur mit höherem Rang (ein Mod sperrt keinen Admin, ein Admin nicht den Eigentümer). */
export const outranks = (actor: PlatformRole, target: PlatformRole) => RANK[actor] > RANK[target];

export type Me = { d: Device; p: Profile | null; role: PlatformRole };
/** Angemeldetes, freigegebenes Gerät mit Profil (falls angelegt). */
export async function me(): Promise<Me | null> {
  const d = await who(); if (!d) return null;
  const p = (await rest<Profile[]>(`profiles?device_id=eq.${d.id}&select=${PROFILE_COLS}&limit=1`))[0] ?? null;
  touch(d.id);
  return { d, p, role: platformRole(d, p) };
}
// Aktive Tage für die Betreiberzahlen: höchstens ein Schreibzugriff je Gerät und Tag und Serverprozess, ohne Inhalte.
const seen = new Map<string, string>();
function touch(id: string) {
  const day = new Date().toISOString().slice(0, 10);
  if (seen.get(id) === day) return;
  seen.set(id, day);
  if (seen.size > 5000) seen.clear();
  void rest("activity_days?on_conflict=device_id,day", { method: "POST", prefer: "resolution=ignore-duplicates,return=minimal", body: JSON.stringify({ device_id: id, day }) }).catch(() => seen.delete(id));
}

export const json = (b: unknown, status = 200) => Response.json(b, { status });
export const fail = (text: string, status: number) => Response.json({ text }, { status });
/** Für Schreibaktionen: Profilname ist Pflicht (öffentlicher Name statt Gerät). */
export async function needProfile(): Promise<Me | Response> {
  const m = await me().catch(() => undefined);
  if (m === undefined) return fail("Die Community ist gerade nicht erreichbar.", 503);
  if (!m) return fail("Kein Zugang.", 401);
  if (!m.p) return fail("Wähle zuerst einen Namen (Profil).", 409);
  return m;
}

/** Wen ich nicht sehe: von mir blockiert oder stummgeschaltet, und wer mich blockiert hat. */
export async function hiddenFor(id: string): Promise<Set<string>> {
  const [mine, theirs] = await Promise.all([
    rest<{ blocked_id: string }[]>(`blocks?blocker_id=eq.${id}&select=blocked_id&limit=1000`),
    rest<{ blocker_id: string }[]>(`blocks?blocked_id=eq.${id}&kind=eq.block&select=blocker_id&limit=1000`),
  ]);
  return new Set([...mine.map((b) => b.blocked_id), ...theirs.map((b) => b.blocker_id)]);
}
/** Ob a und b sich nicht erreichen dürfen (eine Seite hat die andere blockiert). */
export async function blockedBetween(a: string, b: string): Promise<boolean> {
  const r = await rest<unknown[]>(`blocks?kind=eq.block&or=(and(blocker_id.eq.${a},blocked_id.eq.${b}),and(blocker_id.eq.${b},blocked_id.eq.${a}))&select=blocker_id&limit=1`).catch(async () => {
    // Manche Ersatzserver kennen and() nicht: zwei einfache Abfragen
    const [x, y] = await Promise.all([rest<unknown[]>(`blocks?kind=eq.block&blocker_id=eq.${a}&blocked_id=eq.${b}&select=blocker_id&limit=1`), rest<unknown[]>(`blocks?kind=eq.block&blocker_id=eq.${b}&blocked_id=eq.${a}&select=blocker_id&limit=1`)]);
    return [...x, ...y];
  });
  return r.length > 0;
}

/** Profile zu Geräten (öffentliche Felder). */
export async function profilesOf(ids: string[]): Promise<Map<string, Pick<Profile, "nick" | "avatar" | "role" | "verified">>> {
  const u = [...new Set(ids)].filter((x) => UUID.test(x)).slice(0, 300);
  if (!u.length) return new Map();
  const rows = await rest<(Pick<Profile, "nick" | "avatar" | "role" | "verified"> & { device_id: string })[]>(`profiles?device_id=in.(${u.join(",")})&select=device_id,nick,avatar,role,verified&limit=300`).catch(() => []);
  return new Map(rows.map((r) => [r.device_id, { nick: r.nick, avatar: r.avatar, role: r.role, verified: r.verified }]));
}
export const author = (m: Map<string, Pick<Profile, "nick" | "avatar" | "role" | "verified">>, id: string | null) => {
  const p = id ? m.get(id) : undefined;
  return p ? { nick: p.nick, avatar: p.avatar, creator: p.role === "creator", verified: p.verified } : { nick: "Gelöschtes Profil", avatar: null, creator: false, verified: false };
};

/** Erwähnungen @name im Text (höchstens 5, ohne Doppelte). */
export const mentionsIn = (text: string): string[] => [...new Set([...text.matchAll(/(?:^|[^\w@])@([A-Za-z0-9ÄÖÜäöüß_.-]{2,20})/g)].map((m) => m[1].replace(/[.]+$/, "")))].slice(0, 5);
export async function idsForNicks(nicks: string[]): Promise<string[]> {
  if (!nicks.length) return [];
  const rows = await rest<{ device_id: string; nick: string }[]>(`profiles?nick=in.(${nicks.map((n) => `"${n.replaceAll('"', "")}"`).join(",")})&select=device_id,nick&limit=10`).catch(() => []);
  return rows.map((r) => r.device_id);
}

export type NotifKind = "reply" | "reaction" | "mention" | "follow" | "friend_request" | "friend_accept" | "group_invite" | "group_request" | "group_post" | "duel_result" | "tip_result" | "creator_post" | "moderation";
/** Benachrichtigung anlegen oder eine gleiche, ungelesene bündeln (count + 1). Nie an sich selbst, nie bei Blockierung, nie gegen den Wunsch der Person. */
export async function notify(to: string, kind: NotifKind, actor: string | null, targetType: "post" | "comment" | "profile" | "group" | "poll" | "fixture" | "application", targetId: string, groupKey?: string): Promise<boolean> {
  if (!UUID.test(to) || (actor && actor === to)) return false;
  try {
    if (actor && (await blockedBetween(to, actor))) return false;
    const pref = (await rest<{ notify: Record<string, boolean> }[]>(`profiles?device_id=eq.${to}&select=notify&limit=1`))[0]?.notify ?? {};
    if (pref[kind] === false) return false;
    const key = (groupKey ?? `${kind}:${targetType}:${targetId}`).slice(0, 200), now = new Date().toISOString();
    try {
      await rest("notifications", { method: "POST", prefer: "return=minimal", body: JSON.stringify({ device_id: to, kind, actor_id: actor, target_type: targetType, target_id: targetId, group_key: key }) });
    } catch {
      // Schon eine ungelesene mit gleichem Schlüssel: hochzählen statt doppelt melden
      const ex = (await rest<{ id: number; count: number }[]>(`notifications?device_id=eq.${to}&group_key=eq.${encodeURIComponent(key)}&read_at=is.null&select=id,count&limit=1`))[0];
      if (!ex) return false;
      await rest(`notifications?id=eq.${ex.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ count: ex.count + 1, actor_id: actor, updated_at: now }) });
    }
    return true;
  } catch { return false; } // Eine fehlgeschlagene Benachrichtigung macht die eigentliche Aktion nicht ungeschehen
}

/** Protokoll administrativer Entscheidungen. */
export const logMod = (actor: string, action: string, targetType: string, targetId: string, reason?: string | null) =>
  rest("moderation_logs", { method: "POST", prefer: "return=minimal", body: JSON.stringify({ actor_id: actor, action, target_type: targetType, target_id: targetId, reason: reason?.slice(0, 300) ?? null }) }).catch(() => {});

/** Freundschaft: Paar immer sortiert (kleinere ID zuerst), wie in der Datenbank verlangt. */
export const pair = (a: string, b: string) => (a < b ? { low_id: a, high_id: b } : { low_id: b, high_id: a });
