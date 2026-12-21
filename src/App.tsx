import React, { useState, useEffect, useRef } from 'react';
const OWNER_ID = 847972272;
const T = {
  ru: { sub: 'Коллективный ИИ-агент', skills: 'Навыков', ok: 'Активен', free: '2 Бесплатно', owner: 'ВЛАДЕЛЕЦ ∞', mic: 'Нажми для записи голоса', rec: 'Говори... Нажми ещё раз', stt: 'Распознаю речь...', hint: 'Или напиши запрос текстом ниже', ph: 'Спроси что угодно или напиши «сделай фото...»', btn: 'Запустить Veyloq', wait: 'Думаю и создаю...', ver: '✓ Выполнено Veyloq', share: '📤 Поделиться', admin: '⚙️ Админ' },
  en: { sub: 'Collective AI Agent', skills: 'Skills', ok: 'Active', free: '2 Free', owner: 'OWNER ∞', mic: 'Tap for Voice Input', rec: 'Listening... Tap again', stt: 'Transcribing...', hint: 'Or type your request below', ph: 'Ask anything or type "draw a photo of..."', btn: 'Run Veyloq Agent', wait: 'Processing...', ver: '✓ Done by Veyloq', share: '📤 Share', admin: '⚙️ Admin' }
};
export function App() {
  const p = new URLSearchParams(window.location.search);
  const [lang, setLang] = useState<'ru' | 'en'>(p.get('lang') === 'en' ? 'en' : 'ru');
  const [uid, setUid] = useState<number>(Number(p.get('uid')) || 0);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRec, setIsRec] = useState(false);
  const [note, setNote] = useState('');
  const [answer, setAnswer] = useState('');
  const imgSt = useState(""); const image = imgSt[0]; const setImage = imgSt[1];
  const [skills, setSkills] = useState(1300);
  const [modal, setModal] = useState<'none' | 'admin' | 'pro'>('none');
  const [stats, setStats] = useState<any>({ users: 1, ids: [OWNER_ID], stars: 0, skills: 1300, price: '100', mode: 'open' });
  const recRef = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const isOwner = uid === OWNER_ID;
  const t = T[lang];

  useEffect(() => {
    const tg = (window as any).Telegram?.WebApp;
    if (tg) { tg.ready(); tg.expand(); const id = tg.initDataUnsafe?.user?.id; if (id) setUid(Number(id)); }
    fetch('/api/stats').then((r) => r.json()).then((d) => { if (d?.skills) setSkills(Number(d.skills)); if (d) setStats(d); }).catch(() => {});
  }, []);

  const runAgent = async (custom?: string) => {
    const q = (custom ?? query).trim();
    if (!q || loading) return;
    setLoading(true); setImage('');
    try {
      const r = await fetch('/api/agent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uid: uid || 'web', query: q, lang }) });
      const d = await r.json();
      setAnswer(d.text || ''); setImage(d.image || '');
      if (d.skills) setSkills(Number(d.skills));
    } catch { setAnswer(lang === 'ru' ? 'Ошибка связи.' : 'Connection error.'); } finally { setLoading(false); }
  };

  const toggleMic = async () => {
    if (isRec && recRef.current) { recRef.current.stop(); setIsRec(false); setNote(t.stt); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream); chunks.current = [];
      rec.ondataavailable = (e) => chunks.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const d = await (await fetch('/api/voice?lang=' + lang, { method: 'POST', body: new Blob(chunks.current, { type: 'audio/webm' }) })).json();
        setNote(''); if (d.text) { setQuery(d.text); runAgent(d.text); }
      };
      recRef.current = rec; rec.start(); setIsRec(true); setNote(t.rec);
    } catch { setNote(t.hint); }
  };

  const adminAction = async (payload: any) => {
    const r = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uid, ...payload }) });
    if (r.ok) { const d = await r.json(); setStats(d); if (d.skills) setSkills(Number(d.skills)); }
  };
  return (
    <div className="min-h-screen bg-[#05070C] text-slate-100 pb-10 font-sans">
      <header className="sticky top-0 z-30 bg-[#0E131F]/90 backdrop-blur border-b border-cyan-500/20 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-emerald-400 text-slate-950 font-bold text-lg flex items-center justify-center">V</div>
          <div>
            <div className="flex items-center gap-1.5 font-bold text-base"><span>Veyloq</span><span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400">Gen #{skills - 870}</span></div>
            <p className="text-[11px] text-slate-400">{t.sub}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setLang(lang === 'ru' ? 'en' : 'ru')} className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-900 border border-cyan-500/40 text-cyan-300">{lang === 'ru' ? '🇷🇺 RU' : '🇬🇧 EN'}</button>
          <button onClick={() => { if (isOwner) fetch('/api/stats').then((r) => r.json()).then(setStats).catch(() => {}); setModal(isOwner ? 'admin' : 'pro'); }} className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-emerald-400 text-slate-950">{isOwner ? t.admin : '★ PRO'}</button>
        </div>
      </header>
      <div className="px-4 pt-3">
        <div className="rounded-xl bg-[#0E131F] border border-slate-800 px-3 py-2 flex justify-between text-[11px] text-slate-300">
          <span>{t.skills}: <strong className="text-cyan-400">{skills}</strong></span>
          <span>GitHub: <strong className="text-emerald-400">{t.ok}</strong></span>
          <span className="text-amber-300 font-semibold">{isOwner ? t.owner : t.free}</span>
        </div>
      </div>
      <main className="px-4 mt-4 space-y-4">
        <section className="rounded-2xl bg-[#0E131F] border border-cyan-500/20 p-5 text-center space-y-4">
          <button onClick={toggleMic} className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center text-slate-950 text-2xl shadow-lg ${isRec ? 'bg-rose-500 animate-pulse' : 'bg-gradient-to-tr from-cyan-500 to-emerald-400'}`}>{isRec ? '⏹' : '🎙'}</button>
          <p className="text-xs text-slate-300">{note || t.mic}</p>
          <textarea rows={3} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.ph} className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 outline-none p-3 text-sm text-white" />
          <button onClick={() => runAgent()} disabled={loading} className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-cyan-500 to-emerald-400 text-slate-950 disabled:opacity-50">{loading ? t.wait : t.btn}</button>
        </section>
        {(answer || image) && (
          <section className="rounded-2xl bg-[#0E131F] border border-emerald-500/30 p-4 space-y-3">
            <div className="flex justify-between items-center text-xs"><span className="text-emerald-400 font-semibold">{t.ver}</span><span className="text-[11px] text-slate-400">FLUX + Llama 3.3</span></div>
            {image && <img src={`data:image/png;base64,${image}`} alt="FLUX" className="w-full rounded-xl border border-cyan-500/30" />}
            {answer && <p className="text-sm text-slate-100 whitespace-pre-line">{answer}</p>}
            <button onClick={() => window.open('https://' + 't.me/share/url?url=https://t.me' + encodeURIComponent(answer.slice(0, 200)))} className="w-full py-2 rounded-xl bg-slate-900 border border-cyan-500/30 text-xs text-cyan-300 font-semibold">{t.share}</button>
          </section>
        )}
      </main>
      {modal === 'admin' && isOwner && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0E131F] border border-amber-500/40 p-5 space-y-3">
            <div className="flex justify-between items-center"><h3 className="font-bold text-base text-amber-300">👑 Админ-панель Veyloq</h3><button onClick={() => setModal('none')} className="text-slate-400 text-lg">✕</button></div>
            <div className="rounded-xl bg-slate-950 p-3 text-xs space-y-1.5">
              <div>💰 Баланс бота: <strong className="text-amber-300">{stats.stars} ★</strong></div>
              <div>👥 Пользователей: <strong className="text-cyan-400">{stats.users} чел.</strong></div>
              <div>💎 Цена PRO: <strong className="text-emerald-400">{stats.price} ★</strong></div>
              <div>🚦 Режим: <strong>{stats.mode === 'open' ? '🟢 Открыт' : '🔴 Закрыт'}</strong></div>
              <div className="pt-1 border-t border-slate-800 text-[11px] text-slate-400 break-all">ID: {(stats.ids || []).join(', ')}</div>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-xs font-bold">
              {['50', '100', '250'].map((pr) => (<button key={pr} onClick={() => adminAction({ price: pr })} className="py-2 rounded-lg bg-slate-900 border border-cyan-500/40 text-cyan-300">Цена {pr} ★</button>))}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button onClick={() => adminAction({ toggleMode: true })} className="py-2 rounded-lg bg-slate-900 border border-amber-500/40 text-amber-300">{stats.mode === 'open' ? '🔴 Закрыть' : '🟢 Открыть'}</button>
              <button onClick={() => adminAction({ boost: true })} className="py-2 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300">⚡ +50 навыков</button>
            </div>
          </div>
        </div>
      )}
      {modal === 'pro' && !isOwner && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0E131F] border border-cyan-500/40 p-5 space-y-3">
            <div className="flex justify-between items-center"><h3 className="font-bold text-base text-cyan-300">★ Veyloq PRO</h3><button onClick={() => setModal('none')} className="text-slate-400 text-lg">✕</button></div>
            <p className="text-xs text-slate-300">Для покупки безлимита за {stats.price} ★ нажмите кнопку «★ PRO» в чате бота.</p>
          </div>
        </div>
      )}
    </div>
  );
}
export default App;
