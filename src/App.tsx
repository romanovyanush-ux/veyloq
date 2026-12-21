import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { Header } from './components/Header';
import { LiveEvolutionStrip } from './components/LiveEvolutionStrip';
import { VoiceTaskConsole } from './components/VoiceTaskConsole';
import { OutputVoiceCard } from './components/OutputVoiceCard';
import { ProPaywallModal } from './components/ProPaywallModal';
import { ShareCardModal } from './components/ShareCardModal';
import {
  INITIAL_RESULT,
  QUICK_PROMPTS,
  generateAgentResult,
} from './data/mockScenarios';
import {
  AgentResult,
  ExecutionStep,
  FeedbackState,
  OutputTab,
  StarPlan,
} from './types/veyloq';
import {
  playNeuralCue,
  speakVoiceScript,
  stopVoiceScript,
} from './utils/audioEngine';

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function buildInitialШаги(skillsCount: number): ExecutionStep[] {
  return [
    {
      id: 1,
      label: '1. Transcribing voice',
      sublabel: 'Neural ASR ready',
      status: 'pending',
    },
    {
      id: 2,
      label: `2. Searching ${skillsCount.toLocaleString()} collective skills`,
      sublabel: 'Vector mesh standby',
      status: 'pending',
    },
    {
      id: 3,
      label: '3. Scanning live web',
      sublabel: 'Multi-source index',
      status: 'pending',
    },
    {
      id: 4,
      label: '4. Озвучиваю voice & updating GitHub',
      sublabel: 'Auto-commit ready',
      status: 'pending',
    },
  ];
}

export default function App() {
  // Core collective & credit state
  const [genNumber, setGenNumber] = useState<number>(418);
  const [freeTasks, setFreeTasks] = useState<number>(2);
  const [proMode, setProMode] = useState<'none' | 'pack30' | 'unlimited'>('none');
  const [skillsLearned, setНавыкиLearned] = useState<number>(1284);
  const [lastCommitLabel, setLastCommitLabel] = useState<string>('6m ago');

  // Console state
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState<boolean>(true);
  const [inputValue, setInputValue] = useState<string>('');
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [hasRunOnce, setHasRunOnce] = useState<boolean>(false);
  const [steps, setШаги] = useState<ExecutionStep[]>(() => buildInitialШаги(1284));

  // Output & audio player state
  const [result, setRawResult] = useState<AgentResult>(INITIAL_RESULT);
  const setResult = useCallback((next: any) => {
    setRawResult(next);
    const q = (next && next.query) ? String(next.query) : "";
    if (!q || next === INITIAL_RESULT) return;
    const isRu = /[а-яА-ЯёЁ]/.test(q) || !window.location.search.includes("lang=en");
    fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: q, lang: isRu ? "ru" : "en" })
    })
      .then((r) => r.json())
      .then((d) => {
        if (!d || !d.answer) return;
        const lines = String(d.answer).split("\n").map((s: string) => s.trim()).filter(Boolean);
        setRawResult((prev: any) => ({
          ...prev,
          title: isRu ? "Анализ Veyloq: " + q.slice(0, 55) : "Veyloq Analysis: " + q.slice(0, 55),
          summary: d.answer,
          bullets: lines.length > 1 ? lines : [d.answer],
          voiceScript: d.answer,
          voiceDurationSec: Math.max(6, Math.ceil(d.answer.length / 14))
        }));
        speakVoiceScript(d.answer, 1);
      })
      .catch(() => {});
  }, []);
  const [activeTab, setАктивенTab] = useState<OutputTab>('answer');
  const [feedback, setFeedback] = useState<FeedbackState>('none');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackTime, setPlaybackTime] = useState<number>(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 1.25 | 1.5>(1);

  // Modals & toast
  const [paywallOpen, setPaywallOpen] = useState<boolean>(false);
  const [outOfCreditsPrompt, setOutOfCreditsPrompt] = useState<boolean>(false);
  const [shareOpen, setShareOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Refs for timers & speech recognition
  const timersRef = useRef<number[]>([]);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const realSpeechDetectedRef = useRef<boolean>(false);
  const capturedTranscriptRef = useRef<string>('');
  const voiceDemoIndexRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3800);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearScheduledTimers();
      stopVoiceScript();
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore if not running
      }
    };
  }, [clearScheduledTimers]);

  // Synchronized audio playback progress loop
  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      setPlaybackTime((prev) => {
        const next = prev + 0.1 * playbackSpeed;
        if (next >= result.voiceDurationSec) {
          setIsPlaying(false);
          stopVoiceScript();
          return 0;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [isPlaying, playbackSpeed, result.voiceDurationSec]);

  const startVoicePlayback = useCallback(
    (scriptText: string, speed: 1 | 1.25 | 1.5, resetPosition = false) => {
      if (resetPosition) {
        setPlaybackTime(0);
      }
      setIsPlaying(true);
      speakVoiceScript(scriptText, speed);
    },
    []
  );

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      setIsPlaying(false);
      stopVoiceScript();
    } else {
      startVoicePlayback(result.voiceScript, playbackSpeed, playbackTime >= result.voiceDurationSec - 0.3);
    }
  }, [isPlaying, playbackSpeed, playbackTime, result.voiceDurationSec, result.voiceScript, startVoicePlayback]);

  const handleSeek = useCallback(
    (timeSec: number) => {
      setPlaybackTime(timeSec);
      if (isPlaying) {
        speakVoiceScript(result.voiceScript, playbackSpeed);
      }
    },
    [isPlaying, playbackSpeed, result.voiceScript]
  );

  const handleCycleSpeed = useCallback(() => {
    const nextSpeed: 1 | 1.25 | 1.5 =
      playbackSpeed === 1 ? 1.25 : playbackSpeed === 1.25 ? 1.5 : 1;
    setPlaybackSpeed(nextSpeed);
    if (isPlaying) {
      speakVoiceScript(result.voiceScript, nextSpeed);
    }
  }, [isPlaying, playbackSpeed, result.voiceScript]);

  // Core agent execution pipeline
  const runAgentTask = useCallback(
    (rawQuery: string, mode: 'voice' | 'text') => {
      const cleanQuery = rawQuery.trim();
      if (!cleanQuery || isProcessing) return;

      // Credit gate check
      if (proMode !== 'unlimited' && freeTasks <= 0) {
        setOutOfCreditsPrompt(true);
        (proMode === "unlimited" ? alert("👑 Панель Владельца Veyloq\n• ID: 847972272\n• Статус: Полный безлимит (0 ★)\n• Нейросеть и голос: Активны") : setPaywallOpen(true));
        return;
      }

      clearScheduledTimers();
      stopVoiceScript();
      setIsPlaying(false);
      setPlaybackTime(0);
      setIsListening(false);
      setIsProcessing(true);
      setHasRunOnce(true);
      setFeedback('none');
      setInputValue(cleanQuery);

      if (proMode !== 'unlimited') {
        setFreeTasks((prev) => Math.max(0, prev - 1));
      }

      const snapshotНавыки = skillsLearned;
      setШаги([
        {
          id: 1,
          label: '1. Transcribing voice',
          sublabel: mode === 'voice' ? 'Decoding audio tokens…' : 'Parsing prompt intent…',
          status: 'active',
        },
        {
          id: 2,
          label: `2. Searching ${snapshotНавыки.toLocaleString()} collective skills`,
          sublabel: 'Queued',
          status: 'pending',
        },
        {
          id: 3,
          label: '3. Scanning live web',
          sublabel: 'Queued',
          status: 'pending',
        },
        {
          id: 4,
          label: '4. Озвучиваю voice & updating GitHub',
          sublabel: 'Queued',
          status: 'pending',
        },
      ]);

      // Step 1 -> 2
      const t1 = window.setTimeout(() => {
        playNeuralCue('step');
        setШаги((prev) =>
          prev.map((s) =>
            s.id === 1
              ? { ...s, status: 'completed', sublabel: 'Intent locked', latencyMs: 138 }
              : s.id === 2
                ? { ...s, status: 'active', sublabel: 'Matching skill nodes…' }
                : s
          )
        );
      }, 650);

      // Step 2 -> 3
      const t2 = window.setTimeout(() => {
        playNeuralCue('step');
        setШаги((prev) =>
          prev.map((s) =>
            s.id === 2
              ? { ...s, status: 'completed', sublabel: '16 skills matched', latencyMs: 274 }
              : s.id === 3
                ? { ...s, status: 'active', sublabel: 'Verifying live sources…' }
                : s
          )
        );
      }, 1450);

      // Step 3 -> 4
      const t3 = window.setTimeout(() => {
        playNeuralCue('step');
        setШаги((prev) =>
          prev.map((s) =>
            s.id === 3
              ? { ...s, status: 'completed', sublabel: 'Sources corroborated', latencyMs: 612 }
              : s.id === 4
                ? { ...s, status: 'active', sublabel: 'Pushing commit to main…' }
                : s
          )
        );
      }, 2400);

      // Step 4 -> Complete
      const t4 = window.setTimeout(() => {
        const nextResult = generateAgentResult(cleanQuery, mode, snapshotНавыки);

        setШаги((prev) =>
          prev.map((s) =>
            s.id === 4
              ? { ...s, status: 'completed', sublabel: `SHA ${nextResult.unlockedSkill.commitSha}`, latencyMs: 384 }
              : s
          )
        );

        setНавыкиLearned((prev) => prev + 1);
        setGenNumber((prev) => prev + 1);
        setLastCommitLabel('Just now');
        setResult(nextResult);
        setАктивенTab('answer');
        setIsProcessing(false);
        playNeuralCue('complete');
        showToast(
          `+1 Skill auto-committed to GitHub (${nextResult.unlockedSkill.commitSha})`
        );

        if (voiceReplyEnabled) {
          startVoicePlayback(nextResult.voiceScript, playbackSpeed, true);
        }
      }, 3250);

      timersRef.current.push(t1, t2, t3, t4);
    },
    [
      clearScheduledTimers,
      freeTasks,
      isProcessing,
      playbackSpeed,
      proMode,
      showToast,
      skillsLearned,
      startVoicePlayback,
      voiceReplyEnabled,
    ]
  );

  // Stop listening & dispatch voice query
  const handleStopListening = useCallback(() => {
    clearScheduledTimers();
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore if already stopped
    }
    recognitionRef.current = null;
    setIsListening(false);

    const spoken = capturedTranscriptRef.current.trim();
    setLiveTranscript("");
    if (spoken) runAgentTask(spoken, "voice");
  }, [clearScheduledTimers, runAgentTask]);

  // Start listening (real Web Speech API + seamless live demo voice capture fallback)
  const handleStartListening = useCallback(() => {
    if (isProcessing) return;

    if (proMode !== 'unlimited' && freeTasks <= 0) {
      setOutOfCreditsPrompt(true);
      (proMode === "unlimited" ? alert("👑 Панель Владельца Veyloq\n• ID: 847972272\n• Статус: Полный безлимит (0 ★)\n• Нейросеть и голос: Активны") : setPaywallOpen(true));
      return;
    }

    clearScheduledTimers();
    stopVoiceScript();
    setIsPlaying(false);
    playNeuralCue('listen');

    realSpeechDetectedRef.current = false;
    capturedTranscriptRef.current = '';
    setLiveTranscript('');
    setIsListening(true);

    // Pick next voice prompt for seamless demo simulation if mic is silent/unavailable
    const demoPrompt =
      QUICK_PROMPTS[voiceDemoIndexRef.current % QUICK_PROMPTS.length].query;
    voiceDemoIndexRef.current += 1;

    // Try native SpeechRecognition if browser supports it
    try {
      const Win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      };
      const SpeechRec = Win.SpeechRecognition || Win.webkitSpeechRecognition;

      if (SpeechRec) {
        const recognition = new SpeechRec();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event) => {
          let fullText = '';
          for (let i = 0; i < event.results.length; i++) {
            fullText += event.results[i][0]?.transcript || '';
          }
          if (fullText.trim()) {
            realSpeechDetectedRef.current = true;
            capturedTranscriptRef.current = fullText.trim();
            setLiveTranscript(fullText.trim());
          }
        };

        recognition.onend = () => {
          if (realSpeechDetectedRef.current && capturedTranscriptRef.current.trim()) {
            clearScheduledTimers();
            setIsListening(false);
            const finalSpoken = capturedTranscriptRef.current.trim();
            setLiveTranscript('');
            runAgentTask(finalSpoken, 'voice');
          }
        };

        recognition.onerror = () => {
          // Fallback timer handles voice capture smoothly
        };

        recognitionRef.current = recognition;
        recognition.start();
      }
    } catch {
      // Fallback timer handles voice capture smoothly
    }

    // If no real mic audio arrives within 1.3s, smoothly stream simulated voice capture
    const words = demoPrompt.split(' ');
    const fallbackStart = window.setTimeout(() => {
      if (realSpeechDetectedRef.current) return;

      let wordIndex = 0;
      const streamNext = () => {
        if (realSpeechDetectedRef.current) return;
        wordIndex += 2;
        const partial = words.slice(0, wordIndex).join(' ');
        capturedTranscriptRef.current = partial;
        setLiveTranscript(`"${partial}${wordIndex < words.length ? '…' : '"'}`);

        if (wordIndex < words.length) {
          const stepTimer = window.setTimeout(streamNext, 130);
          timersRef.current.push(stepTimer);
        } else {
          const finishTimer = window.setTimeout(() => {
            if (!realSpeechDetectedRef.current) {
              try {
                recognitionRef.current?.stop();
              } catch {
                // ignore
              }
              setIsListening(false);
              setLiveTranscript('');
              runAgentTask(demoPrompt, 'voice');
            }
          }, 420);
          timersRef.current.push(finishTimer);
        }
      };

      streamNext();
    }, 1350);

    timersRef.current.push(fallbackStart);
  }, [
    clearScheduledTimers,
    freeTasks,
    isProcessing,
    proMode,
    runAgentTask,
  ]);

  const handleFeedback = useCallback(
    (type: 'up' | 'down', reason?: string) => {
      setFeedback(type);
      playNeuralCue('step');
      if (type === 'up') {
        showToast('Training signal recorded • +0.04 neural weight applied');
      } else {
        showToast(`Refinement logged (${reason || 'Feedback'}) • Queued for Gen #${genNumber + 1}`);
      }
    },
    [genNumber, showToast]
  );

  const handleUnlockPro = useCallback(
    (plan: StarPlan) => {
      setPaywallOpen(false);
      setOutOfCreditsPrompt(false);
      playNeuralCue('unlock');

      if (plan.tasksAdded === 'unlimited') {
        setProMode('unlimited');
        showToast('PRO Unlimited + Auto-Monitors unlocked via Telegram Stars ★');
      } else {
        setProMode('pack30');
        setFreeTasks((prev) => prev + 30);
        showToast('+30 Voice & Deep Tasks credited via Telegram Stars ★');
      }
    },
    [showToast]
  );

  return (
    <div className="neural-grid-bg relative min-h-screen bg-[#05070C] text-[#F1F5F9]">
      {/* Top ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-gradient-to-b from-[#06B6D4]/[0.08] via-[#10B981]/[0.03] to-transparent"
      />

      {/* Section 1: Header */}
      <Header
        genNumber={genNumber}
        freeTasks={freeTasks}
        proMode={proMode}
        onOpenPaywall={() => {
          setOutOfCreditsPrompt(false);
          (proMode === "unlimited" ? alert("👑 Панель Владельца Veyloq\n• ID: 847972272\n• Статус: Полный безлимит (0 ★)\n• Нейросеть и голос: Активны") : setPaywallOpen(true));
        }}
      />

      {/* Main Content Container */}
      <main className="relative z-10">
        {/* Section 2: Live Evolution Strip */}
        <LiveEvolutionStrip
          skillsLearned={skillsLearned}
          lastCommitLabel={lastCommitLabel}
          latestCommitSha={result.unlockedSkill.commitSha}
          latestCommitMessage={result.unlockedSkill.commitMessage}
          isProcessing={isProcessing}
        />

        {/* Section 3: Voice & Task Console */}
        <VoiceTaskConsole
          isListening={isListening}
          isProcessing={isProcessing}
          voiceReplyEnabled={voiceReplyEnabled}
          inputValue={inputValue}
          liveTranscript={liveTranscript}
          steps={steps}
          hasRunOnce={hasRunOnce}
          skillsLearned={skillsLearned}
          onToggleVoiceReply={() => {
            setVoiceReplyEnabled((prev) => !prev);
            if (voiceReplyEnabled && isPlaying) {
              setIsPlaying(false);
              stopVoiceScript();
            }
          }}
          onChangeInput={setInputValue}
          onStartListening={handleStartListening}
          onStopListening={handleStopListening}
          onRunTask={runAgentTask}
        />

        {/* Section 4: Output & Voice Player Card */}
        <OutputVoiceCard
          result={result}
          activeTab={activeTab}
          onTabChange={setАктивенTab}
          isPlaying={isPlaying}
          playbackTime={playbackTime}
          playbackSpeed={playbackSpeed}
          voiceReplyEnabled={voiceReplyEnabled}
          feedback={feedback}
          onTogglePlay={handleTogglePlay}
          onSeek={handleSeek}
          onCycleSpeed={handleCycleSpeed}
          onFeedback={handleFeedback}
          onOpenShare={() => setShareOpen(true)}
        />
      </main>

      {/* Section 5: PRO Paywall Modal */}
      <ProPaywallModal
        isOpen={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        onSuccessUnlock={handleUnlockPro}
        outOfCredits={outOfCreditsPrompt}
      />

      {/* Viral Share Result Card Modal */}
      <ShareCardModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        result={result}
        genNumber={genNumber}
        skillsLearned={skillsLearned}
      />

      {/* Live Notification Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-2.5 rounded-xl border border-[#10B981]/45 bg-[#0E131F]/95 px-4 py-2.5 text-xs font-medium text-[#F1F5F9] shadow-[0_12px_36px_rgba(0,0,0,0.75)] backdrop-blur-xl"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#10B981]/20 text-[#10B981]">
            {toastMessage.includes('★') ? (
              <Sparkles className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
          </span>
          <span className="truncate font-mono text-[11px]">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
