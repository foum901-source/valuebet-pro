/** Telegram-Aufruf mit Zeitlimit. Der Token kommt nur aus der Umgebung und wird nie ausgegeben. */
export const tgReady = () => !!process.env.TELEGRAM_BOT_TOKEN;
export const tgBot = () => process.env.TELEGRAM_BOT_USERNAME || "Speedy167bot";
export async function tg<T = any>(method: string, body: object): Promise<T> {
  const r = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
  return r.json() as Promise<T>;
}
