import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { BarChart3, Home, RotateCcw, Trophy } from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { calculatePlayerNetWorth } from '../shared/gameEngine';
import { GameState, ThemeMode } from '../shared/types';
import { soundManager } from '../utils/audio';
import { AvatarBadge } from './AvatarBadge';
import { MatchStatsModal } from './MatchStatsModal';

interface ResultsScreenProps {
  state: GameState;
  myPlayerId: string;
  t: TranslationBundle['results'];
  theme?: ThemeMode;
  onPlayAgain: () => void;
  onReturnHome: () => void;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  state,
  myPlayerId,
  t,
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
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-[#F4F7FB] dark:bg-[#0A1124] text-slate-900 dark:text-[#F8FAFC]">
      <div className="w-full max-w-3xl rounded-3xl bg-[#FFFDF9] dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] shadow-2xl p-6 sm:p-10 space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#F5C451]/15 border border-[#F5C451]/40">
            <Trophy className="w-7 h-7 text-[#F5C451]" />
          </div>
          <p className="text-xs font-semibold tracking-wider text-[#F5C451] uppercase">
            {t.matchComplete}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold font-display">
            {winner.nickname}
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#94A3B8]">
            {t.winnerLabel} · {state.turnNumber} {t.turnsPlayed}
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-600 dark:text-[#94A3B8]">
            {t.rankings}
          </h2>
          <div className="divide-y divide-slate-200 dark:divide-[#243258] rounded-2xl border border-slate-200 dark:border-[#243258] overflow-hidden">
            {rankedPlayers.map((p, idx) => {
              const netWorth = calculatePlayerNetWorth(state, p.id);
              const ownedCount = Object.values(state.properties).filter(
                (pr) => pr.ownerId === p.id
              ).length;
              return (
                <div
                  key={p.id}
                  className="p-4 bg-slate-50/70 dark:bg-[#0A1124]/75 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-sm font-mono font-bold text-slate-500 tabular-nums">
                      #{idx + 1}
                    </span>
                    <AvatarBadge avatarId={p.avatarId} color={p.color} nickname={p.nickname} size="md" />
                    <div>
                      <div className="font-bold text-sm">{p.nickname}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {ownedCount} {t.propertiesOwned} · {t.rentCollected}: ${p.stats.rentCollected}
                      </div>
                    </div>
                  </div>
                  <div className="text-end">
                    <div className="font-mono font-bold text-sm tabular-nums text-[#10B981]">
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
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] hover:brightness-110 text-white text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.playAgain}</span>
          </button>
          <button
            type="button"
            data-testid="open-stats-btn"
            onClick={() => setStatsOpen(true)}
            className="px-5 py-3 rounded-xl border border-[#06B6D4]/50 bg-[#06B6D4]/10 hover:bg-[#06B6D4]/20 text-[#0891B2] dark:text-[#67E8F9] text-sm font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BarChart3 className="w-4 h-4" />
            <span>{t.viewStatistics}</span>
          </button>
          <button
            type="button"
            onClick={onReturnHome}
            className="px-6 py-3 rounded-xl border border-slate-300 dark:border-[#243258] hover:border-[#06B6D4] text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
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
