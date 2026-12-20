import { cookies } from "next/headers";
import { COOKIE, deviceByToken, active } from "./auth";
import { previewOn } from "./publicPreview";
/** Gast = öffentliche Vorschau ist an und das Gerät ist nicht freigegeben. Gäste sehen keine Bausteine, die gesperrte Schnittstellen aufrufen. */
export async function isGuest(): Promise<boolean> {
  // cookies() immer zuerst lesen: so bleiben Seiten dynamisch und eine Gast-Ansicht landet nie im statischen Cache anderer Besucher.
  const token = (await cookies()).get(COOKIE)?.value ?? "";
  if (!previewOn(process.env.PUBLIC_PREVIEW)) return false;
  try { return !active(await deviceByToken(token)); } catch { return true; }
}
