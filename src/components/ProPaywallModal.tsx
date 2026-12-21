import React, { useEffect, useState } from 'react';
import { X, Check, Sparkles, Shield, Loader2, Zap } from 'lucide-react';
import { STAR_PLANS } from '../data/mockScenarios';
import { StarPlan } from '../types/veyloq';

interface ProPaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessUnlock: (plan: StarPlan) => void;
  outOfCredits?: boolean;
}

const TelegramStarIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="tg-star-grad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
    </defs>
    <path
      d="M12 2.4L14.85 8.2L21.25 9.13L16.62 13.64L17.71 20.02L12 17.01L6.29 20.02L7.38 13.64L2.75 9.13L9.15 8.2L12 2.4Z"
      fill="url(#tg-star-grad)"
    />
  </svg>
);

export const ProPaywallModal: React.FC<ProPaywallModalProps> = ({
  isOpen,
  onClose,
  onSuccessUnlock,
  outOfCredits = false,
}) => {
  const [selectedId, setSelectedId] = useState<'starter' | 'unlimited'>('unlimited');
  const [isPaying, setIsPaying] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPaying) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isPaying, onClose]);

  if (!isOpen) return null;

  const selectedPlan = STAR_PLANS.find((p) => p.id === selectedId) || STAR_PLANS[1];

  const handleCheckout = () => {
    setIsPaying(true);
    // Support Telegram Mini App WebApp API gracefully when embedded in Telegram
    const tg = (window as unknown as { Telegram?: { WebApp?: { HapticFeedback?: { notificationOccurred?: (t: string) => void } } } }).Telegram?.WebApp;
    tg?.HapticFeedback?.notificationOccurred?.('success');

    setTimeout(() => {
      setIsPaying(false);
      onSuccessUnlock(selectedPlan);
    }, 950);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-paywall-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#05070C]/80 p-3 backdrop-blur-md sm:items-center sm:p-5"
    >
      {/* Click outside backdrop */}
      <div
        className="fixed inset-0"
        onClick={() => {
          if (!isPaying) onClose();
        }}
        aria-hidden="true"
      />

      <div className="veyloq-glass-active relative z-10 w-full max-w-xl overflow-hidden rounded-2xl p-5 sm:p-6">
        {/* Glow accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-52 w-52 rounded-full bg-[#06B6D4]/20 blur-3xl"
        />

        {/* Modal Header */}
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#06B6D4]/35 bg-[#06B6D4]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#06B6D4]">
              <Sparkles className="h-3 w-3" />
              Telegram Mini App • Instant Unlock
            </div>
            <h2
              id="pro-paywall-title"
              className="mt-2 font-display text-xl font-bold text-[#F1F5F9] sm:text-2xl"
            >
              {outOfCredits ? 'Free Tasks Depleted — Upgrade Veyloq' : 'Unlock Veyloq PRO Access'}
            </h2>
            <p className="mt-1 text-xs text-[#94A3B8] sm:text-sm">
              Fuel the collective research mesh with Telegram Stars. Instant activation, zero subscriptions.
            </p>
          </div>

          <button
            type="button"
            disabled={isPaying}
            onClick={onClose}
            aria-label="Close PRO Paywall modal"
            className="rounded-lg border border-white/10 bg-[#05070C]/70 p-1.5 text-[#94A3B8] transition-colors hover:border-white/25 hover:text-[#F1F5F9] disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Pricing Cards Grid */}
        <div className="relative mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {STAR_PLANS.map((plan) => {
            const isSelected = plan.id === selectedId;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setSelectedId(plan.id)}
                className={`relative flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                  isSelected
                    ? 'border-[#06B6D4] bg-gradient-to-b from-[#06B6D4]/15 to-[#05070C]/90 shadow-[0_0_26px_-6px_rgba(6,182,212,0.55)]'
                    : 'border-white/10 bg-[#05070C]/65 hover:border-white/25'
                }`}
              >
                {plan.badge && (
                  <span className="absolute -top-2.5 right-3 rounded-full border border-[#10B981]/50 bg-[#10B981] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#05070C]">
                    {plan.badge}
                  </span>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5">
                      <TelegramStarIcon className="h-5 w-5" />
                      <span className="font-display text-xl font-bold text-[#F1F5F9]">
                        {plan.stars} Stars
                      </span>
                    </div>
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        isSelected
                          ? 'border-[#06B6D4] bg-[#06B6D4] text-[#05070C]'
                          : 'border-white/20 bg-transparent'
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                  </div>

                  <p className="mt-1.5 font-display text-sm font-semibold text-[#06B6D4]">
                    {plan.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                    {plan.subtitle}
                  </p>
                </div>

                <ul className="mt-3.5 space-y-1.5 border-t border-white/[0.08] pt-3">
                  {plan.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2 text-[11px] text-[#CBD5E1]">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        {/* Primary Checkout CTA */}
        <div className="relative mt-5 space-y-2.5">
          <button
            type="button"
            onClick={handleCheckout}
            disabled={isPaying}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#10B981] px-5 py-3 text-sm font-bold text-[#05070C] shadow-[0_0_28px_-4px_rgba(6,182,212,0.7)] transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-65"
          >
            {isPaying ? (
              <>
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
                <span>Confirming {selectedPlan.stars} Telegram Stars…</span>
              </>
            ) : (
              <>
                <TelegramStarIcon className="h-4.5 w-4.5" />
                <span>Pay with Telegram Stars ({selectedPlan.stars} ★)</span>
              </>
            )}
          </button>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-[10px] text-[#64748B]">
            <span className="inline-flex items-center gap-1">
              <Shield className="h-3 w-3 text-[#10B981]" />
              Native Telegram Stars Escrow
            </span>
            <span className="inline-flex items-center gap-1">
              <Zap className="h-3 w-3 text-[#06B6D4]" />
              Instant Wallet Sync
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
