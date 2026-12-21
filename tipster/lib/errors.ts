/** Fehler gehen nie roh an den Aufrufer: Ein Fehlertext kann Adressen, Tabellennamen oder Teile von Schlüsseln enthalten.
 *  Der Aufrufer bekommt eine feste Meldung, die Einzelheiten stehen gekürzt im Server-Log (Vercel), ohne Kopfzeilen oder Anfragedaten. */
export function logError(where: string, e: unknown): void {
  const msg = e instanceof Error ? e.message : String(e);
  console.error(`[${where}]`, redact(msg).slice(0, 300));
}
/** Schwärzt Schlüssel, Token und Kopfzeilenwerte in einem Text (für Server-Logs). */
export function redact(s: string): string {
  return s.replace(/Bearer\s+\S+/gi, "Bearer …").replace(/eyJ[\w-]+(?:\.[\w-]+){0,2}/g, "…").replace(/(key|token|secret|apikey|authorization)\s*[=:]\s*[^\s&,;]*/gi, "$1=…");
}
