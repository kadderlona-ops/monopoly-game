import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Award, BarChart3, Home, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { calculatePlayerNetWorth } from '../shared/gameEngine';
import { GameState, ThemeMode } from '../shared/types';
import { soundManager } from '../utils/audio';
import { AchievementId } from '../utils/progression';
import { AvatarBadge } from './AvatarBadge';
import { MatchStatsModal } from './MatchStatsModal';
import { TokenBadge } from './TokenBadge';

interface ResultsScreenProps {
  state: GameState;
  myPlayerId: string;
  t: TranslationBundle['results'];
  progressionT?: TranslationBundle['progression'];
  newlyUnlocked?: AchievementId[];
  onOpenProgression?: () => void;
  theme?: ThemeMode;
  onPlayAgain: () => void;
  onReturnHome: () => void;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  state,
  myPlayerId,
  t,
  progressionT,
  newlyUnlocked = [],
  onOpenProgression,
  theme = 'dark',
  onPlayAgain,
  onReturnHome,
}) => {
  const [statsOpen, setStatsOpen] = useState(false);
  const winner = state.players.find((p) => p.id === state.winnerId) ?? state.players[0];

  const rankedPlayers = [...state.players].sort((a, b) => {
    if (a.id === state.winnerId) return -1;
    if (b.id === state.winnerId) return 1;
    if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
    return calculatePlayerNetWorth(state, b.id) - calculatePlayerNetWorth(state, a.id);
  });

  useEffect(() => {
    const won = winner.id === myPlayerId;
    soundManager.play(won ? 'victory' : 'defeat');
    const reduced =
      document.documentElement.classList.contains('reduced-motion') ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      try {
        void confetti({
          particleCount: 95,
          spread: 75,
          origin: { y: 0.6 },
        });
      } catch {
        // ignore headless confetti fallback
      }
    }
  }, [winner.id, myPlayerId]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[#F3F6FB] dark:bg-[#10172A] text-[#10172A] dark:text-[#FFF8EA]">
      <div className="w-full max-w-3xl rounded-3xl bg-[#FFF8EA] dark:bg-[#18223D] border border-[#DCE3F0] dark:border-[#27355A] shadow-2xl p-6 sm:p-10 space-y-7">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#F4C76B]/18 border border-[#F4C76B]/45">
            <Trophy className="w-7 h-7 text-[#F4C76B]" />
          </div>
          <p className="text-xs font-semibold tracking-wider text-[#6941C6] dark:text-[#F4C76B] uppercase">
            {t.matchComplete}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold font-display">
            {winner.nickname}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {t.winnerLabel} · {state.turnNumber} {t.turnsPlayed}
          </p>
        </div>

        {newlyUnlocked.length > 0 && progressionT && (
          <div className="rounded-2xl p-4 bg-gradient-to-r from-[#17B890]/14 via-[#24D6C5]/12 to-[#F4C76B]/14 border border-[#17B890]/45 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#17B890]">
              <Sparkles className="w-4 h-4" />
              <span>{progressionT.unlockBanner}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {newlyUnlocked.map((achId) => (
                <span
                  key={achId}
                  className="px-3 py-1 rounded-xl bg-white/80 dark:bg-[#10172A] border border-[#17B890]/40 text-xs font-bold text-[#10172A] dark:text-[#FFF8EA]"
                >
                  {progressionT.achievements[achId].title}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-600 dark:text-slate-300">
            {t.rankings}
          </h2>
          <div className="divide-y divide-[#DCE3F0] dark:divide-[#27355A] rounded-2xl border border-[#DCE3F0] dark:border-[#27355A] overflow-hidden">
            {rankedPlayers.map((p, idx) => {
              const netWorth = calculatePlayerNetWorth(state, p.id);
              const ownedCount = Object.values(state.properties).filter(
                (pr) => pr.ownerId === p.id
              ).length;
              return (
                <div
                  key={p.id}
                  className="p-4 bg-white/80 dark:bg-[#10172A]/85 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-sm font-mono font-bold text-slate-500 tabular-nums">
                      #{idx + 1}
                    </span>
                    <AvatarBadge avatarId={p.avatarId} color={p.color} nickname={p.nickname} size="md" />
                    <TokenBadge tokenId={p.tokenId} color={p.color} size="xs" />
                    <div>
                      <div className="font-bold text-sm">{p.nickname}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {ownedCount} {t.propertiesOwned} · {t.rentCollected}: ${p.stats.rentCollected}
                      </div>
                    </div>
                  </div>
                  <div className="text-end">
                    <div className="font-mono font-bold text-sm tabular-nums text-[#17B890]">
                      ${netWorth} {t.netWorth}
                    </div>
                    <div className="text-xs font-mono text-slate-500 tabular-nums">
                      {t.finalCash}: ${p.cash}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-2">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#6941C6] via-[#3987FF] to-[#24D6C5] hover:brightness-110 text-white text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-md"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.playAgain}</span>
          </button>
          <button
            type="button"
            data-testid="open-stats-btn"
            onClick={() => setStatsOpen(true)}
            className="px-5 py-3 rounded-xl border border-[#24D6C5]/50 bg-[#24D6C5]/12 hover:bg-[#24D6C5]/22 text-teal-800 dark:text-[#24D6C5] text-sm font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BarChart3 className="w-4 h-4" />
            <span>{t.viewStatistics}</span>
          </button>
          {onOpenProgression && progressionT && (
            <button
              type="button"
              onClick={onOpenProgression}
              className="px-5 py-3 rounded-xl border border-[#F4C76B]/50 bg-[#F4C76B]/12 hover:bg-[#F4C76B]/22 text-amber-800 dark:text-[#F4C76B] text-sm font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Award className="w-4 h-4" />
              <span>{progressionT.openBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onReturnHome}
            className="px-6 py-3 rounded-xl border border-[#DCE3F0] dark:border-[#27355A] hover:border-[#3987FF] text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>{t.returnHome}</span>
          </button>
        </div>
      </div>

      {statsOpen && (
        <MatchStatsModal
          state={state}
          t={t}
          theme={theme}
          onClose={() => setStatsOpen(false)}
        />
      )}
    </div>
  );
};
