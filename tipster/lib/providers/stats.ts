/** Leere Felder, null und boolesche Werte sind keine gemeldete Null. */
function integer(value: unknown): number | undefined {
  const n = typeof value === "string" && /^-?\d+$/.test(value.trim()) ? Number(value) : value;
  return typeof n === "number" && Number.isSafeInteger(n) ? n : undefined;
}

export function count(value: unknown): number | undefined {
  const n = integer(value);
  return n !== undefined && n >= 0 ? n : undefined;
}

/** ESPN liefert je nach Endpunkt eine Zahl, Text oder ein Score-Objekt. */
export function espnScore(value: unknown): number | undefined {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const score = value as { value?: unknown; displayValue?: unknown };
    return count(score.value ?? score.displayValue);
  }
  return count(value);
}

/** Ohne Spieldaten und Torbilanz ist die Tabellenzeile für das Modell unbrauchbar. */
export function tableStats(row: { gp: unknown; gf: unknown; ga: unknown; pts?: unknown; w?: unknown; d?: unknown; l?: unknown }) {
  const gp = count(row.gp), gf = count(row.gf), ga = count(row.ga);
  if (!gp || gf === undefined || ga === undefined) return undefined;
  // Nach Punktabzügen kann der Punktestand negativ sein.
  return { gp, gf, ga, pts: integer(row.pts), w: count(row.w), d: count(row.d), l: count(row.l) };
}
