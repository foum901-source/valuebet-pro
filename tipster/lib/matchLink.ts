/** In der Liste gilt der lokale Tag, für die Spielquelle der UTC-Anpfiff. */
export function matchHref(m: { id: string; kickoff: string }): string {
  const ms = Date.parse(m.kickoff);
  const base = `/spiel/${encodeURIComponent(m.id)}`;
  return Number.isFinite(ms) ? `${base}?d=${new Date(ms).toISOString().slice(0, 10).replaceAll("-", "")}` : base;
}
export function matchDay(value: unknown): string | undefined {
  if (typeof value !== "string" || !/^\d{8}$/.test(value)) return;
  const iso = value.slice(0, 4) + "-" + value.slice(4, 6) + "-" + value.slice(6, 8);
  const ms = Date.parse(iso + "T00:00:00Z");
  return Number.isFinite(ms) && new Date(ms).toISOString().startsWith(iso) ? value : undefined;
}
