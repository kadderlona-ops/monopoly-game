import React, { useEffect, useState } from 'react';
import { Award, Cpu, KeyRound, Lock, Plus, RefreshCw, Unlock, Users } from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { GuestProfile, Language, RoomSummary, ThemeMode } from '../shared/types';
import { fetchPublicRooms } from '../utils/api';
import { soundManager } from '../utils/audio';
import { ProgressionProfile } from '../utils/progression';
import { AvatarBadge } from './AvatarBadge';
import { BrandMark } from './BrandMark';
import { ThemeLangControls } from './ThemeLangControls';
import { TokenBadge } from './TokenBadge';

interface LobbyPageProps {
  t: TranslationBundle;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  guest: GuestProfile;
  progression: ProgressionProfile;
  onOpenProgression: () => void;
  onEditProfile: () => void;
  onCreateRoom: (opts: {
    name: string;
    isPublic: boolean;
    maxPlayers: number;
    botCount: number;
    autoStart?: boolean;
  }) => Promise<void>;
  onJoinRoom: (opts: { code?: string; roomId?: string }) => Promise<void>;
  error: string | null;
}

export const LobbyPage: React.FC<LobbyPageProps> = ({
  t,
  language,
  onChangeLanguage,
  theme,
  onToggleTheme,
  guest,
  progression,
  onOpenProgression,
  onEditProfile,
  onCreateRoom,
  onJoinRoom,
  error,
}) => {
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [roomName, setRoomName] = useState(`${guest.nickname}'s Table`);
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [isPublic, setIsPublic] = useState(true);
  const [botCount, setBotCount] = useState(0);
  const [joinCode, setJoinCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadRooms = async () => {
    setLoadingRooms(true);
    try {
      const list = await fetchPublicRooms();
      setRooms(list);
    } catch {
      // ignore transient error
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    void loadRooms();
    const timer = window.setInterval(() => {
      void loadRooms();
    }, 8000);
    return () => window.clearInterval(timer);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    soundManager.unlock();
    soundManager.play('click');
    setSubmitting(true);
    try {
      await onCreateRoom({
        name: roomName.trim() || `${guest.nickname}'s Table`,
        isPublic,
        maxPlayers,
        botCount,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    soundManager.unlock();
    soundManager.play('click');
    setSubmitting(true);
    try {
      await onJoinRoom({ code: joinCode.trim().toUpperCase() });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickSoloBot = async () => {
    soundManager.unlock();
    soundManager.play('click');
    setSubmitting(true);
    try {
      await onCreateRoom({
        name: `${guest.nickname} vs AI`,
        isPublic: false,
        maxPlayers: 4,
        botCount: 2,
        autoStart: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F6FB] dark:bg-[#10172A] text-[#10172A] dark:text-[#FFF8EA]">
      <header className="border-b border-[#DCE3F0] dark:border-[#27355A] bg-[#FFF8EA] dark:bg-[#0B1120]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandMark className="w-8 h-8" />
            <h1 className="text-xl font-bold font-display">{t.lobby.title}</h1>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              data-testid="open-progression-btn"
              onClick={() => {
                soundManager.unlock();
                soundManager.play('click');
                onOpenProgression();
              }}
              className="px-3 py-2 rounded-xl border border-[#F4C76B]/50 bg-[#F4C76B]/12 hover:bg-[#F4C76B]/20 text-xs font-bold text-amber-800 dark:text-[#F4C76B] flex items-center gap-1.5 cursor-pointer"
            >
              <Award className="w-4 h-4" />
              <span>{t.progression.openBtn}</span>
            </button>

            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-[#DCE3F0] dark:border-[#27355A] bg-white dark:bg-[#18223D]">
              <AvatarBadge avatarId={guest.avatarId} color={guest.color} size="xs" />
              <TokenBadge tokenId={guest.tokenId} color={guest.color} size="xs" />
              <div className="flex flex-col leading-tight">
                <span className="text-sm font-bold">{guest.nickname}</span>
                <span className="text-[10px] font-semibold text-[#6941C6] dark:text-[#F4C76B]">
                  {t.progression.titleNames[progression.selectedTitle]}
                </span>
              </div>
              <button
                type="button"
                onClick={onEditProfile}
                className="text-xs font-semibold text-[#3987FF] hover:underline ms-1 cursor-pointer"
              >
                {t.lobby.editProfile}
              </button>
            </div>
            <ThemeLangControls
              language={language}
              onChangeLanguage={onChangeLanguage}
              theme={theme}
              onToggleTheme={onToggleTheme}
            />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {error && (
          <div
            role="alert"
            className="rounded-xl px-4 py-3 bg-[#FF786F]/12 border border-[#FF786F]/40 text-sm font-medium text-[#FF786F]"
          >
            {error}
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Create Room Form */}
          <form
            onSubmit={handleCreate}
            className="lg:col-span-5 rounded-2xl bg-[#FFF8EA] dark:bg-[#18223D] border border-[#DCE3F0] dark:border-[#27355A] p-6 space-y-5 shadow-sm"
          >
            <div className="flex items-center gap-2.5">
              <Plus className="w-5 h-5 text-[#6941C6] dark:text-[#F4C76B]" />
              <h2 className="text-lg font-bold">{t.lobby.createRoom}</h2>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="room-name" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t.lobby.roomName}
              </label>
              <input
                id="room-name"
                type="text"
                maxLength={32}
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCE3F0] dark:border-[#27355A] bg-white dark:bg-[#10172A] text-sm focus:outline-none focus:ring-2 focus:ring-[#24D6C5]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="max-players" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t.lobby.maxPlayers}
                </label>
                <select
                  id="max-players"
                  value={maxPlayers}
                  onChange={(e) => {
                    const nextMax = Number(e.target.value);
                    setMaxPlayers(nextMax);
                    if (botCount >= nextMax) setBotCount(nextMax - 1);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE3F0] dark:border-[#27355A] bg-white dark:bg-[#10172A] text-sm"
                >
                  {[2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="bot-count" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {t.lobby.addBots}
                </label>
                <select
                  id="bot-count"
                  value={botCount}
                  onChange={(e) => setBotCount(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE3F0] dark:border-[#27355A] bg-white dark:bg-[#10172A] text-sm"
                >
                  {Array.from({ length: maxPlayers }, (_, i) => i).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t.lobby.visibility}
              </span>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-[#10172A]">
                <button
                  type="button"
                  onClick={() => setIsPublic(true)}
                  className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    isPublic
                      ? 'bg-white dark:bg-[#27355A] text-[#10172A] dark:text-[#FFF8EA] shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>{t.lobby.publicRoom}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPublic(false)}
                  className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    !isPublic
                      ? 'bg-white dark:bg-[#27355A] text-[#10172A] dark:text-[#FFF8EA] shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{t.lobby.privateRoom}</span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#6941C6] via-[#3987FF] to-[#24D6C5] hover:brightness-110 disabled:opacity-60 text-white text-sm font-bold transition-all cursor-pointer shadow-md"
            >
              {t.lobby.createBtn}
            </button>
          </form>

          {/* Right column: Join by code + Quick Bot + Public Rooms */}
          <div className="lg:col-span-7 space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <form
                onSubmit={handleJoinCode}
                className="rounded-2xl bg-[#FFF8EA] dark:bg-[#18223D] border border-[#DCE3F0] dark:border-[#27355A] p-5 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#F4C76B]" />
                  <h2 className="text-base font-bold">{t.lobby.joinByCode}</h2>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={8}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder={t.lobby.codePlaceholder}
                    aria-label={t.lobby.joinByCode}
                    className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-[#DCE3F0] dark:border-[#27355A] bg-white dark:bg-[#10172A] text-sm font-mono uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-[#24D6C5]"
                  />
                  <button
                    type="submit"
                    disabled={submitting || !joinCode.trim()}
                    className="px-4 py-2.5 rounded-xl bg-[#3987FF] hover:brightness-110 disabled:opacity-50 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.lobby.joinBtn}
                  </button>
                </div>
              </form>

              <div className="rounded-2xl bg-[#FFF8EA] dark:bg-[#18223D] border border-[#DCE3F0] dark:border-[#27355A] p-5 flex flex-col justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[#17B890]" />
                  <h2 className="text-base font-bold">{t.lobby.quickBotMatch}</h2>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleQuickSoloBot}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#17B890] to-[#24D6C5] hover:brightness-110 disabled:opacity-60 text-white text-sm font-bold transition-all cursor-pointer"
                >
                  {t.lobby.quickBotMatch}
                </button>
              </div>
            </div>

            {/* Public Rooms */}
            <div className="rounded-2xl bg-[#FFF8EA] dark:bg-[#18223D] border border-[#DCE3F0] dark:border-[#27355A] p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#6941C6] dark:text-[#24D6C5]" />
                  <h2 className="text-lg font-bold">{t.lobby.publicRoomsTitle}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => void loadRooms()}
                  className="px-3 py-1.5 rounded-lg border border-[#DCE3F0] dark:border-[#27355A] text-xs font-semibold flex items-center gap-1.5 hover:border-[#24D6C5] cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`} />
                  <span>{t.lobby.refresh}</span>
                </button>
              </div>

              {rooms.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                  {t.lobby.noPublicRooms}
                </p>
              ) : (
                <div className="divide-y divide-[#DCE3F0] dark:divide-[#27355A]">
                  {rooms.map((rm) => {
                    const isFull = rm.playerCount >= rm.maxPlayers;
                    const alreadyMember = rm.players.some((p) => p.id === guest.guestId);
                    return (
                      <div
                        key={rm.id}
                        className="py-3.5 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm truncate">{rm.name}</span>
                            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                              {rm.code}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span>{rm.hostName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {rm.playerCount}/{rm.maxPlayers} {t.lobby.playersCount}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className={rm.status === 'waiting' ? 'text-[#17B890] font-medium' : 'text-[#F4C76B] font-medium'}>
                              {rm.status === 'waiting' ? t.lobby.waiting : t.lobby.playing}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex -space-x-2">
                            {rm.players.map((p) => (
                              <AvatarBadge
                                key={p.id}
                                avatarId={p.avatarId}
                                color={p.color}
                                nickname={p.nickname}
                                size="xs"
                              />
                            ))}
                          </div>
                          <button
                            type="button"
                            disabled={submitting || (!alreadyMember && (rm.status !== 'waiting' || isFull))}
                            onClick={() => onJoinRoom({ roomId: rm.id })}
                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#6941C6] to-[#3987FF] hover:brightness-110 disabled:opacity-40 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {t.lobby.joinTable}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
