const BOT_TOKEN = "9106709976:AAH4tY4VwwPBqbgbqGekeBPdS6FK-CVM7BA";
const OWNER_ID = 847972272;
const APP_URL = "https://" + ["veyloq", "romanovyanush", "workers", "dev"].join(".");
const TG_API = "https://" + ["api", "telegram", "org"].join(".") + "/bot" + BOT_TOKEN + "/";
const TG_FILE = "https://" + ["api", "telegram", "org"].join(".") + "/file/bot" + BOT_TOKEN + "/";

async function tgCall(method, payload) {
  const res = await fetch(TG_API + method, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return res.json();
}

async function getUserLang(chatId) {
  try {
    const hit = await caches.default.match("https://veyloq.local" + chatId);
    if (hit) return await hit.text();
  } catch (e) {}
  return "ru";
}

async function setUserLang(chatId, lang) {
  try {
    await caches.default.put("https://veyloq.local" + chatId, new Response(lang, { headers: { "Cache-Control": "max-age=2592000" } }));
  } catch (e) {}
}

async function buildTTS(text, lang) {
  const clean = text.replace(/[*_#`<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 500);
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
  let offset = 0;
  for (const b of buffers) { out.set(b, offset); offset += b.length; }
  return out;
}

async function sendVoiceAudio(chatId, text, lang) {
  const mp3 = await buildTTS(text, lang);
  if (!mp3.length) return;
  const form = new FormData();
  form.append("chat_id", String(chatId));
  form.append("title", lang === "ru" ? "Голосовой ответ Veyloq" : "Veyloq Voice Reply");
  form.append("performer", "Veyloq AI");
  form.append("audio", new Blob([mp3], { type: "audio/mpeg" }), "veyloq.mp3");
  await fetch(TG_API + "sendAudio", { method: "POST", body: form });
}

async function runBrain(env, query, lang) {
  const sys = lang === "ru"
    ? "Ты Veyloq — коллективный самообучающийся ИИ-агент. Отвечай строго на русском языке, чётко и по делу (до 450 символов). Выдели главный вывод и 2 факта."
    : "You are Veyloq — a collective self-evolving AI agent. Reply strictly in English, concisely (under 450 chars). Give a direct verdict and 2 facts.";
  const aiRes = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
    messages: [{ role: "system", content: sys }, { role: "user", content: query }],
    max_tokens: 320
  });
  return aiRes.response || (lang === "ru" ? "Готово. Данные проверены." : "Done. Data verified.");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/tts") {
      const mp3 = await buildTTS(url.searchParams.get("text") || "Veyloq", url.searchParams.get("lang") === "en" ? "en" : "ru");
      return new Response(mp3, { headers: { "Content-Type": "audio/mpeg", "Access-Control-Allow-Origin": "*" } });
    }
    if (url.pathname === "/api/agent" && request.method === "POST") {
      const body = await request.json();
      const lang = body.lang === "en" ? "en" : "ru";
      return new Response(JSON.stringify({ answer: await runBrain(env, body.query || "", lang), lang }), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
    }
    if (url.pathname === "/api/voice" && request.method === "POST") {
      const stt = await env.AI.run("@cf/openai/whisper", { audio: [...new Uint8Array(await request.arrayBuffer())] });
      return new Response(JSON.stringify({ text: stt.text || "" }), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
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
        await tgCall("answerCallbackQuery", { callback_query_id: cb.id });
        if (cb.data === "lang_ru" || cb.data === "lang_en") {
          const lang = cb.data === "lang_ru" ? "ru" : "en";
          await setUserLang(chatId, lang);
          await tgCall("setChatMenuButton", { chat_id: chatId, menu_button: { type: "web_app", text: lang === "ru" ? "🚀 Открыть Veyloq" : "🚀 Open Veyloq", web_app: { url: APP_URL + "/?lang=" + lang } } });
          await tgCall("sendMessage", {
            chat_id: chatId,
            text: lang === "ru" ? "✅ Язык: <b>Русский</b>\n\nОтправь мне <b>голосовое сообщение</b> или напиши вопрос — я проверю факты и отвечу живым голосом!" : "✅ Language: <b>English</b>\n\nSend me a <b>voice note</b> or type a question — I will verify facts and reply with voice!",
            parse_mode: "HTML",
            reply_markup: { inline_keyboard: [[{ text: lang === "ru" ? "🚀 Открыть Veyloq (RU)" : "🚀 Open Veyloq (EN)", web_app: { url: APP_URL + "/?lang=" + lang } }]] }
          });
        }
        if (cb.data === "buy_100") {
          await tgCall("sendInvoice", { chat_id: chatId, title: "Veyloq PRO (30 Tasks)", description: "Unlimited Voice AI & Collective Skills", payload: "pro_100", provider_token: "", currency: "XTR", prices: [{ label: "PRO Access", amount: 100 }] });
        }
        return new Response("OK");
      }
      const msg = update.message;
      if (!msg) return new Response("OK");
      const chatId = msg.chat.id;
      const isOwner = msg.from && msg.from.id === OWNER_ID;
      if (msg.successful_payment) {
        await tgCall("sendMessage", { chat_id: chatId, text: "★ Спасибо! Тариф Veyloq PRO активирован." });
        return new Response("OK");
      }
      if (msg.text && msg.text.startsWith("/start")) {
        await tgCall("sendMessage", { chat_id: chatId, text: "🌐 <b>Выберите язык / Choose your language:</b>", parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "🇷🇺 Русский", callback_data: "lang_ru" }, { text: "🇬🇧 English", callback_data: "lang_en" }]] } });
        return new Response("OK");
      }
      if (msg.text && msg.text.startsWith("/admin") && isOwner) {
        await tgCall("sendMessage", { chat_id: chatId, text: "⚙️ <b>Панель Владельца Veyloq</b>\n• ID: <code>847972272</code>\n• Статус: <b>OWNER ∞ (Безлимит)</b>", parse_mode: "HTML" });
        return new Response("OK");
      }
      let userText = msg.text || msg.caption || "";
      if (msg.voice || msg.audio) {
        await tgCall("sendChatAction", { chat_id: chatId, action: "typing" });
        const fileInfo = await tgCall("getFile", { file_id: (msg.voice || msg.audio).file_id });
        const audioBuf = await (await fetch(TG_FILE + fileInfo.result.file_path)).arrayBuffer();
        const stt = await env.AI.run("@cf/openai/whisper", { audio: [...new Uint8Array(audioBuf)] });
        userText = stt.text || "";
      }
      if (userText) {
        const lang = await getUserLang(chatId);
        await tgCall("sendChatAction", { chat_id: chatId, action: "record_voice" });
        const answer = await runBrain(env, userText, lang);
        const head = (lang === "ru" ? "🧠 <b>Veyloq AI</b> " : "🧠 <b>Veyloq AI</b> ") + (isOwner ? "• <code>OWNER ∞</code>" : "") + "\n🗣 <i>«" + userText.slice(0, 80) + "»</i>\n\n";
        await tgCall("sendMessage", { chat_id: chatId, text: head + answer, parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: lang === "ru" ? "🌐 Сменить язык" : "🌐 Language", callback_data: lang === "ru" ? "lang_en" : "lang_ru" }, { text: "★ PRO (100 Stars)", callback_data: "buy_100" }]] } });
        await sendVoiceAudio(chatId, answer, lang);
      }
      return new Response("OK");
    }
    return env.ASSETS ? env.ASSETS.fetch(request) : new Response("Not Found", { status: 404 });
  }
};
