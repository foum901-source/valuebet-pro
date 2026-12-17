export type Row = Record<string, unknown>

/**
 * Schmale Datenbank-Schnittstelle, die sowohl von `pg` (Produktion) als auch von
 * der eingebetteten PGlite-Datenbank (Tests, lokale Entwicklung) erfüllt wird.
 *
 * Regeln für alle Abfragen:
 *  - Platzhalter `$1, $2, …`; niemals Werte in den SQL-Text einsetzen.
 *  - JSON-Werte immer als `JSON.stringify(wert)` übergeben und im SQL nach `::jsonb` casten.
 *  - Geldbeträge sind ganzzahlige Cent (bigint → number), Zeitstempel kommen als ISO-String zurück.
 */
export interface Db {
  readonly kind: 'postgres' | 'pglite'
  query<T = Row>(text: string, params?: unknown[]): Promise<T[]>
  one<T = Row>(text: string, params?: unknown[]): Promise<T | null>
  /** Führt `fn` in einer Transaktion aus; bei einem Fehler wird zurückgerollt. */
  tx<T>(fn: (tx: Db) => Promise<T>): Promise<T>
}

export class DbNotConfiguredError extends Error {
  constructor() {
    super('Keine Datenbank konfiguriert (DATABASE_URL fehlt).')
    this.name = 'DbNotConfiguredError'
  }
}
