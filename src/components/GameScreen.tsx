import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  Cpu,
  Gavel,
  KeyRound,
  LogOut,
  MessageSquare,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TranslationBundle } from '../i18n/translations';
import { BOARD_SPACES, COLOR_GROUP_HEX } from '../shared/boardData';
import { calculatePlayerNetWorth } from '../shared/gameEngine';
import {
  BoardSpace,
  ChatMessage,
  GameAction,
  GameState,
  Language,
  PendingCardReveal,
  ThemeMode,
  TradeOffer,
} from '../shared/types';
import { AudioSettings, soundManager } from '../utils/audio';
import { AudioSettingsModal } from './AudioSettingsModal';
import { AvatarBadge } from './AvatarBadge';
import { BrandMark } from './BrandMark';
import { CardRevealModal } from './CardRevealModal';
import { GameBoard } from './GameBoard';
import { InfoModal } from './InfoModal';
import { PropertyModal } from './PropertyModal';
import { ThemeLangControls } from './ThemeLangControls';
import { TradeModal } from './TradeModal';

interface GameScreenProps {
  t: TranslationBundle;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  state: GameState;
  myPlayerId: string;
  connected: boolean;
  chatMessages: ChatMessage[];
  audioSettings: AudioSettings;
  onUpdateAudio: (next: Partial<AudioSettings>) => void;
  onSendAction: (action: GameAction) => void;
  onSendChat: (text: string, emoji?: string) => void;
  onLeaveGame: () => void;
  error: string | null;
}

interface FloatingDelta {
  id: string;
  playerId: string;
  amount: number;
}

interface FloatingEmoji {
  id: string;
  playerId: string;
  emoji: string;
}

function makeActionId(): string {
  return `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  t,
  language,
  onChangeLanguage,
  theme,
  onToggleTheme,
  state,
  myPlayerId,
  connected,
  chatMessages,
  audioSettings,
  onUpdateAudio,
  onSendAction,
  onSendChat,
  onLeaveGame,
  error,
}) => {
  const [selectedSpace, setSelectedSpace] = useState<BoardSpace | null>(null);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [tradePartnerId, setTradePartnerId] = useState<string | undefined>(undefined);
  const [counteringTrade, setCounteringTrade] = useState<TradeOffer | null>(null);
  const [showAudioModal, setShowAudioModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'bankrupt' | 'leave' | null>(null);
  const [dismissedCardKey, setDismissedCardKey] = useState<string | null>(null);
  const [lingeringCard, setLingeringCard] = useState<PendingCardReveal | null>(null);
  const [inspectingLastCard, setInspectingLastCard] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [rollingAnim, setRollingAnim] = useState(false);
  const [mobileTab, setMobileTab] = useState<'players' | 'chat' | 'feed'>('players');

  const [displayPositions, setDisplayPositions] = useState<Record<string, number>>(() =>
    Object.fromEntries(state.players.map((p) => [p.id, p.position]))
  );
  const [hoppingPlayerIds, setHoppingPlayerIds] = useState<Record<string, boolean>>({});
  const [justPurchasedSpace, setJustPurchasedSpace] = useState<number | null>(null);
  const [cashDeltas, setCashDeltas] = useState<FloatingDelta[]>([]);
  const [emojiBubbles, setEmojiBubbles] = useState<FloatingEmoji[]>([]);
  const [bankruptShakeIds, setBankruptShakeIds] = useState<Record<string, boolean>>({});
  const [bannerAlert, setBannerAlert] = useState<{
    id: string;
    text: string;
    tone: 'good' | 'warn' | 'bad';
  } | null>(null);

  const prevTurnRef = useRef<number>(state.turnNumber);
  const prevPhaseRef = useRef<string>(state.phase);
  const rollTimerRef = useRef<number | null>(null);
  const isLocalRollingRef = useRef<boolean>(false);
  const prevPendingCardRef = useRef<string | null>(state.pendingCard?.cardId ?? null);
  const lastActiveCardRef = useRef<{ card: PendingCardReveal; key: string } | null>(null);
  const lingeringTimerRef = useRef<number | null>(null);
  const prevPositionsRef = useRef<Record<string, number>>(
    Object.fromEntries(state.players.map((p) => [p.id, p.position]))
  );
  const prevCashRef = useRef<Record<string, number>>(
    Object.fromEntries(state.players.map((p) => [p.id, p.cash]))
  );
  const prevOwnedRef = useRef<Record<string, string | null | undefined>>(
    Object.fromEntries(
      Object.entries(state.properties).map(([idx, prop]) => [idx, prop.ownerId])
    )
  );
  const lastChatIdRef = useRef<string | undefined>(chatMessages[chatMessages.length - 1]?.id);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const me = state.players.find((p) => p.id === myPlayerId);
  const currentPlayer = state.players[state.currentTurnIndex];
  const isMyTurn = currentPlayer?.id === myPlayerId;

  // Escape key closes confirmation dialog
  useEffect(() => {
    if (!confirmAction) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmAction(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmAction]);

  // Step-by-step animated token hopping + bounce effect
  useEffect(() => {
    const timers: number[] = [];
    for (const p of state.players) {
      const prev = prevPositionsRef.current[p.id];
      if (prev === undefined) {
        setDisplayPositions((d) => ({ ...d, [p.id]: p.position }));
      } else if (prev !== p.position) {
        const diff = (p.position - prev + BOARD_SPACES.length) % BOARD_SPACES.length;
        if (diff > 0 && diff <= 12 && !audioSettings.reducedMotion) {
          for (let step = 1; step <= diff; step++) {
            const targetStepPos = (prev + step) % BOARD_SPACES.length;
            const timer = window.setTimeout(() => {
              setDisplayPositions((d) => ({ ...d, [p.id]: targetStepPos }));
              setHoppingPlayerIds((prevHops) => ({ ...prevHops, [p.id]: true }));
              const clearHop = window.setTimeout(() => {
                setHoppingPlayerIds((prevHops) => ({ ...prevHops, [p.id]: false }));
              }, 210);
              timers.push(clearHop);
              soundManager.play('step');
            }, step * 90);
            timers.push(timer);
          }
        } else {
          setDisplayPositions((d) => ({ ...d, [p.id]: p.position }));
        }
      }
      prevPositionsRef.current[p.id] = p.position;
    }
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [state.players, audioSettings.reducedMotion]);

  // Track floating money delta animations + cash-in audio cue
  useEffect(() => {
    const timers: number[] = [];
    for (const p of state.players) {
      const prev = prevCashRef.current[p.id];
      if (prev !== undefined && prev !== p.cash) {
        const diff = p.cash - prev;
        const deltaId = `delta_${p.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        setCashDeltas((list) => [...list.slice(-8), { id: deltaId, playerId: p.id, amount: diff }]);
        if (p.id === myPlayerId && diff > 0) {
          soundManager.play('cash_in');
        }
        const timer = window.setTimeout(() => {
          setCashDeltas((list) => list.filter((d) => d.id !== deltaId));
        }, 2300);
        timers.push(timer);
      }
      prevCashRef.current[p.id] = p.cash;
    }
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [state.players, myPlayerId]);

  // Track property purchase ring bursts
  useEffect(() => {
    let newlyBought: number | null = null;
    for (const [idxStr, prop] of Object.entries(state.properties)) {
      const idx = Number(idxStr);
      if (prop.ownerId && prevOwnedRef.current[idxStr] !== prop.ownerId) {
        newlyBought = idx;
      }
      prevOwnedRef.current[idxStr] = prop.ownerId;
    }
    if (newlyBought !== null && !audioSettings.reducedMotion) {
      setJustPurchasedSpace(newlyBought);
      const timer = window.setTimeout(() => setJustPurchasedSpace(null), 900);
      return () => window.clearTimeout(timer);
    }
  }, [state.properties, audioSettings.reducedMotion]);

  // Play card sound & extend visibility for opponent/bot cards for 8s after resolution
  useEffect(() => {
    const cardKey = state.pendingCard
      ? `${state.pendingCard.cardId}_${state.pendingCard.drawnBy}_${state.turnNumber}`
      : null;

    if (state.pendingCard && cardKey) {
      if (cardKey !== prevPendingCardRef.current) {
        soundManager.play('card');
        setInspectingLastCard(false);
        setLingeringCard(null);
        if (lingeringTimerRef.current) {
          window.clearTimeout(lingeringTimerRef.current);
          lingeringTimerRef.current = null;
        }
      }
      lastActiveCardRef.current = { card: state.pendingCard, key: cardKey };
      prevPendingCardRef.current = cardKey;
      return;
    }

    // Pending card just resolved on server: keep opponent/bot cards readable for 8s unless dismissed
    if (prevPendingCardRef.current && lastActiveCardRef.current) {
      const prev = lastActiveCardRef.current;
      if (prev.card.drawnBy !== myPlayerId && dismissedCardKey !== prev.key) {
        setLingeringCard(prev.card);
        if (lingeringTimerRef.current) {
          window.clearTimeout(lingeringTimerRef.current);
        }
        lingeringTimerRef.current = window.setTimeout(() => {
          setLingeringCard(null);
          lingeringTimerRef.current = null;
        }, 8000);
      }
      lastActiveCardRef.current = null;
    }
    prevPendingCardRef.current = null;
  }, [state.pendingCard, state.turnNumber, myPlayerId, dismissedCardKey]);

  useEffect(() => {
    return () => {
      if (lingeringTimerRef.current) {
        window.clearTimeout(lingeringTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (state.turnNumber !== prevTurnRef.current) {
      prevTurnRef.current = state.turnNumber;
    }
    if (state.phase !== prevPhaseRef.current) {
      prevPhaseRef.current = state.phase;
    }
  }, [state.turnNumber, state.phase]);

  // Trigger audio cues, bankruptcy shake, and event banners from latest game event
  const latestEvent = state.events[0];
  const latestEventId = latestEvent?.id;
  const lastEventSoundRef = useRef<string | undefined>(latestEventId);
  useEffect(() => {
    if (!latestEvent || latestEvent.id === lastEventSoundRef.current) return;
    lastEventSoundRef.current = latestEvent.id;

    switch (latestEvent.type) {
      case 'roll':
        if (isLocalRollingRef.current) {
          isLocalRollingRef.current = false;
        } else {
          // Remote player or bot rolled: animate dice briefly then settle with land sound
          soundManager.play('dice_roll');
          setRollingAnim(true);
          if (rollTimerRef.current) window.clearTimeout(rollTimerRef.current);
          rollTimerRef.current = window.setTimeout(() => {
            setRollingAnim(false);
            soundManager.play('dice_land');
            rollTimerRef.current = null;
          }, 460);
        }
        break;
      case 'buy':
        soundManager.play('buy');
        setBannerAlert({ id: latestEvent.id, text: latestEvent.message[language], tone: 'good' });
        break;
      case 'build':
        soundManager.play('build');
        setBannerAlert({ id: latestEvent.id, text: latestEvent.message[language], tone: 'good' });
        break;
      case 'auction':
        soundManager.play('auction_win');
        setBannerAlert({ id: latestEvent.id, text: latestEvent.message[language], tone: 'good' });
        break;
      case 'rent':
        soundManager.play('rent');
        break;
      case 'tax':
        soundManager.play('tax');
        setBannerAlert({ id: latestEvent.id, text: latestEvent.message[language], tone: 'warn' });
        break;
      case 'card':
        soundManager.play('card');
        break;
      case 'jail':
        soundManager.play('jail');
        setBannerAlert({ id: latestEvent.id, text: latestEvent.message[language], tone: 'warn' });
        break;
      case 'trade':
        soundManager.play('trade');
        setBannerAlert({ id: latestEvent.id, text: latestEvent.message[language], tone: 'good' });
        break;
      case 'bankrupt': {
        soundManager.play('bankrupt');
        const bankruptActor = state.players.find((p) => p.bankrupt && latestEvent.message.en.includes(p.nickname));
        if (bankruptActor) {
          setBankruptShakeIds((prev) => ({ ...prev, [bankruptActor.id]: true }));
          window.setTimeout(() => {
            setBankruptShakeIds((prev) => ({ ...prev, [bankruptActor.id]: false }));
          }, 700);
        }
        setBannerAlert({
          id: latestEvent.id,
          text: `${latestEvent.message[language]} — ${t.game.bankruptBanner}`,
          tone: 'bad',
        });
        break;
      }
      case 'system':
        soundManager.play('go');
        break;
    }

    const timer = window.setTimeout(() => {
      setBannerAlert((curr) => (curr?.id === latestEvent.id ? null : curr));
    }, 3800);
    return () => window.clearTimeout(timer);
  }, [latestEvent, language, state.players, t.game.bankruptBanner]);

  // Track newly arrived emoji chat reactions and float them over player panels
  useEffect(() => {
    const newest = chatMessages[chatMessages.length - 1];
    if (newest && newest.id !== lastChatIdRef.current) {
      lastChatIdRef.current = newest.id;
      if (newest.emoji) {
        const bubbleId = `em_${newest.id}`;
        setEmojiBubbles((list) => [
          ...list.slice(-6),
          { id: bubbleId, playerId: newest.playerId, emoji: newest.emoji! },
        ]);
        const timer = window.setTimeout(() => {
          setEmojiBubbles((list) => list.filter((b) => b.id !== bubbleId));
        }, 2400);
        return () => window.clearTimeout(timer);
      }
    }
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const incomingTrades = useMemo(
    () => state.trades.filter((tr) => tr.status === 'pending' && tr.toPlayerId === myPlayerId),
    [state.trades, myPlayerId]
  );

  const outgoingTrades = useMemo(
    () => state.trades.filter((tr) => tr.status === 'pending' && tr.fromPlayerId === myPlayerId),
    [state.trades, myPlayerId]
  );

  const openNewTrade = (targetPartnerId?: string) => {
    soundManager.unlock();
    soundManager.play('click');
    setCounteringTrade(null);
    setTradePartnerId(targetPartnerId);
    setShowTradeModal(true);
  };

  useEffect(() => {
    return () => {
      if (rollTimerRef.current) window.clearTimeout(rollTimerRef.current);
    };
  }, []);

  const handleRollDice = () => {
    soundManager.unlock();
    soundManager.play('dice_roll');
    isLocalRollingRef.current = true;
    setRollingAnim(true);
    if (rollTimerRef.current) window.clearTimeout(rollTimerRef.current);
    rollTimerRef.current = window.setTimeout(() => {
      setRollingAnim(false);
      soundManager.play('dice_land');
      rollTimerRef.current = null;
    }, 560);
    onSendAction({ type: 'ROLL_DICE', actionId: makeActionId() });
  };

  const handleSendChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    soundManager.unlock();
    soundManager.play('click');
    onSendChat(chatInput.trim());
    setChatInput('');
  };

  const auctionSpace = state.auction ? BOARD_SPACES[state.auction.spaceIndex] : null;
  const isAuctionBidder = Boolean(
    state.auction && state.auction.activeBidderIds.includes(myPlayerId)
  );
  const minNextBid = state.auction ? state.auction.highestBid + 10 : 10;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] dark:bg-[#0A1124] text-slate-900 dark:text-[#F8FAFC]">
      {/* Compact Game Shell Top Utility Bar */}
      <header className="border-b border-slate-200 dark:border-[#243258] bg-[#FFFDF9] dark:bg-[#101B36]">
        <div className="max-w-[1440px] mx-auto px-2.5 sm:px-5 h-14 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
            <BrandMark className="w-7 h-7 shrink-0" />
            <span className="font-display font-bold text-xs sm:text-base truncate bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] dark:from-[#F5C451] dark:to-[#67E8F9] bg-clip-text text-transparent">
              {t.brand}
            </span>
            <span
              className={`shrink-0 text-[10px] sm:text-xs font-semibold px-1.5 sm:px-2 py-0.5 rounded-md ${
                connected
                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                  : 'text-amber-600 dark:text-amber-400 bg-amber-500/10'
              }`}
            >
              {connected ? t.game.connected : t.game.reconnecting}
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundManager.unlock();
                soundManager.play('click');
                setShowRulesModal(true);
              }}
              aria-label={t.game.quickRulesBtn}
              className="px-2 sm:px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#243258] hover:border-[#7C3AED] text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#7C3AED] dark:text-[#F5C451]" />
              <span className="hidden md:inline">{t.game.quickRulesBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundManager.unlock();
                setShowAudioModal(true);
              }}
              aria-label={t.game.soundSettings}
              className="p-1.5 sm:p-2 rounded-lg border border-slate-200 dark:border-[#243258] hover:border-[#06B6D4] cursor-pointer"
            >
              {audioSettings.muted ? (
                <VolumeX className="w-4 h-4 text-[#FB7185]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#F5C451]" />
              )}
            </button>

            <div className="flex items-center gap-1">
              <select
                aria-label="Language"
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as Language)}
                className="sm:hidden px-1 py-1.5 rounded-lg border border-slate-200 dark:border-[#243258] bg-white dark:bg-[#0A1124] text-[11px] font-bold"
              >
                <option value="en">EN</option>
                <option value="fr">FR</option>
                <option value="ar">AR</option>
              </select>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="sm:hidden px-1.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#243258] text-xs font-bold cursor-pointer"
              >
                {theme === 'dark' ? '☀' : '☾'}
              </button>
              <div className="hidden sm:block">
                <ThemeLangControls
                  language={language}
                  onChangeLanguage={onChangeLanguage}
                  theme={theme}
                  onToggleTheme={onToggleTheme}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundManager.unlock();
                if (state.status === 'playing') {
                  setConfirmAction('leave');
                } else {
                  onLeaveGame();
                }
              }}
              aria-label={t.game.leaveMatch}
              className="px-2 sm:px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#243258] text-xs font-semibold text-[#FB7185] hover:bg-[#FB7185]/10 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.game.leaveMatch}</span>
            </button>
          </div>
        </div>
      </header>

      {!connected && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 text-center text-xs font-semibold text-amber-600 dark:text-amber-300">
          {t.game.reconnecting}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="bg-[#FB7185]/15 border-b border-[#FB7185]/35 px-4 py-2 text-center text-xs font-semibold text-[#FB7185]"
        >
          {error}
        </div>
      )}

      {/* Celebratory / Warning Event Banner */}
      {bannerAlert && (
        <div
          data-testid="event-banner"
          className={`px-4 py-2 text-center text-xs font-bold border-b flex items-center justify-center gap-2 ${
            bannerAlert.tone === 'bad'
              ? 'bg-[#FB7185]/15 border-[#FB7185]/40 text-[#E11D48] dark:text-[#FDA4AF]'
              : bannerAlert.tone === 'warn'
              ? 'bg-[#F5C451]/15 border-[#F5C451]/40 text-amber-700 dark:text-[#F5C451]'
              : 'bg-gradient-to-r from-[#7C3AED]/15 via-[#06B6D4]/15 to-[#10B981]/15 border-[#06B6D4]/30 text-slate-800 dark:text-[#67E8F9]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>{bannerAlert.text}</span>
        </div>
      )}

      {/* Main 3-Column Game Shell */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-3 sm:p-4 grid lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: Players, Action Banners (Auction / Debt / Incoming Trade) */}
        <section className="lg:col-span-3 space-y-3 order-2 lg:order-1">
          {/* Active Auction Panel */}
          {state.phase === 'auction' && state.auction && auctionSpace && (
            <div className="rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-[#F5C451]/70 p-4 space-y-3 shadow-lg">
              <div className="flex items-center gap-2 text-[#D97706] dark:text-[#F5C451]">
                <Gavel className="w-4 h-4" />
                <h2 className="text-sm font-bold">{t.game.auctionTitle}</h2>
              </div>
              <div className="text-sm font-bold">{auctionSpace.names[language]}</div>
              <div className="text-xs text-slate-500 dark:text-slate-300">
                {t.game.highestBid}:{' '}
                <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                  {state.auction.highestBidderId
                    ? `$${state.auction.highestBid} (${
                        state.players.find((p) => p.id === state.auction?.highestBidderId)?.nickname
                      })`
                    : t.game.noBidsYet}
                </span>
              </div>
              {isAuctionBidder && me && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={me.cash < minNextBid}
                    onClick={() =>
                      onSendAction({
                        type: 'PLACE_BID',
                        actionId: makeActionId(),
                        amount: minNextBid,
                      })
                    }
                    className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-[#10B981] to-[#06B6D4] hover:brightness-110 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                  >
                    {t.game.placeBid} ${minNextBid}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSendAction({ type: 'PASS_AUCTION', actionId: makeActionId() })
                    }
                    className="py-2 px-3 rounded-xl border border-slate-300 dark:border-[#243258] text-xs font-bold cursor-pointer"
                  >
                    {t.game.passBid}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Debt Resolution Panel */}
          {isMyTurn && state.phase === 'debt_resolution' && state.pendingDebt && me && (
            <div className="rounded-2xl bg-[#FB7185]/10 border border-[#FB7185]/50 p-4 space-y-3">
              <div className="flex items-center gap-2 text-[#FB7185]">
                <AlertTriangle className="w-4 h-4" />
                <h2 className="text-sm font-bold">{t.game.debtTitle}</h2>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-200">
                {t.game.debtDesc} (${state.pendingDebt.amount})
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={me.cash < state.pendingDebt.amount}
                  onClick={() => onSendAction({ type: 'SETTLE_DEBT', actionId: makeActionId() })}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#10B981] hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                >
                  {t.game.settleDebt} (${state.pendingDebt.amount})
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction('bankrupt')}
                  className="py-2 px-3 rounded-xl bg-[#FB7185] hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                >
                  {t.game.bankrupt}
                </button>
              </div>
            </div>
          )}

          {/* Incoming Trade Offers */}
          {incomingTrades.map((tr) => {
            const sender = state.players.find((p) => p.id === tr.fromPlayerId);
            return (
              <div
                key={tr.id}
                data-testid="incoming-trade-card"
                className="rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-[#06B6D4]/70 p-4 space-y-2.5 shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#0891B2] dark:text-[#67E8F9] flex items-center gap-1.5">
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>
                      {t.game.incomingTrade} · {sender?.nickname}
                    </span>
                  </div>
                  {tr.counterToTradeId && (
                    <span className="px-1.5 py-0.5 rounded bg-[#7C3AED]/15 text-[#7C3AED] dark:text-[#C4B5FD] text-[10px] font-bold">
                      {t.game.counterOfferBtn}
                    </span>
                  )}
                </div>
                <div className="text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-bold text-[#10B981]">+</span>
                    {tr.offerCash > 0 && <span className="font-mono font-bold">${tr.offerCash}</span>}
                    {tr.offerProperties.map((idx) => {
                      const sp = BOARD_SPACES[idx];
                      return (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#0A1124] border border-slate-200 dark:border-[#243258] text-[11px] font-medium"
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{
                              backgroundColor: sp?.colorGroup
                                ? COLOR_GROUP_HEX[sp.colorGroup]
                                : '#64748B',
                            }}
                          />
                          {sp?.names[language]}
                        </span>
                      );
                    })}
                    {tr.offerJailCards > 0 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#F5C451]/15 text-[#B45309] dark:text-[#F5C451] text-[11px] font-semibold">
                        {tr.offerJailCards}× {t.game.pardonCards}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-bold text-[#FB7185]">-</span>
                    {tr.requestCash > 0 && <span className="font-mono font-bold">${tr.requestCash}</span>}
                    {tr.requestProperties.map((idx) => {
                      const sp = BOARD_SPACES[idx];
                      return (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#0A1124] border border-slate-200 dark:border-[#243258] text-[11px] font-medium"
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{
                              backgroundColor: sp?.colorGroup
                                ? COLOR_GROUP_HEX[sp.colorGroup]
                                : '#64748B',
                            }}
                          />
                          {sp?.names[language]}
                        </span>
                      );
                    })}
                    {tr.requestJailCards > 0 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#F5C451]/15 text-[#B45309] dark:text-[#F5C451] text-[11px] font-semibold">
                        {tr.requestJailCards}× {t.game.pardonCards}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onSendAction({
                        type: 'RESPOND_TRADE',
                        actionId: makeActionId(),
                        tradeId: tr.id,
                        accept: true,
                      })
                    }
                    className="flex-1 py-1.5 px-2 rounded-lg bg-[#10B981] hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    {t.game.accept}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.unlock();
                      soundManager.play('click');
                      setCounteringTrade(tr);
                      setTradePartnerId(tr.fromPlayerId);
                      setShowTradeModal(true);
                    }}
                    className="flex-1 py-1.5 px-2 rounded-lg bg-[#7C3AED]/12 text-[#7C3AED] dark:text-[#C4B5FD] hover:bg-[#7C3AED]/20 text-xs font-bold cursor-pointer"
                  >
                    {t.game.counterOfferBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSendAction({
                        type: 'RESPOND_TRADE',
                        actionId: makeActionId(),
                        tradeId: tr.id,
                        accept: false,
                      })
                    }
                    className="flex-1 py-1.5 px-2 rounded-lg border border-slate-300 dark:border-[#243258] text-xs font-bold cursor-pointer"
                  >
                    {t.game.decline}
                  </button>
                </div>
              </div>
            );
          })}

          {/* Outgoing Pending Offers */}
          {outgoingTrades.map((tr) => {
            const recipient = state.players.find((p) => p.id === tr.toPlayerId);
            return (
              <div
                key={tr.id}
                data-testid="outgoing-trade-card"
                className="rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-[#7C3AED]/45 p-3.5 space-y-2 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#7C3AED] dark:text-[#C4B5FD] flex items-center gap-1.5">
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>
                      {t.game.outgoingTrade} · {recipient?.nickname}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.unlock();
                      soundManager.play('click');
                      onSendAction({
                        type: 'CANCEL_TRADE',
                        actionId: makeActionId(),
                        tradeId: tr.id,
                      });
                    }}
                    className="px-2.5 py-1 rounded-lg border border-[#FB7185]/50 text-[#FB7185] hover:bg-[#FB7185]/10 text-[11px] font-bold cursor-pointer"
                  >
                    {t.game.withdrawOffer}
                  </button>
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                  <div className="truncate">
                    <span className="font-bold text-[#FB7185]">-</span> ${tr.offerCash}{' '}
                    {tr.offerProperties.map((idx) => BOARD_SPACES[idx]?.names[language]).join(', ')}
                    {tr.offerJailCards > 0 ? ` · ${tr.offerJailCards}× ${t.game.pardonCards}` : ''}
                  </div>
                  <div className="truncate">
                    <span className="font-bold text-[#10B981]">+</span> ${tr.requestCash}{' '}
                    {tr.requestProperties
                      .map((idx) => BOARD_SPACES[idx]?.names[language])
                      .join(', ')}
                    {tr.requestJailCards > 0
                      ? ` · ${tr.requestJailCards}× ${t.game.pardonCards}`
                      : ''}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Mobile Tabs */}
          <div className="flex lg:hidden gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-[#101B36] border border-slate-200 dark:border-[#243258]">
            {(['players', 'chat', 'feed'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setMobileTab(tab)}
                className={`flex-1 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  mobileTab === tab
                    ? 'bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab === 'players'
                  ? t.game.properties
                  : tab === 'chat'
                  ? t.game.chatTitle
                  : t.game.activityTitle}
              </button>
            ))}
          </div>

          {/* Players List */}
          <div
            className={`${
              mobileTab === 'players' ? 'block' : 'hidden lg:block'
            } rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] p-4 space-y-3 shadow-sm`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">{t.waiting.playersTitle}</h2>
              {me && !me.bankrupt && (
                <button
                  type="button"
                  onClick={() => openNewTrade(undefined)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#7C3AED]/12 text-[#7C3AED] dark:text-[#C4B5FD] hover:bg-[#7C3AED]/20 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>{t.game.trade}</span>
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {state.players.map((p, idx) => {
                const isActive = idx === state.currentTurnIndex && !p.bankrupt;
                const ownedSpaces = Object.entries(state.properties)
                  .filter(([, prop]) => prop.ownerId === p.id)
                  .map(([spaceIdx]) => BOARD_SPACES[Number(spaceIdx)]);
                const playerDeltas = cashDeltas.filter((d) => d.playerId === p.id);
                const playerBubbles = emojiBubbles.filter((b) => b.playerId === p.id);

                return (
                  <div
                    key={p.id}
                    className={`relative rounded-xl p-3 border transition-all ${
                      bankruptShakeIds[p.id] ? 'animate-bankrupt-shake' : ''
                    } ${
                      p.bankrupt
                        ? 'opacity-45 border-slate-200 dark:border-[#243258] bg-slate-100/70 dark:bg-[#0A1124]'
                        : isActive
                        ? 'border-[#F5C451] ring-2 ring-[#F5C451]/30 bg-gradient-to-r from-[#F5C451]/10 via-transparent to-[#7C3AED]/10'
                        : 'border-slate-200 dark:border-[#243258] bg-slate-50/70 dark:bg-[#0A1124]/80'
                    }`}
                  >
                    {/* Floating Cash Transfer Deltas */}
                    {playerDeltas.map((d) => (
                      <span
                        key={d.id}
                        className={`animate-float-delta pointer-events-none absolute -top-2 end-3 z-20 px-2 py-0.5 rounded-md text-[11px] font-mono font-extrabold shadow-md ${
                          d.amount > 0
                            ? 'bg-[#10B981] text-white'
                            : 'bg-[#FB7185] text-white'
                        }`}
                      >
                        {d.amount > 0 ? `+$${d.amount}` : `-$${Math.abs(d.amount)}`}
                      </span>
                    ))}

                    {/* Floating Emoji Reaction Bubbles */}
                    {playerBubbles.map((b) => (
                      <span
                        key={b.id}
                        className="animate-float-delta pointer-events-none absolute -top-3 start-4 z-20 text-xl drop-shadow-md"
                      >
                        {b.emoji}
                      </span>
                    ))}

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`rounded-full ${
                            isActive ? 'ring-2 ring-[#F5C451] ring-offset-1 dark:ring-offset-[#101B36]' : ''
                          }`}
                        >
                          <AvatarBadge
                            avatarId={p.avatarId}
                            color={p.color}
                            nickname={p.nickname}
                            size="sm"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-bold truncate">{p.nickname}</span>
                            {p.isBot && <Cpu className="w-3 h-3 text-[#06B6D4] shrink-0" />}
                            {p.jailFreeCards > 0 && (
                              <span
                                title={t.game.pardonCards}
                                className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#F5C451]"
                              >
                                <KeyRound className="w-3 h-3" />
                                {p.jailFreeCards}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {p.bankrupt
                              ? t.game.bankrupt
                              : p.inJail
                              ? t.game.inDetention
                              : `${t.game.netWorth}: $${calculatePlayerNetWorth(state, p.id)}`}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="text-end font-mono font-bold text-sm text-[#10B981] tabular-nums">
                          ${p.cash}
                        </div>
                        {me && !me.bankrupt && p.id !== myPlayerId && !p.bankrupt && (
                          <button
                            type="button"
                            onClick={() => openNewTrade(p.id)}
                            title={`${t.game.trade} · ${p.nickname}`}
                            aria-label={`${t.game.trade} ${p.nickname}`}
                            className="p-1.5 rounded-lg bg-[#7C3AED]/10 hover:bg-[#7C3AED]/20 text-[#7C3AED] dark:text-[#C4B5FD] cursor-pointer"
                          >
                            <ArrowLeftRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {ownedSpaces.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2 pt-2 border-t border-slate-200/70 dark:border-[#243258]">
                        {ownedSpaces.map((sp) => (
                          <button
                            key={sp.index}
                            type="button"
                            onClick={() => setSelectedSpace(sp)}
                            title={sp.names[language]}
                            aria-label={sp.names[language]}
                            className="w-4 h-2.5 rounded-xs cursor-pointer transition-transform hover:scale-125"
                            style={{
                              backgroundColor: sp.colorGroup
                                ? COLOR_GROUP_HEX[sp.colorGroup]
                                : '#64748B',
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Center Column: Complete 40-Space Board */}
        <section className="lg:col-span-6 order-1 lg:order-2 flex items-center justify-center">
          <GameBoard
            state={state}
            displayPositions={displayPositions}
            myPlayerId={myPlayerId}
            language={language}
            t={t.game}
            rollingAnim={rollingAnim}
            reducedMotion={audioSettings.reducedMotion}
            justPurchasedSpace={justPurchasedSpace}
            hoppingPlayerIds={hoppingPlayerIds}
            onSelectSpace={(sp) => {
              soundManager.unlock();
              soundManager.play('click');
              setSelectedSpace(sp);
            }}
            onRollDice={handleRollDice}
            onBuyProperty={() => {
              soundManager.unlock();
              onSendAction({ type: 'BUY_PROPERTY', actionId: makeActionId() });
            }}
            onDeclineProperty={() => {
              soundManager.unlock();
              onSendAction({ type: 'DECLINE_PROPERTY', actionId: makeActionId() });
            }}
            onPlaceBid={(amount) => {
              soundManager.unlock();
              onSendAction({ type: 'PLACE_BID', actionId: makeActionId(), amount });
            }}
            onPassAuction={() => {
              soundManager.unlock();
              onSendAction({ type: 'PASS_AUCTION', actionId: makeActionId() });
            }}
            onEndTurn={() => {
              soundManager.unlock();
              soundManager.play('click');
              onSendAction({ type: 'END_TURN', actionId: makeActionId() });
            }}
            onPayBail={() => {
              soundManager.unlock();
              onSendAction({ type: 'PAY_JAIL_FINE', actionId: makeActionId() });
            }}
            onUsePardon={() => {
              soundManager.unlock();
              onSendAction({ type: 'USE_JAIL_CARD', actionId: makeActionId() });
            }}
            onInspectLastCard={() => {
              soundManager.unlock();
              soundManager.play('click');
              setInspectingLastCard(true);
            }}
          />
        </section>

        {/* Right Column: Live Chat & Activity Feed */}
        <section className="lg:col-span-3 space-y-4 order-3">
          {/* Chat Box */}
          <div
            className={`${
              mobileTab === 'chat' ? 'flex' : 'hidden lg:flex'
            } flex-col rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] h-[315px] overflow-hidden shadow-sm`}
          >
            <div className="px-4 py-3 border-b border-slate-200 dark:border-[#243258] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#06B6D4]" />
              <h2 className="text-sm font-bold">{t.game.chatTitle}</h2>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
              {chatMessages.map((m) => (
                <div key={m.id} className="leading-snug">
                  <span className="font-bold me-1.5" style={{ color: m.color }}>
                    {m.nickname}:
                  </span>
                  <span className="text-slate-700 dark:text-slate-200 break-words">
                    {m.emoji ? `${m.emoji} ` : ''}
                    {m.text}
                  </span>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Emoji Reactions & Phrases */}
            <div className="px-3 py-1.5 border-t border-slate-200 dark:border-[#243258] flex items-center gap-1 overflow-x-auto">
              {['🎲', '🔥', '👏', '🤝', '💎', '😱'].map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => {
                    soundManager.unlock();
                    soundManager.play('click');
                    onSendChat('', em);
                  }}
                  className="px-1.5 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-[#192852] text-sm cursor-pointer shrink-0 transition-transform active:scale-125"
                >
                  {em}
                </button>
              ))}
              {t.game.quickMsgs.slice(0, 2).map((qm) => (
                <button
                  key={qm}
                  type="button"
                  onClick={() => {
                    soundManager.unlock();
                    onSendChat(qm);
                  }}
                  className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#0A1124] hover:bg-slate-200 dark:hover:bg-[#192852] text-[10px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {qm}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleSendChatSubmit}
              className="p-2.5 border-t border-slate-200 dark:border-[#243258] flex gap-2"
            >
              <input
                type="text"
                maxLength={220}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={t.game.chatPlaceholder}
                aria-label={t.game.chatTitle}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 dark:border-[#243258] bg-slate-50 dark:bg-[#0A1124] text-xs focus:outline-none focus:ring-2 focus:ring-[#06B6D4]"
              />
              <button
                type="submit"
                aria-label={t.game.send}
                className="px-3 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#06B6D4] hover:brightness-110 text-white cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>

          {/* Activity History */}
          <div
            className={`${
              mobileTab === 'feed' ? 'flex' : 'hidden lg:flex'
            } flex-col rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-slate-200 dark:border-[#243258] h-[270px] overflow-hidden shadow-sm`}
          >
            <div className="px-4 py-3 border-b border-slate-200 dark:border-[#243258]">
              <h2 className="text-sm font-bold">{t.game.activityTitle}</h2>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
              {state.events.map((ev) => (
                <div
                  key={ev.id}
                  className="text-slate-600 dark:text-slate-300 leading-snug border-b border-slate-100 dark:border-[#243258]/60 pb-1.5"
                >
                  {ev.message[language]}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Synchronized 3D Chance / Community Chest Card Reveal (with extended read window & Close) */}
      {(() => {
        const pendingKey = state.pendingCard
          ? `${state.pendingCard.cardId}_${state.pendingCard.drawnBy}_${state.turnNumber}`
          : null;
        const showPending = Boolean(
          state.pendingCard &&
            state.phase === 'awaiting_card' &&
            (state.pendingCard.drawnBy === myPlayerId || dismissedCardKey !== pendingKey)
        );
        const modalCard = showPending
          ? state.pendingCard
          : lingeringCard ?? (inspectingLastCard ? state.lastCard : null);

        if (!modalCard) return null;

        const isResolvedPreview = !showPending;

        return (
          <CardRevealModal
            pendingCard={modalCard}
            drawer={state.players.find((p) => p.id === modalCard.drawnBy)}
            isMyCard={modalCard.drawnBy === myPlayerId}
            isResolvedPreview={isResolvedPreview}
            autoCloseDurationMs={lingeringCard && !showPending ? 8000 : undefined}
            language={language}
            t={t.game}
            closeLabel={t.infoModals.close}
            reducedMotion={audioSettings.reducedMotion}
            onContinue={() => {
              soundManager.unlock();
              soundManager.play('click');
              onSendAction({ type: 'CONFIRM_CARD', actionId: makeActionId() });
            }}
            onClose={() => {
              soundManager.unlock();
              soundManager.play('click');
              if (showPending && pendingKey) {
                setDismissedCardKey(pendingKey);
              }
              if (lingeringTimerRef.current) {
                window.clearTimeout(lingeringTimerRef.current);
                lingeringTimerRef.current = null;
              }
              setLingeringCard(null);
              setInspectingLastCard(false);
            }}
          />
        );
      })()}

      {selectedSpace && (
        <PropertyModal
          space={selectedSpace}
          state={state}
          myPlayerId={myPlayerId}
          language={language}
          t={t.game}
          closeLabel={t.infoModals.close}
          onAction={(act) => {
            onSendAction({ ...act, actionId: makeActionId() });
          }}
          onClose={() => setSelectedSpace(null)}
        />
      )}

      {showTradeModal && (
        <TradeModal
          state={state}
          myPlayerId={myPlayerId}
          language={language}
          t={t.game}
          closeLabel={t.infoModals.close}
          initialPartnerId={tradePartnerId}
          counteringTrade={counteringTrade}
          onPropose={(payload) => {
            onSendAction({ type: 'PROPOSE_TRADE', actionId: makeActionId(), ...payload });
          }}
          onClose={() => {
            setShowTradeModal(false);
            setCounteringTrade(null);
            setTradePartnerId(undefined);
          }}
        />
      )}

      {showAudioModal && (
        <AudioSettingsModal
          t={t.game}
          closeLabel={t.infoModals.close}
          settings={audioSettings}
          onUpdate={onUpdateAudio}
          onClose={() => setShowAudioModal(false)}
        />
      )}

      {showRulesModal && (
        <InfoModal
          title={t.infoModals.rulesTitle}
          paragraphs={t.infoModals.rulesBody}
          closeLabel={t.infoModals.close}
          onClose={() => setShowRulesModal(false)}
        />
      )}

      {/* Confirmation Dialog for Destructive Actions */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          role="dialog"
          aria-modal="true"
          aria-label={
            confirmAction === 'bankrupt'
              ? t.game.confirmBankruptTitle
              : t.game.confirmLeaveTitle
          }
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#FFFDF9] dark:bg-[#101B36] border border-[#FB7185]/50 shadow-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-[#FB7185]">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-base font-bold font-display">
                {confirmAction === 'bankrupt'
                  ? t.game.confirmBankruptTitle
                  : t.game.confirmLeaveTitle}
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {confirmAction === 'bankrupt'
                ? t.game.confirmBankruptDesc
                : t.game.confirmLeaveDesc}
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-[#243258] text-xs font-semibold cursor-pointer"
              >
                {t.game.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  const act = confirmAction;
                  setConfirmAction(null);
                  if (act === 'bankrupt') {
                    onSendAction({ type: 'DECLARE_BANKRUPTCY', actionId: makeActionId() });
                  } else {
                    onLeaveGame();
                  }
                }}
                className="px-4 py-2 rounded-xl bg-[#FB7185] hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                {t.game.confirmBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
