export type Check = { name: string; ok: boolean; ms?: number; note?: string };
/** Gesamtstatus: "ok" wenn alles läuft, "eingeschraenkt" wenn nur Zusatzdienste fehlen, "gestoert" wenn Pflichtdienste fehlen. */
export function summarize(checks: Check[], required = ["ESPN", "Datenbank"]): "ok" | "eingeschraenkt" | "gestoert" {
  if (checks.every((c) => c.ok)) return "ok";
  return checks.some((c) => !c.ok && required.includes(c.name)) ? "gestoert" : "eingeschraenkt";
}
export async function timed(name: string, fn: () => Promise<unknown>): Promise<Check> {
  const t = Date.now();
  try { await fn(); return { name, ok: true, ms: Date.now() - t }; }
  catch (e) { return { name, ok: false, ms: Date.now() - t, note: String((e as Error).message).slice(0, 80) }; }
}
