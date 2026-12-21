import type { SportKey } from "@/lib/sport";
// Eigene gezeichnete Icons in einem Stil: 24er Raster, Linie mit runden Enden. Die sieben Sportarten sind auch ohne Farbe unterscheidbar.
const P = {
  alle: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>',
  fussball: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8.2l3.6 2.6-1.4 4.2H9.8l-1.4-4.2z"/><path d="M12 8.2V3.5M15.6 10.8l4.3-1.5M14.2 15l2.7 3.5M9.8 15l-2.7 3.5M8.4 10.8L4.1 9.3"/>',
  eishockey: '<path d="M17.5 3.5l-6.9 11.7c-.6 1.1-1.7 1.7-2.9 1.7H4"/><ellipse cx="16.3" cy="17.6" rx="4" ry="1.7"/><path d="M12.3 17.6v1.7c0 .9 1.8 1.7 4 1.7s4-.8 4-1.7v-1.7"/>',
  basketball: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5v17M5.8 6.2c3 2.9 3 8.7 0 11.6M18.2 6.2c-3 2.9-3 8.7 0 11.6"/>',
  mma: '<path d="M7 12.5V8.2a1.6 1.6 0 0 1 3.2 0V6.6a1.6 1.6 0 0 1 3.2 0V7a1.6 1.6 0 0 1 3.2 0v1.2a1.6 1.6 0 0 1 3.2 0v5.3c0 3.3-2.5 5.7-5.9 5.7H12c-2.9 0-5-2-5-4.9z"/><path d="M10.2 8.2v3M13.4 7v4.2M16.6 8.2v3M7 13.6c1.8-.9 3.6-.4 4.6 1.2"/>',
  boxen: '<path d="M8 15v-2.4c-1.6-.4-2.7-1.6-2.7-3.2 0-1.7 1.3-3 3-3 .6 0 1.2.2 1.7.5C10.7 5 12.4 3.8 14.4 3.8c2.9 0 5.1 2.4 5.1 5.5 0 2.6-1.2 4.6-3 5.7z"/><path d="M8 15v4.2c0 .8.6 1.3 1.4 1.3h5.7c.8 0 1.4-.5 1.4-1.3V15M10 6.9v4.3"/>',
  tennis: '<circle cx="12" cy="12" r="8.5"/><path d="M5.6 6.4c2.9 1.3 4.6 3.3 4.6 5.6s-1.7 4.3-4.6 5.6M18.4 6.4c-2.9 1.3-4.6 3.3-4.6 5.6s1.7 4.3 4.6 5.6"/>',
  esport: '<path d="M8 7.5h8c2.3 0 4.2 1.6 4.6 3.9l.8 4.4a2.4 2.4 0 0 1-4.2 2L15.6 16H8.4l-1.6 1.8a2.4 2.4 0 0 1-4.2-2l.8-4.4C3.8 9.1 5.7 7.5 8 7.5z"/><path d="M8.3 10.3v3M6.8 11.8h3M15 10.9h.01M17.2 12.9h.01"/>',
  live: '<circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/><path d="M7.2 7.2a6.8 6.8 0 0 0 0 9.6M16.8 7.2a6.8 6.8 0 0 1 0 9.6M4.4 4.9a10 10 0 0 0 0 14.2M19.6 4.9a10 10 0 0 1 0 14.2"/>',
  heute: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v3.5M15.5 3.5v3.5"/><path d="M9.2 15l2 2 3.8-4"/>',
  ligen: '<path d="M8 20.5h8M12 16.5v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4.2v1A3 3 0 0 0 7 10M17 6h2.8v1A3 3 0 0 1 17 10"/>',
  news: '<path d="M5 4.5h11a2 2 0 0 1 2 2V19.5H7a2 2 0 0 1-2-2zM18 9h1.5a1.5 1.5 0 0 1 1.5 1.5v7a2 2 0 0 1-2 2H18M8.5 8.5h6M8.5 12h6M8.5 15.5h3.5"/>',
  tipps: '<path d="M7 3.8h10a1.7 1.7 0 0 1 1.7 1.7v15l-6.7-3.6-6.7 3.6v-15A1.7 1.7 0 0 1 7 3.8z"/><path d="M9.3 10.2l1.9 1.9 3.6-3.8"/>',
  analysen: '<path d="M4 20h16M7 20v-6.5M12 20V5M17 20v-9.5"/>',
  community: '<circle cx="9" cy="9" r="3.2"/><path d="M3 19.5a6 6 0 0 1 12 0M16 6.2a3 3 0 0 1 0 5.6M17.5 14.2c2 .7 3.5 2.6 3.5 5.3"/>',
  profil: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  stern: '<path class="f" d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  glocke: '<path class="f" d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 1.7H4.4z"/><path d="M10 20.3a2.1 2.1 0 0 0 4 0"/>',
  suche: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h11"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  uhr: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  mond: '<path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z"/>',
  sonne: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>',
  vier: '<rect x="3.5" y="4.5" width="7.5" height="6.5" rx="1.5"/><rect x="13" y="4.5" width="7.5" height="6.5" rx="1.5"/><rect x="3.5" y="13" width="7.5" height="6.5" rx="1.5"/><path d="M16.75 13.5v5.5M14 16.25h5.5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.8h.01"/>',
  krone: '<path d="M4 8.5l4 3.5 4-6 4 6 4-3.5-1.6 10H5.6z"/>',
  schloss: '<rect x="5.5" y="11" width="13" height="9" rx="2"/><path d="M8.5 11V8.3a3.5 3.5 0 0 1 7 0V11"/>',
  zahnrad: '<path d="M4 7h9M17.5 7H20M4 12h3M11.5 12H20M4 17h10M18.5 17H20"/><circle cx="15.2" cy="7" r="2.2"/><circle cx="9.2" cy="12" r="2.2"/><circle cx="16.2" cy="17" r="2.2"/>',
  refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4.2h-4.2"/>',
  creator: '<path d="M4 19.5l1.2-4.4L15.5 4.8a2.1 2.1 0 0 1 3 3L8.2 18.1z"/><path d="M13.5 6.8l3 3"/>',
  kommentar: '<path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 19 17H10l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5z"/>',
  redaktion: '<path d="M6 4.5h9l3 3v12H6z"/><path d="M9 11h6M9 14.5h6M9 7.5h3"/>',
  extern: '<path d="M13.5 4.5h6v6M19.5 4.5L11 13"/><path d="M17.5 13.5V18a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18V8A1.5 1.5 0 0 1 6 6.5h4.5"/>',
} as const;
export type IconName = keyof typeof P;
export const isIcon = (n: string): n is IconName => n in P;
export const sportIcon = (k: SportKey | "alle"): IconName => k;
/** fill=true füllt Stern und Glocke (aktiver Zustand). Die Größe kommt aus dem CSS der Umgebung, size setzt sie fest. */
export function SIcon({ n, size, fill }: { n: IconName; size?: number; fill?: boolean }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={fill ? "si on" : "si"} dangerouslySetInnerHTML={{ __html: P[n] }} />;
}
/** Bildmarke: zwei schräge Balken (Tempo, Spielstand) auf Aubergine. Der sichtbare Name steht zentral in lib/brand.ts. */
export const Mark = ({ className = "v-mark" }: { className?: string }) => (
  <svg viewBox="0 0 34 34" className={className} aria-hidden="true"><rect width="34" height="34" rx="9" fill="#20152F" /><path d="M9 26l6-18h5l-6 18z" fill="#FF4E91" /><path d="M18 26l6-18h4l-6 18z" fill="#FBF6EB" /></svg>
);
