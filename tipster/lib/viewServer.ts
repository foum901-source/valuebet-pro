import { cookies } from "next/headers";
import { COOKIE, deviceByToken, active } from "./auth";
import { VIEW_COOKIE, effectiveView, type View } from "./viewplan";
/** Ansicht des Hosts (null = kein Host, kein Eingriff). Das Gerät wird nur geprüft, wenn der Cookie "free" sagt. */
export async function hostView(): Promise<View | null> {
  const jar = await cookies();
  if (jar.get(VIEW_COOKIE)?.value !== "free") return null;
  try { const d = await deviceByToken(jar.get(COOKIE)?.value); return effectiveView(!!d && active(d) && d.is_admin, "free"); } catch { return null; }
}
/** true, wenn ein Host die App gerade als Free ansieht. */
export const viewAsFree = async () => (await hostView()) === "free";
