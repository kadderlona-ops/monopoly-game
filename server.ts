import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import {
  generateGuestId,
  generateRoomCode,
  generateSessionToken,
  hashToken,
  isValidAvatar,
  isValidColor,
  sanitizeNickname,
  sanitizeRoomName,
  verifyTokenHash,
} from './src/server/auth';
import {
  cleanupExpiredRooms,
  createRoom,
  deleteRoom,
  getGuestSession,
  getRoomByCode,
  getRoomById,
  listPublicRooms,
  resetAllPlayerConnectionsOnBoot,
  saveGuestSession,
  StoredGuest,
  StoredRoom,
  toRoomSummary,
  touchGuestSession,
  updateRoom,
} from './src/server/db';
import {
  attachWebSocketServer,
  broadcastRoomUpdate,
  scheduleBotTurnIfNeeded,
} from './src/server/wsManager';
import { AVATAR_OPTIONS, PLAYER_COLORS } from './src/shared/boardData';
import { createInitialGameState } from './src/shared/gameEngine';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface AuthedRequest extends Request {
  guest?: StoredGuest;
}

function authenticateGuest(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const guestId = String(req.headers['x-guest-id'] || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!guestId || !token) {
    res.status(401).json({ error: 'Missing guest session credentials' });
    return;
  }

  const guest = getGuestSession(guestId);
  if (!guest || !verifyTokenHash(token, guest.tokenHash)) {
    res.status(401).json({ error: 'Invalid or expired guest session' });
    return;
  }

  touchGuestSession(guestId);
  req.guest = guest;
  next();
}

async function startServer() {
  resetAllPlayerConnectionsOnBoot();
  cleanupExpiredRooms();
  setInterval(() => {
    cleanupExpiredRooms();
  }, 15 * 60 * 1000);

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '128kb' }));

  // Same-origin / configured APP_URL CORS check for API routes
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    const appUrl = process.env.APP_URL;
    if (origin && (!appUrl || origin === appUrl || origin.startsWith('http://localhost:'))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Guest-Id');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: Date.now() });
  });

  // Create or update anonymous guest session
  app.post('/api/guest', (req, res) => {
    const nickname = sanitizeNickname(req.body?.nickname);
    if (!nickname) {
      res.status(400).json({ error: 'Nickname must be 2–20 characters.' });
      return;
    }
    const avatarId = isValidAvatar(req.body?.avatarId)
      ? req.body.avatarId
      : AVATAR_OPTIONS[0].id;
    const color = isValidColor(req.body?.color) ? req.body.color : PLAYER_COLORS[0].hex;

    // Check if returning guest is updating their own profile
    const authHeader = req.headers.authorization || '';
    const existingId = String(req.headers['x-guest-id'] || '');
    const existingToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (existingId && existingToken) {
      const existing = getGuestSession(existingId);
      if (existing && verifyTokenHash(existingToken, existing.tokenHash)) {
        const updated: StoredGuest = {
          ...existing,
          nickname,
          avatarId,
          color,
          lastSeen: Date.now(),
        };
        saveGuestSession(updated);
        res.json({
          guestId: updated.guestId,
          token: existingToken,
          nickname: updated.nickname,
          avatarId: updated.avatarId,
          color: updated.color,
        });
        return;
      }
    }

    const guestId = generateGuestId();
    const token = generateSessionToken();
    const now = Date.now();
    saveGuestSession({
      guestId,
      tokenHash: hashToken(token),
      nickname,
      avatarId,
      color,
      createdAt: now,
      lastSeen: now,
    });

    res.status(201).json({
      guestId,
      token,
      nickname,
      avatarId,
      color,
    });
  });

  app.get('/api/guest/me', authenticateGuest, (req: AuthedRequest, res) => {
    const guest = req.guest!;
    res.json({
      guestId: guest.guestId,
      nickname: guest.nickname,
      avatarId: guest.avatarId,
      color: guest.color,
    });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: listPublicRooms() });
  });

  app.get('/api/rooms/by-code/:code', (req, res) => {
    const room = getRoomByCode(req.params.code);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }
    res.json({ room: toRoomSummary(room) });
  });

  app.get('/api/rooms/:roomId', authenticateGuest, (req: AuthedRequest, res) => {
    const room = getRoomById(String(req.params.roomId));
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }
    const isMember = room.players.some((p) => p.id === req.guest!.guestId);
    if (!isMember) {
      res.status(403).json({ error: 'Not a member of this room' });
      return;
    }
    res.json({
      room: toRoomSummary(room),
      gameState: room.gameState,
    });
  });

  app.post('/api/rooms', authenticateGuest, (req: AuthedRequest, res) => {
    const guest = req.guest!;
    const name = sanitizeRoomName(req.body?.name || `${guest.nickname}'s Table`);
    const isPublic = Boolean(req.body?.isPublic);
    const maxPlayers = Math.max(2, Math.min(6, Number(req.body?.maxPlayers) || 4));
    const botCount = Math.max(0, Math.min(maxPlayers - 1, Number(req.body?.botCount) || 0));
    const autoStart = Boolean(req.body?.autoStart);

    let code = generateRoomCode();
    while (getRoomByCode(code)) {
      code = generateRoomCode();
    }

    const now = Date.now();
    const roomId = `rm_${crypto.randomBytes(6).toString('hex')}`;
    const players: StoredRoom['players'] = [
      {
        id: guest.guestId,
        nickname: guest.nickname,
        avatarId: guest.avatarId,
        color: guest.color,
        isBot: false,
        isHost: true,
        isReady: true,
        connected: true,
      },
    ];

    const usedAvatars = new Set([guest.avatarId]);
    const usedColors = new Set([guest.color]);
    const botNames = ['Atlas AI', 'Nova AI', 'Vega AI', 'Orion AI', 'Lyra AI'];

    for (let i = 0; i < botCount; i++) {
      const av = AVATAR_OPTIONS.find((a) => !usedAvatars.has(a.id)) ?? AVATAR_OPTIONS[(i + 1) % AVATAR_OPTIONS.length];
      const col = PLAYER_COLORS.find((c) => !usedColors.has(c.hex)) ?? PLAYER_COLORS[(i + 1) % PLAYER_COLORS.length];
      usedAvatars.add(av.id);
      usedColors.add(col.hex);
      players.push({
        id: `bot_${crypto.randomBytes(4).toString('hex')}`,
        nickname: botNames[i % botNames.length],
        avatarId: av.id,
        color: col.hex,
        isBot: true,
        isHost: false,
        isReady: true,
        connected: true,
      });
    }

    const shouldStart = autoStart && players.length >= 2;
    const room: StoredRoom = {
      id: roomId,
      code,
      name,
      isPublic,
      status: shouldStart ? 'playing' : 'waiting',
      maxPlayers,
      hostId: guest.guestId,
      players,
      gameState: shouldStart ? createInitialGameState(roomId, players) : null,
      createdAt: now,
      updatedAt: now,
    };

    createRoom(room);
    if (shouldStart) {
      scheduleBotTurnIfNeeded(room.id);
    }

    res.status(201).json({
      room: toRoomSummary(room),
      gameState: room.gameState,
    });
  });

  app.post('/api/rooms/join', authenticateGuest, (req: AuthedRequest, res) => {
    const guest = req.guest!;
    const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    const roomId = typeof req.body?.roomId === 'string' ? req.body.roomId.trim() : '';

    const room = roomId ? getRoomById(roomId) : code ? getRoomByCode(code) : null;
    if (!room) {
      res.status(404).json({ error: 'Room not found. Check the room code.' });
      return;
    }

    const existingMember = room.players.find((p) => p.id === guest.guestId);
    if (existingMember) {
      existingMember.connected = true;
      existingMember.nickname = guest.nickname;
      existingMember.avatarId = guest.avatarId;
      room.updatedAt = Date.now();
      updateRoom(room);
      broadcastRoomUpdate(room.id);
      res.json({ room: toRoomSummary(room), gameState: room.gameState });
      return;
    }

    if (room.status !== 'waiting') {
      res.status(409).json({ error: 'This match is already in progress.' });
      return;
    }
    if (room.players.length >= room.maxPlayers) {
      res.status(409).json({ error: 'Room is full.' });
      return;
    }

    // Pick a non-conflicting color if possible
    const takenColors = new Set(room.players.map((p) => p.color));
    const chosenColor = !takenColors.has(guest.color)
      ? guest.color
      : PLAYER_COLORS.find((c) => !takenColors.has(c.hex))?.hex ?? guest.color;

    room.players.push({
      id: guest.guestId,
      nickname: guest.nickname,
      avatarId: guest.avatarId,
      color: chosenColor,
      isBot: false,
      isHost: false,
      isReady: false,
      connected: true,
    });
    room.updatedAt = Date.now();
    updateRoom(room);
    broadcastRoomUpdate(room.id);

    res.json({ room: toRoomSummary(room), gameState: room.gameState });
  });

  app.post('/api/rooms/:roomId/ready', authenticateGuest, (req: AuthedRequest, res) => {
    const room = getRoomById(String(req.params.roomId));
    if (!room || room.status !== 'waiting') {
      res.status(404).json({ error: 'Waiting room not found' });
      return;
    }
    const player = room.players.find((p) => p.id === req.guest!.guestId);
    if (!player) {
      res.status(403).json({ error: 'Not in this room' });
      return;
    }
    player.isReady = typeof req.body?.ready === 'boolean' ? req.body.ready : !player.isReady;
    room.updatedAt = Date.now();
    updateRoom(room);
    broadcastRoomUpdate(room.id);
    res.json({ room: toRoomSummary(room) });
  });

  app.post('/api/rooms/:roomId/bots', authenticateGuest, (req: AuthedRequest, res) => {
    const room = getRoomById(String(req.params.roomId));
    if (!room || room.status !== 'waiting') {
      res.status(404).json({ error: 'Waiting room not found' });
      return;
    }
    if (room.hostId !== req.guest!.guestId) {
      res.status(403).json({ error: 'Only the host can manage bots' });
      return;
    }

    const action = req.body?.action;
    if (action === 'add') {
      if (room.players.length >= room.maxPlayers) {
        res.status(409).json({ error: 'Room is full' });
        return;
      }
      const botNames = ['Atlas AI', 'Nova AI', 'Vega AI', 'Orion AI', 'Lyra AI'];
      const existingBots = room.players.filter((p) => p.isBot).length;
      const takenAvatars = new Set(room.players.map((p) => p.avatarId));
      const takenColors = new Set(room.players.map((p) => p.color));
      const av = AVATAR_OPTIONS.find((a) => !takenAvatars.has(a.id)) ?? AVATAR_OPTIONS[existingBots % AVATAR_OPTIONS.length];
      const col = PLAYER_COLORS.find((c) => !takenColors.has(c.hex)) ?? PLAYER_COLORS[existingBots % PLAYER_COLORS.length];

      room.players.push({
        id: `bot_${crypto.randomBytes(4).toString('hex')}`,
        nickname: botNames[existingBots % botNames.length],
        avatarId: av.id,
        color: col.hex,
        isBot: true,
        isHost: false,
        isReady: true,
        connected: true,
      });
    } else if (action === 'remove') {
      const botId = typeof req.body?.botId === 'string' ? req.body.botId : '';
      const targetIdx = botId
        ? room.players.findIndex((p) => p.id === botId && p.isBot)
        : room.players.map((p) => p.isBot).lastIndexOf(true);
      if (targetIdx >= 0) {
        room.players.splice(targetIdx, 1);
      }
    }

    room.updatedAt = Date.now();
    updateRoom(room);
    broadcastRoomUpdate(room.id);
    res.json({ room: toRoomSummary(room) });
  });

  app.post('/api/rooms/:roomId/start', authenticateGuest, (req: AuthedRequest, res) => {
    const room = getRoomById(String(req.params.roomId));
    if (!room || room.status !== 'waiting') {
      res.status(404).json({ error: 'Waiting room not found' });
      return;
    }
    if (room.hostId !== req.guest!.guestId) {
      res.status(403).json({ error: 'Only the host can start the game' });
      return;
    }
    if (room.players.length < 2) {
      res.status(400).json({ error: 'At least 2 players (or 1 player + 1 AI bot) are required' });
      return;
    }
    const notReady = room.players.filter((p) => !p.isBot && !p.isHost && !p.isReady);
    if (notReady.length > 0) {
      res.status(400).json({ error: 'All players must be ready before starting' });
      return;
    }

    room.status = 'playing';
    room.gameState = createInitialGameState(room.id, room.players);
    room.updatedAt = Date.now();
    updateRoom(room);
    broadcastRoomUpdate(room.id);
    scheduleBotTurnIfNeeded(room.id);

    res.json({ room: toRoomSummary(room), gameState: room.gameState });
  });

  app.post('/api/rooms/:roomId/rematch', authenticateGuest, (req: AuthedRequest, res) => {
    const room = getRoomById(String(req.params.roomId));
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }
    if (!room.players.some((p) => p.id === req.guest!.guestId)) {
      res.status(403).json({ error: 'Not a member of this room' });
      return;
    }
    if (room.players.length < 2) {
      res.status(400).json({ error: 'Need at least 2 players for a rematch' });
      return;
    }
    room.status = 'playing';
    room.gameState = createInitialGameState(room.id, room.players);
    room.updatedAt = Date.now();
    updateRoom(room);
    broadcastRoomUpdate(room.id);
    scheduleBotTurnIfNeeded(room.id);
    res.json({ room: toRoomSummary(room), gameState: room.gameState });
  });

  app.post('/api/rooms/:roomId/leave', authenticateGuest, (req: AuthedRequest, res) => {
    const guest = req.guest!;
    const room = getRoomById(String(req.params.roomId));
    if (!room) {
      res.json({ ok: true });
      return;
    }

    if (room.status === 'waiting') {
      room.players = room.players.filter((p) => p.id !== guest.guestId);
      const remainingHumans = room.players.filter((p) => !p.isBot);
      if (remainingHumans.length === 0) {
        deleteRoom(room.id);
        res.json({ ok: true });
        return;
      }
      if (room.hostId === guest.guestId) {
        room.hostId = remainingHumans[0].id;
        room.players = room.players.map((p) => ({
          ...p,
          isHost: p.id === room.hostId,
        }));
      }
      room.updatedAt = Date.now();
      updateRoom(room);
      broadcastRoomUpdate(room.id);
      res.json({ ok: true });
      return;
    }

    // If game is finished or playing, mark disconnected
    room.players = room.players.map((p) =>
      p.id === guest.guestId ? { ...p, connected: false } : p
    );
    if (room.gameState) {
      room.gameState.players = room.gameState.players.map((p) =>
        p.id === guest.guestId ? { ...p, connected: false } : p
      );
    }
    room.updatedAt = Date.now();
    updateRoom(room);
    broadcastRoomUpdate(room.id);
    res.json({ ok: true });
  });

  app.get('/google1665aff224b65745.html', (_req, res) => {
    res
      .status(200)
      .type('text/html; charset=utf-8')
      .send('google-site-verification: google1665aff224b65745.html');
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  attachWebSocketServer(server);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`MONOPOLY ONLINE server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
