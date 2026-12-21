import React, { useMemo, useState } from 'react';
import {
  Play,
  Pause,
  CheckCircle2,
  ShieldCheck,
  ExternalLink,
  GitCommitHorizontal,
  Sparkles,
  Share2,
  ThumbsUp,
  ThumbsDown,
  Layers,
  Terminal,
  Radio,
} from 'lucide-react';
import { AgentResult, FeedbackState, OutputTab } from '../types/veyloq';

interface OutputVoiceCardProps {
  result: AgentResult;
  activeTab: OutputTab;
  onTabChange: (tab: OutputTab) => void;
  isPlaying: boolean;
  playbackTime: number;
  playbackSpeed: 1 | 1.25 | 1.5;
  voiceReplyEnabled: boolean;
  feedback: FeedbackState;
  onTogglePlay: () => void;
  onSeek: (timeSec: number) => void;
  onCycleSpeed: () => void;
  onFeedback: (type: 'up' | 'down', reason?: string) => void;
  onOpenShare: () => void;
}

const PLAYER_BAR_COUNT = 38;

function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

export const OutputVoiceCard: React.FC<OutputVoiceCardProps> = ({
  result,
  activeTab,
  onTabChange,
  isPlaying,
  playbackTime,
  playbackSpeed,
  voiceReplyEnabled,
  feedback,
  onTogglePlay,
  onSeek,
  onCycleSpeed,
  onFeedback,
  onOpenShare,
}) => {
  const [showDislikeReasons, setShowDislikeReasons] = useState(false);
  const [feedbackNote, setFeedbackNote] = useState<string | null>(null);

  const duration = result.voiceDurationSec || 24;
  const progress = Math.min(1, Math.max(0, playbackTime / duration));

  // Deterministic expressive speech waveform heights per result ID
  const waveformBars = useMemo(() => {
    let seed = result.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    return Array.from({ length: PLAYER_BAR_COUNT }, (_, i) => {
      seed = (seed * 9301 + 49297) % 233280;
      const rnd = seed / 233280;
      const phraseEnvelope = Math.abs(Math.sin(i * 0.34)) * 0.48 + 0.32;
      return Math.min(1, Math.max(0.22, phraseEnvelope * 0.7 + rnd * 0.45));
    });
  }, [result.id]);

  const handleThumbUp = () => {
    setShowDislikeReasons(false);
    setFeedbackNote('Positive reward logged • +0.04 skill weight pushed to collective mesh');
    onFeedback('up');
  };

  const handleThumbDown = () => {
    setShowDislikeReasons((prev) => !prev);
  };

  const submitDislikeReason = (reason: string) => {
    setShowDislikeReasons(false);
    setFeedbackNote(`Correction queued (${reason}) • GitHub skill patch scheduled`);
    onFeedback('down', reason);
  };

  return (
    <section
      aria-label="Output and Voice Player Card"
      className="mx-auto max-w-3xl px-3.5 pb-12 pt-3.5 sm:px-5 sm:pt-4"
    >
      <div className="veyloq-glass overflow-hidden rounded-2xl">
        {/* Card Context Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-[#05070C]/50 px-4 py-2.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
                result.isSample
                  ? 'border border-[#06B6D4]/30 bg-[#06B6D4]/10 text-[#06B6D4]'
                  : 'border border-[#10B981]/35 bg-[#10B981]/12 text-[#10B981]'
              }`}
            >
              <Radio className="h-3 w-3" />
              {result.isSample ? 'Collective Briefing' : 'Live Agent Result'}
            </span>
            <p className="truncate font-mono text-[11px] text-[#94A3B8]">
              {result.query}
            </p>
          </div>
          <span className="shrink-0 font-mono text-[10px] text-[#64748B]">
            {result.timestamp}
          </span>
        </div>

        {/* Built-In Audio Player Bar */}
        <div className="border-b border-white/[0.07] bg-gradient-to-r from-[#06B6D4]/[0.08] via-[#0E131F]/80 to-[#10B981]/[0.06] px-4 py-3.5 sm:px-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* Play Button + Status Label */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause Veyloq Voice Reply' : 'Play Veyloq Voice Reply'}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all active:scale-95 ${
                  isPlaying
                    ? 'border-[#10B981] bg-[#10B981] text-[#05070C] shadow-[0_0_22px_rgba(16,185,129,0.6)]'
                    : 'border-[#06B6D4]/60 bg-[#06B6D4]/15 text-[#06B6D4] shadow-[0_0_18px_-4px_rgba(6,182,212,0.5)] hover:bg-[#06B6D4] hover:text-[#05070C]'
                }`}
              >
                {isPlaying ? (
                  <Pause className="h-4.5 w-4.5 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-4.5 w-4.5 fill-current" />
                )}
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#F1F5F9] sm:text-sm">
                    {isPlaying
                      ? `Playing Voice Reply • ${formatSec(playbackTime)} / ${result.voiceDurationLabel}`
                      : `Play Veyloq Voice Reply • ${result.voiceDurationLabel}`}
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-[10px] text-[#94A3B8]">
                  {voiceReplyEnabled
                    ? 'Neural Voice Note Ready • HD 48kHz Stream'
                    : 'Voice Note Auto-Play Muted • Tap Play to listen'}
                </p>
              </div>
            </div>

            {/* Interactive Waveform Scrubber + Speed Control */}
            <div className="flex flex-1 items-center gap-2.5 sm:pl-2">
              <div
                role="slider"
                tabIndex={0}
                aria-label="Audio playback scrubber"
                aria-valuemin={0}
                aria-valuemax={duration}
                aria-valuenow={Math.round(playbackTime)}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                  onSeek(ratio * duration);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') onSeek(Math.min(duration, playbackTime + 3));
                  if (e.key === 'ArrowLeft') onSeek(Math.max(0, playbackTime - 3));
                }}
                className="flex h-9 flex-1 cursor-pointer items-center justify-between gap-[2px] rounded-lg border border-white/[0.06] bg-[#05070C]/70 px-2.5 py-1.5"
              >
                {waveformBars.map((barH, idx) => {
                  const barRatio = idx / (PLAYER_BAR_COUNT - 1);
                  const isFilled = barRatio <= progress;
                  const liveBounce = isPlaying && isFilled ? ((idx + Math.floor(playbackTime * 6)) % 3 === 0 ? 1.15 : 0.92) : 1;

                  return (
                    <span
                      key={idx}
                      className={`w-[3px] rounded-full transition-all duration-150 ${
                        isFilled
                          ? 'bg-gradient-to-t from-[#06B6D4] to-[#10B981] shadow-[0_0_6px_rgba(6,182,212,0.55)]'
                          : 'bg-slate-700/75 hover:bg-slate-500'
                      }`}
                      style={{
                        height: `${Math.min(24, Math.round(barH * 22 * liveBounce))}px`,
                      }}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onCycleSpeed}
                title="Cycle voice playback speed"
                className="shrink-0 rounded-lg border border-white/10 bg-[#05070C]/80 px-2 py-1.5 font-mono text-[11px] font-semibold text-[#CBD5E1] transition-colors hover:border-[#06B6D4]/50 hover:text-[#06B6D4]"
              >
                {playbackSpeed}x
              </button>
            </div>
          </div>
        </div>

        {/* Structured Tabs Bar */}
        <div
          role="tablist"
          aria-label="Agent Output Sections"
          className="flex border-b border-white/[0.07] bg-[#05070C]/40 px-2 pt-2 sm:px-5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'answer'}
            onClick={() => onTabChange('answer')}
            className={`relative flex-1 rounded-t-lg px-3 py-2.5 text-center text-xs font-semibold transition-colors sm:flex-none sm:px-4 sm:text-sm ${
              activeTab === 'answer'
                ? 'bg-[#0E131F] text-[#F1F5F9]'
                : 'text-[#94A3B8] hover:text-[#E2E8F0]'
            }`}
          >
            Direct Answer
            {activeTab === 'answer' && (
              <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[#06B6D4] shadow-[0_0_8px_#06B6D4]" />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'facts'}
            onClick={() => onTabChange('facts')}
            className={`relative flex flex-1 items-center justify-center gap-1.5 rounded-t-lg px-3 py-2.5 text-xs font-semibold transition-colors sm:flex-none sm:px-4 sm:text-sm ${
              activeTab === 'facts'
                ? 'bg-[#0E131F] text-[#F1F5F9]'
                : 'text-[#94A3B8] hover:text-[#E2E8F0]'
            }`}
          >
            <span>Verified Facts</span>
            <span className="rounded-full bg-[#06B6D4]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#06B6D4]">
              {result.verifiedFacts.length}
            </span>
            {activeTab === 'facts' && (
              <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[#06B6D4] shadow-[0_0_8px_#06B6D4]" />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'skill'}
            onClick={() => onTabChange('skill')}
            className={`relative flex flex-1 items-center justify-center gap-1.5 rounded-t-lg px-3 py-2.5 text-xs font-semibold transition-colors sm:flex-none sm:px-4 sm:text-sm ${
              activeTab === 'skill'
                ? 'bg-[#0E131F] text-[#F1F5F9]'
                : 'text-[#94A3B8] hover:text-[#E2E8F0]'
            }`}
          >
            <span className="truncate">New Skill Unlocked</span>
            <span className="rounded-full border border-[#10B981]/40 bg-[#10B981]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#10B981]">
              +1
            </span>
            {activeTab === 'skill' && (
              <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[#10B981] shadow-[0_0_8px_#10B981]" />
            )}
          </button>
        </div>

        {/* Active Tab Body */}
        <div className="p-4 sm:p-5">
          {activeTab === 'answer' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="font-display text-base font-bold leading-snug text-[#F1F5F9] sm:text-lg">
                  {result.directAnswer.headline}
                </h2>
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#10B981]/30 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[11px] font-medium text-[#10B981]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {result.directAnswer.confidence}% Verified
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#05070C]/60 px-2 py-0.5 font-mono text-[11px] text-[#94A3B8]">
                    <Layers className="h-3 w-3 text-[#06B6D4]" />
                    {result.directAnswer.skillsApplied} skills
                  </span>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#CBD5E1]">
                {result.directAnswer.summary}
              </p>

              <div className="rounded-xl border border-white/[0.07] bg-[#05070C]/60 p-3.5">
                <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#06B6D4]">
                  Key Synthesis Takeaways
                </p>
                <ul className="space-y-2">
                  {result.directAnswer.keyTakeaways.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-[#E2E8F0] sm:text-sm">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'facts' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[11px] text-[#94A3B8]">
                  Live primary-source citations validated before voice synthesis
                </p>
                <span className="font-mono text-[11px] text-[#10B981]">
                  0 Hallucinations
                </span>
              </div>

              {result.verifiedFacts.map((fact) => (
                <div
                  key={fact.id}
                  className="rounded-xl border border-white/[0.07] bg-[#05070C]/65 p-3.5 transition-colors hover:border-[#06B6D4]/30"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded border border-[#06B6D4]/30 bg-[#06B6D4]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#06B6D4]">
                      {fact.category}
                    </span>
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <span className="text-[#10B981]">
                        Trust {fact.trustScore}%
                      </span>
                      <span className="text-[#475569]">•</span>
                      <span className="text-[#64748B]">{fact.verifiedAt}</span>
                    </div>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-[#E2E8F0]">
                    {fact.claim}
                  </p>

                  <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.05] pt-2">
                    <span className="text-xs font-medium text-[#94A3B8]">
                      Source: {fact.sourceName}
                    </span>
                    <a
                      href={fact.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-[#06B6D4] hover:underline"
                    >
                      <span>Verify</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'skill' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[#10B981]/35 bg-[#10B981]/[0.08] p-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded bg-[#10B981] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#05070C]">
                      +1 NEW SKILL
                    </span>
                    <span className="font-mono text-xs text-[#10B981]">
                      {result.unlockedSkill.version}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-bold text-[#F1F5F9]">
                    {result.unlockedSkill.skillName}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                    {result.unlockedSkill.description}
                  </p>
                </div>
              </div>

              {/* GitHub Auto-Commit Telemetry */}
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#05070C]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0E131F]/90 px-3.5 py-2">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-[#E2E8F0]">
                    <GitCommitHorizontal className="h-4 w-4 text-[#06B6D4]" />
                    <span className="text-[#06B6D4]">
                      {result.unlockedSkill.commitSha}
                    </span>
                    <span className="hidden text-[#64748B] sm:inline">•</span>
                    <span className="truncate text-[#94A3B8]">
                      {result.unlockedSkill.repoPath}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#10B981]">
                    <Sparkles className="h-3 w-3" />
                    {result.unlockedSkill.nodesSynced.toLocaleString()} nodes synced
                  </span>
                </div>

                <div className="px-3.5 py-2.5">
                  <p className="mb-2 flex items-center gap-1.5 font-mono text-[11px] text-[#94A3B8]">
                    <Terminal className="h-3.5 w-3.5 text-[#10B981]" />
                    <span>{result.unlockedSkill.commitMessage}</span>
                  </p>
                  <pre className="overflow-x-auto rounded-lg border border-white/[0.06] bg-[#080B12] p-3 font-mono text-[11px] leading-relaxed text-[#A5F3FC]">
                    <code>{result.unlockedSkill.codePreview}</code>
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions: Train Veyloq (👍 / 👎) + Share Result Card */}
        <div className="border-t border-white/[0.07] bg-[#05070C]/60 px-4 py-3 sm:px-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            {/* Train Veyloq Feedback */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-medium text-[#CBD5E1]">
                Train Veyloq:
              </span>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleThumbUp}
                  aria-label="Train Veyloq positive feedback"
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all active:scale-95 ${
                    feedback === 'up'
                      ? 'border-[#10B981] bg-[#10B981]/20 text-[#10B981] shadow-[0_0_12px_-3px_rgba(16,185,129,0.5)]'
                      : 'border-white/10 bg-[#0E131F] text-[#CBD5E1] hover:border-[#10B981]/45 hover:text-[#10B981]'
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  <span>👍</span>
                </button>

                <button
                  type="button"
                  onClick={handleThumbDown}
                  aria-label="Train Veyloq negative feedback"
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all active:scale-95 ${
                    feedback === 'down'
                      ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                      : 'border-white/10 bg-[#0E131F] text-[#CBD5E1] hover:border-amber-400/45 hover:text-amber-300'
                  }`}
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                  <span>👎</span>
                </button>
              </div>

              {feedbackNote && (
                <span className="font-mono text-[11px] text-[#10B981]">
                  {feedbackNote}
                </span>
              )}
            </div>

            {/* Prominent Share Result Card Button */}
            <button
              type="button"
              onClick={onOpenShare}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#06B6D4]/55 bg-gradient-to-r from-[#06B6D4]/20 to-[#10B981]/20 px-4 py-2 text-xs font-semibold text-[#F1F5F9] shadow-[0_0_22px_-6px_rgba(6,182,212,0.65)] transition-all hover:border-[#06B6D4] hover:from-[#06B6D4]/30 hover:to-[#10B981]/30 active:scale-[0.98] sm:text-sm"
            >
              <Share2 className="h-4 w-4 text-[#06B6D4]" />
              <span>Share Result Card</span>
            </button>
          </div>

          {/* Inline Training Refinement Picker when 👎 clicked */}
          {showDislikeReasons && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-3 py-2">
              <span className="font-mono text-[11px] text-amber-200">
                What should Veyloq improve?
              </span>
              {['Fact Accuracy', 'More Concise', 'Deeper Citations', 'Voice Tone'].map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => submitDislikeReason(reason)}
                  className="rounded-md border border-amber-400/30 bg-[#05070C]/80 px-2 py-1 font-mono text-[10px] text-amber-100 hover:border-amber-300 hover:bg-amber-400/20"
                >
                  {reason}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
