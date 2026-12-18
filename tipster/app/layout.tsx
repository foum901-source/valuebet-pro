import "./globals.css";
import Nav from "@/components/Nav";
export const metadata = { title: "Tipster – KI-Wett-Tipps", description: "Tägliche KI-Tipps, Wahrscheinlichkeiten und Value" };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const, themeColor: "#070b10" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="de"><body><div className="wrap">{children}</div><Nav /></body></html>);
}
