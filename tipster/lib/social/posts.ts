// Sichtbarkeit von Beiträgen und Gruppen: eine Stelle für alle Regeln (Server).
import { rest } from "@/lib/db";

export type GroupRow = { id: string; name: string; slug: string; description: string | null; rules: string | null; sport: string | null; visibility: "public" | "private" | "closed"; owner_id: string; avatar: string | null; cover: string | null; created_at: string; deleted_at: string | null };
export type Member = { group_id: string; device_id: string; role: "owner" | "admin" | "mod" | "member"; status: "active" | "requested" | "invited" };
export const GROUP_COLS = "id,name,slug,description,rules,sport,visibility,owner_id,avatar,cover,created_at,deleted_at";

export async function membership(group: string, device: string): Promise<Member | null> {
  return (await rest<Member[]>(`group_members?group_id=eq.${group}&device_id=eq.${device}&select=group_id,device_id,role,status&limit=1`))[0] ?? null;
}
/** Inhalte einer Gruppe sehen: öffentlich für alle Freigegebenen; privat und geschlossen nur für aktive Mitglieder. */
export async function canSeeGroup(g: Pick<GroupRow, "id" | "visibility" | "deleted_at">, device: string): Promise<boolean> {
  if (g.deleted_at) return false;
  if (g.visibility === "public") return true;
  return (await membership(g.id, device))?.status === "active";
}
/** Verwalten (Mitglieder, Anfragen, Einladungen, Regeln, Anpinnen): Gründer und Gruppen-Admins; Moderatoren dürfen Beiträge ausblenden. */
export const canManage = (m: Member | null) => !!m && m.status === "active" && (m.role === "owner" || m.role === "admin");
export const canModGroup = (m: Member | null) => !!m && m.status === "active" && (m.role === "owner" || m.role === "admin" || m.role === "mod");

/** Beitrag sehen: Gruppenbeiträge nach Gruppenregel; Beiträge privater Profile nur für Freundinnen und Freunde (und sie selbst). */
export async function canSeePost(p: { author_id: string | null; group_id: string | null }, viewer: string): Promise<boolean> {
  if (p.group_id) {
    const g = (await rest<GroupRow[]>(`groups?id=eq.${p.group_id}&select=id,visibility,deleted_at&limit=1`))[0];
    return !!g && (await canSeeGroup(g, viewer));
  }
  if (!p.author_id || p.author_id === viewer) return true;
  const prof = (await rest<{ is_private: boolean }[]>(`profiles?device_id=eq.${p.author_id}&select=is_private&limit=1`))[0];
  if (!prof?.is_private) return true;
  return areFriends(p.author_id, viewer);
}
export async function areFriends(a: string, b: string): Promise<boolean> {
  const [low, high] = a < b ? [a, b] : [b, a];
  return (await rest<unknown[]>(`friendships?low_id=eq.${low}&high_id=eq.${high}&status=eq.accepted&select=low_id&limit=1`)).length > 0;
}
/** Gruppen, in denen jemand aktives Mitglied ist. */
export async function myGroupIds(device: string): Promise<string[]> {
  return (await rest<{ group_id: string }[]>(`group_members?device_id=eq.${device}&status=eq.active&select=group_id&limit=500`)).map((r) => r.group_id);
}
