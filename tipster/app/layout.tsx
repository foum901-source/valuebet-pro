import { isGuest } from "@/lib/guest";
import { readMine } from "@/lib/mine";
import ExtGate from "@/components/Ext";
import SportSetup from "@/components/SportPicker";
import AppControls from "@/components/AppControls";
import "./globals.css";
import "./v5.css";
import Shell from "@/components/Shell";
import { BRAND } from "@/lib/brand";
import { SlipBar } from "@/components/Schein";
import { TzSync } from "@/components/LocalTime";
import PullToRefresh from "@/components/Pull";
import { Toaster, ViewerProvider } from "@/components/Viewer";
import { Nudge } from "@/components/Pending";
export const metadata = { title: BRAND.name, description: BRAND.tagline, appleWebApp: { capable: true, title: BRAND.short, statusBarStyle: "default" as const } };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const, themeColor: "#FBF6EB" };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const guest = await isGuest(), my = await readMine();
  // Kein schwebender Chat-Knopf: Die erste Ansicht ist direkt der Sporttag. Beim allerersten Öffnen fragt die App einmal nach den Sportarten (überspringbar).
  // Bewusst kein Ladezustand um die Seite herum (keine app/loading.tsx, keine Lade-Grenze um children): Beim Wechsel bleibt die alte Ansicht stehen, bis die neue fertig ist.
  // Mit einem Ladezustand an dieser Stelle blieben Wechsel innerhalb einer Seite immer wieder ohne Wirkung (Grund und Wächter: tests/v6-navigation.test.ts).
  // Nudge ist das Sicherheitsnetz dazu: ein Anstoß pro Sekunde, damit ein hängender Wechsel oder Abschnitt nicht bis zum nächsten Zufall wartet.
  return (<html lang="de" data-theme="light" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: 'try{if(localStorage.getItem("tp_theme")==="dark"){document.documentElement.dataset.theme="dark";var m=document.querySelector(\'meta[name="theme-color"]\');if(m)m.setAttribute("content","#171020")}if(localStorage.getItem("tp_spoiler")==="1")document.documentElement.dataset.spoiler="1"}catch(e){}' }} /></head>
    <body><ViewerProvider guest={guest} mine={my.mine} chosen={my.chosen}><div className="wrap">{children}</div><TzSync /><Nudge /><AppControls><PullToRefresh /><SlipBar /><Shell guest={guest} /><SportSetup /><ExtGate /></AppControls><Toaster /></ViewerProvider></body></html>);
}
