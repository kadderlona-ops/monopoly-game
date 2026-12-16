import React, { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { AVATAR_OPTIONS, PLAYER_COLORS } from '../shared/boardData';
import { GuestProfile, Language, ThemeMode } from '../shared/types';
import { soundManager } from '../utils/audio';
import { AvatarBadge } from './AvatarBadge';
import { BrandMark } from './BrandMark';
import { ThemeLangControls } from './ThemeLangControls';

interface PlayerSetupProps {
  t: TranslationBundle;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  existingGuest: GuestProfile | null;
  isRestoredSession: boolean;
  isSubmitting: boolean;
  error: string | null;
  onConfirm: (payload: { nickname: string; avatarId: string; color: string }) => void;
  onBackHome: () => void;
}

export const PlayerSetup: React.FC<PlayerSetupProps> = ({
  t,
  language,
  onChangeLanguage,
  theme,
  onToggleTheme,
  existingGuest,
  isRestoredSession,
  isSubmitting,
  error,
  onConfirm,
  onBackHome,
}) => {
  const [nickname, setNickname] = useState(existingGuest?.nickname ?? '');
  const [avatarId, setAvatarId] = useState(existingGuest?.avatarId ?? AVATAR_OPTIONS[0].id);
  const [color, setColor] = useState(existingGuest?.color ?? PLAYER_COLORS[0].hex);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundManager.unlock();
    const trimmed = nickname.trim();
    if (trimmed.length < 2 || trimmed.length > 20) {
      setLocalError(t.setup.nicknameError);
      return;
    }
    setLocalError(null);
    soundManager.play('click');
    onConfirm({ nickname: trimmed, avatarId, color });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] dark:bg-[#0A1124] text-slate-900 dark:text-[#F8FAFC]">
      <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackHome}
          className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.setup.backHome}</span>
        </button>
        <ThemeLangControls
          language={language}
          onChangeLanguage={onChangeLanguage}
          theme={theme}
          onToggleTheme={onToggleTheme}
        />
      </div>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 pb-12">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-2xl rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] shadow-xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center gap-4">
            <BrandMark className="w-10 h-10 shrink-0" />
            <div>
              <h1 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
                {t.setup.title}
              </h1>
              <p className="text-sm text-slate-600 dark:text-[#94A3B8]">
                {t.setup.subtitle}
              </p>
            </div>
          </div>

          {isRestoredSession && existingGuest && (
            <div className="rounded-xl px-4 py-2.5 bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{t.setup.recoverNotice}</span>
            </div>
          )}

          {/* Nickname */}
          <div className="space-y-2">
            <label
              htmlFor="nickname-input"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              {t.setup.nicknameLabel}
            </label>
            <div className="flex items-center gap-3">
              <AvatarBadge avatarId={avatarId} color={color} nickname={nickname || 'Player'} size="lg" />
              <input
                id="nickname-input"
                type="text"
                maxLength={20}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={t.setup.nicknamePlaceholder}
                className="flex-1 px-4 py-3 rounded-xl border border-slate-300 dark:border-[#243258] bg-slate-50 dark:bg-[#0A1124] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#06B6D4]"
                required
              />
            </div>
          </div>

          {/* Avatar selection */}
          <div className="space-y-2.5">
            <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              {t.setup.avatarLabel}
            </span>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
              {AVATAR_OPTIONS.map((av) => {
                const selected = avatarId === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    aria-label={av.label[language]}
                    aria-pressed={selected}
                    onClick={() => {
                      soundManager.unlock();
                      soundManager.play('click');
                      setAvatarId(av.id);
                    }}
                    className={`p-1.5 rounded-xl border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                      selected
                        ? 'border-[#06B6D4] bg-[#06B6D4]/10 ring-2 ring-[#06B6D4]/40'
                        : 'border-slate-200 dark:border-[#243258] hover:border-slate-400 dark:hover:border-slate-500'
                    }`}
                  >
                    <AvatarBadge
                      avatarId={av.id}
                      color={selected ? color : '#475569'}
                      nickname={av.label[language]}
                      size="md"
                    />
                    <span className="text-[10px] font-medium truncate w-full text-center text-slate-700 dark:text-slate-300">
                      {av.label[language]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color selection */}
          <div className="space-y-2.5">
            <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              {t.setup.colorLabel}
            </span>
            <div className="flex flex-wrap gap-2.5">
              {PLAYER_COLORS.map((c) => {
                const selected = color === c.hex;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={c.label[language]}
                    aria-pressed={selected}
                    onClick={() => {
                      soundManager.unlock();
                      soundManager.play('click');
                      setColor(c.hex);
                    }}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                      selected
                        ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: c.hex }}
                      aria-hidden="true"
                    />
                    <span>{c.label[language]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {(localError || error) && (
            <p className="text-sm font-medium text-red-500" role="alert">
              {localError || error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] hover:brightness-110 disabled:opacity-60 text-white text-base font-bold transition-all shadow-lg cursor-pointer"
          >
            {isSubmitting ? '...' : t.setup.confirm}
          </button>
        </form>
      </main>
    </div>
  );
};
