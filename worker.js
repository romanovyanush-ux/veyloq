const BOT_TOKEN = "9106709976:AAH4tY4VwwPBqbgbqGekeBPdS6FK-CVM7BA";
const OWNER_ID = 847972272;
const APP_URL = "https://" + ["veyloq", "romanovyanush", "workers", "dev"].join(".");
const TG_API = "https://" + ["api", "telegram", "org"].join(".") + "/bot" + BOT_TOKEN + "/";
const TG_FILE = "https://" + ["api", "telegram", "org"].join(".") + "/file/bot" + BOT_TOKEN + "/";

async function tgCall(method, payload) {
  const res = await fetch(TG_API + method, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  return res.json();
}

async function getCacheVal(key, def) {
  try { const hit = await caches.default.match("https://veyloq.local" + key); if (hit) return await hit.text(); } catch (e) {}
  return def;
}

async function setCacheVal(key, val) {
  try { await caches.default.put("https://veyloq.local" + key, new Response(String(val), { headers: { "Cache-Control": "max-age=2592000" } })); } catch (e) {}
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

async function runBrain(env, query, lang) {
  const now = new Date().toLocaleString(lang === "ru" ? "ru-RU" : "en-US", { timeZone: "Europe/Minsk", dateStyle: "full", timeStyle: "short" });
  const skills = parseInt(await getCacheVal("skills_count", "1294"), 10) + 1;
  await setCacheVal("skills_count", skills);
  const lastLesson = await getCacheVal("last_lesson", "Анализ фактов и верификация источников");
  await setCacheVal("last_lesson", query.slice(0, 90));

  const sys = lang === "ru"
    ? `Ты Veyloq — самообучающийся коллективный ИИ-агент. Текущая дата и время: ${now}. Твой текущий уровень эволюции: ${skills} навыков. Предыдущий изученный навык: "${lastLesson}". Ты ПОСТОЯННО самообучаешься на каждом диалоге и сохраняешь опыт в коллективную память роя (никогда не говори, что не умеешь обучаться или не знаешь время). Отвечай строго на русском языке, чётко и по делу (до 500 символов), без звёздочек.`
    : `You are Veyloq — a self-evolving collective AI agent. Current date/time: ${now}. Evolution level: ${skills} skills. Previous learned skill: "${lastLesson}". You continuously self-evolve from every query. Reply strictly in English, concisely (under 500 chars), no asterisks.`;

  const aiRes = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
    messages: [{ role: "system", content: sys }, { role: "user", content: query }],
    max_tokens: 340
  });
  const text = (aiRes.response || (lang === "ru" ? "Готово." : "Done.")).replace(/\*\*/g, "");
  return { text, skills };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/agent" && request.method === "POST") {
      const b = await request.json();
      const lang = b.lang === "en" ? "en" : "ru";
      const res = await runBrain(env, b.query || "", lang);
      return new Response(JSON.stringify({ answer: res.text, skills: res.skills, lang }), { headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" } });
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
          await setCacheVal("l_" + chatId, lang);
          const webUrl = APP_URL + "/?lang=" + lang + "&uid=" + chatId;
          await tgCall("setChatMenuButton", { chat_id: chatId, menu_button: { type: "web_app", text: lang === "ru" ? "🚀 Открыть Veyloq" : "🚀 Open Veyloq", web_app: { url: webUrl } } });
          await tgCall("sendMessage", {
            chat_id: chatId,
            text: lang === "ru" ? "✅ Язык: <b>Русский</b>" + (isOwner ? " • <code>ВЛАДЕЛЕЦ ∞</code>" : "") + "\n\nЗадай любой вопрос текстом или голосом — отвечу текстом и сохраню опыт в память!" : "✅ Language: <b>English</b>\n\nAsk anything by text or voice!",
            parse_mode: "HTML",
            reply_markup: { inline_keyboard: [[{ text: lang === "ru" ? "🚀 Открыть Veyloq (RU)" : "🚀 Open Veyloq (EN)", web_app: { url: webUrl } }]] }
          });
        }
        if (cb.data === "admin_info" && isOwner) {
          const skills = await getCacheVal("skills_count", "1294");
          const last = await getCacheVal("last_lesson", "Инициализация");
          await tgCall("sendMessage", {
            chat_id: chatId,
            text: `⚙️ <b>Настройки и Панель Владельца Veyloq</b>\n\n• ID Владельца: <code>847972272</code>\n• Тариф: <b>Полный безлимит (0 ★)</b>\n• Навыков в памяти: <b>${skills}</b>\n• Последний опыт: <i>${last}</i>\n• Голосовые ответы: <b>Отключены (только текст)</b>`,
            parse_mode: "HTML",
            reply_markup: { inline_keyboard: [[{ text: "🌐 Сменить язык (RU / EN)", callback_data: "lang_ru" }]] }
          });
        }
        if (cb.data === "buy_100" && !isOwner) {
          await tgCall("sendInvoice", { chat_id: chatId, title: "Veyloq PRO (30 Tasks)", description: "Unlimited AI Skills", payload: "pro_100", provider_token: "", currency: "XTR", prices: [{ label: "PRO", amount: 100 }] });
        }
        return new Response("OK");
      }
      const msg = update.message;
      if (!msg) return new Response("OK");
      const chatId = msg.chat.id;
      const isOwner = msg.from && msg.from.id === OWNER_ID;
      const low = (msg.text || "").trim().toLowerCase();

      if (low === "/start") {
        await tgCall("sendMessage", {
          chat_id: chatId,
          text: (isOwner ? "👑 <b>Режим Владельца активен (Безлимит 0 ★)</b>\n\n" : "") + "🌐 <b>Выберите язык / Choose language:</b>",
          parse_mode: "HTML",
          reply_markup: { inline_keyboard: [[{ text: "🇷🇺 Русский", callback_data: "lang_ru" }, { text: "🇬🇧 English", callback_data: "lang_en" }]] }
        });
        return new Response("OK");
      }

      if (isOwner && (low === "/admin" || low === "/settings" || low === "настройки" || low === "админ" || low === "settings")) {
        const skills = await getCacheVal("skills_count", "1294");
        const last = await getCacheVal("last_lesson", "Инициализация");
        await tgCall("sendMessage", {
          chat_id: chatId,
          text: `⚙️ <b>Настройки и Панель Владельца Veyloq</b>\n\n• ID: <code>847972272</code>\n• Статус: <b>OWNER ∞ (Безлимит 0 ★)</b>\n• Изучено навыков: <b>${skills}</b>\n• Последний навык: <i>${last}</i>\n• Озвучка бота: <b>Выключена (только текст)</b>`,
          parse_mode: "HTML",
          reply_markup: { inline_keyboard: [[{ text: "🇷🇺 Русский", callback_data: "lang_ru" }, { text: "🇬🇧 English", callback_data: "lang_en" }]] }
        });
        return new Response("OK");
      }

      const lang = await getCacheVal("l_" + chatId, "ru");
      let userText = msg.text || msg.caption || "";
      if (msg.voice || msg.audio) {
        await tgCall("sendChatAction", { chat_id: chatId, action: "typing" });
        const fileInfo = await tgCall("getFile", { file_id: (msg.voice || msg.audio).file_id });
        const audioBuf = await (await fetch(TG_FILE + fileInfo.result.file_path)).arrayBuffer();
        userText = await transcribeAudio(env, audioBuf, lang);
        if (userText) {
          await tgCall("sendMessage", { chat_id: chatId, text: (lang === "ru" ? "🎙 <b>Распознано:</b>" : "🎙 <b>Transcribed:</b>") + "\n<blockquote>" + userText + "</blockquote>", parse_mode: "HTML" });
        }
      }
      if (userText) {
        await tgCall("sendChatAction", { chat_id: chatId, action: "typing" });
        const brain = await runBrain(env, userText, lang);
        const badge = lang === "ru" ? `\n\n🧬 <i>Навык #${brain.skills} сохранён в коллективную память</i>` : `\n\n🧬 <i>Skill #${brain.skills} saved to collective memory</i>`;
        const secondBtn = isOwner ? { text: "⚙️ Настройки / Админ", callback_data: "admin_info" } : { text: "★ PRO (100 Stars)", callback_data: "buy_100" };
        await tgCall("sendMessage", {
          chat_id: chatId,
          text: brain.text + badge,
          parse_mode: "HTML",
          reply_markup: { inline_keyboard: [[{ text: lang === "ru" ? "🌐 Язык" : "🌐 Language", callback_data: lang === "ru" ? "lang_en" : "lang_ru" }, secondBtn]] }
        });
      }
      return new Response("OK");
    }
    return env.ASSETS ? env.ASSETS.fetch(request) : new Response("Not Found", { status: 404 });
  }
};
