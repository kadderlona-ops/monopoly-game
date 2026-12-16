import { useCallback, useEffect, useRef, useState } from 'react';
import { GameScreen } from './components/GameScreen';
import { HomePage } from './components/HomePage';
import { LobbyPage } from './components/LobbyPage';
import { PlayerSetup } from './components/PlayerSetup';
import { ProgressionModal } from './components/ProgressionModal';
import { ResultsScreen } from './components/ResultsScreen';
import { getRecommendedQuality } from './components/three/webglDetect';
import { WaitingRoom } from './components/WaitingRoom';
import { TRANSLATIONS } from './i18n/translations';
import { AVATAR_OPTIONS, PLAYER_COLORS, TOKEN_OPTIONS } from './shared/boardData';
import { calculatePlayerNetWorth } from './shared/gameEngine';
import {
  ChatMessage,
  GameAction,
  GameState,
  GuestProfile,
  Language,
  QualityLevel,
  RoomSummary,
  ThemeMode,
  TokenType,
} from './shared/types';
import {
  createOrUpdateGuest,
  createRoomApi,
  joinRoomApi,
  leaveRoomApi,
  loadStoredGuest,
  manageBotApi,
  rematchRoomApi,
  startRoomApi,
  toggleReadyApi,
  verifyGuestSession,
} from './utils/api';
import { AudioSettings, soundManager } from './utils/audio';
import {
  AchievementId,
  applyEventProgression,
  loadProgression,
  ProgressionProfile,
  recordMatchProgression,
  saveProgression,
} from './utils/progression';

type ScreenView = 'home' | 'setup' | 'lobby' | 'waiting' | 'game' | 'results';

const LANG_KEY = 'monopoly_online_lang_v1';
const THEME_KEY = 'monopoly_online_theme_v1';
const ACTIVE_ROOM_KEY = 'monopoly_online_room_v1';
const QUALITY_KEY = 'monopoly_online_quality_v1';

export default function App() {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'fr' || saved === 'ar' ? saved : 'en';
  });

  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });

  const [view, setView] = useState<ScreenView>('home');
  const [guest, setGuest] = useState<GuestProfile | null>(() => loadStoredGuest());
  const [restoredSession, setRestoredSession] = useState(false);
  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    return code ? code.trim().toUpperCase() : null;
  });
  const [pendingQuickBot, setPendingQuickBot] = useState(false);

  const [room, setRoom] = useState<RoomSummary | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() =>
    soundManager.getSettings()
  );

  const [quality, setQuality] = useState<QualityLevel>(() => {
    const saved = localStorage.getItem(QUALITY_KEY);
    if (saved === 'low' || saved === 'medium' || saved === 'high') return saved;
    return getRecommendedQuality(soundManager.getSettings().reducedMotion);
  });

  const [progression, setProgression] = useState<ProgressionProfile>(() =>
    loadProgression(loadStoredGuest()?.guestId)
  );
  const [showProgressionModal, setShowProgressionModal] = useState(false);
  const [progressionToast, setProgressionToast] = useState<string | null>(null);
  const [newlyUnlockedMatch, setNewlyUnlockedMatch] = useState<AchievementId[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);

  // Match telemetry refs for local guest progression tracking
  const prevBoughtCountRef = useRef(0);
  const lastDoublesTurnRef = useRef(-1);
  const minNetWorthRef = useRef(1500);
  const peakPropsRef = useRef(0);
  const recordedFinishRoomRef = useRef<string | null>(null);

  const t = TRANSLATIONS[language];

  // Sync HTML lang, dir (RTL for Arabic), and dark class
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem(LANG_KEY, language);
  }, [language]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', audioSettings.reducedMotion);
  }, [audioSettings.reducedMotion]);

  // Reload local progression profile when guestId changes
  useEffect(() => {
    if (guest?.guestId) {
      setProgression(loadProgression(guest.guestId));
    }
  }, [guest?.guestId]);

  const handleChangeQuality = useCallback((nextQ: QualityLevel) => {
    setQuality(nextQ);
    try {
      localStorage.setItem(QUALITY_KEY, nextQ);
    } catch {
      // ignore storage errors
    }
  }, []);

  const updateAndSaveProgression = useCallback(
    (updater: (prev: ProgressionProfile) => ProgressionProfile) => {
      setProgression((prev) => {
        const next = updater(prev);
        saveProgression(next, guest?.guestId);
        return next;
      });
    },
    [guest?.guestId]
  );

  // Track in-match milestones & end-of-match progression
  useEffect(() => {
    if (!gameState || !guest) return;
    const me = gameState.players.find((p) => p.id === guest.guestId);
    if (!me) return;

    const myOwnedNow = Object.values(gameState.properties).filter(
      (pr) => pr.ownerId === me.id
    ).length;
    const myNetWorth = calculatePlayerNetWorth(gameState, me.id);

    if (gameState.turnNumber <= 1) {
      minNetWorthRef.current = myNetWorth;
      peakPropsRef.current = myOwnedNow;
      prevBoughtCountRef.current = me.stats.propertiesBought;
    } else {
      minNetWorthRef.current = Math.min(minNetWorthRef.current, myNetWorth);
      peakPropsRef.current = Math.max(peakPropsRef.current, myOwnedNow);
    }

    const boughtDelta = me.stats.propertiesBought > prevBoughtCountRef.current;
    if (boughtDelta) {
      prevBoughtCountRef.current = me.stats.propertiesBought;
    }

    const activePlayer = gameState.players[gameState.currentTurnIndex];
    const rolledDoublesThisTurn =
      activePlayer?.id === me.id &&
      Boolean(gameState.lastDice) &&
      gameState.lastDice![0] === gameState.lastDice![1] &&
      gameState.turnNumber > 0 &&
      lastDoublesTurnRef.current !== gameState.turnNumber &&
      gameState.phase !== 'rolling';

    if (rolledDoublesThisTurn) {
      lastDoublesTurnRef.current = gameState.turnNumber;
    }

    if (gameState.status === 'playing') {
      recordedFinishRoomRef.current = null;
      if (boughtDelta || rolledDoublesThisTurn || myNetWorth >= 3500 || myOwnedNow >= 8) {
        setProgression((prev) => {
          const { next, newlyUnlocked } = applyEventProgression(prev, {
            boughtProperty: boughtDelta,
            doubles: rolledDoublesThisTurn,
            netWorth: myNetWorth,
            propertiesOwnedNow: myOwnedNow,
          });
          if (newlyUnlocked.length > 0) {
            const firstTitle = t.progression.achievements[newlyUnlocked[0]].title;
            setProgressionToast(`${t.progression.unlockBanner}: ${firstTitle}`);
            window.setTimeout(() => setProgressionToast(null), 4200);
          }
          saveProgression(next, guest.guestId);
          return next;
        });
      }
    } else if (
      gameState.status === 'finished' &&
      room?.id &&
      recordedFinishRoomRef.current !== `${room.id}_${gameState.turnNumber}`
    ) {
      recordedFinishRoomRef.current = `${room.id}_${gameState.turnNumber}`;
      setProgression((prev) => {
        const { next, newlyUnlocked } = recordMatchProgression(prev, {
          won: gameState.winnerId === me.id,
          turnsPlayed: gameState.turnNumber,
          finalNetWorth: myNetWorth,
          minNetWorthSeen: minNetWorthRef.current,
          propertiesOwnedPeak: peakPropsRef.current,
          totalBoughtInMatch: me.stats.propertiesBought,
          cashEarned: me.stats.rentCollected,
        });
        setNewlyUnlockedMatch(newlyUnlocked);
        saveProgression(next, guest.guestId);
        return next;
      });
    }
  }, [gameState, guest, room?.id, t.progression]);

  // Expose semantic screen state on body for clean automated checks
  useEffect(() => {
    document.body.dataset.state =
      view === 'home'
        ? 'title'
        : view === 'game'
        ? 'playing'
        : view === 'results'
        ? 'gameover'
        : view;
  }, [view]);

  // Recover guest session + active room on boot, or handle ?autostart=1 / ?room=CODE
  useEffect(() => {
    const boot = async () => {
      const params = new URLSearchParams(window.location.search);
      const autostart = params.get('autostart') === '1';

      if (autostart) {
        try {
          let activeGuest = guest;
          if (!activeGuest || !(await verifyGuestSession(activeGuest))) {
            activeGuest = await createOrUpdateGuest({
              nickname: 'GrandTycoon',
              avatarId: AVATAR_OPTIONS[0].id,
              tokenId: TOKEN_OPTIONS[0].id,
              color: PLAYER_COLORS[0].hex,
            });
            setGuest(activeGuest);
          }
          const created = await createRoomApi(activeGuest, {
            name: 'Instant Solo Table',
            isPublic: false,
            maxPlayers: 2,
            botCount: 1,
            autoStart: true,
          });
          localStorage.setItem(ACTIVE_ROOM_KEY, created.room.id);
          setRoom(created.room);
          setGameState(created.gameState);
          setView('game');
          return;
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Autostart failed');
        }
      }

      if (guest) {
        const valid = await verifyGuestSession(guest);
        if (valid) {
          setRestoredSession(true);
          if (pendingInviteCode) {
            try {
              const joined = await joinRoomApi(guest, { code: pendingInviteCode });
              localStorage.setItem(ACTIVE_ROOM_KEY, joined.room.id);
              setRoom(joined.room);
              setGameState(joined.gameState);
              setPendingInviteCode(null);
              setView(
                joined.room.status === 'playing'
                  ? 'game'
                  : joined.room.status === 'finished'
                  ? 'results'
                  : 'waiting'
              );
              return;
            } catch {
              // Room may have expired; fall through
            }
          }

          const savedRoomId = localStorage.getItem(ACTIVE_ROOM_KEY);
          if (savedRoomId) {
            try {
              const joined = await joinRoomApi(guest, { roomId: savedRoomId });
              setRoom(joined.room);
              setGameState(joined.gameState);
              setView(
                joined.room.status === 'playing'
                  ? 'game'
                  : joined.room.status === 'finished'
                  ? 'results'
                  : 'waiting'
              );
              return;
            } catch {
              localStorage.removeItem(ACTIVE_ROOM_KEY);
            }
          }
        } else {
          setGuest(null);
        }
      } else if (pendingInviteCode) {
        setView('setup');
      }
    };

    void boot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // WebSocket subscription whenever guest + room.id are active
  useEffect(() => {
    if (!guest || !room?.id) {
      setWsConnected(false);
      return;
    }

    let cancelled = false;
    let attempt = 0;

    const connect = () => {
      if (cancelled) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = socket;

      socket.onopen = () => {
        if (cancelled) {
          socket.close();
          return;
        }
        attempt = 0;
        setWsConnected(true);
        socket.send(
          JSON.stringify({
            type: 'subscribe',
            guestId: guest.guestId,
            token: guest.token,
            roomId: room.id,
          })
        );
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as {
            type: string;
            room?: RoomSummary;
            gameState?: GameState | null;
            chat?: ChatMessage[];
            message?: ChatMessage | string;
          };

          if (msg.type === 'room_init' || msg.type === 'room_state') {
            if (msg.room) {
              setRoom(msg.room);
              if (msg.room.status === 'playing') setView('game');
              else if (msg.room.status === 'finished') setView('results');
              else if (msg.room.status === 'waiting') setView('waiting');
            }
            if (msg.gameState !== undefined) {
              setGameState(msg.gameState);
            }
            if (msg.type === 'room_init' && Array.isArray(msg.chat)) {
              setChatMessages(msg.chat);
            }
          } else if (msg.type === 'chat_message' && msg.message && typeof msg.message === 'object') {
            const incoming = msg.message as ChatMessage;
            setChatMessages((prev) =>
              prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
            );
          } else if (msg.type === 'error' && typeof msg.message === 'string') {
            setError(msg.message);
            window.setTimeout(() => setError(null), 4000);
          }
        } catch {
          // ignore malformed WS frames
        }
      };

      socket.onclose = () => {
        setWsConnected(false);
        if (!cancelled) {
          const delay = Math.min(5000, 600 * Math.pow(1.6, attempt));
          attempt += 1;
          reconnectTimerRef.current = window.setTimeout(connect, delay);
        }
      };
    };

    connect();
    const pingInterval = window.setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'ping' }));
      }
    }, 20000);

    return () => {
      cancelled = true;
      window.clearInterval(pingInterval);
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [guest?.guestId, guest?.token, room?.id]);

  const handleConfirmSetup = async (payload: {
    nickname: string;
    avatarId: string;
    tokenId: TokenType;
    color: string;
  }) => {
    setError(null);
    setSubmitting(true);
    try {
      const profile = await createOrUpdateGuest(payload, guest);
      setGuest(profile);

      if (pendingInviteCode) {
        const joined = await joinRoomApi(profile, { code: pendingInviteCode });
        localStorage.setItem(ACTIVE_ROOM_KEY, joined.room.id);
        setPendingInviteCode(null);
        setRoom(joined.room);
        setGameState(joined.gameState);
        setView(joined.room.status === 'playing' ? 'game' : 'waiting');
        return;
      }

      if (pendingQuickBot) {
        setPendingQuickBot(false);
        const created = await createRoomApi(profile, {
          name: `${profile.nickname} vs AI`,
          isPublic: false,
          maxPlayers: 4,
          botCount: 2,
          autoStart: true,
        });
        localStorage.setItem(ACTIVE_ROOM_KEY, created.room.id);
        setRoom(created.room);
        setGameState(created.gameState);
        setView('game');
        return;
      }

      setView('lobby');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create guest session');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateRoom = async (opts: {
    name: string;
    isPublic: boolean;
    maxPlayers: number;
    botCount: number;
    autoStart?: boolean;
  }) => {
    if (!guest) return;
    setError(null);
    try {
      const created = await createRoomApi(guest, opts);
      localStorage.setItem(ACTIVE_ROOM_KEY, created.room.id);
      setRoom(created.room);
      setGameState(created.gameState);
      setChatMessages([]);
      setNewlyUnlockedMatch([]);
      setView(created.room.status === 'playing' ? 'game' : 'waiting');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room');
    }
  };

  const handleJoinRoom = async (opts: { code?: string; roomId?: string }) => {
    if (!guest) return;
    setError(null);
    try {
      const joined = await joinRoomApi(guest, opts);
      localStorage.setItem(ACTIVE_ROOM_KEY, joined.room.id);
      setRoom(joined.room);
      setGameState(joined.gameState);
      setNewlyUnlockedMatch([]);
      setView(
        joined.room.status === 'playing'
          ? 'game'
          : joined.room.status === 'finished'
          ? 'results'
          : 'waiting'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join room');
    }
  };

  const handleLeaveRoom = async () => {
    if (guest && room) {
      try {
        await leaveRoomApi(guest, room.id);
      } catch {
        // ignore
      }
    }
    localStorage.removeItem(ACTIVE_ROOM_KEY);
    setRoom(null);
    setGameState(null);
    setChatMessages([]);
    setNewlyUnlockedMatch([]);
    setView(guest ? 'lobby' : 'home');
  };

  const handleSendAction = useCallback((action: GameAction) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'game_action', action }));
    } else {
      setError('Connection interrupted. Reconnecting...');
    }
  }, []);

  const handleSendChat = useCallback((text: string, emoji?: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'chat', text, emoji }));
    }
  }, []);

  const handleUpdateAudio = (next: Partial<AudioSettings>) => {
    soundManager.unlock();
    setAudioSettings(soundManager.updateSettings(next));
  };

  const handleToggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const renderProgressionModal = () =>
    showProgressionModal ? (
      <ProgressionModal
        profile={progression}
        t={t.progression}
        closeLabel={t.infoModals.close}
        onSelectDiceSkin={(skinId) =>
          updateAndSaveProgression((prev) => ({ ...prev, selectedDiceSkin: skinId }))
        }
        onSelectBoardTheme={(themeId) =>
          updateAndSaveProgression((prev) => ({ ...prev, selectedBoardTheme: themeId }))
        }
        onSelectTitle={(titleId) =>
          updateAndSaveProgression((prev) => ({ ...prev, selectedTitle: titleId }))
        }
        onClose={() => setShowProgressionModal(false)}
      />
    ) : null;

  if (view === 'home') {
    return (
      <HomePage
        t={t}
        language={language}
        onChangeLanguage={setLanguage}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onPlayNow={() => {
          setError(null);
          setPendingQuickBot(false);
          setView('setup');
        }}
        onQuickBots={async () => {
          setError(null);
          if (guest && (await verifyGuestSession(guest))) {
            await handleCreateRoom({
              name: `${guest.nickname} vs AI`,
              isPublic: false,
              maxPlayers: 4,
              botCount: 2,
              autoStart: true,
            });
          } else {
            setPendingQuickBot(true);
            setView('setup');
          }
        }}
      />
    );
  }

  if (view === 'setup') {
    return (
      <PlayerSetup
        t={t}
        language={language}
        onChangeLanguage={setLanguage}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        existingGuest={guest}
        isRestoredSession={restoredSession}
        isSubmitting={submitting}
        error={error}
        onConfirm={handleConfirmSetup}
        onBackHome={() => setView('home')}
      />
    );
  }

  if (view === 'lobby' && guest) {
    return (
      <>
        <LobbyPage
          t={t}
          language={language}
          onChangeLanguage={setLanguage}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          guest={guest}
          progression={progression}
          onOpenProgression={() => setShowProgressionModal(true)}
          onEditProfile={() => setView('setup')}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          error={error}
        />
        {renderProgressionModal()}
      </>
    );
  }

  if (view === 'waiting' && guest && room) {
    return (
      <WaitingRoom
        t={t}
        language={language}
        onChangeLanguage={setLanguage}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        room={room}
        guest={guest}
        onToggleReady={async (ready) => {
          setError(null);
          try {
            const res = await toggleReadyApi(guest, room.id, ready);
            setRoom(res.room);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to update status');
          }
        }}
        onAddBot={async () => {
          setError(null);
          try {
            const res = await manageBotApi(guest, room.id, 'add');
            setRoom(res.room);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to add bot');
          }
        }}
        onRemoveBot={async (botId) => {
          setError(null);
          try {
            const res = await manageBotApi(guest, room.id, 'remove', botId);
            setRoom(res.room);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to remove bot');
          }
        }}
        onStartGame={async () => {
          setError(null);
          try {
            const res = await startRoomApi(guest, room.id);
            setRoom(res.room);
            setGameState(res.gameState);
            setNewlyUnlockedMatch([]);
            setView('game');
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to start game');
          }
        }}
        onLeaveRoom={handleLeaveRoom}
        error={error}
      />
    );
  }

  if (view === 'game' && guest && gameState) {
    return (
      <>
        <GameScreen
          t={t}
          language={language}
          onChangeLanguage={setLanguage}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          state={gameState}
          myPlayerId={guest.guestId}
          connected={wsConnected}
          chatMessages={chatMessages}
          audioSettings={audioSettings}
          onUpdateAudio={handleUpdateAudio}
          diceSkin={progression.selectedDiceSkin}
          boardTheme={progression.selectedBoardTheme}
          quality={quality}
          onChangeQuality={handleChangeQuality}
          onOpenProgression={() => setShowProgressionModal(true)}
          progressionToast={progressionToast}
          onSendAction={handleSendAction}
          onSendChat={handleSendChat}
          onLeaveGame={() => void handleLeaveRoom()}
          error={error}
        />
        {renderProgressionModal()}
      </>
    );
  }

  if (view === 'results' && guest && gameState) {
    return (
      <>
        <ResultsScreen
          state={gameState}
          myPlayerId={guest.guestId}
          t={t.results}
          progressionT={t.progression}
          newlyUnlocked={newlyUnlockedMatch}
          onOpenProgression={() => setShowProgressionModal(true)}
          theme={theme}
          onPlayAgain={async () => {
            if (room) {
              try {
                const res = await rematchRoomApi(guest, room.id);
                setRoom(res.room);
                setGameState(res.gameState);
                setNewlyUnlockedMatch([]);
                setView('game');
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Rematch failed');
              }
            }
          }}
          onReturnHome={() => {
            localStorage.removeItem(ACTIVE_ROOM_KEY);
            setRoom(null);
            setGameState(null);
            setNewlyUnlockedMatch([]);
            setView('home');
          }}
        />
        {renderProgressionModal()}
      </>
    );
  }

  return (
    <HomePage
      t={t}
      language={language}
      onChangeLanguage={setLanguage}
      theme={theme}
      onToggleTheme={handleToggleTheme}
      onPlayNow={() => setView('setup')}
      onQuickBots={() => {
        setPendingQuickBot(true);
        setView('setup');
      }}
    />
  );
}
