import { isGuest } from "@/lib/guest";
import AppControls from "@/components/AppControls";
import Tour from "@/components/Tour";
import "./globals.css";
import Nav from "@/components/Nav";
import { BRAND } from "@/lib/brand";
import { navTree } from "@/lib/navtree";
import ChatDock from "@/components/ChatDock";
import { SlipBar } from "@/components/Schein";
import { TzSync } from "@/components/LocalTime";
import PullToRefresh from "@/components/Pull";
export const metadata = { title: BRAND.name, description: BRAND.tagline, appleWebApp: { capable: true, title: BRAND.short, statusBarStyle: "default" as const } };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const, themeColor: "#ffffff" };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const guest = await isGuest();
  return (<html lang="de" data-theme="light" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: 'try{var t=localStorage.getItem("tp_theme");if(t==="dark"){document.documentElement.dataset.theme="dark"}var a=localStorage.getItem("tp_accent");if(a&&/^(stadion|ozean|rubin|karbon)$/.test(a)){document.documentElement.dataset.accent=a}}catch(e){}' }} /></head><body><div className="wrap">{children}</div><TzSync /><AppControls><PullToRefresh /><Tour />{!guest && <ChatDock />}<SlipBar /><Nav tree={navTree()} /></AppControls></body></html>);
}
