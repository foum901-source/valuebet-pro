/** Einfache, bewusst grobe Chat-Regeln: starke Beleidigungen und Links werden abgelehnt, Strafen steigen von 1 über 3 auf 6 Stunden. */
const INSULTS = ["hurensohn", "hure", "wichser", "wixxer", "arschloch", "arschgeige", "fotze", "schlampe", "missgeburt", "spast", "mongo", "fick dich", "ficker", "bastard", "idiot", "vollidiot", "trottel", "depp", "volltrottel", "dummkopf", "kacknoob", "bitch", "asshole", "motherfucker", "retard", "cunt", "nigger", "neger", "schwuchtel", "kanake", "bastard"];
export const normalizeText = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/[@$]/g, (c) => (c === "@" ? "a" : "s")).replace(/[^a-z\s]/g, "").replace(/\s+/g, " ").trim();
/** Findet Beleidigungen als ganze Wörter oder Wortanfänge ("arschloch", "arschlöcher"). Sehr grob: Tarnschreibweisen und Anspielungen erkennt das nicht. */
export function hasInsult(text: string): boolean {
  const n = " " + normalizeText(text) + " ";
  return INSULTS.some((w) => n.includes(" " + w + " ") || n.includes(" " + w) && w.length >= 6);
}
export const hasLink = (text: string) => /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|de|net|org|io|me|ly|co|app|xyz)\b)/i.test(text);
export const penaltyHours = (strikes: number) => (strikes <= 1 ? 1 : strikes === 2 ? 3 : 6);
export const isMuted = (until: string | null | undefined, now = Date.now()) => !!until && Date.parse(until) > now;
const RESERVED = ["admin", "host", "valuebet", "claude", "moderator", "support", "tipster"];
/** Reservierte Namen nur am Wortanfang (Admin, Admin123, Der Admin), nicht mitten im Wort (Ghost, Badminton). */
export const reserved = (t: string) => { const n = normalizeText(t); return RESERVED.some((r) => n.replace(/\s/g, "").startsWith(r) || n.split(/[\s_-]+/).some((w) => w.startsWith(r))); };
export function validNick(n: unknown): n is string {
  if (typeof n !== "string") return false;
  const t = n.trim();
  return t === n && t.length >= 2 && t.length <= 20 && /^[\p{L}\p{N}][\p{L}\p{N} _-]*$/u.test(t) && !hasInsult(t) && !hasLink(t) && !reserved(t);
}
