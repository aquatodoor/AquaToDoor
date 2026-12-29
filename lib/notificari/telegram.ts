import "server-only";
/** Mesaj către proprietar. Fără bot configurat (sau în teste) se scrie local. */
import { scrieLocal } from "./local";

export async function trimiteTelegram(text: string) {
  const { MEDIU, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;
  if (MEDIU !== "test" && TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
    const raspuns = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      // text simplu, fără `parse_mode`: ce scrie clientul nu devine formatare
      body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: text.slice(0, 4000), link_preview_options: { is_disabled: true } }),
      signal: AbortSignal.timeout(10_000),
    });
    // adresa conține cheia botului: nu ajunge în jurnal
    if (!raspuns.ok) throw new Error(`Telegram a răspuns ${raspuns.status}`);
    return;
  }
  // Telegram este opțional: în producție, fără el, rămân emailul și panoul
  if (MEDIU !== "productie") await scrieLocal("telegram", { txt: text });
}
