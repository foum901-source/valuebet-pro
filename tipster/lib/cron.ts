/** Schützt die Cron-Endpunkte. Ist CRON_SECRET in Vercel gesetzt, schickt Vercel es automatisch als Bearer-Token mit und ohne passendes Token wird abgelehnt. Ohne gesetzte Variable bleibt das bisherige Verhalten (offen) erhalten. */
export function cronAllowed(req: Request, secret = process.env.CRON_SECRET?.trim()): boolean {
  if (!secret) return true;
  const got = req.headers.get("authorization") ?? "";
  const want = `Bearer ${secret}`;
  if (got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= got.charCodeAt(i) ^ want.charCodeAt(i);
  return diff === 0;
}
export const denied = () => Response.json({ text: "Nicht erlaubt." }, { status: 401 });
