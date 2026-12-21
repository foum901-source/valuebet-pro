// Betreiber-Dashboard: nur echte, gezählte Werte. Was nicht erfasst wird, kommt als null mit Erklärung (nie geschätzt).
import { rest } from "@/lib/db";
import { me, json, fail, canAdmin } from "@/lib/social/core";
export const dynamic = "force-dynamic";
const count = async (q: string) => (await rest<unknown[]>(`${q}&limit=100000`)).length;
export async function GET() {
  const m = await me().catch(() => undefined);
  if (m === undefined) return json({ aktiv: false });
  if (!m) return fail("Kein Zugang.", 401);
  if (!canAdmin(m.role)) return fail("Nur für Admins.", 403);
  try {
    const now = Date.now(), d1 = new Date(now - 864e5).toISOString().slice(0, 10), d7 = new Date(now - 7 * 864e5).toISOString(), d30 = new Date(now - 30 * 864e5).toISOString();
    const iso = (s: string) => s.slice(0, 10);
    const [devices, profiles, active1, active7, active30, groups7, groupsAll, posts7, postsAll, comments7, commentsAll, creators, apps, ledger, ent, reports, ai] = await Promise.all([
      count("devices?status=eq.freigegeben&select=id"), count("profiles?select=device_id"),
      count(`activity_days?day=gte.${d1}&select=device_id`), rest<{ device_id: string }[]>(`activity_days?day=gte.${iso(d7)}&select=device_id&limit=100000`), rest<{ device_id: string; day: string }[]>(`activity_days?day=gte.${iso(d30)}&select=device_id,day&limit=100000`),
      count(`groups?created_at=gte.${d7}&deleted_at=is.null&select=id`), rest<{ id: string }[]>(`groups?deleted_at=is.null&select=id&limit=10000`),
      count(`posts?created_at=gte.${d7}&deleted_at=is.null&select=id`), count("posts?deleted_at=is.null&select=id"),
      count(`comments?created_at=gte.${d7}&deleted_at=is.null&select=id`), count("comments?deleted_at=is.null&select=id"),
      rest<{ verified: boolean; created_at: string }[]>(`profiles?role=eq.creator&select=verified,created_at&limit=10000`), count("creator_applications?status=eq.pending&select=id"),
      rest<{ delta: number; reason: string }[]>(`credit_ledger?created_at=gte.${d30}&select=delta,reason&limit=100000`),
      rest<{ source: string; ends_at: string }[]>(`entitlements?kind=eq.premium&ends_at=gt.${new Date(now).toISOString()}&select=source,ends_at&limit=10000`),
      count("reports?status=eq.open&select=id"),
      rest<{ cost_micro_eur: number; input_tokens: number; output_tokens: number }[]>(`ai_usage?day=gte.${iso(d30)}&select=cost_micro_eur,input_tokens,output_tokens&limit=100000`),
    ]);
    // Aktive Communitys: Gruppen mit mindestens einem Beitrag in 7 Tagen
    const gp = await rest<{ group_id: string }[]>(`posts?group_id=not.is.null&created_at=gte.${d7}&deleted_at=is.null&select=group_id&limit=100000`).catch(() => []);
    // Nutzerbindung: Anteil der in den letzten 30 Tagen Aktiven, die an mindestens zwei verschiedenen Tagen da waren
    const days = new Map<string, Set<string>>(); for (const a of active30) days.set(a.device_id, (days.get(a.device_id) ?? new Set()).add(String(a.day)));
    const returning = [...days.values()].filter((s) => s.size >= 2).length;
    return json({ aktiv: true, stand: new Date(now).toISOString(), werte: {
      freigegebeneGeraete: devices, profile: profiles, aktivHeute: active1, aktiv7: new Set(active7.map((a) => a.device_id)).size, aktiv30: days.size,
      bindung30: days.size ? Math.round((returning / days.size) * 1000) / 10 : null,
      neueGruppen7: groups7, gruppen: groupsAll.length, aktiveCommunitys7: new Set(gp.map((g) => g.group_id)).size,
      beitraege7: posts7, beitraege: postsAll, kommentare7: comments7, kommentare: commentsAll,
      creator: creators.length, creatorVerifiziert: creators.filter((c) => c.verified).length, neueCreator30: creators.filter((c) => c.created_at >= d30).length, offeneBewerbungen: apps,
      creditsVergeben30: ledger.filter((l) => l.delta > 0).reduce((a, l) => a + Number(l.delta), 0), creditsEingeloest30: -ledger.filter((l) => l.delta < 0).reduce((a, l) => a + Number(l.delta), 0),
      premiumAktiv: ent.length, premiumTestzugaenge: ent.filter((e) => e.source === "trial").length, premiumBezahlt: ent.filter((e) => e.source === "paid").length,
      kiKosten30Eur: Math.round(ai.reduce((a, x) => a + Number(x.cost_micro_eur), 0) / 10000) / 100, kiTokens30: ai.reduce((a, x) => a + Number(x.input_tokens) + Number(x.output_tokens), 0),
      datenanbieterKostenEur: 0, offeneMeldungen: reports,
    }, hinweise: {
      datenanbieterKostenEur: "Alle angebundenen Quellen sind kostenlos (ESPN, OpenLigaDB, Sportschau-RSS; OddsPapi im Gratis-Kontingent).",
      kiKosten30Eur: "Erfasst ab V7 für jede Anfrage an ein Sprachmodell. Frühere Anfragen sind nicht enthalten.",
      technischeFehler: "Nicht in der App gezählt: Laufzeitfehler stehen in den Vercel-Logs des Projekts valuebet-pro-u1wo.",
      aktiv: "Aktiv heißt: Das Gerät hat an dem Tag eine Seite mit Anmeldung geöffnet. Zählung ab V7.",
    } });
  } catch { return json({ aktiv: false }); }
}
