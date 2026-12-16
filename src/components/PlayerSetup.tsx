import React, { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { AVATAR_OPTIONS, PLAYER_COLORS, TOKEN_OPTIONS } from '../shared/boardData';
import { GuestProfile, Language, ThemeMode, TokenType } from '../shared/types';
import { soundManager } from '../utils/audio';
import { AvatarBadge } from './AvatarBadge';
import { BrandMark } from './BrandMark';
import { ThemeLangControls } from './ThemeLangControls';
import { TokenBadge } from './TokenBadge';

const LEGACY_COLOR_MAP: Record<string, string> = {
  '#06B6D4': '#24D6C5',
  '#7C3AED': '#6941C6',
  '#10B981': '#17B890',
  '#F5C451': '#F4C76B',
  '#FB7185': '#FF786F',
  '#3B82F6': '#3987FF',
};

function resolveInitialColor(rawColor?: string): string {
  if (!rawColor) return PLAYER_COLORS[0].hex;
  const mapped = LEGACY_COLOR_MAP[rawColor.toUpperCase()] ?? rawColor;
  return PLAYER_COLORS.some((c) => c.hex === mapped) ? mapped : PLAYER_COLORS[0].hex;
}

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
  onConfirm: (payload: {
    nickname: string;
    avatarId: string;
    tokenId: TokenType;
    color: string;
  }) => void;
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
  const [tokenId, setTokenId] = useState<TokenType>(existingGuest?.tokenId ?? TOKEN_OPTIONS[0].id);
  const [color, setColor] = useState(() => resolveInitialColor(existingGuest?.color));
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
    onConfirm({ nickname: trimmed, avatarId, tokenId, color });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FB] dark:bg-[#10172A] text-[#10172A] dark:text-[#FFF8EA]">
      <div className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackHome}
          className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[#10172A] dark:hover:text-[#FFF8EA] cursor-pointer"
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
          className="w-full max-w-2xl rounded-2xl bg-[#FFF8EA] dark:bg-[#18223D] border border-[#DCE3F0] dark:border-[#27355A] shadow-2xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center gap-4">
            <BrandMark className="w-10 h-10 shrink-0" />
            <div>
              <h1 className="text-2xl font-bold font-display text-[#10172A] dark:text-[#FFF8EA]">
                {t.setup.title}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {t.setup.subtitle}
              </p>
            </div>
          </div>

          {isRestoredSession && existingGuest && (
            <div className="rounded-xl px-4 py-2.5 bg-[#17B890]/12 border border-[#17B890]/35 text-sm text-[#17B890] flex items-center gap-2 font-medium">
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
              <TokenBadge tokenId={tokenId} color={color} size="lg" />
              <input
                id="nickname-input"
                type="text"
                maxLength={20}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={t.setup.nicknamePlaceholder}
                className="flex-1 min-w-0 px-4 py-3 rounded-xl border border-[#DCE3F0] dark:border-[#27355A] bg-white dark:bg-[#10172A] text-[#10172A] dark:text-[#FFF8EA] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#24D6C5]"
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
                        ? 'border-[#24D6C5] bg-[#24D6C5]/12 ring-2 ring-[#24D6C5]/40'
                        : 'border-[#DCE3F0] dark:border-[#27355A] hover:border-[#3987FF]/70'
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

          {/* 3D Token selection */}
          <div className="space-y-2.5">
            <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
              {t.setup.tokenLabel}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {TOKEN_OPTIONS.map((tok) => {
                const selected = tokenId === tok.id;
                return (
                  <button
                    key={tok.id}
                    type="button"
                    aria-label={tok.label[language]}
                    aria-pressed={selected}
                    data-testid={`token-opt-${tok.id}`}
                    onClick={() => {
                      soundManager.unlock();
                      soundManager.play('click');
                      setTokenId(tok.id);
                    }}
                    className={`px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2.5 transition-all cursor-pointer ${
                      selected
                        ? 'border-[#3987FF] bg-[#3987FF]/12 ring-2 ring-[#3987FF]/35 text-[#10172A] dark:text-[#FFF8EA]'
                        : 'border-[#DCE3F0] dark:border-[#27355A] bg-white/60 dark:bg-[#10172A]/60 text-slate-700 dark:text-slate-300 hover:border-[#24D6C5]/70'
                    }`}
                  >
                    <TokenBadge tokenId={tok.id} color={selected ? color : '#475569'} size="sm" />
                    <span className="truncate">{tok.label[language]}</span>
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
                        ? 'border-[#10172A] dark:border-[#FFF8EA] bg-white dark:bg-[#10172A]'
                        : 'border-[#DCE3F0] dark:border-[#27355A] hover:border-slate-400'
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
            <p className="text-sm font-medium text-[#FF786F]" role="alert">
              {localError || error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#6941C6] via-[#3987FF] to-[#24D6C5] hover:brightness-110 disabled:opacity-60 text-white text-base font-bold transition-all shadow-lg cursor-pointer"
          >
            {isSubmitting ? '...' : t.setup.confirm}
          </button>
        </form>
      </main>
    </div>
  );
};
