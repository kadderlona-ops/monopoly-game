import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Briefcase,
  CheckCircle2,
  Coins,
  Crown,
  Flame,
  Gift,
  Hammer,
  KeyRound,
  Lock,
  Sparkles,
  TrainFront,
  X,
  Zap,
} from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { CardIconType, Language, PlayerState } from '../shared/types';

export interface DisplayableCard {
  deck: 'chance' | 'community';
  cardId: string;
  icon?: CardIconType;
  titles: Record<Language, string>;
  descriptions: Record<Language, string>;
  effectSummary?: Record<Language, string>;
  drawnBy: string;
}

interface CardRevealModalProps {
  pendingCard: DisplayableCard;
  drawer: PlayerState | undefined;
  isMyCard: boolean;
  isResolvedPreview?: boolean;
  autoCloseDurationMs?: number;
  language: Language;
  t: TranslationBundle['game'];
  closeLabel: string;
  reducedMotion?: boolean;
  onContinue: () => void;
  onClose: () => void;
}

function renderCardArtwork(icon: CardIconType | undefined, isChance: boolean) {
  const accent = isChance ? 'text-[#F5C451]' : 'text-emerald-300';
  const bg = isChance
    ? 'from-[#7C3AED]/30 via-[#F5C451]/15 to-[#06B6D4]/20 border-[#F5C451]/40'
    : 'from-[#06B6D4]/30 via-[#10B981]/20 to-[#7C3AED]/20 border-[#06B6D4]/40';

  const IconComponent = (() => {
    switch (icon) {
      case 'go':
        return ArrowUpRight;
      case 'property':
        return Crown;
      case 'rail':
        return TrainFront;
      case 'utility':
        return Zap;
      case 'cash_in':
        return Coins;
      case 'cash_out':
        return Flame;
      case 'repairs':
        return Hammer;
      case 'jail':
        return Lock;
      case 'jail_free':
        return KeyRound;
      case 'back':
        return ArrowLeft;
      case 'gift':
        return Gift;
      case 'gala':
        return Award;
      default:
        return isChance ? Sparkles : Briefcase;
    }
  })();

  return (
    <div
      className={`relative mx-auto w-24 h-24 rounded-3xl bg-gradient-to-br ${bg} border-2 flex items-center justify-center shadow-lg`}
    >
      <div className="absolute inset-2 rounded-2xl border border-white/15 pointer-events-none" />
      <IconComponent className={`w-11 h-11 ${accent} drop-shadow`} />
    </div>
  );
}

export const CardRevealModal: React.FC<CardRevealModalProps> = ({
  pendingCard,
  drawer,
  isMyCard,
  isResolvedPreview = false,
  autoCloseDurationMs,
  language,
  t,
  closeLabel,
  reducedMotion = false,
  onContinue,
  onClose,
}) => {
  const [flipped, setFlipped] = useState(reducedMotion || isResolvedPreview);
  const [confirming, setConfirming] = useState(false);
  const [timerStarted, setTimerStarted] = useState(false);

  useEffect(() => {
    setConfirming(false);
    if (reducedMotion || isResolvedPreview) {
      setFlipped(true);
      return;
    }
    setFlipped(false);
    const timer = window.setTimeout(() => setFlipped(true), 210);
    return () => window.clearTimeout(timer);
  }, [pendingCard.cardId, pendingCard.drawnBy, reducedMotion, isResolvedPreview]);

  // Trigger smooth CSS countdown bar when autoCloseDurationMs is active
  useEffect(() => {
    if (!autoCloseDurationMs) {
      setTimerStarted(false);
      return;
    }
    setTimerStarted(false);
    const raf = window.requestAnimationFrame(() => setTimerStarted(true));
    return () => window.cancelAnimationFrame(raf);
  }, [autoCloseDurationMs, pendingCard.cardId, pendingCard.drawnBy]);

  // Escape key closes preview/spectator cards, or confirms & closes active player's card
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isMyCard && !isResolvedPreview) {
        if (!confirming) {
          setConfirming(true);
          onContinue();
        }
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMyCard, isResolvedPreview, confirming, onContinue, onClose]);

  const handleHeaderClose = () => {
    if (isMyCard && !isResolvedPreview) {
      if (!confirming) {
        setConfirming(true);
        onContinue();
      }
      return;
    }
    onClose();
  };

  const isChance = pendingCard.deck === 'chance';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060B18]/80 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={pendingCard.titles[language]}
      data-testid="card-reveal-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget && (!isMyCard || isResolvedPreview)) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md card-flip-scene">
        <div
          className={`card-flip-inner w-full min-h-[420px] ${
            flipped ? 'is-flipped' : ''
          }`}
        >
          {/* Card Back (Visible briefly before 3D flip) */}
          <div
            className={`card-face absolute inset-0 rounded-3xl p-6 flex flex-col items-center justify-center text-center border-2 shadow-2xl ${
              isChance
                ? 'bg-gradient-to-br from-[#3B1D7A] via-[#1B1F4B] to-[#0E1733] border-[#F5C451]/70'
                : 'bg-gradient-to-br from-[#0B4F6C] via-[#0F2C4C] to-[#0B1426] border-[#06B6D4]/70'
            }`}
          >
            <div className="w-full h-full rounded-2xl border border-dashed border-white/25 flex flex-col items-center justify-center gap-4 p-6">
              <div
                className={`w-20 h-20 rounded-full flex items-center justify-center border-2 ${
                  isChance
                    ? 'bg-[#F5C451]/15 border-[#F5C451]/60 text-[#F5C451]'
                    : 'bg-[#06B6D4]/15 border-[#06B6D4]/60 text-[#06B6D4]'
                }`}
              >
                {isChance ? (
                  <Sparkles className="w-10 h-10" />
                ) : (
                  <Briefcase className="w-10 h-10" />
                )}
              </div>
              <div className="font-display text-2xl font-bold tracking-wider text-white">
                {isChance ? t.chanceCardTitle : t.communityCardTitle}
              </div>
              <span className="text-xs text-slate-300 tracking-wide">MONOPOLY ONLINE</span>
            </div>
          </div>

          {/* Card Front (Full Design & Instructions) */}
          <div
            className={`card-face card-face-front relative rounded-3xl overflow-hidden border-2 shadow-2xl bg-[#FFFDF9] dark:bg-[#101B36] text-slate-900 dark:text-[#F8FAFC] ${
              isChance
                ? 'border-[#F5C451] shadow-[#7C3AED]/25'
                : 'border-[#06B6D4] shadow-[#06B6D4]/25'
            }`}
          >
            {/* Card Header */}
            <div
              className={`px-5 py-3.5 text-white flex items-center justify-between gap-2 ${
                isChance
                  ? 'bg-gradient-to-r from-[#7C3AED] via-[#6D28D9] to-[#D97706]'
                  : 'bg-gradient-to-r from-[#0891B2] via-[#06B6D4] to-[#10B981]'
              }`}
            >
              <div className="flex items-center gap-2 font-display font-bold text-xs sm:text-sm tracking-wide min-w-0">
                {isChance ? (
                  <Sparkles className="w-4 h-4 text-[#F5C451] shrink-0" />
                ) : (
                  <Briefcase className="w-4 h-4 text-white shrink-0" />
                )}
                <span className="truncate">
                  {isChance ? t.chanceCardTitle : t.communityCardTitle}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {drawer && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold bg-black/25 px-2.5 py-1 rounded-lg">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/80 shrink-0"
                      style={{ backgroundColor: drawer.color }}
                    />
                    <span className="truncate max-w-[95px]">{drawer.nickname}</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleHeaderClose}
                  aria-label={closeLabel}
                  data-testid="card-close-x"
                  className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40 text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Optional Auto-Close Progress Bar for Extended Reading */}
            {autoCloseDurationMs && autoCloseDurationMs > 0 && (
              <div className="h-1 w-full bg-slate-200/70 dark:bg-[#0A1124] overflow-hidden">
                <div
                  className={`h-full ${
                    isChance ? 'bg-[#F5C451]' : 'bg-[#06B6D4]'
                  } transition-all ease-linear`}
                  style={{
                    width: timerStarted ? '0%' : '100%',
                    transitionDuration: `${autoCloseDurationMs}ms`,
                  }}
                />
              </div>
            )}

            {/* Card Body */}
            <div className="p-6 sm:p-7 text-center space-y-5">
              {renderCardArtwork(pendingCard.icon, isChance)}

              <div className="space-y-2">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white leading-tight text-balance">
                  {pendingCard.titles[language]}
                </h2>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-200 leading-relaxed max-w-sm mx-auto">
                  {pendingCard.descriptions[language]}
                </p>
              </div>

              {(pendingCard.effectSummary || isResolvedPreview) && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {pendingCard.effectSummary && (
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0A1124] border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-[#7C3AED] dark:text-[#F5C451]">
                      {pendingCard.effectSummary[language]}
                    </div>
                  )}
                  {isResolvedPreview && (
                    <div className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#10B981]/15 border border-[#10B981]/35 text-xs font-bold text-[#10B981]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t.cardEffectApplied}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="pt-2">
                {isResolvedPreview ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-3 px-6 rounded-xl border border-slate-300 dark:border-[#243258] bg-slate-100 hover:bg-slate-200 dark:bg-[#0A1124] dark:hover:bg-[#192852] text-slate-800 dark:text-white font-bold text-sm transition-colors cursor-pointer"
                  >
                    {closeLabel}
                  </button>
                ) : isMyCard ? (
                  <button
                    type="button"
                    disabled={confirming}
                    onClick={() => {
                      setConfirming(true);
                      onContinue();
                    }}
                    className={`w-full py-3.5 px-6 rounded-xl text-white font-bold text-sm sm:text-base shadow-lg transition-all cursor-pointer disabled:opacity-60 ${
                      isChance
                        ? 'bg-gradient-to-r from-[#7C3AED] to-[#F59E0B] hover:brightness-110'
                        : 'bg-gradient-to-r from-[#06B6D4] to-[#10B981] hover:brightness-110'
                    }`}
                  >
                    {t.continueBtn}
                  </button>
                ) : (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <div className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-[#0A1124] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 dark:text-slate-300">
                      {t.waitingCardConfirm} {drawer?.nickname ?? ''}...
                    </div>
                    <button
                      type="button"
                      onClick={onClose}
                      className="py-2.5 px-5 rounded-xl border border-slate-300 dark:border-[#243258] bg-white hover:bg-slate-100 dark:bg-[#192852] dark:hover:bg-[#243258] text-xs font-bold text-slate-800 dark:text-white transition-colors cursor-pointer shrink-0"
                    >
                      {closeLabel}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
