import React, { useState, useEffect, useRef } from 'react';
const OWNER_ID = 847972272;
const TEXTS = {
  ru: { sub: 'Коллективный голосовой ИИ', skills: 'Навыков', ok: 'Активен', free: '2 Бесплатно', owner: 'ВЛАДЕЛЕЦ ∞', mic: 'Нажми для записи голоса', rec: 'Говори... Нажми ещё раз', stt: 'Расшифровываю...', hint: 'Или зажми микрофон прямо в чате бота!', ph: 'Напиши вопрос или вставь новость...', btn: 'Запустить Veyloq', wait: 'Думаю и проверяю...', tts: 'Озвучить ответ', ver: '✓ Проверено ИИ', share: '📤 Поделиться' },
  en: { sub: 'Collective Voice AI Hive', skills: 'Skills', ok: 'Active', free: '2 Free', owner: 'OWNER ∞', mic: 'Tap to Record Voice', rec: 'Listening... Tap again', stt: 'Transcribing...', hint: 'Or hold the mic directly in bot chat!', ph: 'Ask anything or paste news...', btn: 'Run Veyloq Agent', wait: 'Analyzing...', tts: 'Play Voice', ver: '✓ AI Verified', share: '📤 Share' }
};
export function App() {
  const p = new URLSearchParams(window.location.search);
  const [lang, setLang] = useState<'ru' | 'en'>(p.get('lang') === 'en' ? 'en' : 'ru');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRec, setIsRec] = useState(false);
  const [note, setNote] = useState('');
  const [answer, setAnswer] = useState('');
  const [skills, setSkills] = useState(1290);
  const [isOwner, setIsOwner] = useState(p.get('uid') === String(OWNER_ID));
  const [modal, setModal] = useState<'none' | 'pro'>('none');
  const recRef = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const t = TEXTS[lang];

  useEffect(() => {
    const tg = (window as any).Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
      if (tg.initDataUnsafe?.user?.id === OWNER_ID) setIsOwner(true);
    }
  }, []);

  const playTTS = (txt?: string) => {
    const s = txt || answer;
    if (!s) return;
    if (audioRef.current) audioRef.current.pause();
    const a = new Audio('/api/tts?lang=' + lang + '&text=' + encodeURIComponent(s.slice(0, 400)));
    a.loop = false;
    audioRef.current = a;
    a.play().catch(() => {});
  };

  const runAgent = async (custom?: string) => {
    const q = (custom ?? query).trim();
    if (!q || loading) return;
    setLoading(true);
    try {
      const r = await fetch('/api/agent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q, lang }) });
      const d = await r.json();
      setAnswer(d.answer || '');
      setSkills((n) => n + 1);
      playTTS(d.answer);
    } catch { setAnswer(lang === 'ru' ? 'Ошибка сети' : 'Network error'); } finally { setLoading(false); }
  };

  const toggleMic = async () => {
    if (isRec && recRef.current) { recRef.current.stop(); setIsRec(false); setNote(t.stt); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunks.current = [];
      rec.ondataavailable = (e) => chunks.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const d = await (await fetch('/api/voice?lang=' + lang, { method: 'POST', body: new Blob(chunks.current, { type: 'audio/webm' }) })).json();
        setNote('');
        if (d.text) { setQuery(d.text); runAgent(d.text); }
      };
      recRef.current = rec; rec.start(); setIsRec(true); setNote(t.rec);
    } catch { setNote(t.hint); }
  };

  return (
    <div className="min-h-screen bg-[#05070C] text-slate-100 pb-10">
      <header className="sticky top-0 z-30 bg-[#0E131F]/90 backdrop-blur border-b border-cyan-500/20 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-emerald-400 text-slate-950 font-bold flex items-center justify-center">V</div>
          <div>
            <div className="flex items-center gap-1.5 font-bold text-base"><span>Veyloq</span><span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400">Gen #{skills - 866}</span></div>
            <p className="text-[10px] text-slate-400">{t.sub}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setLang(lang === 'ru' ? 'en' : 'ru')} className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-900 border border-cyan-500/40 text-cyan-300">{lang === 'ru' ? '🇷🇺 RU' : '🇬🇧 EN'}</button>
          <button onClick={() => setModal('pro')} className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-emerald-400 text-slate-950">{isOwner ? '⚙️ Админ' : '★ PRO'}</button>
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
          <textarea rows={3} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.ph} className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-sm text-white" />
          <button onClick={() => runAgent()} disabled={loading} className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-cyan-500 to-emerald-400 text-slate-950">{loading ? t.wait : t.btn}</button>
        </section>
        {answer && (
          <section className="rounded-2xl bg-[#0E131F] border border-emerald-500/30 p-4 space-y-3">
            <div className="flex justify-between items-center text-xs"><span className="text-emerald-400 font-semibold">{t.ver}</span><button onClick={() => playTTS()} className="px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 font-semibold">🔊 {t.tts}</button></div>
            <p className="text-sm text-slate-100 whitespace-pre-line">{answer}</p>
          </section>
        )}
      </main>
      {modal === 'pro' && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0E131F] border border-cyan-500/40 p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-base text-amber-300">{isOwner ? '👑 Панель Владельца (Безлимит)' : '★ Veyloq PRO'}</h3>
              <button onClick={() => setModal('none')} className="text-slate-400 text-lg">✕</button>
            </div>
            {isOwner ? (
              <div className="text-xs space-y-2 text-slate-200">
                <p>Ваш ID: <strong className="text-cyan-400">847972272</strong></p>
                <p>Статус: <strong className="text-emerald-400">ВЛАДЕЛЕЦ ∞ — все функции PRO и генерации открыты бесплатно (0 ★).</strong></p>
              </div>
            ) : (
              <p className="text-xs text-slate-300">Для покупки PRO-доступа за 100 ★ закройте это окно и нажмите кнопку «★ PRO» прямо в чате бота.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
export default App;
