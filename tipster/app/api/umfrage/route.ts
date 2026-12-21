// Abstimmen in Nutzer-Umfragen und Fan-Duellen. Nach Schluss (closes_at) oder für ausgewertete Duelle ist keine Stimme mehr möglich,
// und abgegebene Stimmen ändern sich nie nachträglich. Zugriff nach den Regeln des Beitrags (Gruppe, privates Profil).
import { rest } from "@/lib/db";
import { needProfile, json, fail, UUID } from "@/lib/social/core";
import { canSeePost } from "@/lib/social/posts";
export const dynamic = "force-dynamic";
type Poll = { id: string; options: string[]; is_open: boolean; closes_at: string | null; created_by: string | null; claim: string | null; result: string | null };
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const r = await needProfile(); if (r instanceof Response) return r;
  if (typeof b.poll !== "string" || !UUID.test(b.poll) || !Number.isInteger(b.option)) return fail("Ungültige Stimme.", 400);
  try {
    const p = (await rest<Poll[]>(`polls?id=eq.${b.poll}&select=id,options,is_open,closes_at,created_by,claim,result&limit=1`))[0];
    if (!p || !p.created_by) return fail("Diese Umfrage gibt es nicht.", 404);
    const post = (await rest<{ author_id: string | null; group_id: string | null; hidden: boolean; deleted_at: string | null }[]>(`posts?poll_id=eq.${p.id}&select=author_id,group_id,hidden,deleted_at&limit=1`))[0];
    if (!post || post.hidden || post.deleted_at || !(await canSeePost(post, r.d.id))) return fail("Diese Umfrage gibt es nicht.", 404);
    if (!p.is_open || p.result || (p.closes_at && Date.parse(p.closes_at) <= Date.now())) return fail("Diese Abstimmung ist geschlossen.", 409);
    if (b.option < 0 || b.option >= p.options.length) return fail("Ungültige Stimme.", 400);
    // Eine Stimme je Person; bei Fan-Duellen ist die Stimme mit Zeitstempel festgeschrieben (kein Ändern).
    const ex = (await rest<{ option_idx: number }[]>(`poll_votes?poll_id=eq.${p.id}&device_id=eq.${r.d.id}&select=option_idx&limit=1`))[0];
    if (ex && p.claim) return fail("Deine Einschätzung zu diesem Duell steht schon fest.", 409);
    if (ex) await rest(`poll_votes?poll_id=eq.${p.id}&device_id=eq.${r.d.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ option_idx: b.option, created_at: new Date().toISOString() }) });
    else await rest("poll_votes", { method: "POST", prefer: "return=minimal", body: JSON.stringify({ poll_id: p.id, device_id: r.d.id, option_idx: b.option }) });
    return json({ ok: true });
  } catch { return fail("Abstimmen ist gerade nicht möglich.", 503); }
}
