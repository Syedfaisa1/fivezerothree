import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  ChevronLeft,
  Copy,
  Gamepad2,
  MessageCircle,
  RotateCcw,
  Send,
  Smartphone,
  Sparkles,
  Trophy,
  Users,
  Wifi,
} from 'lucide-react';
import { BottomSheet } from '../components/BottomSheet';
import { MemoryMatchBoard } from '../components/games/MemoryMatchBoard';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  MemoryAction,
  MemoryEngine,
  MemoryState,
  PublicMemoryView,
} from '../games/memory/engine';
import { MEMORY_THEMES, MemoryTheme } from '../games/memory/themes';
import { GAMES_REGISTRY } from '../games/registry';
import { OnlineRoomHandle, joinOnlineGameRoom } from '../games/realtimeRoom';
import { filterProfanity, generateRoomCode } from '../games/roomCode';
import {
  TicTacToeAction,
  TicTacToeEngine,
  TicTacToeState,
} from '../games/tictactoe/engine';
import {
  GameDifficulty,
  GameMeta,
  GameMode,
  GamePlayer,
  RoomChatMessage,
} from '../games/types';
import { RoomSplitState } from '../types';

interface GamesScreenProps {
  state: RoomSplitState;
  onBack: () => void;
  onNotify: (msg: string) => void;
}

type ActiveView = 'hub' | 'lobby' | 'play';

const QUICK_EMOJIS = ['🔥', '😂', '👏', '😮'];

export const GamesScreen: React.FC<GamesScreenProps> = ({
  state,
  onBack,
  onNotify,
}) => {
  const activeMember =
    state.members.find((m) => m.id === state.activeMemberId) || state.members[0];
  const myId = activeMember?.id || 'local-p1';
  const myName = activeMember?.name || 'Player 1';
  const myColor = activeMember?.color || '#FF6B35';

  const [view, setView] = useState<ActiveView>('hub');
  const [selectedGame, setSelectedGame] = useState<GameMeta | null>(null);
  const [modePickerOpen, setModePickerOpen] = useState(false);

  // Settings for new matches
  const [difficulty, setDifficulty] = useState<GameDifficulty>('medium');
  const [bestOf, setBestOf] = useState<1 | 3 | 5>(3);
  const [memoryPairs, setMemoryPairs] = useState<4 | 6 | 8 | 12>(6);
  const [memoryTheme, setMemoryTheme] = useState<MemoryTheme>('emoji');
  const [passOverlayEnabled, setPassOverlayEnabled] = useState(false);
  const [passInterstitialFor, setPassInterstitialFor] = useState<string | null>(null);

  // Active match state
  const [activeGameId, setActiveGameId] = useState<'tictactoe' | 'memory'>('tictactoe');
  const [activeMode, setActiveMode] = useState<GameMode>('vs_computer');
  const [isMemorySolo, setIsMemorySolo] = useState(false);
  const [players, setPlayers] = useState<GamePlayer[]>([]);
  const [gameState, setGameState] = useState<TicTacToeState | null>(null);
  const [memoryState, setMemoryState] = useState<MemoryState | null>(null);
  const [memoryOnlineView, setMemoryOnlineView] = useState<PublicMemoryView | null>(null);
  const [botThinking, setBotThinking] = useState(false);

  // Online room state
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<RoomChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [seq, setSeq] = useState(0);

  const roomHandleRef = useRef<OnlineRoomHandle<unknown, unknown> | null>(null);
  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;
  const memoryStateRef = useRef(memoryState);
  memoryStateRef.current = memoryState;
  const activeGameIdRef = useRef(activeGameId);
  activeGameIdRef.current = activeGameId;
  const playersRef = useRef(players);
  playersRef.current = players;
  const seqRef = useRef(seq);
  seqRef.current = seq;
  const bestOfRef = useRef(bestOf);
  bestOfRef.current = bestOf;

  const amHost = useMemo(
    () => players.find((p) => p.id === myId)?.isHost ?? true,
    [players, myId]
  );

  // Clean up online channel when leaving lobby/play
  const leaveOnlineRoom = () => {
    roomHandleRef.current?.leave();
    roomHandleRef.current = null;
  };

  useEffect(() => {
    return () => {
      leaveOnlineRoom();
    };
  }, []);

  // Bot turn runner for Vs Computer mode (Tic Tac Toe)
  useEffect(() => {
    if (view !== 'play' || activeGameId !== 'tictactoe' || activeMode !== 'vs_computer' || !gameState) return;
    if (gameState.roundWinner !== null) return;
    const bot = players.find((p) => p.isBot);
    if (!bot || gameState.turn !== bot.id) return;

    setBotThinking(true);
    const delayMs = 750 + Math.floor(Math.random() * 650);
    const t = window.setTimeout(() => {
      const action = TicTacToeEngine.botAction?.(gameState, bot.id, difficulty);
      if (action) {
        setGameState((prev) => (prev ? TicTacToeEngine.apply(prev, bot.id, action) : prev));
      }
      setBotThinking(false);
    }, delayMs);

    return () => {
      window.clearTimeout(t);
      setBotThinking(false);
    };
  }, [view, activeGameId, activeMode, gameState, players, difficulty]);

  // Memory Match: auto-flip back mismatches after 950ms
  useEffect(() => {
    if (view !== 'play' || activeGameId !== 'memory' || !memoryState?.pendingMismatch) return;
    if (activeMode === 'online' && !amHost) return;

    const t = window.setTimeout(() => {
      const next = MemoryEngine.apply(memoryState, memoryState.turn, {
        type: 'resolveMismatch',
      });
      setMemoryState(next);
      if (activeMode === 'online') {
        const nextSeq = seqRef.current + 1;
        setSeq(nextSeq);
        const pub = MemoryEngine.viewFor(next, myId) as PublicMemoryView;
        setMemoryOnlineView(pub);
        roomHandleRef.current?.sendSync({
          status: 'playing',
          settings: { gameId: 'memory', pairs: next.pairs, theme: next.theme },
          state: pub,
          seq: nextSeq,
        });
      }
    }, 950);

    return () => window.clearTimeout(t);
  }, [view, activeGameId, activeMode, amHost, memoryState]);

  // Memory Match: Bot turn runner (Vs Computer)
  useEffect(() => {
    if (view !== 'play' || activeGameId !== 'memory' || activeMode !== 'vs_computer' || !memoryState) {
      return;
    }
    if (memoryState.pendingMismatch || MemoryEngine.isOver(memoryState).over) return;
    const bot = players.find((p) => p.isBot);
    if (!bot || memoryState.turn !== bot.id) return;

    setBotThinking(true);
    const delayMs = 800 + Math.floor(Math.random() * 450);
    const t = window.setTimeout(() => {
      const action = MemoryEngine.botAction?.(memoryState, bot.id, difficulty);
      if (action) {
        setMemoryState((prev) => (prev ? MemoryEngine.apply(prev, bot.id, action) : prev));
      }
      setBotThinking(false);
    }, delayMs);

    return () => {
      window.clearTimeout(t);
      setBotThinking(false);
    };
  }, [view, activeGameId, activeMode, memoryState, players, difficulty]);

  const appendChat = (msg: RoomChatMessage) => {
    setChatMessages((prev) => [...prev.slice(-49), msg]);
  };

  const startLocalGame = (mode: 'vs_computer' | 'pass_phone' | 'solo') => {
    leaveOnlineRoom();
    const targetGame = selectedGame?.id === 'memory' ? 'memory' : 'tictactoe';
    setActiveGameId(targetGame);
    setIsMemorySolo(mode === 'solo');

    let matchPlayers: GamePlayer[];
    if (mode === 'solo') {
      matchPlayers = [{ id: myId, name: myName, color: myColor, isHost: true, ready: true }];
    } else if (mode === 'vs_computer') {
      matchPlayers = [
        { id: myId, name: myName, color: myColor, isHost: true, ready: true },
        { id: 'bot-chai', name: 'Chai Bot', color: '#C7B9FF', isBot: true, ready: true },
      ];
    } else if (targetGame === 'memory' && state.members.length >= 2) {
      matchPlayers = state.members.slice(0, 6).map((m, idx) => ({
        id: m.id,
        name: m.name,
        color: m.color || '#FF6B35',
        isHost: idx === 0,
        ready: true,
      }));
    } else {
      const secondMember = state.members.find((m) => m.id !== myId);
      matchPlayers = [
        { id: myId, name: myName, color: myColor, isHost: true, ready: true },
        {
          id: secondMember?.id || 'local-p2',
          name: secondMember?.name || 'Player 2',
          color: secondMember?.color || '#FFD447',
          ready: true,
        },
      ];
    }

    setActiveMode(mode === 'solo' ? 'pass_phone' : mode);
    setPlayers(matchPlayers);
    if (targetGame === 'memory') {
      setGameState(null);
      setMemoryOnlineView(null);
      setMemoryState(
        MemoryEngine.init(matchPlayers, {
          pairs: memoryPairs,
          theme: memoryTheme,
          members: state.members,
        })
      );
    } else {
      setMemoryState(null);
      setMemoryOnlineView(null);
      setGameState(TicTacToeEngine.init(matchPlayers, { bestOf }));
    }
    setPassInterstitialFor(null);
    setModePickerOpen(false);
    setView('play');
  };

  const connectOnlineRoom = (code: string) => {
    if (!isSupabaseConfigured) {
      onNotify('Connect Supabase to play online rooms across phones.');
      return;
    }
    leaveOnlineRoom();
    const cleanCode = code.trim().toUpperCase();
    const targetGame = selectedGame?.id === 'memory' ? 'memory' : 'tictactoe';
    setActiveGameId(targetGame);
    setIsMemorySolo(false);
    setRoomCode(cleanCode);
    setActiveMode('online');
    setChatMessages([
      {
        id: `sys-${Date.now()}`,
        authorId: 'system',
        authorName: 'Room',
        text: `Joined room ${cleanCode}`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSystem: true,
      },
    ]);
    setModePickerOpen(false);
    setView('lobby');

    const me: GamePlayer = {
      id: myId,
      name: myName,
      color: myColor,
      ready: true,
      connected: true,
    };

    const handle = joinOnlineGameRoom<unknown, unknown>(cleanCode, me, {
      onPlayersChange(list) {
        setPlayers(list);
      },
      onSync(payload) {
        if (payload.seq < seqRef.current) return;
        setSeq(payload.seq);
        const remoteGameId = payload.settings?.gameId === 'memory' ? 'memory' : 'tictactoe';
        setActiveGameId(remoteGameId);
        if (payload.settings?.bestOf === 1 || payload.settings?.bestOf === 3 || payload.settings?.bestOf === 5) {
          setBestOf(payload.settings.bestOf);
        }
        if (payload.state) {
          if (remoteGameId === 'memory') {
            setMemoryOnlineView(payload.state as PublicMemoryView);
          } else {
            setGameState(payload.state as TicTacToeState);
          }
        }
        setView(payload.status === 'playing' ? 'play' : 'lobby');
      },
      onAction(payload) {
        const curPlayers = playersRef.current;
        const iAmHost = curPlayers.find((p) => p.id === myId)?.isHost;
        if (!iAmHost) return;

        if (activeGameIdRef.current === 'memory') {
          const curMem = memoryStateRef.current;
          if (!curMem) return;
          const memAction = payload.action as MemoryAction;
          if (!MemoryEngine.validate(curMem, payload.playerId, memAction)) return;
          const next = MemoryEngine.apply(curMem, payload.playerId, memAction);
          const nextSeq = seqRef.current + 1;
          setSeq(nextSeq);
          setMemoryState(next);
          const pub = MemoryEngine.viewFor(next, myId) as PublicMemoryView;
          setMemoryOnlineView(pub);
          roomHandleRef.current?.sendSync({
            status: 'playing',
            settings: { gameId: 'memory', pairs: next.pairs, theme: next.theme },
            state: pub,
            seq: nextSeq,
          });
          return;
        }

        const curState = gameStateRef.current;
        if (!curState) return;
        const tttAction = payload.action as TicTacToeAction;
        if (!TicTacToeEngine.validate(curState, payload.playerId, tttAction)) return;
        const next = TicTacToeEngine.apply(curState, payload.playerId, tttAction);
        const nextSeq = seqRef.current + 1;
        setSeq(nextSeq);
        setGameState(next);
        roomHandleRef.current?.sendSync({
          status: 'playing',
          settings: { gameId: 'tictactoe', bestOf: bestOfRef.current },
          state: next,
          seq: nextSeq,
        });
      },
      onChat(msg) {
        appendChat(msg);
      },
      onReadyToggle(payload) {
        setPlayers((prev) =>
          prev.map((p) => (p.id === payload.playerId ? { ...p, ready: payload.ready } : p))
        );
      },
      onRematch() {
        setGameState(null);
        setMemoryState(null);
        setMemoryOnlineView(null);
        setView('lobby');
      },
    });

    roomHandleRef.current = handle;
  };

  const handleOpenGame = (game: GameMeta) => {
    if (!game.ready) {
      onNotify(`${game.name} is next in our Games roadmap — Tic Tac Toe & Memory Match are ready!`);
      return;
    }
    setSelectedGame(game);
    setModePickerOpen(true);
  };

  const handleStartOnlineMatch = () => {
    if (players.length < 2) {
      onNotify('Wait for 1 more friend to join, or play Vs Computer.');
      return;
    }
    if (activeGameId === 'memory') {
      const group = players.slice(0, 6);
      const initial = MemoryEngine.init(group, {
        pairs: memoryPairs,
        theme: memoryTheme,
        members: state.members,
      });
      const pub = MemoryEngine.viewFor(initial, myId) as PublicMemoryView;
      const nextSeq = seq + 1;
      setSeq(nextSeq);
      setMemoryState(initial);
      setMemoryOnlineView(pub);
      setView('play');
      roomHandleRef.current?.sendSync({
        status: 'playing',
        settings: { gameId: 'memory', pairs: memoryPairs, theme: memoryTheme },
        state: pub,
        seq: nextSeq,
      });
      return;
    }

    const pair = players.slice(0, 2);
    const initial = TicTacToeEngine.init(pair, { bestOf });
    const nextSeq = seq + 1;
    setSeq(nextSeq);
    setGameState(initial);
    setView('play');
    roomHandleRef.current?.sendSync({
      status: 'playing',
      settings: { gameId: 'tictactoe', bestOf },
      state: initial,
      seq: nextSeq,
    });
  };

  const handleMemoryFlip = (index: number) => {
    const viewData =
      activeMode === 'online'
        ? memoryOnlineView
        : memoryState
        ? (MemoryEngine.viewFor(memoryState, myId) as PublicMemoryView)
        : null;
    if (!viewData || botThinking || viewData.pendingMismatch) return;

    const actorId = activeMode === 'pass_phone' ? viewData.turn : myId;
    if (viewData.turn !== actorId) return;

    const action: MemoryAction = { type: 'flip', index };
    if (activeMode === 'online') {
      if (amHost && memoryState) {
        if (!MemoryEngine.validate(memoryState, myId, action)) return;
        const next = MemoryEngine.apply(memoryState, myId, action);
        const nextSeq = seq + 1;
        setSeq(nextSeq);
        setMemoryState(next);
        const pub = MemoryEngine.viewFor(next, myId) as PublicMemoryView;
        setMemoryOnlineView(pub);
        roomHandleRef.current?.sendSync({
          status: 'playing',
          settings: { gameId: 'memory', pairs: next.pairs, theme: next.theme },
          state: pub,
          seq: nextSeq,
        });
      } else {
        const nextSeq = seq + 1;
        setSeq(nextSeq);
        roomHandleRef.current?.sendAction(myId, action, nextSeq);
      }
      return;
    }

    if (!memoryState || !MemoryEngine.validate(memoryState, actorId, action)) return;
    setMemoryState(MemoryEngine.apply(memoryState, actorId, action));
  };

  const handleCellTap = (cell: number) => {
    if (!gameState || botThinking) return;
    const actorId =
      activeMode === 'pass_phone' ? gameState.turn : myId;

    const action: TicTacToeAction = { type: 'place', cell };
    if (!TicTacToeEngine.validate(gameState, actorId, action)) return;

    if (activeMode === 'online') {
      if (amHost) {
        const next = TicTacToeEngine.apply(gameState, myId, action);
        const nextSeq = seq + 1;
        setSeq(nextSeq);
        setGameState(next);
        roomHandleRef.current?.sendSync({
          status: 'playing',
          settings: { bestOf },
          state: next,
          seq: nextSeq,
        });
      } else {
        const nextSeq = seq + 1;
        setSeq(nextSeq);
        roomHandleRef.current?.sendAction(myId, action, nextSeq);
      }
      return;
    }

    const next = TicTacToeEngine.apply(gameState, actorId, action);
    setGameState(next);
    if (
      activeMode === 'pass_phone' &&
      passOverlayEnabled &&
      next.roundWinner === null
    ) {
      const nextPlayer = players.find((p) => p.id === next.turn);
      if (nextPlayer) setPassInterstitialFor(nextPlayer.name);
    }
  };

  const handleNextRound = () => {
    if (!gameState) return;
    const action: TicTacToeAction = { type: 'nextRound' };
    if (!TicTacToeEngine.validate(gameState, myId, action)) return;

    if (activeMode === 'online') {
      if (!amHost) return;
      const next = TicTacToeEngine.apply(gameState, myId, action);
      const nextSeq = seq + 1;
      setSeq(nextSeq);
      setGameState(next);
      roomHandleRef.current?.sendSync({
        status: 'playing',
        settings: { bestOf },
        state: next,
        seq: nextSeq,
      });
      return;
    }

    setGameState(TicTacToeEngine.apply(gameState, myId, action));
  };

  const handleRematch = () => {
    if (activeGameId === 'memory') {
      if (activeMode === 'online') {
        if (amHost) {
          const group = players.slice(0, 6);
          const fresh = MemoryEngine.init(group, {
            pairs: memoryPairs,
            theme: memoryTheme,
            members: state.members,
          });
          const pub = MemoryEngine.viewFor(fresh, myId) as PublicMemoryView;
          const nextSeq = seq + 1;
          setSeq(nextSeq);
          setMemoryState(fresh);
          setMemoryOnlineView(pub);
          roomHandleRef.current?.sendSync({
            status: 'playing',
            settings: { gameId: 'memory', pairs: memoryPairs, theme: memoryTheme },
            state: pub,
            seq: nextSeq,
          });
        }
        return;
      }
      setMemoryState(
        MemoryEngine.init(players, {
          pairs: memoryPairs,
          theme: memoryTheme,
          members: state.members,
        })
      );
      return;
    }

    if (activeMode === 'online') {
      if (amHost) {
        const pair = players.slice(0, 2);
        const fresh = TicTacToeEngine.init(pair, { bestOf });
        const nextSeq = seq + 1;
        setSeq(nextSeq);
        setGameState(fresh);
        roomHandleRef.current?.sendSync({
          status: 'playing',
          settings: { gameId: 'tictactoe', bestOf },
          state: fresh,
          seq: nextSeq,
        });
      }
      return;
    }
    setGameState(TicTacToeEngine.init(players, { bestOf }));
    setPassInterstitialFor(null);
  };

  const handleSendChat = (text: string) => {
    const cleaned = filterProfanity(text);
    if (!cleaned) return;
    const msg: RoomChatMessage = {
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorId: myId,
      authorName: myName,
      text: cleaned.slice(0, 180),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    appendChat(msg);
    roomHandleRef.current?.sendChat(msg);
    setChatInput('');
  };

  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      onNotify(`Room code ${roomCode} copied!`);
    } catch {
      onNotify(`Share room code: ${roomCode}`);
    }
  };

  // ==================== HUB VIEW ====================
  if (view === 'hub') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <header className="sub-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="icon-btn-48"
              onClick={onBack}
              aria-label="Back to More"
            >
              <ChevronLeft size={22} />
            </button>
            <div>
              <h1 className="t-title" style={{ margin: 0 }}>
                Fun Games
              </h1>
              <div className="t-caption">Play with roommates • No money or bets</div>
            </div>
          </div>
          <span
            className="status-badge"
            style={{ background: '#FFD447', color: '#141416', fontWeight: 800 }}
          >
            <Gamepad2 size={14} /> 6 Games
          </span>
        </header>

        {/* Join Online Room Code Bar */}
        <section
          className="card"
          style={{
            padding: 12,
            borderRadius: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <input
            type="text"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase().slice(0, 6))}
            placeholder="Enter 6-char room code"
            aria-label="Enter 6-character room code"
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: 42,
              padding: '0 12px',
              borderRadius: 12,
              border: '1.5px solid var(--border)',
              background: 'var(--surface-subtle)',
              fontWeight: 700,
              letterSpacing: '0.08em',
              fontSize: 14,
            }}
          />
          <button
            type="button"
            className="btn-sm-pill btn-primary"
            disabled={joinCodeInput.trim().length < 4}
            onClick={() => connectOnlineRoom(joinCodeInput)}
          >
            <Wifi size={15} /> Join
          </button>
        </section>

        {/* 2-Column Bento Grid of Games */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 10,
          }}
        >
          {GAMES_REGISTRY.map((game) => (
            <button
              key={game.id}
              type="button"
              onClick={() => handleOpenGame(game)}
              style={{
                padding: 14,
                borderRadius: 22,
                background: game.cardBg,
                color: '#141416',
                textAlign: 'left',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 12,
                minHeight: 142,
                boxShadow: 'var(--shadow-sm)',
                opacity: game.ready ? 1 : 0.88,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                }}
              >
                <span
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 14,
                    background: 'rgba(255,255,255,0.72)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 20,
                  }}
                >
                  {game.emoji}
                </span>
                <span
                  style={{
                    padding: '4px 9px',
                    borderRadius: 999,
                    background: game.ready ? '#141416' : 'rgba(20,20,22,0.14)',
                    color: game.ready ? '#FFFFFF' : '#141416',
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  {game.ready ? 'Play' : 'Soon'}
                </span>
              </div>

              <div>
                <div style={{ fontWeight: 800, fontSize: 15.5, lineHeight: 1.2 }}>
                  {game.name}
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.78, marginTop: 3 }}>
                  {game.tagline}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    marginTop: 6,
                    opacity: 0.72,
                  }}
                >
                  {game.minPlayers === game.maxPlayers
                    ? `${game.minPlayers} players`
                    : `${game.minPlayers}-${game.maxPlayers} players`}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Mode Picker BottomSheet / Modal */}
        <BottomSheet
          open={modePickerOpen && Boolean(selectedGame)}
          onClose={() => setModePickerOpen(false)}
          title={selectedGame?.name || 'Play'}
          subtitle="Choose how you want to play"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Difficulty & Best Of settings */}
            <div
              className="card"
              style={{
                padding: 12,
                borderRadius: 18,
                background: 'var(--surface-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div>
                <div className="t-caption" style={{ fontWeight: 700, marginBottom: 6 }}>
                  Bot Difficulty
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {(['easy', 'medium', 'hard'] as GameDifficulty[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      className={`btn-sm-pill ${
                        difficulty === lvl ? 'btn-primary' : 'btn-secondary'
                      }`}
                      style={{ flex: 1, textTransform: 'capitalize' }}
                      onClick={() => setDifficulty(lvl)}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {selectedGame?.id === 'memory' ? (
                <>
                  <div>
                    <div className="t-caption" style={{ fontWeight: 700, marginBottom: 6 }}>
                      Grid Size
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {([4, 6, 8, 12] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          className={`btn-sm-pill ${
                            memoryPairs === p ? 'btn-primary' : 'btn-secondary'
                          }`}
                          style={{ flex: 1 }}
                          onClick={() => setMemoryPairs(p)}
                        >
                          {p} pairs
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="t-caption" style={{ fontWeight: 700, marginBottom: 6 }}>
                      Card Theme
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {MEMORY_THEMES.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          className={`btn-sm-pill ${
                            memoryTheme === t.id ? 'btn-primary' : 'btn-secondary'
                          }`}
                          onClick={() => setMemoryTheme(t.id)}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div>
                  <div className="t-caption" style={{ fontWeight: 700, marginBottom: 6 }}>
                    Series Length
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {([1, 3, 5] as const).map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`btn-sm-pill ${bestOf === n ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ flex: 1 }}
                        onClick={() => setBestOf(n)}
                      >
                        Best of {n}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {selectedGame?.id === 'memory' && (
              <button
                type="button"
                className="btn-pill"
                style={{
                  width: '100%',
                  justifyContent: 'flex-start',
                  padding: '0 18px',
                  background: '#A7F3B5',
                  color: '#141416',
                }}
                onClick={() => startLocalGame('solo')}
              >
                <Sparkles size={19} /> Play Solo (Timed)
              </button>
            )}

            <button
              type="button"
              className="btn-pill btn-primary"
              style={{ width: '100%', justifyContent: 'flex-start', padding: '0 18px' }}
              onClick={() => startLocalGame('vs_computer')}
            >
              <Bot size={19} /> Play vs Computer ({difficulty})
            </button>

            <button
              type="button"
              className="btn-pill"
              style={{
                width: '100%',
                justifyContent: 'flex-start',
                padding: '0 18px',
                background: '#C7B9FF',
                color: '#141416',
              }}
              onClick={() => connectOnlineRoom(generateRoomCode())}
            >
              <Wifi size={19} /> Play with Friends Online
            </button>

            <button
              type="button"
              className="btn-pill"
              style={{
                width: '100%',
                justifyContent: 'flex-start',
                padding: '0 18px',
                background: '#FFD447',
                color: '#141416',
              }}
              onClick={() => startLocalGame('pass_phone')}
            >
              <Smartphone size={19} /> Pass the Phone (Offline)
            </button>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 12.5,
                color: 'var(--text-secondary)',
                paddingLeft: 4,
              }}
            >
              <input
                type="checkbox"
                checked={passOverlayEnabled}
                onChange={(e) => setPassOverlayEnabled(e.target.checked)}
              />
              Show &quot;Pass to next player&quot; overlay between turns
            </label>
          </div>
        </BottomSheet>
      </div>
    );
  }

  // ==================== ONLINE LOBBY VIEW ====================
  if (view === 'lobby') {
    const meReady = players.find((p) => p.id === myId)?.ready ?? true;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <header className="sub-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="icon-btn-48"
              onClick={() => {
                leaveOnlineRoom();
                setView('hub');
              }}
              aria-label="Leave room"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="t-title" style={{ margin: 0 }}>
                {selectedGame?.name || 'Game Lobby'}
              </h1>
              <div className="t-caption">Share room code with friends</div>
            </div>
          </div>

          <button
            type="button"
            className="btn-sm-pill"
            onClick={copyRoomCode}
            style={{ background: '#FFD447', color: '#141416' }}
          >
            <span>{roomCode}</span>
            <Copy size={14} />
          </button>
        </header>

        {/* Players in Lobby */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="t-section" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Users size={16} /> Players ({players.length}/{activeGameId === 'memory' ? 6 : 2})
            </div>
            <button
              type="button"
              className={`btn-sm-pill ${meReady ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => roomHandleRef.current?.sendReady(myId, !meReady)}
            >
              <Check size={14} /> {meReady ? 'Ready' : 'Tap Ready'}
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {players.map((p) => (
              <div
                key={p.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 14,
                  background: 'var(--surface-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 10,
                      background: p.color,
                      color: '#141416',
                      fontWeight: 800,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {p.name.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>
                      {p.name} {p.id === myId ? '(You)' : ''}
                    </div>
                    <div className="t-caption" style={{ fontSize: 11.5 }}>
                      {p.isHost ? 'Host' : 'Player'}
                    </div>
                  </div>
                </div>
                <span
                  className={`status-badge ${p.ready ? 'badge-get' : 'badge-pending'}`}
                >
                  {p.ready ? 'Ready' : 'Waiting'}
                </span>
              </div>
            ))}
          </div>

          {amHost && (
            <button
              type="button"
              className="btn-pill btn-primary"
              onClick={handleStartOnlineMatch}
              style={{ width: '100%', marginTop: 4 }}
            >
              <Sparkles size={17} />{' '}
              {activeGameId === 'memory'
                ? `Start Memory (${memoryPairs} pairs)`
                : `Start Match (Best of ${bestOf})`}
            </button>
          )}
        </section>

        {/* Lobby Chat */}
        <RoomChatBox
          messages={chatMessages}
          input={chatInput}
          onInputChange={setChatInput}
          onSend={() => handleSendChat(chatInput)}
          onEmoji={(e) => handleSendChat(e)}
        />
      </div>
    );
  }

  // ==================== PLAY VIEW (MEMORY MATCH) ====================
  if (activeGameId === 'memory') {
    const viewData =
      activeMode === 'online'
        ? memoryOnlineView
        : memoryState
        ? (MemoryEngine.viewFor(memoryState, myId) as PublicMemoryView)
        : null;
    if (!viewData) return null;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <MemoryMatchBoard
          view={viewData}
          players={players}
          isSolo={isMemorySolo}
          isOnline={activeMode === 'online'}
          amHost={amHost}
          botThinking={botThinking}
          roomCode={roomCode}
          onFlip={handleMemoryFlip}
          onRematch={handleRematch}
          onBackToHub={() => {
            leaveOnlineRoom();
            setView('hub');
          }}
          onToggleChat={() => setChatOpen((v) => !v)}
        />
        {activeMode === 'online' && chatOpen && (
          <RoomChatBox
            messages={chatMessages}
            input={chatInput}
            onInputChange={setChatInput}
            onSend={() => handleSendChat(chatInput)}
            onEmoji={(e) => handleSendChat(e)}
          />
        )}
      </div>
    );
  }

  // ==================== PLAY VIEW (TIC TAC TOE) ====================
  if (!gameState) return null;

  const p1 = players[0];
  const p2 = players[1];
  const result = TicTacToeEngine.isOver(gameState);
  const currentTurnPlayer = players.find((p) => p.id === gameState.turn);
  const roundWinnerPlayer =
    gameState.roundWinner && gameState.roundWinner !== 'draw'
      ? players.find((p) => p.id === gameState.roundWinner)
      : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <header className="sub-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="icon-btn-48"
            onClick={() => {
              leaveOnlineRoom();
              setView('hub');
            }}
            aria-label="Back to Games Hub"
          >
            <ChevronLeft size={22} />
          </button>
          <div>
            <h1 className="t-title" style={{ margin: 0 }}>
              Tic Tac Toe
            </h1>
            <div className="t-caption">
              Round {gameState.round} • Best of {gameState.bestOf}
              {activeMode === 'online' && roomCode ? ` • ${roomCode}` : ''}
            </div>
          </div>
        </div>

        {activeMode === 'online' && (
          <button
            type="button"
            className="btn-sm-pill btn-secondary"
            onClick={() => setChatOpen((v) => !v)}
          >
            <MessageCircle size={15} /> Chat
          </button>
        )}
      </header>

      {/* Player Score Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr auto 1fr',
          gap: 8,
          alignItems: 'center',
        }}
      >
        {[p1, p2].map((player, idx) => {
          if (!player) return null;
          const isActive = gameState.roundWinner === null && gameState.turn === player.id;
          const mark = gameState.marks[player.id];
          const score = gameState.seriesScore[player.id] || 0;
          return (
            <React.Fragment key={player.id}>
              {idx === 1 && (
                <div className="t-caption" style={{ fontWeight: 800, padding: '0 2px' }}>
                  VS
                </div>
              )}
              <div
                className="card"
                style={{
                  padding: '10px 12px',
                  borderRadius: 18,
                  border: isActive ? '2px solid #FF6B35' : '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: 13.5,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {player.name}
                    {player.isBot ? ' (Bot)' : ''}
                  </div>
                  <div className="t-caption" style={{ fontSize: 11.5 }}>
                    Mark: <strong>{mark}</strong>
                  </div>
                </div>
                <span
                  style={{
                    minWidth: 28,
                    height: 28,
                    borderRadius: 10,
                    background: isActive ? '#FF6B35' : 'var(--surface-subtle)',
                    color: isActive ? '#FFFFFF' : 'var(--text-primary)',
                    fontWeight: 800,
                    fontSize: 14,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {score}
                </span>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Turn / Thinking Banner */}
      <div style={{ textAlign: 'center', minHeight: 22 }}>
        {gameState.roundWinner === null && (
          <span className="t-caption" style={{ fontWeight: 700 }}>
            {botThinking
              ? `${currentTurnPlayer?.name || 'Bot'} is thinking...`
              : `${currentTurnPlayer?.name || 'Player'}'s turn (${gameState.marks[gameState.turn]})`}
          </span>
        )}
      </div>

      {/* 3x3 Board */}
      <div
        className="card"
        style={{
          padding: 14,
          borderRadius: 26,
          maxWidth: 360,
          width: '100%',
          margin: '0 auto',
          position: 'relative',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 10,
          }}
        >
          {gameState.board.map((cell, idx) => {
            const row = Math.floor(idx / 3) + 1;
            const col = (idx % 3) + 1;
            const isWinningCell = gameState.winningLine?.includes(idx) ?? false;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleCellTap(idx)}
                aria-label={`Row ${row}, Column ${col}, ${cell || 'empty'}`}
                style={{
                  aspectRatio: '1 / 1',
                  borderRadius: 18,
                  background: isWinningCell ? '#A7F3B5' : 'var(--surface-subtle)',
                  border: isWinningCell
                    ? '2px solid #16A34A'
                    : '1.5px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 38,
                  fontWeight: 900,
                  color:
                    isWinningCell
                      ? '#141416'
                      : cell === 'X'
                      ? '#FF6B35'
                      : '#7C6AE6',
                  transition: 'transform 120ms ease, background 150ms ease',
                }}
              >
                {cell === 'X' && (
                  <svg width="42" height="42" viewBox="0 0 42 42" aria-hidden="true">
                    <path
                      d="M10 10L32 32M32 10L10 32"
                      stroke="currentColor"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
                {cell === 'O' && (
                  <svg width="42" height="42" viewBox="0 0 42 42" aria-hidden="true">
                    <circle
                      cx="21"
                      cy="21"
                      r="12"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="6"
                    />
                  </svg>
                )}
              </button>
            );
          })}
        </div>

        {/* Pass-the-phone privacy overlay */}
        {passInterstitialFor && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 26,
              background: 'var(--surface)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              padding: 20,
              textAlign: 'center',
              zIndex: 5,
            }}
          >
            <Smartphone size={32} />
            <div style={{ fontWeight: 800, fontSize: 18 }}>
              Pass to {passInterstitialFor}
            </div>
            <button
              type="button"
              className="btn-pill btn-primary"
              onClick={() => setPassInterstitialFor(null)}
            >
              Ready to Play
            </button>
          </div>
        )}
      </div>

      {/* Round / Series Result Banner */}
      {gameState.roundWinner !== null && (
        <section
          className="card"
          style={{
            padding: 16,
            borderRadius: 22,
            background: result.over ? '#FFD447' : 'var(--surface)',
            color: result.over ? '#141416' : 'var(--text-primary)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            textAlign: 'center',
          }}
        >
          <Trophy size={26} />
          <div style={{ fontWeight: 800, fontSize: 17 }}>
            {result.over
              ? result.winners && result.winners.length > 0
                ? `${players.find((p) => p.id === result.winners![0])?.name || 'Winner'} wins the series!`
                : 'Series Draw!'
              : gameState.roundWinner === 'draw'
              ? 'Round Draw!'
              : `${roundWinnerPlayer?.name || 'Player'} wins Round ${gameState.round}!`}
          </div>

          <div style={{ display: 'flex', gap: 8, width: '100%', maxWidth: 320 }}>
            {!result.over ? (
              (activeMode !== 'online' || amHost) && (
                <button
                  type="button"
                  className="btn-pill btn-primary"
                  onClick={handleNextRound}
                  style={{ flex: 1 }}
                >
                  Next Round
                </button>
              )
            ) : (
              (activeMode !== 'online' || amHost) && (
                <button
                  type="button"
                  className="btn-pill btn-primary"
                  onClick={handleRematch}
                  style={{ flex: 1 }}
                >
                  <RotateCcw size={16} /> Rematch
                </button>
              )
            )}
            <button
              type="button"
              className="btn-pill btn-secondary"
              onClick={() => {
                leaveOnlineRoom();
                setView('hub');
              }}
              style={{ flex: 1 }}
            >
              Games Hub
            </button>
          </div>
        </section>
      )}

      {activeMode === 'online' && chatOpen && (
        <RoomChatBox
          messages={chatMessages}
          input={chatInput}
          onInputChange={setChatInput}
          onSend={() => handleSendChat(chatInput)}
          onEmoji={(e) => handleSendChat(e)}
        />
      )}
    </div>
  );
};

const RoomChatBox: React.FC<{
  messages: RoomChatMessage[];
  input: string;
  onInputChange: (v: string) => void;
  onSend: () => void;
  onEmoji: (emoji: string) => void;
}> = ({ messages, input, onInputChange, onSend, onEmoji }) => (
  <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div className="t-section">Room Chat</div>
      <div style={{ display: 'flex', gap: 6 }}>
        {QUICK_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onEmoji(emoji)}
            style={{
              width: 30,
              height: 30,
              borderRadius: 999,
              background: 'var(--surface-subtle)',
              fontSize: 15,
            }}
            aria-label={`React ${emoji}`}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>

    <div
      style={{
        maxHeight: 150,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      {messages.map((m) => (
        <div key={m.id} style={{ fontSize: 13 }}>
          {m.isSystem ? (
            <span className="t-caption">{m.text}</span>
          ) : (
            <>
              <strong>{m.authorName}: </strong>
              <span>{m.text}</span>
            </>
          )}
        </div>
      ))}
    </div>

    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSend();
      }}
      style={{ display: 'flex', gap: 6 }}
    >
      <input
        type="text"
        value={input}
        onChange={(e) => onInputChange(e.target.value)}
        placeholder="Say hi..."
        style={{
          flex: 1,
          minHeight: 40,
          padding: '0 12px',
          borderRadius: 12,
          border: '1.5px solid var(--border)',
          background: 'var(--surface-subtle)',
          fontSize: 13.5,
        }}
      />
      <button type="submit" className="btn-sm-pill btn-primary" aria-label="Send message">
        <Send size={15} />
      </button>
    </form>
  </section>
);
