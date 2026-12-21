import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Volume2,
  VolumeX,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Sparkles,
  Link2,
  X,
  GitBranch,
} from 'lucide-react';
import { ExecutionStep } from '../types/veyloq';
import { QUICK_PROMPTS } from '../data/mockScenarios';

interface VoiceTaskConsoleProps {
  isListening: boolean;
  isProcessing: boolean;
  voiceReplyEnabled: boolean;
  inputValue: string;
  liveTranscript: string;
  steps: ExecutionStep[];
  hasRunOnce: boolean;
  skillsLearned: number;
  onToggleVoiceReply: () => void;
  onChangeInput: (val: string) => void;
  onStartListening: () => void;
  onStopListening: () => void;
  onRunTask: (query: string, mode: 'voice' | 'text') => void;
}

const WAVE_BAR_COUNT = 28;

export const VoiceTaskConsole: React.FC<VoiceTaskConsoleProps> = ({
  isListening,
  isProcessing,
  voiceReplyEnabled,
  inputValue,
  liveTranscript,
  steps,
  hasRunOnce,
  skillsLearned,
  onToggleVoiceReply,
  onChangeInput,
  onStartListening,
  onStopListening,
  onRunTask,
}) => {
  const [waveHeights, setWaveHeights] = useState<number[]>(() =>
    Array.from({ length: WAVE_BAR_COUNT }, (_, i) => {
      const center = WAVE_BAR_COUNT / 2;
      const dist = Math.abs(i - center) / center;
      return Math.max(0.18, 0.72 - dist * 0.5);
    })
  );
  const animFrameRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Smooth 60fps reactive soundwave animation for idle, listening, and processing states
  useEffect(() => {
    let tick = 0;
    const animate = () => {
      tick += isListening ? 0.22 : isProcessing ? 0.16 : 0.055;
      setWaveHeights(
        Array.from({ length: WAVE_BAR_COUNT }, (_, i) => {
          const center = (WAVE_BAR_COUNT - 1) / 2;
          const normDist = Math.abs(i - center) / center;
          const envelope = 1 - normDist * 0.65;

          if (isListening) {
            const waveA = Math.sin(tick * 1.4 + i * 0.55);
            const waveB = Math.cos(tick * 2.1 - i * 0.35);
            const val = 0.35 + ((waveA + waveB + 2) / 4) * 0.65;
            return Math.min(1, Math.max(0.16, val * envelope));
          }

          if (isProcessing) {
            const pulse = Math.sin(tick * 1.6 + i * 0.42);
            const val = 0.28 + ((pulse + 1) / 2) * 0.55;
            return Math.min(0.92, Math.max(0.15, val * envelope));
          }

          const idleBreath = Math.sin(tick + i * 0.35);
          return Math.max(0.14, (0.22 + ((idleBreath + 1) / 2) * 0.22) * envelope);
        })
      );
      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isListening, isProcessing]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isProcessing) return;
    onRunTask(inputValue.trim(), 'text');
  };

  const handleOrbClick = () => {
    if (isProcessing) return;
    if (isListening) {
      onStopListening();
    } else {
      onStartListening();
    }
  };

  const activeStepIndex = steps.findIndex((s) => s.status === 'active');
  const completedCount = steps.filter((s) => s.status === 'completed').length;
  const pipelineVisible = isProcessing || hasRunOnce || isListening;

  return (
    <section
      aria-label="Voice and Task Console"
      className="mx-auto max-w-3xl px-3.5 pt-3.5 sm:px-5 sm:pt-4"
    >
      <div
        className={`relative overflow-hidden rounded-2xl p-4 transition-all duration-300 sm:p-6 ${
          isListening || isProcessing ? 'veyloq-glass-active' : 'veyloq-glass'
        }`}
      >
        {/* Ambient radial neural aura */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full blur-3xl transition-opacity duration-500 ${
            isListening
              ? 'bg-[#06B6D4]/30 opacity-100'
              : isProcessing
                ? 'bg-[#10B981]/25 opacity-100'
                : 'bg-[#06B6D4]/12 opacity-75'
          }`}
        />

        {/* Central Voice Orb Zone */}
        <div className="relative flex flex-col items-center text-center">
          {/* Interactive Voice Orb */}
          <div className="relative flex items-center justify-center py-2">
            {/* Expanding pulse rings when listening or processing */}
            {(isListening || isProcessing) && (
              <>
                <span className="animate-pulse-ring pointer-events-none absolute h-32 w-32 rounded-full border border-[#06B6D4]/50" />
                <span
                  className="animate-pulse-ring pointer-events-none absolute h-32 w-32 rounded-full border border-[#10B981]/40"
                  style={{ animationDelay: '0.7s' }}
                />
              </>
            )}

            {/* Rotating outer neural rings */}
            <div
              aria-hidden="true"
              className={`animate-orbit-slow pointer-events-none absolute h-32 w-32 rounded-full border border-dashed transition-colors ${
                isListening
                  ? 'border-[#06B6D4]/70'
                  : isProcessing
                    ? 'border-[#10B981]/65'
                    : 'border-[#06B6D4]/25'
              }`}
            />
            <div
              aria-hidden="true"
              className={`animate-orbit-reverse pointer-events-none absolute h-28 w-28 rounded-full border transition-colors ${
                isListening
                  ? 'border-[#10B981]/60'
                  : 'border-white/10'
              }`}
            />

            {/* Main Microphone Orb Button */}
            <button
              type="button"
              onClick={handleOrbClick}
              disabled={isProcessing}
              aria-label={isListening ? 'Stop listening and run task' : 'Нажми, чтобы задать задачу Veyloq'}
              className={`group relative z-10 flex h-24 w-24 flex-col items-center justify-center rounded-full border transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] active:scale-95 disabled:cursor-wait ${
                isListening
                  ? 'border-[#06B6D4] bg-gradient-to-b from-[#06B6D4]/30 via-[#0E131F] to-[#10B981]/25 shadow-[0_0_45px_rgba(6,182,212,0.55)]'
                  : isProcessing
                    ? 'border-[#10B981]/80 bg-gradient-to-b from-[#10B981]/25 via-[#0E131F] to-[#06B6D4]/20 shadow-[0_0_38px_rgba(16,185,129,0.45)]'
                    : 'border-[#06B6D4]/45 bg-gradient-to-b from-[#131C2E] to-[#080C14] shadow-[0_0_30px_-5px_rgba(6,182,212,0.4)] hover:border-[#06B6D4] hover:shadow-[0_0_42px_-2px_rgba(6,182,212,0.65)]'
              }`}
            >
              {isListening ? (
                <Square className="h-7 w-7 fill-[#06B6D4] text-[#06B6D4] transition-transform group-hover:scale-105" />
              ) : isProcessing ? (
                <Loader2 className="h-8 w-8 animate-spin text-[#10B981]" />
              ) : (
                <Mic className="h-8 w-8 text-[#06B6D4] transition-transform duration-200 group-hover:scale-110 group-hover:text-[#22D3EE]" />
              )}
              <span className="mt-1 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                {isListening ? 'Tap Stop' : isProcessing ? 'Running' : 'Voice'}
              </span>
            </button>
          </div>

          {/* Primary Orb Prompt Label */}
          <div className="mt-1.5 flex flex-col items-center gap-1">
            <h1 className="font-display text-base font-semibold tracking-tight text-[#F1F5F9] sm:text-lg">
              {isListening
                ? 'Listening to Voice Stream…'
                : isProcessing
                  ? 'Veyloq Collective Executing…'
                  : 'Нажми, чтобы задать задачу Veyloq'}
            </h1>
            <p className="max-w-md text-xs text-[#94A3B8]">
              {isListening
                ? liveTranscript || 'Speak naturally — transcribing into collective research mesh'
                : `Коллективный ИИ-интеллект на базе ${skillsLearned.toLocaleString()}+ самообучающихся навыков роя`}
            </p>
          </div>

          {/* Live Animated Sound Wave Visualizer */}
          <div
            aria-hidden="true"
            className="mt-3 flex h-8 w-full max-w-xs items-center justify-center gap-[3px]"
          >
            {waveHeights.map((h, idx) => {
              const isMid = idx > 7 && idx < WAVE_BAR_COUNT - 8;
              return (
                <span
                  key={idx}
                  className={`w-[3px] rounded-full transition-colors duration-150 ${
                    isListening
                      ? isMid
                        ? 'bg-[#06B6D4] shadow-[0_0_8px_rgba(6,182,212,0.8)]'
                        : 'bg-[#10B981]/85'
                      : isProcessing
                        ? 'bg-[#10B981]'
                        : 'bg-[#06B6D4]/45'
                  }`}
                  style={{
                    height: `${Math.round(h * 28)}px`,
                  }}
                />
              );
            })}
          </div>

          {/* Toggle: Reply with Voice Note: ON */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onToggleVoiceReply}
              role="switch"
              aria-checked={voiceReplyEnabled}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                voiceReplyEnabled
                  ? 'border-[#10B981]/45 bg-[#10B981]/12 text-[#E2E8F0] shadow-[0_0_16px_-4px_rgba(16,185,129,0.45)]'
                  : 'border-white/10 bg-[#05070C]/60 text-[#94A3B8] hover:border-white/20'
              }`}
            >
              {voiceReplyEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-[#10B981]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-[#64748B]" />
              )}
              <span>
                Reply with Voice Note:{' '}
                <strong
                  className={`font-mono ${
                    voiceReplyEnabled ? 'text-[#10B981]' : 'text-[#94A3B8]'
                  }`}
                >
                  {voiceReplyEnabled ? 'ON' : 'OFF'}
                </strong>
              </span>
              <span
                className={`ml-0.5 inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                  voiceReplyEnabled ? 'bg-[#10B981]' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`h-3 w-3 rounded-full bg-[#05070C] transition-transform ${
                    voiceReplyEnabled ? 'translate-x-3' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>

        {/* Smart Text Input Box + Запустить Veyloq Агента CTA */}
        <form onSubmit={handleFormSubmit} className="mt-5">
          <div className="group relative flex flex-col gap-2 rounded-xl border border-white/10 bg-[#05070C]/85 p-1.5 transition-colors focus-within:border-[#06B6D4]/60 focus-within:shadow-[0_0_24px_-6px_rgba(6,182,212,0.4)] sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-2 pl-2.5">
              <Link2 className="h-4 w-4 shrink-0 text-[#64748B] group-focus-within:text-[#06B6D4]" />
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => onChangeInput(e.target.value)}
                disabled={isProcessing}
                placeholder="Напиши вопрос, задачу или вставь ссылку..."
                aria-label="Or paste any link, news, or task"
                className="w-full bg-transparent py-2 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none disabled:opacity-60"
              />
              {inputValue && !isProcessing && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeInput('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear input"
                  className="rounded-md p-1 text-[#64748B] hover:bg-white/5 hover:text-[#F1F5F9]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={!inputValue.trim() || isProcessing}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#06B6D4] to-[#10B981] px-4 py-2.5 text-xs font-semibold text-[#05070C] shadow-[0_0_20px_-4px_rgba(6,182,212,0.65)] transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none sm:text-sm"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Executing…</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Запустить Veyloq Агента</span>
                </>
              )}
            </button>
          </div>

          {/* Quick-Test Example Chips */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#64748B]">
              Try:
            </span>
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={isProcessing || isListening}
                onClick={() => {
                  onChangeInput(item.query);
                  onRunTask(item.query, item.mode);
                }}
                className="rounded-md border border-white/[0.07] bg-[#05070C]/60 px-2 py-1 text-[11px] text-[#94A3B8] transition-colors hover:border-[#06B6D4]/40 hover:text-[#F1F5F9] disabled:opacity-45"
              >
                {item.label}
              </button>
            ))}
          </div>
        </form>

        {/* Live Step-by-Step Execution Animation Pipeline */}
        <div className="mt-4 rounded-xl border border-white/[0.07] bg-[#05070C]/75 p-3 sm:p-3.5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-[11px] font-medium text-[#CBD5E1]">
              <span
                className={`h-2 w-2 rounded-full ${
                  isProcessing
                    ? 'animate-ping bg-[#06B6D4]'
                    : completedCount === steps.length
                      ? 'bg-[#10B981]'
                      : 'bg-[#475569]'
                }`}
              />
              <span>
                {isProcessing
                  ? `Pipeline Active • Step ${Math.max(1, activeStepIndex + 1)}/4`
                  : pipelineVisible && completedCount === steps.length
                    ? 'Execution Pipeline Verified • 4/4 Stages Complete'
                    : `Live Execution Pipeline • ${skillsLearned.toLocaleString()} Skills Ready`}
              </span>
            </div>
            <span className="font-mono text-[10px] text-[#64748B]">
              Auto-GitHub Sync
            </span>
          </div>

          {/* Step-by-step animated chain */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => {
              const isActive = step.status === 'active';
              const isDone = step.status === 'completed';

              return (
                <div
                  key={step.id}
                  className={`relative flex flex-col justify-between overflow-hidden rounded-lg border px-2.5 py-2 transition-all duration-300 ${
                    isActive
                      ? 'border-[#06B6D4]/60 bg-[#06B6D4]/10 shadow-[0_0_18px_-6px_rgba(6,182,212,0.5)]'
                      : isDone
                        ? 'border-[#10B981]/35 bg-[#10B981]/[0.07]'
                        : 'border-white/[0.06] bg-[#0E131F]/45'
                  }`}
                >
                  {/* Animated progress sweep on active step */}
                  {isActive && (
                    <div
                      aria-hidden="true"
                      className="animate-beam pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#06B6D4]/20 to-transparent"
                    />
                  )}

                  <div className="relative flex items-start justify-between gap-1.5">
                    <span
                      className={`text-[11px] font-semibold leading-snug ${
                        isActive
                          ? 'text-[#22D3EE]'
                          : isDone
                            ? 'text-[#F1F5F9]'
                            : 'text-[#94A3B8]'
                      }`}
                    >
                      {step.label}
                    </span>

                    <span className="mt-0.5 shrink-0">
                      {isDone ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                      ) : isActive ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#06B6D4]" />
                      ) : index === steps.length - 1 ? (
                        <GitBranch className="h-3 w-3 text-[#475569]" />
                      ) : (
                        <ArrowRight className="h-3 w-3 text-[#475569]" />
                      )}
                    </span>
                  </div>

                  <div className="relative mt-1.5 flex items-center justify-between font-mono text-[10px]">
                    <span
                      className={`truncate ${
                        isActive
                          ? 'text-[#06B6D4]'
                          : isDone
                            ? 'text-[#10B981]'
                            : 'text-[#64748B]'
                      }`}
                    >
                      {step.sublabel}
                    </span>
                    {step.latencyMs && isDone && (
                      <span className="ml-1 shrink-0 text-[#64748B]">
                        {step.latencyMs}ms
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
