import React from 'react';
import { Sparkles, Zap } from 'lucide-react';
import { VeyloqLogo } from './VeyloqLogo';

interface HeaderProps {
  genNumber: number;
  freeTasks: number;
  proMode: 'none' | 'pack30' | 'unlimited';
  onOpenPaywall: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  genNumber,
  freeTasks,
  proMode,
  onOpenPaywall,
}) => {
  const creditLabel =
    proMode === 'unlimited'
      ? 'Unlimited PRO'
      : proMode === 'pack30'
        ? `${freeTasks} PRO Tasks`
        : `${freeTasks} Free ${freeTasks === 1 ? 'Task' : 'Tasks'}`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#05070C]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 sm:px-5 sm:py-3">
        {/* Left: Brand + Live Gen Badge */}
        <div className="flex items-center gap-2.5">
          <VeyloqLogo className="h-9 w-9 shrink-0" />
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-display text-lg font-bold tracking-tight text-[#F1F5F9] sm:text-xl">
                Veyloq
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[11px] font-medium text-[#10B981]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
                </span>
                Gen #{genNumber} • В сети
              </span>
            </div>
            <span className="hidden text-[11px] text-[#94A3B8] sm:block">
              Collective Self-Evolving AI Voice &amp; Research Mesh
            </span>
          </div>
        </div>

        {/* Right: Credit Counter + PRO Access Button */}
        <div className="flex items-center gap-2">
          {/* Credit Counter */}
          <button
            type="button"
            onClick={onOpenPaywall}
            title="View task credits or upgrade"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors sm:text-xs ${
              freeTasks === 0 && proMode !== 'unlimited'
                ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
                : proMode !== 'none'
                  ? 'border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]'
                  : 'border-white/10 bg-[#0E131F] text-[#E2E8F0] hover:border-[#06B6D4]/40'
            }`}
          >
            <Zap className="h-3.5 w-3.5 text-[#06B6D4]" />
            <span>{creditLabel}</span>
          </button>

          {/* Glowing 👑 Админ-панель (Безлимит ∞) Button */}
          <button
            type="button"
            onClick={onOpenPaywall}
            className="group relative inline-flex items-center gap-1.5 overflow-hidden rounded-lg border border-[#06B6D4]/50 bg-gradient-to-r from-[#06B6D4]/20 via-[#0E131F] to-[#10B981]/20 px-2.5 py-1.5 text-[11px] font-semibold text-[#F1F5F9] shadow-[0_0_20px_-4px_rgba(6,182,212,0.55)] transition-all hover:border-[#06B6D4] hover:shadow-[0_0_26px_-2px_rgba(6,182,212,0.75)] active:scale-[0.98] sm:px-3 sm:text-xs"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-full"
            />
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#06B6D4]" />
            <span className="whitespace-nowrap">
              {proMode === 'unlimited'
                ? 'PRO Активен ★'
                : '👑 Админ-панель (Безлимит ∞)'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
