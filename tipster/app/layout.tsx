import { isGuest } from "@/lib/guest";
import AppControls from "@/components/AppControls";
import "./globals.css";
import "./v5.css";
import Shell from "@/components/Shell";
import { BRAND } from "@/lib/brand";
import { SlipBar } from "@/components/Schein";
import { TzSync } from "@/components/LocalTime";
import PullToRefresh from "@/components/Pull";
import { Toaster, ViewerProvider } from "@/components/Viewer";
export const metadata = { title: BRAND.name, description: BRAND.tagline, appleWebApp: { capable: true, title: BRAND.short, statusBarStyle: "default" as const } };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const, themeColor: "#FBF6EB" };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const guest = await isGuest();
  // Kein schwebender Chat-Knopf und keine vorgeschaltete Einführung mehr: Die erste Ansicht ist direkt der Sporttag.
  return (<html lang="de" data-theme="light" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: 'try{if(localStorage.getItem("tp_theme")==="dark"){document.documentElement.dataset.theme="dark";var m=document.querySelector(\'meta[name="theme-color"]\');if(m)m.setAttribute("content","#171020")}if(localStorage.getItem("tp_spoiler")==="1")document.documentElement.dataset.spoiler="1"}catch(e){}' }} /></head>
    <body><ViewerProvider guest={guest}><div className="wrap">{children}</div><TzSync /><AppControls><PullToRefresh /><SlipBar /><Shell guest={guest} /></AppControls><Toaster /></ViewerProvider></body></html>);
}
