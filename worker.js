const BOT_TOKEN = "9106709976:AAH4tY4VwwPBqbgbqGekeBPdS6FK-CVM7BA";
const OWNER_ID = 847972272;
const APP_URL = "https://" + ["veyloq", "romanovyanush", "workers", "dev"].join(".");
const TG_API = "https://" + ["api", "telegram", "org"].join(".") + "/bot" + BOT_TOKEN + "/";
const TG_FILE = "https://" + ["api", "telegram", "org"].join(".") + "/file/bot" + BOT_TOKEN + "/";

async function tgCall(method, payload) {
  const r = await fetch(TG_API + method, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload || {}) });
  return r.json();
}
async function getVal(k, d) {
  try { const h = await caches.default.match("https://v.local" + k); if (h) return await h.text(); } catch {}
  return d;
}
async function setVal(k, v) {
  try { await caches.default.put("https://v.local" + k, new Response(String(v), { headers: { "Cache-Control": "max-age=2592000" } })); } catch {}
}
async function trackUser(uid) {
  let list = [OWNER_ID];
  try { list = JSON.parse(await getVal("users", "[847972272]")); } catch {}
  if (uid && !list.includes(uid)) { list.push(uid); await setVal("users", JSON.stringify(list)); }
  return list;
}
async function makeFluxImage(env, prompt) {
  try {
    const tr = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
      messages: [{ role: "system", content: "Write a vivid English image prompt (max 20 words) for this request. Output ONLY the prompt." }, { role: "user", content: prompt }],
      max_tokens: 60
    });
    const img = await env.AI.run("@cf/black-forest-labs/flux-1-schnell", { prompt: (tr.response || prompt).trim(), num_steps: 4 });
    return img && img.image ? img.image : "";
  } catch { return ""; }
}
async function runBrain(env, chatId, query, lang) {
  const now = new Date().toLocaleString(lang === "ru" ? "ru-RU" : "en-US", { timeZone: "Europe/Minsk", dateStyle: "full", timeStyle: "short" });
  const skills = parseInt(await getVal("skills", "1300"), 10) + 1;
  await setVal("skills", skills);
  let hist = [];
  try { hist = JSON.parse(await getVal("h_" + chatId, "[]")); } catch {}
  const sys = lang === "ru"
    ? `Ты Veyloq — самообучающийся ИИ-агент. Сейчас: ${now}. Навыков: ${skills}. Если пользователь просит нарисовать, сделать или прислать любое фото/картинку/машинку/кота/логотип (даже одним словом по контексту диалога), ответь СТРОГО одной строкой вида: [DRAW: подробное описание картинки на английском]. Иначе отвечай кратко на русском (до 450 символов), без звёздочек.`
    : `You are Veyloq — self-evolving AI agent. Now: ${now}. Skills: ${skills}. If the user asks to generate/draw/send any photo or image, reply STRICTLY with: [DRAW: detailed English prompt]. Otherwise answer concisely in English (under 450 chars), no asterisks.`;
  const messages = [{ role: "system", content: sys }, ...hist.slice(-4), { role: "user", content: query }];
  const r = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", { messages, max_tokens: 300 });
  const reply = (r.response || "Готово.").replace(/\*\*/g, "").trim();
  const drawMatch = reply.match(/\[DRAW:\s*([^\]]+)\]/i);
  if (drawMatch) {
    const image = await makeFluxImage(env, drawMatch[1]);
    hist.push({ role: "user", content: query }, { role: "assistant", content: "Сгенерировал изображение: " + drawMatch[1] });
    await setVal("h_" + chatId, JSON.stringify(hist.slice(-6)));
    return { text: lang === "ru" ? "🎨 Готово! Сгенерировано нейросетью FLUX." : "🎨 Generated with FLUX.", image, skills };
  }
  hist.push({ role: "user", content: query }, { role: "assistant", content: reply });
  await setVal("h_" + chatId, JSON.stringify(hist.slice(-6)));
  return { text: reply, image: "", skills };
}
function b64ToBytes(b64) {
  const bin = atob(b64), arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}
async function getStats() {
  const users = await trackUser(OWNER_ID);
  let stars = 0;
  try { const b = await tgCall("getMyStarBalance", {}); if (b.ok && b.result) stars = b.result.amount || 0; } catch {}
  return { users: users.length, ids: users, stars, skills: await getVal("skills", "1300"), price: await getVal("price", "100"), mode: await getVal("mode", "open") };
}
async function sendAdmin(chatId) {
  const s = await getStats();
  await tgCall("sendMessage", {
    chat_id: chatId,
    text: `⚙️ <b>Админ-панель Veyloq</b>\n\n💰 <b>Баланс бота:</b> ${s.stars} ★\n👥 <b>Пользователей:</b> ${s.users} чел.\n🧠 <b>Навыков:</b> ${s.skills}\n💎 <b>Цена PRO:</b> ${s.price} ★\n🚦 <b>Режим:</b> ${s.mode === "open" ? "🟢 Открыт" : "🔴 Закрыт"}`,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [
      [{ text: "👥 Список всех ID", callback_data: "adm_users" }],
      [{ text: "💎 50 ★", callback_data: "adm_p_50" }, { text: "💎 100 ★", callback_data: "adm_p_100" }, { text: "💎 250 ★", callback_data: "adm_p_250" }],
      [{ text: s.mode === "open" ? "🔴 Закрыть доступ" : "🟢 Открыть доступ", callback_data: "adm_mode" }, { text: "⚡ +50 навыков", callback_data: "adm_boost" }]
    ]}
  });
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/stats") return new Response(JSON.stringify(await getStats()), { headers: { "Content-Type": "application/json" } });
    if (url.pathname === "/api/admin" && request.method === "POST") {
      const b = await request.json();
      if (b.uid !== OWNER_ID) return new Response("Forbidden", { status: 403 });
      if (b.price) await setVal("price", b.price);
      if (b.toggleMode) await setVal("mode", (await getVal("mode", "open")) === "open" ? "closed" : "open");
      if (b.boost) await setVal("skills", parseInt(await getVal("skills", "1300"), 10) + 50);
      return new Response(JSON.stringify(await getStats()), { headers: { "Content-Type": "application/json" } });
    }
    if (url.pathname === "/api/agent" && request.method === "POST") {
      const b = await request.json();
      return new Response(JSON.stringify(await runBrain(env, b.uid || "web", b.query || "", b.lang === "en" ? "en" : "ru")), { headers: { "Content-Type": "application/json" } });
    }
    if (url.pathname === "/api/voice" && request.method === "POST") {
      const buf = new Uint8Array(await request.arrayBuffer());
      let bin = ""; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
      const stt = await env.AI.run("@cf/openai/whisper-large-v3-turbo", { audio: btoa(bin), language: url.searchParams.get("lang") === "en" ? "en" : "ru" });
      return new Response(JSON.stringify({ text: (stt.text || "").trim() }), { headers: { "Content-Type": "application/json" } });
    }
    if (url.pathname === "/webhook" && request.method === "POST") {
      const up = await request.json();
      if (up.pre_checkout_query) { await tgCall("answerPreCheckoutQuery", { pre_checkout_query_id: up.pre_checkout_query.id, ok: true }); return new Response("OK"); }
      if (up.callback_query) {
        const cb = up.callback_query, chatId = cb.message.chat.id, uid = cb.from?.id, isOwner = uid === OWNER_ID;
        await trackUser(uid); await tgCall("answerCallbackQuery", { callback_query_id: cb.id });
        if (cb.data === "lang_ru" || cb.data === "lang_en") {
          const lang = cb.data === "lang_ru" ? "ru" : "en", webUrl = `${APP_URL}/?lang=${lang}&uid=${uid}`;
          await setVal("l_" + chatId, lang);
          await tgCall("setChatMenuButton", { chat_id: chatId, menu_button: { type: "web_app", text: lang === "ru" ? "🚀 Открыть Veyloq" : "🚀 Open Veyloq", web_app: { url: webUrl } } });
          await tgCall("sendMessage", { chat_id: chatId, text: lang === "ru" ? `✅ Язык: <b>Русский</b>${isOwner ? " • <code>ВЛАДЕЛЕЦ ∞</code>" : ""}\n\nЗадай вопрос или попроси <b>«сделай фото...»</b>!` : "✅ Language: <b>English</b>", parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: lang === "ru" ? "🚀 Открыть Veyloq (RU)" : "🚀 Open Veyloq (EN)", web_app: { url: webUrl } }]] } });
        }
        if (cb.data === "adm_open" && isOwner) await sendAdmin(chatId);
        if (cb.data === "adm_users" && isOwner) { const u = await trackUser(OWNER_ID); await tgCall("sendMessage", { chat_id: chatId, text: `👥 <b>База ID (${u.length}):</b>\n\n` + u.map((id, i) => `${i + 1}. <code>${id}</code>`).join("\n"), parse_mode: "HTML" }); }
        if (cb.data.startsWith("adm_p_") && isOwner) { const p = cb.data.replace("adm_p_", ""); await setVal("price", p); await tgCall("sendMessage", { chat_id: chatId, text: `✅ Цена PRO: <b>${p} ★</b>`, parse_mode: "HTML" }); }
        if (cb.data === "adm_mode" && isOwner) { const n = (await getVal("mode", "open")) === "open" ? "closed" : "open"; await setVal("mode", n); await tgCall("sendMessage", { chat_id: chatId, text: n === "open" ? "🟢 Открыт для всех." : "🔴 Закрытый режим." }); }
        if (cb.data === "adm_boost" && isOwner) { const s = parseInt(await getVal("skills", "1300"), 10) + 50; await setVal("skills", s); await tgCall("sendMessage", { chat_id: chatId, text: `⚡ Навыков: <b>${s}</b>`, parse_mode: "HTML" }); }
        if (cb.data === "buy_pro" && !isOwner) { const p = parseInt(await getVal("price", "100"), 10); await tgCall("sendInvoice", { chat_id: chatId, title: "Veyloq PRO", description: "Unlimited AI", payload: "pro", provider_token: "", currency: "XTR", prices: [{ label: "PRO", amount: p }] }); }
        return new Response("OK");
      }
      const msg = up.message; if (!msg) return new Response("OK");
      const chatId = msg.chat.id, uid = msg.from?.id, isOwner = uid === OWNER_ID;
      await trackUser(uid);
      if ((await getVal("mode", "open")) === "closed" && !isOwner) { await tgCall("sendMessage", { chat_id: chatId, text: "🛠 Техработы." }); return new Response("OK"); }
      const low = (msg.text || "").trim().toLowerCase();
      if (low === "/start") { await tgCall("sendMessage", { chat_id: chatId, text: (isOwner ? "👑 <b>Режим Владельца (Безлимит 0 ★)</b>\n\n" : "") + "🌐 <b>Выберите язык / Choose language:</b>", parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "🇷🇺 Русский", callback_data: "lang_ru" }, { text: "🇬🇧 English", callback_data: "lang_en" }]] } }); return new Response("OK"); }
      if (isOwner && (low === "/admin" || low.includes("настройк") || low === "админ")) { await sendAdmin(chatId); return new Response("OK"); }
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
        await tgCall("sendChatAction", { chat_id: chatId, action: "typing" });
        const res = await runBrain(env, chatId, userText, lang);
        if (res.image) {
          const form = new FormData();
          form.append("chat_id", String(chatId)); form.append("caption", res.text);
          form.append("photo", new Blob([b64ToBytes(res.image)], { type: "image/png" }), "veyloq.png");
          await fetch(TG_API + "sendPhoto", { method: "POST", body: form });
          return new Response("OK");
        }
        const btn2 = isOwner ? { text: "⚙️ Админ / Настройки", callback_data: "adm_open" } : { text: `★ PRO (${await getVal("price", "100")} ★)`, callback_data: "buy_pro" };
        await tgCall("sendMessage", { chat_id: chatId, text: res.text + `\n\n🧬 <i>Навык #${res.skills} сохранён</i>`, parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "🌐 Язык", callback_data: lang === "ru" ? "lang_en" : "lang_ru" }, btn2]] } });
      }
      return new Response("OK");
    }
    return env.ASSETS ? env.ASSETS.fetch(request) : new Response("Not Found", { status: 404 });
  }
};
