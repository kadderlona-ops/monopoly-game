import React, { useEffect, useState } from 'react';
import { Award, Check, Dice5, Lock, Palette, Sparkles, Trophy, X } from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { BOARD_THEMES, DICE_SKINS } from '../shared/theme';
import { BoardThemeId, DiceSkinId } from '../shared/types';
import {
  ACHIEVEMENT_LIST,
  isBoardThemeUnlocked,
  isDiceSkinUnlocked,
  isTitleUnlocked,
  PLAYER_TITLES,
  PlayerTitleId,
  ProgressionProfile,
} from '../utils/progression';

interface ProgressionModalProps {
  profile: ProgressionProfile;
  t: TranslationBundle['progression'];
  closeLabel: string;
  onSelectDiceSkin: (skinId: DiceSkinId) => void;
  onSelectBoardTheme: (themeId: BoardThemeId) => void;
  onSelectTitle: (titleId: PlayerTitleId) => void;
  onClose: () => void;
}

export const ProgressionModal: React.FC<ProgressionModalProps> = ({
  profile,
  t,
  closeLabel,
  onSelectDiceSkin,
  onSelectBoardTheme,
  onSelectTitle,
  onClose,
}) => {
  const [tab, setTab] = useState<'stats' | 'achievements' | 'customize'>('stats');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const winRate =
    profile.gamesPlayed > 0
      ? `${Math.round((profile.gamesWon / profile.gamesPlayed) * 100)}%`
      : '—';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0B1120]/84"
      role="dialog"
      aria-modal="true"
      aria-label={t.modalTitle}
      data-testid="progression-modal"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#FFF8EA] dark:bg-[#10172A] border border-[#DCE3F0] dark:border-[#27355A] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#DCE3F0] dark:border-[#27355A] bg-gradient-to-r from-[#6941C6]/15 via-[#3987FF]/10 to-[#24D6C5]/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6941C6] to-[#3987FF] flex items-center justify-center text-[#FFF8EA] shrink-0 shadow">
              <Trophy className="w-4 h-4 text-[#F4C76B]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold font-display truncate text-[#10172A] dark:text-[#FFF8EA]">
                {t.modalTitle}
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                {t.localNotice}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="p-2 rounded-lg text-slate-500 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 flex gap-2 border-b border-[#DCE3F0] dark:border-[#27355A] bg-white/50 dark:bg-[#18223D]/40">
          {([
            { id: 'stats', label: t.tabStats, Icon: Trophy },
            { id: 'achievements', label: t.tabAchievements, Icon: Award },
            { id: 'customize', label: t.tabCustomize, Icon: Palette },
          ] as const).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-3.5 py-2.5 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#3987FF] text-[#6941C6] dark:text-[#F4C76B]'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {tab === 'stats' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: t.gamesPlayed, value: String(profile.gamesPlayed), accent: '#3987FF' },
                { label: t.gamesWon, value: String(profile.gamesWon), accent: '#17B890' },
                { label: t.winRate, value: winRate, accent: '#24D6C5' },
                {
                  label: t.fastestWin,
                  value: profile.fastestWinTurns ? `${profile.fastestWinTurns}T` : '—',
                  accent: '#F4C76B',
                },
                {
                  label: t.bestNetWorth,
                  value: `$${profile.bestNetWorth.toLocaleString()}`,
                  accent: '#F4C76B',
                },
                {
                  label: t.totalEarned,
                  value: `$${profile.totalMoneyEarned.toLocaleString()}`,
                  accent: '#17B890',
                },
                { label: t.propertiesBought, value: String(profile.propertiesBoughtTotal), accent: '#6941C6' },
                { label: t.doublesRolled, value: String(profile.doublesRolledTotal), accent: '#FF786F' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl p-3.5 bg-white dark:bg-[#18223D] border border-[#DCE3F0] dark:border-[#27355A] space-y-1"
                >
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {stat.label}
                  </div>
                  <div
                    className="text-lg font-mono font-bold tabular-nums"
                    style={{ color: stat.accent }}
                  >
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'achievements' && (
            <div className="grid sm:grid-cols-2 gap-3">
              {ACHIEVEMENT_LIST.map((ach) => {
                const isUnlocked = profile.unlockedAchievements.includes(ach.id);
                const meta = t.achievements[ach.id];
                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl p-4 border flex items-start gap-3 transition-colors ${
                      isUnlocked
                        ? 'bg-gradient-to-br from-[#17B890]/12 to-[#24D6C5]/8 border-[#17B890]/50'
                        : 'bg-white/60 dark:bg-[#18223D]/70 border-[#DCE3F0] dark:border-[#27355A] opacity-70'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isUnlocked
                          ? 'bg-[#17B890] text-white'
                          : 'bg-slate-200 dark:bg-[#10172A] text-slate-500'
                      }`}
                    >
                      {isUnlocked ? <Sparkles className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#10172A] dark:text-[#FFF8EA] truncate">
                          {meta.title}
                        </span>
                        <span
                          className={`text-[10px] font-bold shrink-0 ${
                            isUnlocked ? 'text-[#17B890]' : 'text-slate-400'
                          }`}
                        >
                          {isUnlocked ? t.unlockedLabel : t.lockedLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                        {meta.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'customize' && (
            <div className="space-y-5">
              {/* Dice Skins */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Dice5 className="w-3.5 h-3.5 text-[#F4C76B]" />
                  {t.diceSkinsHeading}
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(Object.keys(DICE_SKINS) as DiceSkinId[]).map((skinId) => {
                    const skin = DICE_SKINS[skinId];
                    const unlocked = isDiceSkinUnlocked(profile, skinId);
                    const equipped = profile.selectedDiceSkin === skinId;
                    return (
                      <button
                        key={skinId}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onSelectDiceSkin(skinId)}
                        className={`p-3 rounded-xl border text-start space-y-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          equipped
                            ? 'border-[#3987FF] bg-[#3987FF]/12 ring-2 ring-[#3987FF]/30'
                            : 'border-[#DCE3F0] dark:border-[#27355A] bg-white dark:bg-[#18223D]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="w-6 h-6 rounded-md border flex items-center justify-center shadow-sm"
                            style={{
                              backgroundColor: skin.bodyHex,
                              borderColor: skin.borderHex,
                            }}
                          >
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: skin.onePipHex }}
                            />
                          </span>
                          {!unlocked ? (
                            <Lock className="w-3.5 h-3.5 text-slate-400" />
                          ) : equipped ? (
                            <Check className="w-4 h-4 text-[#17B890]" />
                          ) : null}
                        </div>
                        <div className="text-xs font-bold truncate">{t.skinNames[skinId]}</div>
                        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          {equipped ? t.equippedBadge : unlocked ? t.equipBtn : t.lockedLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Board Themes */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.boardThemesHeading}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((themeId) => {
                    const cfg = BOARD_THEMES[themeId];
                    const unlocked = isBoardThemeUnlocked(profile, themeId);
                    const equipped = profile.selectedBoardTheme === themeId;
                    return (
                      <button
                        key={themeId}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onSelectBoardTheme(themeId)}
                        className={`p-3 rounded-xl border text-start space-y-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          equipped
                            ? 'border-[#24D6C5] bg-[#24D6C5]/12 ring-2 ring-[#24D6C5]/30'
                            : 'border-[#DCE3F0] dark:border-[#27355A] bg-white dark:bg-[#18223D]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-5 h-5 rounded border border-white/30"
                              style={{ backgroundColor: cfg.surfaceHex }}
                            />
                            <span
                              className="w-3 h-5 rounded border border-white/30"
                              style={{ backgroundColor: cfg.accentHex }}
                            />
                          </div>
                          {!unlocked ? (
                            <Lock className="w-3.5 h-3.5 text-slate-400" />
                          ) : equipped ? (
                            <Check className="w-4 h-4 text-[#17B890]" />
                          ) : null}
                        </div>
                        <div className="text-xs font-bold">{t.boardNames[themeId]}</div>
                        <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          {equipped ? t.equippedBadge : unlocked ? t.equipBtn : t.lockedLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Player Titles */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.titlesHeading}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {PLAYER_TITLES.map((item) => {
                    const unlocked = isTitleUnlocked(profile, item.id);
                    const equipped = profile.selectedTitle === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onSelectTitle(item.id)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          equipped
                            ? 'border-[#F4C76B] bg-[#F4C76B]/15 text-[#B45309] dark:text-[#F4C76B]'
                            : 'border-[#DCE3F0] dark:border-[#27355A] bg-white dark:bg-[#18223D]'
                        }`}
                      >
                        {!unlocked && <Lock className="w-3 h-3" />}
                        <span>{t.titleNames[item.id]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
