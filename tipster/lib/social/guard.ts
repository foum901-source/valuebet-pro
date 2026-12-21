// Schutz vor Missbrauch für alle Texte der Community: Stummschaltung, Beleidigungen und Links, Tempo, Doppelposts.
import { rest } from "@/lib/db";
import { mutedUntil, addStrike, hoursText } from "@/lib/community";
import { hasInsult, hasLink } from "@/lib/moderation";
import { fail } from "@/lib/social/core";

/** Text bereinigen: Steuerzeichen raus, Ränder weg, Länge begrenzen. */
export const cleanText = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max) : "");

/** Einfache Spam-Erkennung: viele gleiche Zeichen, nur Großbuchstaben bei langem Text, sehr viele Erwähnungen. */
export function looksLikeSpam(text: string): boolean {
  if (/(.)\1{14,}/.test(text)) return true;
  const letters = text.replace(/[^A-Za-zÄÖÜäöüß]/g, "");
  if (letters.length > 40 && letters === letters.toUpperCase()) return true;
  return (text.match(/@/g) ?? []).length > 8;
}

type Limit = { table: "comments" | "posts"; col: string; perMinute: number; perDay: number };
/** Prüft vor dem Schreiben. Liefert eine Antwort (Fehler) oder null (alles gut). Bei Datenbankfehler wird geworfen: Aufrufer antworten mit 503. */
export async function guardWrite(id: string, text: string, lim: Limit): Promise<Response | null> {
  const until = await mutedUntil(id);
  if (until) return fail(`Du bist stummgeschaltet (noch ${hoursText(until)}).`, 403);
  if (hasInsult(text) || hasLink(text)) { const s = await addStrike(id); return fail(`Abgelehnt: Beleidigungen und Links sind nicht erlaubt. Verwarnung ${Math.min(s.strikes, 3)} von 3, Pause ${hoursText(s.until)}.`, 422); }
  if (looksLikeSpam(text)) return fail("Das sieht nach Spam aus. Bitte normal schreiben.", 422);
  const day = new Date(Date.now() - 864e5).toISOString(), minute = new Date(Date.now() - 60e3).toISOString();
  const recent = await rest<{ created_at: string; body: string }[]>(`${lim.table}?${lim.col}=eq.${id}&created_at=gte.${day}&select=created_at,body&order=created_at.desc&limit=${lim.perDay + 1}`);
  if (recent.filter((r) => r.created_at >= minute).length >= lim.perMinute) return fail("Kurz warten, dann kannst du wieder schreiben.", 429);
  if (recent.length >= lim.perDay) return fail("Tageslimit erreicht. Morgen geht es weiter.", 429);
  if (recent.some((r) => r.body.trim().toLowerCase() === text.trim().toLowerCase())) return fail("Das hast du heute schon genau so geschrieben.", 409);
  return null;
}
export const COMMENT_LIMIT: Limit = { table: "comments", col: "device_id", perMinute: 4, perDay: 200 };
export const POST_LIMIT: Limit = { table: "posts", col: "author_id", perMinute: 2, perDay: 40 };
