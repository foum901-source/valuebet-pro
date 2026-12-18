// TEMPORÄR: Prüft die Marktzuordnung gegen den OddsPapi-Katalog (Namen statt Vermutung). Wird nach der Prüfung wieder entfernt.
export const dynamic = "force-dynamic";
const B = "https://api.oddspapi.io/v4";
export async function GET(req: Request) {
  const k = process.env.ODDSPAPI_KEY?.trim(); if (!k) return Response.json({ fehler: "kein Schlüssel" });
  const id = new URL(req.url).searchParams.get("id") ?? "id1000001772221500";
  const g = async (p: string, q: Record<string, string>) => { const r = await fetch(`${B}/${p}?${new URLSearchParams({ ...q, apiKey: k })}`, { cache: "no-store" }); return { status: r.status, body: r.ok ? await r.json() : null }; };
  const o = await g("odds", { fixtureId: id, bookmakers: "stake" });
  const mk = o.body?.bookmakerOdds?.stake?.markets ?? {};
  const wanted = new Set(["101", "104", "101902", "106", "108", "1010", "1012", "1014"]);
  const mine = Object.fromEntries(Object.entries(mk).filter(([m]) => wanted.has(m)).map(([m, v]: any) => [m, { aktiv: v.marketActive, outcomes: Object.fromEntries(Object.entries(v.outcomes ?? {}).map(([oid, ov]: any) => [oid, ov.players?.["0"]?.price])) }]));
  const cat = await g("markets", {});
  const list: any[] = Array.isArray(cat.body) ? cat.body : cat.body?.data ?? [];
  const names = list.filter((m) => wanted.has(String(m.marketId ?? m.id))).map((m) => ({ id: m.marketId ?? m.id, name: m.marketName ?? m.name, typ: m.marketType, handicap: m.handicap, outcomes: (m.outcomes ?? []).map((x: any) => ({ id: x.outcomeId ?? x.id, name: x.outcomeName ?? x.name })) }));
  return Response.json({ fixture: id, oddsStatus: o.status, marktStatus: cat.status, preise: mine, katalog: names, katalogGroesse: list.length, katalogProbe: list.slice(0, 2) });
}
