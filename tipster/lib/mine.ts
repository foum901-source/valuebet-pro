import { cookies } from "next/headers";
import { SPORTS_COOKIE, parseMine, type MineState } from "./prefs";
/** Persönliche Sportauswahl dieses Geräts aus dem Cookie. Der Zugriff auf cookies() macht die Seite dynamisch: Sie landet nie im Zwischenspeicher anderer Besucher. */
export async function readMine(): Promise<MineState> {
  return parseMine((await cookies()).get(SPORTS_COOKIE)?.value);
}
