// Ruhiger Platzhalter in der Farbe der Seite: Beim Wechsel zwischen Bereichen blitzt nichts weiß auf.
export default function Loading() {
  return <div role="status" aria-live="polite" aria-label="Lädt"><div className="v-top"><h1 style={{ opacity: 0.25 }}>Lädt</h1></div><div className="v-blk" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="v-skel" />)}</div></div>;
}
