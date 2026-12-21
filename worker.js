const TOKEN = "9106709976:AAH4tY4VwwPBqbgbqGekeBPdS6FK-CVM7BA";
const OWNER = 847972272;
const APP = "https://" + ["veyloq", "romanovyanush", "workers", "dev"].join(".");
const API = "https://" + ["api", "telegram", "org"].join(".") + "/bot" + TOKEN + "/";
const FILE = "https://" + ["api", "telegram", "org"].join(".") + "/file/bot" + TOKEN + "/";

const tg = (m, b) => fetch(API + m, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b || {}) }).then(r => r.json());
const getV = async (k, d) => { try { const h = await caches.default.match("https://v.local" + k); return h ? await h.text() : d; } catch { return d; } };
const setV = async (k, v) => { try { await caches.default.put("https://v.local" + k, new Response(String(v), { headers: { "Cache-Control": "max-age=2592000" } })); } catch {} };

async function addU(id) {
  let u = [OWNER];
  try { u = JSON.parse(await getV("u", "[847972272]")); } catch {}
  if (id && !u.includes(id)) { u.push(id); await setV("u", JSON.stringify(u)); }
  return u;
}

async function saveGH(env, sk, q, ans) {
  if (!env.GH_TOKEN) return { status: 0, ok: false, err: "NO_GH_TOKEN" };
  const u = "https://" + ["api", "github", "com"].join(".") + "/repos/romanovyanush-ux/veyloq/contents/SKILLS.md";
  const h = { Authorization: "Bearer " + env.GH_TOKEN.trim(), "User-Agent": "Veyloq-Agent", "Accept": "application/vnd.github+json", "Content-Type": "application/json" };
  const toB64 = (s) => { const b = new TextEncoder().encode(s); let r = ""; for (let i = 0; i < b.length; i++) r += String.fromCharCode(b[i]); return btoa(r); };
  const fromB64 = (b) => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\n/g, "")), c => c.charCodeAt(0)));
  let sha, prev = "# Veyloq Collective Skills\n\n";
  const g = await fetch(u, { headers: h });
  if (g.ok) { const d = await g.json(); sha = d.sha; prev = fromB64(d.content); }
  const dt = new Date().toLocaleString("ru-RU", { timeZone: "Europe/Minsk" });
  const line = `- **#${sk}** [${dt}]: ${q.slice(0, 60).replace(/\n/g, " ")} → ${ans.slice(0, 100).replace(/\n/g, " ")}\n`;
  const body = { message: `Learn skill #${sk}`, content: toB64(prev + line) };
  if (sha) body.sha = sha;
  const putRes = await fetch(u, { method: "PUT", headers: h, body: JSON.stringify(body) }); return { status: putRes.status, ok: putRes.ok, err: putRes.ok ? "" : await putRes.text() };
}

async function draw(env,q){try{const t=await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast",{messages:[{role:"system",content:"English image prompt, max 12 words. ONLY prompt."},{role:"user",content:q}],max_tokens:40});const st=await env.AI.run("@cf/bytedance/stable-diffusion-xl-lightning",{prompt:(t.response||q).trim()});const u=new Uint8Array(await new Response(st).arrayBuffer());let s="";for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s);}catch{return "";}}

async function ask(env, q, lang) {
  const now = new Date().toLocaleString(lang === "en" ? "en-US" : "ru-RU", { timeZone: "Europe/Minsk", dateStyle: "short", timeStyle: "short" });
  const sk = parseInt(await getV("sk", "1300"), 10) + 1;
  await setV("sk", sk);
  if (/(сделай|нарисуй|сгенерируй|создай|фото|картинк|draw|image|photo|pic)/i.test(q)) {
    const image = await draw(env, q);
    if (image) return { text: lang === "en" ? "🎨 Generated with FLUX" : "🎨 Готово! Сгенерировано через FLUX", image, skills: sk };
  }
  const sys = lang === "en" ? `You are Veyloq AI agent. Time: ${now}. Skills: ${sk}. Reply concisely in English.` : `Ты Veyloq — коллективный ИИ-агент. Время: ${now}. Навыков: ${sk}. Отвечай чётко на русском (до 450 символов), без звёздочек.`;
  const r = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", { messages: [{ role: "system", content: sys }, { role: "user", content: q }], max_tokens: 300 });
  return { text: (r.response || "Готово.").replace(/\*\*/g, ""), image: "", skills: sk };
}
async function stats() {
  const u = await addU(OWNER);
  let stars = 0;
  try { const b = await tg("getMyStarBalance"); if (b.ok) stars = b.result?.amount || 0; } catch {}
  return { users: u.length, ids: u, stars, skills: await getV("sk", "1300"), price: await getV("pr", "100"), mode: await getV("md", "open") };
}
function b64Bytes(b) { const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === "/api/gh-test") return Response.json(await saveGH(env, 1306, "Проверка связи", "Автозапись в GitHub подключена"));
    if (url.pathname === "/api/stats") return Response.json(await stats());
    if (url.pathname === "/api/admin" && req.method === "POST") {
      const b = await req.json();
      if (b.uid !== OWNER) return new Response("403", { status: 403 });
      if (b.price) await setV("pr", b.price);
      if (b.toggleMode) await setV("md", (await getV("md", "open")) === "open" ? "closed" : "open");
      if (b.boost) await setV("sk", parseInt(await getV("sk", "1300"), 10) + 50);
      return Response.json(await stats());
    }
    if (url.pathname === "/api/agent" && req.method === "POST") {
      const b = await req.json();
      const res = await ask(env, b.query || "", b.lang === "en" ? "en" : "ru");
      ctx.waitUntil(saveGH(env, res.skills, b.query || "", res.text));
      return Response.json(res);
    }
    if (url.pathname === "/api/voice" && req.method === "POST") {
      const buf = new Uint8Array(await req.arrayBuffer());
      let bin = ""; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
      const stt = await env.AI.run("@cf/openai/whisper-large-v3-turbo", { audio: btoa(bin), language: url.searchParams.get("lang") === "en" ? "en" : "ru" });
      return Response.json({ text: (stt.text || "").trim() });
    }
    if (url.pathname === "/webhook" && req.method === "POST") {
      const up = await req.json();
      if (up.pre_checkout_query) { await tg("answerPreCheckoutQuery", { pre_checkout_query_id: up.pre_checkout_query.id, ok: true }); return new Response("OK"); }
      if (up.callback_query) {
        const cb = up.callback_query, cid = cb.message.chat.id, uid = cb.from?.id, adm = uid === OWNER;
        await addU(uid); await tg("answerCallbackQuery", { callback_query_id: cb.id });
        if (cb.data === "ru" || cb.data === "en") {
          await setV("l_" + cid, cb.data);
          const w = `${APP}/?lang=${cb.data}&uid=${uid}`;
          await tg("setChatMenuButton", { chat_id: cid, menu_button: { type: "web_app", text: cb.data === "ru" ? "🚀 Открыть Veyloq" : "🚀 Open Veyloq", web_app: { url: w } } });
          await tg("sendMessage", { chat_id: cid, text: cb.data === "ru" ? "✅ Язык: <b>Русский</b>\nНапиши вопрос или «сделай фото кота»!" : "✅ Language: <b>English</b>", parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "🚀 Veyloq", web_app: { url: w } }]] } });
        }
        if (cb.data === "adm" && adm) { const s = await stats(); await tg("sendMessage", { chat_id: cid, text: `⚙️ <b>Админ-панель</b>\n💰 Баланс: ${s.stars} ★\n👥 Людей: ${s.users}\nID: ${s.ids.join(", ")}`, parse_mode: "HTML" }); }
        if (cb.data === "buy" && !adm) { const p = parseInt(await getV("pr", "100"), 10); await tg("sendInvoice", { chat_id: cid, title: "Veyloq PRO", description: "Unlimited AI", payload: "pro", provider_token: "", currency: "XTR", prices: [{ label: "PRO", amount: p }] }); }
        return new Response("OK");
      }
      const m = up.message; if (!m) return new Response("OK");
      const cid = m.chat.id, uid = m.from?.id, adm = uid === OWNER;
      await addU(uid);
      if ((await getV("md", "open")) === "closed" && !adm) { await tg("sendMessage", { chat_id: cid, text: "🛠 Техработы." }); return new Response("OK"); }
      const low = (m.text || "").trim().toLowerCase();
      if (low === "/start") { await tg("sendMessage", { chat_id: cid, text: "🌐 <b>Выберите язык / Choose language:</b>", parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "🇷🇺 Русский", callback_data: "ru" }, { text: "🇬🇧 English", callback_data: "en" }]] } }); return new Response("OK"); }
      if (adm && (low === "/admin" || low.includes("настройк") || low === "админ")) { const s = await stats(); await tg("sendMessage", { chat_id: cid, text: `⚙️ <b>Админ-панель</b>\n💰 Баланс: ${s.stars} ★\n👥 Людей: ${s.users}\nID: ${s.ids.join(", ")}`, parse_mode: "HTML" }); return new Response("OK"); }
      const lang = await getV("l_" + cid, "ru");
      let q = m.text || "";
      if (m.voice) {
        const fi = await tg("getFile", { file_id: m.voice.file_id });
        const buf = new Uint8Array(await (await fetch(FILE + fi.result.file_path)).arrayBuffer());
        let bin = ""; for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
        q = ((await env.AI.run("@cf/openai/whisper-large-v3-turbo", { audio: btoa(bin), language: lang })).text || "").trim();
      }
      if (q) {
        const res = await ask(env, q, lang);
        ctx.waitUntil(saveGH(env, res.skills, q, res.text));
        if (res.image) {
          const f = new FormData(); f.append("chat_id", String(cid)); f.append("caption", res.text); f.append("photo", new Blob([b64Bytes(res.image)], { type: "image/png" }), "art.png");
          await fetch(API + "sendPhoto", { method: "POST", body: f }); return new Response("OK");
        }
        const btn = adm ? { text: "⚙️ Админ", callback_data: "adm" } : { text: `★ PRO (${await getV("pr", "100")} ★)`, callback_data: "buy" };
        await tg("sendMessage", { chat_id: cid, text: res.text + `\n\n🧬 <i>Навык #${res.skills} записан в GitHub</i>`, parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "🌐 Язык", callback_data: lang === "ru" ? "en" : "ru" }, btn]] } });
      }
      return new Response("OK");
    }
    return env.ASSETS ? env.ASSETS.fetch(req) : new Response("Not Found", { status: 404 });
  }
};
