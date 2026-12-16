import React, { useEffect, useState } from 'react';
import { Cpu, KeyRound, Lock, Plus, RefreshCw, Unlock, Users } from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { GuestProfile, Language, RoomSummary, ThemeMode } from '../shared/types';
import { fetchPublicRooms } from '../utils/api';
import { soundManager } from '../utils/audio';
import { AvatarBadge } from './AvatarBadge';
import { BrandMark } from './BrandMark';
import { ThemeLangControls } from './ThemeLangControls';

interface LobbyPageProps {
  t: TranslationBundle;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  guest: GuestProfile;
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
    <div className="min-h-screen bg-[#F4F7FB] dark:bg-[#0A1124] text-slate-900 dark:text-[#F8FAFC]">
      <header className="border-b border-slate-200 dark:border-[#243258] bg-[#FFFDF9] dark:bg-[#101B36]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandMark className="w-8 h-8" />
            <h1 className="text-xl font-bold font-display">{t.lobby.title}</h1>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#243258] bg-slate-50 dark:bg-[#0A1124]">
              <AvatarBadge avatarId={guest.avatarId} color={guest.color} size="xs" />
              <span className="text-xs text-slate-500 dark:text-slate-400">{t.lobby.welcome}</span>
              <span className="text-sm font-bold">{guest.nickname}</span>
              <button
                type="button"
                onClick={onEditProfile}
                className="text-xs font-semibold text-[#06B6D4] hover:underline ms-1 cursor-pointer"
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
            className="rounded-xl px-4 py-3 bg-red-500/10 border border-red-500/30 text-sm font-medium text-red-600 dark:text-red-400"
          >
            {error}
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Create Room Form */}
          <form
            onSubmit={handleCreate}
            className="lg:col-span-5 rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] p-6 space-y-5 shadow-sm"
          >
            <div className="flex items-center gap-2.5">
              <Plus className="w-5 h-5 text-[#7C3AED]" />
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-[#243258] bg-slate-50 dark:bg-[#0A1124] text-sm focus:outline-none focus:ring-2 focus:ring-[#06B6D4]"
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
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-[#243258] bg-slate-50 dark:bg-[#0A1124] text-sm"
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
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-[#243258] bg-slate-50 dark:bg-[#0A1124] text-sm"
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
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-[#0A1124]">
                <button
                  type="button"
                  onClick={() => setIsPublic(true)}
                  className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    isPublic
                      ? 'bg-white dark:bg-[#162449] text-slate-900 dark:text-white shadow-sm'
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
                      ? 'bg-white dark:bg-[#162449] text-slate-900 dark:text-white shadow-sm'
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
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] hover:brightness-110 disabled:opacity-60 text-white text-sm font-bold transition-all cursor-pointer"
            >
              {t.lobby.createBtn}
            </button>
          </form>

          {/* Right column: Join by code + Quick Bot + Public Rooms */}
          <div className="lg:col-span-7 space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <form
                onSubmit={handleJoinCode}
                className="rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] p-5 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#F5C451]" />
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
                    className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-slate-300 dark:border-[#243258] bg-slate-50 dark:bg-[#0A1124] text-sm font-mono uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-[#06B6D4]"
                  />
                  <button
                    type="submit"
                    disabled={submitting || !joinCode.trim()}
                    className="px-4 py-2.5 rounded-xl bg-[#06B6D4] hover:bg-cyan-500 disabled:opacity-50 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t.lobby.joinBtn}
                  </button>
                </div>
              </form>

              <div className="rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] p-5 flex flex-col justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[#10B981]" />
                  <h2 className="text-base font-bold">{t.lobby.quickBotMatch}</h2>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleQuickSoloBot}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#10B981] to-[#06B6D4] hover:brightness-110 disabled:opacity-60 text-white text-sm font-bold transition-all cursor-pointer"
                >
                  {t.lobby.quickBotMatch}
                </button>
              </div>
            </div>

            {/* Public Rooms */}
            <div className="rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#7C3AED]" />
                  <h2 className="text-lg font-bold">{t.lobby.publicRoomsTitle}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => void loadRooms()}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#243258] text-xs font-semibold flex items-center gap-1.5 hover:border-[#06B6D4] cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`} />
                  <span>{t.lobby.refresh}</span>
                </button>
              </div>

              {rooms.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-[#94A3B8] py-6 text-center">
                  {t.lobby.noPublicRooms}
                </p>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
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
                            <span className="text-xs font-mono text-slate-500 dark:text-[#94A3B8]">
                              {rm.code}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-[#94A3B8]">
                            <span>{rm.hostName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {rm.playerCount}/{rm.maxPlayers} {t.lobby.playersCount}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className={rm.status === 'waiting' ? 'text-emerald-500 font-medium' : 'text-amber-500 font-medium'}>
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
                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] hover:brightness-110 disabled:opacity-40 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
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
