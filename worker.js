const BOT_TOKEN = "9106709976:AAH4tY4VwwPBqbgbqGekeBPdS6FK-CVM7BA";
const OWNER_ID = 847972272;
const APP_URL = "https://" + ["veyloq", "romanovyanush", "workers", "dev"].join(".");
const TG_API = "https://" + ["api", "telegram", "org"].join(".") + "/bot" + BOT_TOKEN + "/";
const TG_FILE = "https://" + ["api", "telegram", "org"].join(".") + "/file/bot" + BOT_TOKEN + "/";

async function tgCall(method, payload) {
  const res = await fetch(TG_API + method, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload || {}) });
  return res.json();
}
async function getVal(k, d) {
  try { const h = await caches.default.match("https://veyloq.local" + k); if (h) return await h.text(); } catch (e) {}
  return d;
}
async function setVal(k, v) {
  try { await caches.default.put("https://veyloq.local" + k, new Response(String(v), { headers: { "Cache-Control": "max-age=2592000" } })); } catch (e) {}
}
async function trackUser(uid) {
  let list = [OWNER_ID];
  try { list = JSON.parse(await getVal("users", "[847972272]")); } catch (e) {}
  if (uid && !list.includes(uid)) { list.push(uid); await setVal("users", JSON.stringify(list)); }
  return list;
}
function b64ToBytes(b64) {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}
async function makeImage(env, prompt) {
  const tr = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
    messages: [{ role: "system", content: "Translate image prompt to English in 15 words. Output ONLY English prompt." }, { role: "user", content: prompt }],
    max_tokens: 60
  });
  const img = await env.AI.run("@cf/black-forest-labs/flux-1-schnell", { prompt: (tr.response || prompt).trim(), num_steps: 4 });
  return img.image || "";
}
function isImgReq(text) {
  return /(сгенерируй|сделай|нарисуй|создай).*(фото|картинк|изображен|арт|портрет)|(draw|generate|create).*(image|photo|pic)/i.test(text);
}
async function runBrain(env, query, lang) {
  const now = new Date().toLocaleString(lang === "ru" ? "ru-RU" : "en-US", { timeZone: "Europe/Minsk", dateStyle: "full", timeStyle: "short" });
  const skills = parseInt(await getVal("skills", "1296"), 10) + 1;
  await setVal("skills", skills);
  const sys = lang === "ru"
    ? `Ты Veyloq — самообучающийся ИИ-агент. Сейчас: ${now}. Навыков: ${skills}. Ты рисуешь фото (через FLUX), отвечаешь на вопросы и обучаешься. Отвечай на русском (до 450 символов), без звёздочек.`
    : `You are Veyloq — self-evolving AI agent. Now: ${now}. Skills: ${skills}. Reply in English (under 450 chars), no asterisks.`;
  const r = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", { messages: [{ role: "system", content: sys }, { role: "user", content: query }], max_tokens: 300 });
  return { text: (r.response || "Готово.").replace(/\*\*/g, ""), skills };
}
async function sendAdmin(chatId) {
  const users = await trackUser(OWNER_ID);
  const skills = await getVal("skills", "1296");
  const price = await getVal("price", "100");
  const mode = await getVal("mode", "open");
  let stars = 0;
  try { const b = await tgCall("getMyStarBalance", {}); if (b.ok && b.result) stars = b.result.amount || 0; } catch (e) {}
  await tgCall("sendMessage", {
    chat_id: chatId,
    text: `⚙️ <b>Админ-панель и Настройки Veyloq</b>\n\n💰 <b>Баланс бота:</b> ${stars} ★\n👥 <b>Пользователей:</b> ${users.length} чел.\n🧠 <b>Навыков:</b> ${skills}\n💎 <b>Цена PRO:</b> ${price} ★\n🚦 <b>Режим:</b> ${mode === "open" ? "🟢 Открыт" : "🔴 Закрыт"}`,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [
      [{ text: "👥 Список всех ID пользователей", callback_data: "adm_users" }],
      [{ text: "💎 50 ★", callback_data: "adm_p_50" }, { text: "💎 100 ★", callback_data: "adm_p_100" }, { text: "💎 250 ★", callback_data: "adm_p_250" }],
      [{ text: mode === "open" ? "🔴 Закрыть доступ" : "🟢 Открыть доступ", callback_data: "adm_mode" }, { text: "⚡ +50 навыков", callback_data: "adm_boost" }]
    ]}
  });
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/agent" && request.method === "POST") {
      const b = await request.json();
      const q = b.query || "";
      const lang = b.lang === "en" ? "en" : "ru";
      if (isImgReq(q)) {
        const image = await makeImage(env, q);
        return new Response(JSON.stringify({ answer: lang === "ru" ? "🎨 Готово! Изображение создано нейросетью FLUX." : "🎨 Done! Generated with FLUX.", image }), { headers: { "Content-Type": "application/json" } });
      }
      const res = await runBrain(env, q, lang);
      return new Response(JSON.stringify({ answer: res.text, skills: res.skills }), { headers: { "Content-Type": "application/json" } });
    }
    if (url.pathname === "/webhook" && request.method === "POST") {
      const up = await request.json();
      if (up.pre_checkout_query) { await tgCall("answerPreCheckoutQuery", { pre_checkout_query_id: up.pre_checkout_query.id, ok: true }); return new Response("OK"); }
      if (up.callback_query) {
        const cb = up.callback_query; const chatId = cb.message.chat.id; const uid = cb.from && cb.from.id; const isOwner = uid === OWNER_ID;
        await trackUser(uid); await tgCall("answerCallbackQuery", { callback_query_id: cb.id });
        if (cb.data === "lang_ru" || cb.data === "lang_en") {
          const lang = cb.data === "lang_ru" ? "ru" : "en"; await setVal("l_" + chatId, lang);
          const webUrl = APP_URL + "/?lang=" + lang + "&uid=" + uid;
          await tgCall("setChatMenuButton", { chat_id: chatId, menu_button: { type: "web_app", text: lang === "ru" ? "🚀 Открыть Veyloq" : "🚀 Open Veyloq", web_app: { url: webUrl } } });
          await tgCall("sendMessage", { chat_id: chatId, text: lang === "ru" ? "✅ Язык: <b>Русский</b>" + (isOwner ? " • <code>ВЛАДЕЛЕЦ ∞</code>" : "") + "\n\nПиши вопрос, отправляй голос или проси <b>«сделай фото...»</b>!" : "✅ Language: <b>English</b>", parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: lang === "ru" ? "🚀 Открыть Veyloq (RU)" : "🚀 Open Veyloq (EN)", web_app: { url: webUrl } }]] } });
        }
        if (cb.data === "adm_open" && isOwner) await sendAdmin(chatId);
        if (cb.data === "adm_users" && isOwner) {
          const u = await trackUser(OWNER_ID);
          await tgCall("sendMessage", { chat_id: chatId, text: `👥 <b>База пользователей (${u.length}):</b>\n\n` + u.map((id, i) => `${i + 1}. <code>${id}</code>`).join("\n"), parse_mode: "HTML" });
        }
        if (cb.data.startsWith("adm_p_") && isOwner) { const p = cb.data.replace("adm_p_", ""); await setVal("price", p); await tgCall("sendMessage", { chat_id: chatId, text: `✅ Цена PRO: <b>${p} ★</b>`, parse_mode: "HTML" }); }
        if (cb.data === "adm_mode" && isOwner) { const n = (await getVal("mode", "open")) === "open" ? "closed" : "open"; await setVal("mode", n); await tgCall("sendMessage", { chat_id: chatId, text: n === "open" ? "🟢 Бот открыт." : "🔴 Закрытый режим." }); }
        if (cb.data === "adm_boost" && isOwner) { const s = parseInt(await getVal("skills", "1296"), 10) + 50; await setVal("skills", s); await tgCall("sendMessage", { chat_id: chatId, text: `⚡ Навыков: <b>${s}</b>`, parse_mode: "HTML" }); }
        if (cb.data === "buy_pro" && !isOwner) { const p = parseInt(await getVal("price", "100"), 10); await tgCall("sendInvoice", { chat_id: chatId, title: "Veyloq PRO", description: "Unlimited AI", payload: "pro", provider_token: "", currency: "XTR", prices: [{ label: "PRO", amount: p }] }); }
        return new Response("OK");
      }
      const msg = up.message; if (!msg) return new Response("OK");
      const chatId = msg.chat.id; const uid = msg.from && msg.from.id; const isOwner = uid === OWNER_ID;
      await trackUser(uid);
      if ((await getVal("mode", "open")) === "closed" && !isOwner) { await tgCall("sendMessage", { chat_id: chatId, text: "🛠 Техработы." }); return new Response("OK"); }
      const low = (msg.text || "").trim().toLowerCase();
      if (low === "/start") {
        await tgCall("sendMessage", { chat_id: chatId, text: (isOwner ? "👑 <b>Режим Владельца (Безлимит 0 ★)</b>\n\n" : "") + "🌐 <b>Выберите язык / Choose language:</b>", parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "🇷🇺 Русский", callback_data: "lang_ru" }, { text: "🇬🇧 English", callback_data: "lang_en" }]] } });
        return new Response("OK");
      }
      if (isOwner && (low === "/admin" || low.includes("настройк") || low === "админ")) { await sendAdmin(chatId); return new Response("OK"); }
      if (isOwner && low.includes("список") && low.includes("id")) {
        const u = await trackUser(OWNER_ID);
        await tgCall("sendMessage", { chat_id: chatId, text: `👥 <b>База пользователей (${u.length}):</b>\n\n` + u.map((id, i) => `${i + 1}. <code>${id}</code>`).join("\n"), parse_mode: "HTML" });
        return new Response("OK");
      }
      const lang = await getVal("l_" + chatId, "ru");
      let userText = msg.text || "";
      if (msg.voice) {
        const fi = await tgCall("getFile", { file_id: msg.voice.file_id });
        const buf = new Uint8Array(await (await fetch(TG_FILE + fi.result.file_path)).arrayBuffer());
        let bin = ""; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
        const stt = await env.AI.run("@cf/openai/whisper-large-v3-turbo", { audio: btoa(bin), language: lang });
        userText = (stt.text || "").trim();
        if (userText) await tgCall("sendMessage", { chat_id: chatId, text: `🎙 <b>Распознано:</b>\n<blockquote>${userText}</blockquote>`, parse_mode: "HTML" });
      }
      if (userText) {
        if (isImgReq(userText)) {
          await tgCall("sendChatAction", { chat_id: chatId, action: "upload_photo" });
          const b64 = await makeImage(env, userText);
          if (b64) {
            const form = new FormData();
            form.append("chat_id", String(chatId));
            form.append("caption", "🎨 <b>Сгенерировано Veyloq FLUX</b>");
            form.append("parse_mode", "HTML");
            form.append("photo", new Blob([b64ToBytes(b64)], { type: "image/png" }), "art.png");
            await fetch(TG_API + "sendPhoto", { method: "POST", body: form });
            return new Response("OK");
          }
        }
        await tgCall("sendChatAction", { chat_id: chatId, action: "typing" });
        const brain = await runBrain(env, userText, lang);
        const btn2 = isOwner ? { text: "⚙️ Админ / Настройки", callback_data: "adm_open" } : { text: `★ PRO (${await getVal("price", "100")} ★)`, callback_data: "buy_pro" };
        await tgCall("sendMessage", { chat_id: chatId, text: brain.text + `\n\n🧬 <i>Навык #${brain.skills} сохранён</i>`, parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "🌐 Язык", callback_data: lang === "ru" ? "lang_en" : "lang_ru" }, btn2]] } });
      }
      return new Response("OK");
    }
    return env.ASSETS ? env.ASSETS.fetch(request) : new Response("Not Found", { status: 404 });
  }
};
