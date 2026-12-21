let currentAudio: HTMLAudioElement | null = null;

export function playNeuralCue(type: "listen" | "step" | "complete") {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = type === "listen" ? 520 : type === "complete" ? 780 : 620;
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  } catch {}
}

export function speakVoiceScript(text: string, speed = 1, onEnd?: () => void) {
  stopVoiceScript();
  if (!text || /^Veyloq (decomposed|analyzed|synthesized)/i.test(text.trim())) return;
  try {
    const isRu = /[а-яА-ЯёЁ]/.test(text);
    const lang = isRu ? "ru" : "en";
    const url = "/api/tts?lang=" + lang + "&text=" + encodeURIComponent(text.slice(0, 450));
    const audio = new Audio(url);
    audio.loop = false;
    audio.playbackRate = speed || 1;
    audio.onended = () => { if (onEnd) onEnd(); };
    audio.onerror = () => { if (onEnd) onEnd(); };
    currentAudio = audio;
    audio.play().catch(() => { if (onEnd) onEnd(); });
  } catch {
    if (onEnd) onEnd();
  }
}

export function stopVoiceScript() {
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {}
    currentAudio = null;
  }
}
