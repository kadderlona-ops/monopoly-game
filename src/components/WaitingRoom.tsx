import React, { useState } from 'react';
import { Check, Copy, Cpu, Crown, Link2, LogOut, Play, Trash2 } from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { GuestProfile, Language, RoomSummary, ThemeMode } from '../shared/types';
import { soundManager } from '../utils/audio';
import { AvatarBadge } from './AvatarBadge';
import { BrandMark } from './BrandMark';
import { ThemeLangControls } from './ThemeLangControls';

interface WaitingRoomProps {
  t: TranslationBundle;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  room: RoomSummary;
  guest: GuestProfile;
  onToggleReady: (ready: boolean) => Promise<void>;
  onAddBot: () => Promise<void>;
  onRemoveBot: (botId: string) => Promise<void>;
  onStartGame: () => Promise<void>;
  onLeaveRoom: () => Promise<void>;
  error: string | null;
}

export const WaitingRoom: React.FC<WaitingRoomProps> = ({
  t,
  language,
  onChangeLanguage,
  theme,
  onToggleTheme,
  room,
  guest,
  onToggleReady,
  onAddBot,
  onRemoveBot,
  onStartGame,
  onLeaveRoom,
  error,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [busy, setBusy] = useState(false);

  const me = room.players.find((p) => p.id === guest.guestId);
  const isHost = Boolean(me?.isHost);
  const allReady = room.players.every((p) => p.isBot || p.isHost || p.isReady);
  const canStart = isHost && room.players.length >= 2 && allReady;

  const copyText = async (text: string, mode: 'code' | 'invite') => {
    soundManager.unlock();
    soundManager.play('click');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard fallback
    }
    if (mode === 'code') {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } else {
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 1800);
    }
  };

  const inviteUrl = `${window.location.origin}/?room=${room.code}`;

  return (
    <div className="min-h-screen bg-[#F4F7FB] dark:bg-[#0A1124] text-slate-900 dark:text-[#F8FAFC]">
      <header className="border-b border-slate-200 dark:border-[#243258] bg-[#FFFDF9] dark:bg-[#101B36]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandMark className="w-8 h-8" />
            <div>
              <h1 className="text-lg font-bold font-display">{room.name}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.waiting.title}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ThemeLangControls
              language={language}
              onChangeLanguage={onChangeLanguage}
              theme={theme}
              onToggleTheme={onToggleTheme}
            />
            <button
              type="button"
              onClick={() => void onLeaveRoom()}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#243258] text-xs font-semibold text-[#FB7185] hover:bg-[#FB7185]/10 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.waiting.leaveRoom}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {error && (
          <div role="alert" className="rounded-xl px-4 py-3 bg-[#FB7185]/10 border border-[#FB7185]/35 text-sm text-[#FB7185]">
            {error}
          </div>
        )}

        {/* Room Code & Invite */}
        <div className="rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t.waiting.roomCode}
            </span>
            <div className="text-3xl font-bold font-mono tracking-[0.2em] text-[#7C3AED] dark:text-[#F5C451] mt-1">
              {room.code}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void copyText(room.code, 'code')}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#243258] hover:border-[#06B6D4] text-xs font-semibold flex items-center gap-2 cursor-pointer"
            >
              {copiedCode ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4" />}
              <span>{copiedCode ? t.waiting.copied : t.waiting.copyCode}</span>
            </button>
            <button
              type="button"
              onClick={() => void copyText(inviteUrl, 'invite')}
              className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-[#162449] hover:bg-slate-700 dark:hover:bg-[#1D3061] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
            >
              {copiedInvite ? <Check className="w-4 h-4 text-[#10B981]" /> : <Link2 className="w-4 h-4" />}
              <span>{copiedInvite ? t.waiting.copied : t.waiting.copyInvite}</span>
            </button>
          </div>
        </div>

        {/* Players List */}
        <div className="rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] p-6 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-bold">
              {t.waiting.playersTitle} ({room.players.length}/{room.maxPlayers})
            </h2>
            {isHost && room.players.length < room.maxPlayers && (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  soundManager.unlock();
                  soundManager.play('click');
                  setBusy(true);
                  try {
                    await onAddBot();
                  } finally {
                    setBusy(false);
                  }
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#243258] hover:border-[#10B981] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5 text-[#10B981]" />
                <span>{t.waiting.addBot}</span>
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {room.players.map((p) => (
              <div
                key={p.id}
                className="rounded-xl p-4 border border-slate-200 dark:border-[#243258] bg-slate-50 dark:bg-[#0A1124] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarBadge avatarId={p.avatarId} color={p.color} nickname={p.nickname} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-sm truncate">{p.nickname}</span>
                      {p.isHost && <Crown className="w-3.5 h-3.5 text-[#F5C451] shrink-0" />}
                      {p.isBot && <Cpu className="w-3.5 h-3.5 text-[#10B981] shrink-0" />}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-[#94A3B8] flex items-center gap-1.5">
                      <span>
                        {p.isHost
                          ? t.waiting.hostBadge
                          : p.isBot
                          ? t.waiting.botBadge
                          : p.isReady
                          ? t.waiting.readyBadge
                          : t.waiting.notReadyBadge}
                      </span>
                      {!p.connected && !p.isBot && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-500">{t.waiting.offlineBadge}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {isHost && p.isBot && (
                  <button
                    type="button"
                    aria-label={`${t.waiting.removeBot} ${p.nickname}`}
                    onClick={() => void onRemoveBot(p.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Action Bar */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800">
            {!isHost && me ? (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  soundManager.unlock();
                  soundManager.play('click');
                  setBusy(true);
                  try {
                    await onToggleReady(!me.isReady);
                  } finally {
                    setBusy(false);
                  }
                }}
                className={`px-6 py-3 rounded-xl text-sm font-bold cursor-pointer transition-colors ${
                  me.isReady
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                    : 'bg-[#10B981] hover:bg-emerald-500 text-white'
                }`}
              >
                {me.isReady ? t.waiting.unready : t.waiting.readyUp}
              </button>
            ) : (
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                {room.players.length < 2
                  ? t.waiting.needTwoPlayers
                  : !allReady
                  ? t.waiting.needAllReady
                  : ''}
              </p>
            )}

            {isHost && (
              <button
                type="button"
                disabled={!canStart || busy}
                onClick={async () => {
                  soundManager.unlock();
                  soundManager.play('click');
                  setBusy(true);
                  try {
                    await onStartGame();
                  } finally {
                    setBusy(false);
                  }
                }}
                className="px-7 py-3 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] hover:brightness-110 disabled:opacity-40 text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>{t.waiting.startGame}</span>
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
