const BOT_TOKEN = "9106709976:AAH4tY4VwwPBqbgbqGekeBPdS6FK-CVM7BA";
const OWNER_ID = 847972272;
const APP_URL = "https://" + ["veyloq", "romanovyanush", "workers", "dev"].join(".");
const TG_API = "https://" + ["api", "telegram", "org"].join(".") + "/bot" + BOT_TOKEN + "/";
const TG_FILE = "https://" + ["api", "telegram", "org"].join(".") + "/file/bot" + BOT_TOKEN + "/";

async function tgCall(method, payload) {
  const res = await fetch(TG_API + method, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  return res.json();
}

async function getUserLang(chatId) {
  try { const hit = await caches.default.match("https://veyloq.local" + chatId); if (hit) return await hit.text(); } catch (e) {}
  return "ru";
}

async function setUserLang(chatId, lang) {
  try { await caches.default.put("https://veyloq.local" + chatId, new Response(lang, { headers: { "Cache-Control": "max-age=2592000" } })); } catch (e) {}
}

function toBase64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
  return btoa(bin);
}

async function transcribeAudio(env, audioBuf, lang) {
  const bytes = new Uint8Array(audioBuf);
  try {
    const res = await env.AI.run("@cf/openai/whisper-large-v3-turbo", { audio: toBase64(bytes), language: lang });
    if (res && res.text) return res.text.trim();
  } catch (e) {}
  const fb = await env.AI.run("@cf/openai/whisper", { audio: [...bytes] });
  return (fb && fb.text ? fb.text : "").trim();
}

async function buildTTS(text, lang) {
  const clean = text.replace(/[*_#`<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 480);
  const parts = clean.match(/.{1,170}(\s|$)/g) || [clean];
  const host = ["translate", "googleapis", "com"].join(".");
  const buffers = [];
  for (const part of parts) {
    const q = encodeURIComponent(part.trim());
    if (!q) continue;
    const r = await fetch("https://" + host + "/translate_tts?ie=UTF-8&client=gtx&tl=" + lang + "&q=" + q, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (r.ok) buffers.push(new Uint8Array(await r.arrayBuffer()));
  }
  const out = new Uint8Array(buffers.reduce((s, b) => s + b.length, 0));
  let off = 0;
  for (const b of buffers) { out.set(b, off); off += b.length; }
  return out;
}

async function sendVoiceNote(chatId, text, lang) {
  const mp3 = await buildTTS(text, lang);
  if (!mp3.length) return;
  const form = new FormData();
  form.append("chat_id", String(chatId));
  form.append("voice", new Blob([mp3], { type: "audio/mpeg" }), "voice.ogg");
  await fetch(TG_API + "sendVoice", { method: "POST", body: form });
}

async function runBrain(env, query, lang) {
  const sys = lang === "ru"
    ? "Ты Veyloq — коллективный ИИ-агент и аналитик. Отвечай строго на русском языке, живо, понятно и без воды (до 450 символов). Без звёздочек."
    : "You are Veyloq — a collective AI research agent. Reply strictly in English, clearly and concisely (under 450 chars). No markdown asterisks.";
  const aiRes = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", { messages: [{ role: "system", content: sys }, { role: "user", content: query }], max_tokens: 320 });
  return (aiRes.response || (lang === "ru" ? "Готово." : "Done.")).replace(/\*\*/g, "");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/tts") {
      const mp3 = await buildTTS(url.searchParams.get("text") || "Veyloq", url.searchParams.get("lang") === "en" ? "en" : "ru");
      return new Response(mp3, { headers: { "Content-Type": "audio/mpeg", "Access-Control-Allow-Origin": "*" } });
    }
    if (url.pathname === "/api/agent" && request.method === "POST") {
      const b = await request.json();
      const lang = b.lang === "en" ? "en" : "ru";
      return new Response(JSON.stringify({ answer: await runBrain(env, b.query || "", lang), lang }), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }
    if (url.pathname === "/api/voice" && request.method === "POST") {
      const lang = url.searchParams.get("lang") === "en" ? "en" : "ru";
      return new Response(JSON.stringify({ text: await transcribeAudio(env, await request.arrayBuffer(), lang) }), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }
    if (url.pathname === "/webhook" && request.method === "POST") {
      const update = await request.json();
      if (update.pre_checkout_query) {
        await tgCall("answerPreCheckoutQuery", { pre_checkout_query_id: update.pre_checkout_query.id, ok: true });
        return new Response("OK");
      }
      if (update.callback_query) {
        const cb = update.callback_query;
        const chatId = cb.message.chat.id;
        const isOwner = cb.from && cb.from.id === OWNER_ID;
        await tgCall("answerCallbackQuery", { callback_query_id: cb.id });
        if (cb.data === "lang_ru" || cb.data === "lang_en") {
          const lang = cb.data === "lang_ru" ? "ru" : "en";
          await setUserLang(chatId, lang);
          const webUrl = APP_URL + "/?lang=" + lang + "&uid=" + chatId;
          await tgCall("setChatMenuButton", { chat_id: chatId, menu_button: { type: "web_app", text: lang === "ru" ? "🚀 Открыть Veyloq" : "🚀 Open Veyloq", web_app: { url: webUrl } } });
          await tgCall("sendMessage", {
            chat_id: chatId,
            text: lang === "ru" ? "✅ Язык: <b>Русский</b>" + (isOwner ? " • <code>ВЛАДЕЛЕЦ ∞</code>" : "") + "\n\nЗажми микрофон внизу и задай вопрос — отвечу текстом и голосовым сообщением!" : "✅ Language: <b>English</b>\n\nHold the mic below and ask anything!",
            parse_mode: "HTML",
            reply_markup: { inline_keyboard: [[{ text: lang === "ru" ? "🚀 Открыть Veyloq (RU)" : "🚀 Open Veyloq (EN)", web_app: { url: webUrl } }]] }
          });
        }
        if (cb.data === "admin_info" && isOwner) {
          await tgCall("sendMessage", { chat_id: chatId, text: "⚙️ <b>Панель Владельца Veyloq</b>\n\n• ID: <code>847972272</code>\n• Доступ: <b>Полный безлимит (0 ★)</b>\n• Голос: Whisper Large V3 + TTS", parse_mode: "HTML" });
        }
        if (cb.data === "buy_100" && !isOwner) {
          await tgCall("sendInvoice", { chat_id: chatId, title: "Veyloq PRO (30 Tasks)", description: "Unlimited Voice AI", payload: "pro_100", provider_token: "", currency: "XTR", prices: [{ label: "PRO", amount: 100 }] });
        }
        return new Response("OK");
      }
      const msg = update.message;
      if (!msg) return new Response("OK");
      const chatId = msg.chat.id;
      const isOwner = msg.from && msg.from.id === OWNER_ID;
      if (msg.text && (msg.text.startsWith("/start") || msg.text.startsWith("/admin"))) {
        await tgCall("sendMessage", {
          chat_id: chatId,
          text: (isOwner ? "👑 <b>Режим Владельца активирован (Безлимит 0 ★)</b>\n\n" : "") + "🌐 <b>Выберите язык / Choose language:</b>",
          parse_mode: "HTML",
          reply_markup: { inline_keyboard: [[{ text: "🇷🇺 Русский", callback_data: "lang_ru" }, { text: "🇬🇧 English", callback_data: "lang_en" }]] }
        });
        return new Response("OK");
      }
      const lang = await getUserLang(chatId);
      let userText = msg.text || msg.caption || "";
      if (msg.voice || msg.audio) {
        await tgCall("sendChatAction", { chat_id: chatId, action: "typing" });
        const fileInfo = await tgCall("getFile", { file_id: (msg.voice || msg.audio).file_id });
        const audioBuf = await (await fetch(TG_FILE + fileInfo.result.file_path)).arrayBuffer();
        userText = await transcribeAudio(env, audioBuf, lang);
        if (userText) {
          await tgCall("sendMessage", { chat_id: chatId, text: (lang === "ru" ? "🎙 <b>Запрос:</b>" : "🎙 <b>Request:</b>") + "\n<blockquote>" + userText + "</blockquote>", parse_mode: "HTML" });
        }
      }
      if (userText) {
        await tgCall("sendChatAction", { chat_id: chatId, action: "record_voice" });
        const answer = await runBrain(env, userText, lang);
        const secondBtn = isOwner
          ? { text: "⚙️ Админ (∞)", callback_data: "admin_info" }
          : { text: "★ PRO (100 Stars)", callback_data: "buy_100" };
        await tgCall("sendMessage", {
          chat_id: chatId,
          text: answer,
          parse_mode: "HTML",
          reply_markup: { inline_keyboard: [[{ text: lang === "ru" ? "🌐 Язык" : "🌐 Language", callback_data: lang === "ru" ? "lang_en" : "lang_ru" }, secondBtn]] }
        });
        await sendVoiceNote(chatId, answer, lang);
      }
      return new Response("OK");
    }
    return env.ASSETS ? env.ASSETS.fetch(request) : new Response("Not Found", { status: 404 });
  }
};
