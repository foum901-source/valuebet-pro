/** Kleiner Zwischenspeicher im Serverprozess für teure, für alle gleiche Abfragen (zum Beispiel alle ausgewerteten Vorhersagen).
 *  Gleiche Anfragen, die gleichzeitig laufen, teilen sich einen Abruf. Fehler werden nicht gespeichert. Reine Lesedaten, nichts Persönliches. */
const store = new Map<string, { at: number; p: Promise<unknown> }>();
export function memo<T>(key: string, ttlMs: number, load: () => Promise<T>, nowMs = Date.now()): Promise<T> {
  const hit = store.get(key);
  if (hit && nowMs - hit.at < ttlMs) return hit.p as Promise<T>;
  const p = load();
  store.set(key, { at: nowMs, p });
  p.catch(() => { if (store.get(key)?.p === p) store.delete(key); });
  return p;
}
export const memoClear = () => store.clear();
