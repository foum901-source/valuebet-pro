import { rest } from "@/lib/db";
import { tg } from "@/lib/tg";
import { parseLink } from "@/lib/remind";
export type TgState = { chat_id: number | null; update_offset: number };
/** Holt neue Telegram-Nachrichten: "/link CODE" verknüpft ein Gerät, die erste andere Nachricht legt (wie bisher) den Haupt-Chat fest. */
export async function pollUpdates(st: TgState): Promise<{ ok: boolean; chat_id: number | null; update_offset: number; verknuepft: number }> {
  let { chat_id, update_offset } = st, verknuepft = 0;
  const u = await tg("getUpdates", { offset: update_offset, timeout: 0, allowed_updates: ["message"] });
  if (!u.ok) return { ok: false, chat_id, update_offset, verknuepft };
  for (const x of u.result ?? []) {
    update_offset = x.update_id + 1;
    const m = x.message; if (m?.chat?.type !== "private") continue;
    const code = parseLink(m.text);
    if (code) {
      const c = await rest<{ device_id: string; expires_at: string }[]>(`tg_link_codes?code=eq.${code}&select=device_id,expires_at&limit=1`).catch(() => []);
      if (c[0] && Date.parse(c[0].expires_at) > Date.now()) {
        await rest(`tg_links?chat_id=eq.${m.chat.id}`, { method: "DELETE", prefer: "return=minimal" });
        await rest("tg_links?on_conflict=device_id", { method: "POST", prefer: "resolution=merge-duplicates,return=minimal", body: JSON.stringify({ device_id: c[0].device_id, chat_id: m.chat.id }) });
        await rest(`tg_link_codes?code=eq.${code}`, { method: "DELETE", prefer: "return=minimal" });
        await tg("sendMessage", { chat_id: m.chat.id, text: "Verbunden. Du bekommst hier deine Erinnerungen und Endstände von ValueBet Pro." }); verknuepft++;
      } else await tg("sendMessage", { chat_id: m.chat.id, text: "Dieser Code ist ungültig oder abgelaufen. Erzeuge in der App einen neuen." });
    } else if (chat_id == null) { chat_id = m.chat.id; await tg("sendMessage", { chat_id, text: "Verbunden. Ab jetzt bekommst du hier die Alarme von ValueBet Pro." }); }
  }
  return { ok: true, chat_id, update_offset, verknuepft };
}
