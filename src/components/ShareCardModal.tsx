import React, { useEffect, useState } from 'react';
import { X, Copy, Check, Download, Send, ShieldCheck, GitCommitHorizontal } from 'lucide-react';
import { AgentResult } from '../types/veyloq';
import { downloadShareCardImage } from '../utils/shareCardExport';
import { VeyloqLogo } from './VeyloqLogo';

interface ShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: AgentResult;
  genNumber: number;
  skillsLearned: number;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({
  isOpen,
  onClose,
  result,
  genNumber,
  skillsLearned,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const shareText = `⚡ Veyloq Gen #${genNumber} (${result.directAnswer.confidence}% Verified)\n\n${result.directAnswer.headline}\n\n+1 Skill Auto-Committed: ${result.unlockedSkill.skillName} (${result.unlockedSkill.commitSha})`;
  const telegramShareUrl = `https://t.me/share/url?url=${encodeURIComponent(
    'https://t.me/VeyloqBot'
  )}&text=${encodeURIComponent(shareText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText}\n\nRun Veyloq: https://t.me/VeyloqBot`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#05070C]/80 p-3 backdrop-blur-md sm:items-center sm:p-5"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="veyloq-glass-active relative z-10 w-full max-w-lg overflow-hidden rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="share-modal-title" className="font-display text-lg font-bold text-[#F1F5F9]">
              Share Veyloq Result Card
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Broadcast verified findings &amp; earn collective node referrals
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="rounded-lg border border-white/10 bg-[#05070C]/70 p-1.5 text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Visual Card Preview */}
        <div className="mt-4 overflow-hidden rounded-xl border border-[#06B6D4]/35 bg-gradient-to-br from-[#0E131F] via-[#070B14] to-[#05070C] p-4 shadow-[0_0_30px_-10px_rgba(6,182,212,0.4)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <VeyloqLogo className="h-6 w-6" />
              <span className="font-display text-sm font-bold text-[#F1F5F9]">Veyloq</span>
              <span className="font-mono text-[10px] text-[#94A3B8]">
                Gen #{genNumber} • {skillsLearned.toLocaleString()} Skills
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[10px] text-[#10B981]">
              <ShieldCheck className="h-3 w-3" />
              {result.directAnswer.confidence}% Verified
            </span>
          </div>

          <h3 className="mt-3 font-display text-sm font-bold leading-snug text-[#F1F5F9] sm:text-base">
            {result.directAnswer.headline}
          </h3>
          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#CBD5E1]">
            {result.directAnswer.summary}
          </p>

          <div className="mt-3 flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#05070C]/80 px-3 py-2 font-mono text-[10px]">
            <span className="flex items-center gap-1.5 text-[#10B981]">
              <GitCommitHorizontal className="h-3.5 w-3.5 text-[#06B6D4]" />
              +1 Skill: {result.unlockedSkill.skillName}
            </span>
            <span className="text-[#06B6D4]">{result.unlockedSkill.commitSha}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <a
            href={telegramShareUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#10B981] px-3 py-2.5 text-xs font-bold text-[#05070C] transition-all hover:brightness-110"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Share Telegram</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#05070C]/80 px-3 py-2.5 text-xs font-semibold text-[#F1F5F9] transition-colors hover:border-[#06B6D4]/50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#10B981]" />
                <span className="text-[#10B981]">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#06B6D4]" />
                <span>Copy Card Text</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => downloadShareCardImage(result, genNumber, skillsLearned)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#06B6D4]/40 bg-[#06B6D4]/10 px-3 py-2.5 text-xs font-semibold text-[#22D3EE] transition-colors hover:bg-[#06B6D4]/20"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
};
