// Fan Credits: Kontostand und Verlauf aus dem Kontobuch, Shop aus lib/economy.ts, atomares Einlösen über redeem_credits.
// Frühere richtige Tipps werden einmalig ins Kontobuch übernommen (gleicher Schlüssel wie die laufende Gutschrift: nie doppelt).
import { rest } from "@/lib/db";
import { me, json, fail } from "@/lib/social/core";
import { SHOP, EARN, shopItem, award, balanceOf, premiumUntil, PRO_AI } from "@/lib/economy";
import { loadScored } from "@/lib/ranking";
export const dynamic = "force-dynamic";
async function backfill(id: string) {
  try {
    const { scored } = await loadScored();
    for (const s of scored.filter((x) => x.tip.device_id === id && x.correct).slice(-200)) await award(id, "tipp_richtig", `${id}:${s.tip.fixture_id}`, s.tip.fixture_id);
  } catch { /* ohne ausgewertete Tipps nichts nachzutragen */ }
}
export async function GET() {
  const m = await me().catch(() => undefined);
  if (m === undefined) return json({ aktiv: false });
  if (!m) return fail("Kein Zugang.", 401);
  try {
    await backfill(m.d.id);
    void award(m.d.id, "tagesbesuch", `${m.d.id}:${new Date().toISOString().slice(0, 10)}`);
    const [bal, hist, items, prem] = await Promise.all([balanceOf(m.d.id), rest<{ delta: number; reason: string; ref: string | null; created_at: string }[]>(`credit_ledger?device_id=eq.${m.d.id}&select=delta,reason,ref,created_at&order=id.desc&limit=50`),
      rest<{ item_id: string; expires_at: string | null; equipped: boolean }[]>(`user_items?device_id=eq.${m.d.id}&select=item_id,expires_at,equipped&limit=100`), premiumUntil(m.d.id)]);
    const owned = items.filter((i) => !i.expires_at || Date.parse(i.expires_at) > Date.now());
    return json({ aktiv: true, balance: bal, verlauf: hist.map((h) => ({ ...h, grund: (EARN as Record<string, { label: string }>)[h.reason]?.label ?? (h.reason === "redeem" ? `Eingelöst: ${shopItem(h.ref)?.name ?? h.ref}` : h.reason) })),
      shop: SHOP.map((s) => ({ ...s, besitzt: owned.some((o) => o.item_id === s.id) })), verdienen: Object.entries(EARN).map(([k, v]) => ({ id: k, ...v })), gegenstaende: owned, premiumBis: prem, preise: { monat: PRO_AI.monthlyEur, jahr: PRO_AI.yearlyEur, zahlungAktiv: PRO_AI.PAYMENTS_ENABLED } });
  } catch { return json({ aktiv: false }); }
}
export async function POST(req: Request) {
  const m = await me().catch(() => undefined);
  if (m === undefined) return fail("Credits sind gerade nicht verfügbar.", 503);
  if (!m) return fail("Kein Zugang.", 401);
  const b = await req.json().catch(() => ({}));
  try {
    if (b.a === "equip") {
      const it = shopItem(b.item); if (!it || !["rahmen", "abzeichen", "design"].includes(it.kind)) return fail("Ungültig.", 400);
      const own = (await rest<{ item_id: string }[]>(`user_items?device_id=eq.${m.d.id}&item_id=eq.${it.id}&select=item_id&limit=1`))[0];
      if (!own) return fail("Das besitzt du noch nicht.", 404);
      // Je Art ist höchstens ein Gegenstand angelegt
      const same = SHOP.filter((s) => s.kind === it.kind).map((s) => s.id);
      await rest(`user_items?device_id=eq.${m.d.id}&item_id=in.(${same.join(",")})`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ equipped: false }) });
      if (b.on !== false) await rest(`user_items?device_id=eq.${m.d.id}&item_id=eq.${it.id}`, { method: "PATCH", prefer: "return=minimal", body: JSON.stringify({ equipped: true }) });
      return json({ ok: true });
    }
    const it = shopItem(b.item); if (!it) return fail("Diesen Artikel gibt es nicht.", 404);
    if (it.available === false) return fail("PRO AI ist noch in Vorbereitung. Dieser Artikel lässt sich noch nicht einlösen.", 409);
    // Schlüssel vom Gerät je Kaufversuch: zweimal schnell tippen bucht nur einmal
    const key = typeof b.key === "string" && /^[A-Za-z0-9_-]{8,60}$/.test(b.key) ? `redeem:${m.d.id}:${b.key}` : null;
    if (!key) return fail("Ungültiger Vorgang.", 400);
    const r = await rest<{ ok: boolean; balance: number; text?: string; repeat?: boolean }>("rpc/redeem_credits", { method: "POST", body: JSON.stringify({ p_device: m.d.id, p_item: it.id, p_cost: it.cost, p_key: key, p_premium_days: it.premiumDays ?? null, p_item_days: it.itemDays ?? null }) });
    if (!r?.ok) return json({ text: r?.text === "Schon vorhanden" ? "Das besitzt du schon." : `Nicht genug Credits (du hast ${r?.balance ?? 0}, nötig sind ${it.cost}).`, balance: r?.balance }, 409);
    return json({ ok: true, balance: r.balance, premiumBis: it.premiumDays ? await premiumUntil(m.d.id) : undefined });
  } catch { return fail("Credits sind gerade nicht verfügbar.", 503); }
}
