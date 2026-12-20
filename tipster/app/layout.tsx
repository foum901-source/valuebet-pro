import { isGuest } from "@/lib/guest";
import AppControls from "@/components/AppControls";
import Tour from "@/components/Tour";
import "./globals.css";
import Nav from "@/components/Nav";
import ChatDock from "@/components/ChatDock";
import { SlipBar } from "@/components/Schein";
import { TzSync } from "@/components/LocalTime";
import PullToRefresh from "@/components/Pull";
export const metadata = { title: "ValueBet Pro", description: "Sportanalyse mit nachprüfbarer Bilanz", appleWebApp: { capable: true, title: "ValueBet", statusBarStyle: "black-translucent" as const } };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const, themeColor: "#090d12" };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const guest = await isGuest();
  return (<html lang="de" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: 'try{var t=localStorage.getItem("tp_theme");if(t==="light"){document.documentElement.dataset.theme="light"}var a=localStorage.getItem("tp_accent");if(a&&/^(stadion|ozean|rubin|karbon)$/.test(a)){document.documentElement.dataset.accent=a}}catch(e){}' }} /></head><body><div className="wrap">{children}</div><TzSync /><AppControls><PullToRefresh /><Tour />{!guest && <ChatDock />}<SlipBar /><Nav /></AppControls></body></html>);
}
