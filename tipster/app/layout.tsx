import "./globals.css";
import Nav from "@/components/Nav";
export const metadata = { title: "ValueBet Pro", description: "Sportanalyse mit nachprüfbarer Bilanz", appleWebApp: { capable: true, title: "ValueBet", statusBarStyle: "black-translucent" as const } };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const, themeColor: "#090d12" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="de"><body><div className="wrap">{children}</div><Nav /></body></html>);
}
