import crypto from 'node:crypto';
import type { Server as HttpServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { sanitizeChatText, verifyTokenHash } from './auth';
import { decideNextBotAction } from './botEngine';
import {
  getGuestSession,
  getRoomById,
  getRoomChatMessages,
  recordGameHistory,
  saveChatMessage,
  toRoomSummary,
  updateRoom,
} from './db';
import { applyGameAction } from '../shared/gameEngine';
import { ChatMessage, GameAction } from '../shared/types';

interface ClientMeta {
  guestId: string | null;
  roomId: string | null;
  actionTimestamps: number[];
  lastChatAt: number;
}

const roomSockets = new Map<string, Set<WebSocket>>();
const clientMeta = new Map<WebSocket, ClientMeta>();
const botTimers = new Map<string, NodeJS.Timeout>();
const hostTransferTimers = new Map<string, NodeJS.Timeout>();

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

export function broadcastRoomUpdate(roomId: string): void {
  const room = getRoomById(roomId);
  if (!room) return;
  const sockets = roomSockets.get(roomId);
  if (!sockets || sockets.size === 0) return;
  const summary = toRoomSummary(room);
  const payload = JSON.stringify({
    type: 'room_state',
    room: summary,
    gameState: room.gameState,
  });
  for (const ws of sockets) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

export function broadcastChat(roomId: string, message: ChatMessage): void {
  const sockets = roomSockets.get(roomId);
  if (!sockets) return;
  const payload = JSON.stringify({ type: 'chat_message', message });
  for (const ws of sockets) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

export function scheduleBotTurnIfNeeded(roomId: string): void {
  const existing = botTimers.get(roomId);
  if (existing) {
    clearTimeout(existing);
    botTimers.delete(roomId);
  }

  const room = getRoomById(roomId);
  if (!room || room.status !== 'playing' || !room.gameState) return;
  if (room.gameState.status !== 'playing') return;

  const decision = decideNextBotAction(room.gameState);
  if (!decision) return;

  const delayMs = decision.action.type === 'CONFIRM_CARD' ? 4500 : 750;

  const timer = setTimeout(() => {
    botTimers.delete(roomId);
    const latestRoom = getRoomById(roomId);
    if (!latestRoom || latestRoom.status !== 'playing' || !latestRoom.gameState) return;
    const latestDecision = decideNextBotAction(latestRoom.gameState);
    if (!latestDecision) return;

    const diceOverride: [number, number] | undefined =
      latestDecision.action.type === 'ROLL_DICE'
        ? [crypto.randomInt(1, 7), crypto.randomInt(1, 7)]
        : undefined;

    const res = applyGameAction(
      latestRoom.gameState,
      latestDecision.playerId,
      latestDecision.action,
      diceOverride
    );
    if (res.ok) {
      latestRoom.gameState = res.state;
      latestRoom.updatedAt = Date.now();
      if (res.state.status === 'finished') {
        latestRoom.status = 'finished';
        recordGameHistory(res.state);
      }
      updateRoom(latestRoom);
      broadcastRoomUpdate(roomId);
      scheduleBotTurnIfNeeded(roomId);
    }
  }, delayMs);

  botTimers.set(roomId, timer);
}

function handleSocketLeave(ws: WebSocket): void {
  const meta = clientMeta.get(ws);
  if (!meta) return;
  const { roomId, guestId } = meta;
  if (roomId) {
    const set = roomSockets.get(roomId);
    if (set) {
      set.delete(ws);
      if (set.size === 0) roomSockets.delete(roomId);
    }
    if (guestId) {
      // Check if guest still has another active socket in this room
      const stillConnected = Array.from(roomSockets.get(roomId) ?? []).some(
        (s) => clientMeta.get(s)?.guestId === guestId
      );
      if (!stillConnected) {
        const room = getRoomById(roomId);
        if (room) {
          room.players = room.players.map((p) =>
            p.id === guestId ? { ...p, connected: false } : p
          );
          if (room.gameState) {
            room.gameState.players = room.gameState.players.map((p) =>
              p.id === guestId ? { ...p, connected: false } : p
            );
          }
          room.updatedAt = Date.now();
          updateRoom(room);
          broadcastRoomUpdate(roomId);

          // If host disconnected, schedule host transfer after 15s grace window
          if (room.hostId === guestId) {
            const key = `${roomId}:${guestId}`;
            if (!hostTransferTimers.has(key)) {
              const t = setTimeout(() => {
                hostTransferTimers.delete(key);
                const fresh = getRoomById(roomId);
                if (!fresh) return;
                const oldHost = fresh.players.find((p) => p.id === guestId);
                if (oldHost && !oldHost.connected && fresh.hostId === guestId) {
                  const candidate = fresh.players.find((p) => !p.isBot && p.connected && p.id !== guestId);
                  if (candidate) {
                    fresh.hostId = candidate.id;
                    fresh.players = fresh.players.map((p) => ({
                      ...p,
                      isHost: p.id === candidate.id,
                    }));
                    if (fresh.gameState) {
                      fresh.gameState.players = fresh.gameState.players.map((p) => ({
                        ...p,
                        isHost: p.id === candidate.id,
                      }));
                    }
                    fresh.updatedAt = Date.now();
                    updateRoom(fresh);
                    broadcastRoomUpdate(roomId);
                  }
                }
              }, 15000);
              hostTransferTimers.set(key, t);
            }
          }
        }
      }
    }
  }
  meta.roomId = null;
}

export function attachWebSocketServer(server: HttpServer): WebSocketServer {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    clientMeta.set(ws, {
      guestId: null,
      roomId: null,
      actionTimestamps: [],
      lastChatAt: 0,
    });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        sendJson(ws, { type: 'error', message: 'Invalid JSON payload' });
        return;
      }

      const meta = clientMeta.get(ws);
      if (!meta) return;

      if (msg.type === 'ping') {
        sendJson(ws, { type: 'pong' });
        return;
      }

      if (msg.type === 'subscribe') {
        const guestId = typeof msg.guestId === 'string' ? msg.guestId : '';
        const token = typeof msg.token === 'string' ? msg.token : '';
        const roomId = typeof msg.roomId === 'string' ? msg.roomId : '';

        const guest = getGuestSession(guestId);
        if (!guest || !verifyTokenHash(token, guest.tokenHash)) {
          sendJson(ws, { type: 'error', message: 'Unauthorized guest session' });
          return;
        }
        const room = getRoomById(roomId);
        if (!room || !room.players.some((p) => p.id === guestId)) {
          sendJson(ws, { type: 'error', message: 'Not a member of this room' });
          return;
        }

        // Leave previous room subscription if switching
        if (meta.roomId && meta.roomId !== roomId) {
          handleSocketLeave(ws);
        }

        meta.guestId = guestId;
        meta.roomId = roomId;

        if (!roomSockets.has(roomId)) {
          roomSockets.set(roomId, new Set());
        }
        roomSockets.get(roomId)!.add(ws);

        // Cancel pending host transfer if host reconnected
        const transferKey = `${roomId}:${guestId}`;
        const pendingTransfer = hostTransferTimers.get(transferKey);
        if (pendingTransfer) {
          clearTimeout(pendingTransfer);
          hostTransferTimers.delete(transferKey);
        }

        // Mark player connected
        room.players = room.players.map((p) =>
          p.id === guestId ? { ...p, connected: true } : p
        );
        if (room.gameState) {
          room.gameState.players = room.gameState.players.map((p) =>
            p.id === guestId ? { ...p, connected: true } : p
          );
        }
        room.updatedAt = Date.now();
        updateRoom(room);

        sendJson(ws, {
          type: 'room_init',
          room: toRoomSummary(room),
          gameState: room.gameState,
          chat: getRoomChatMessages(roomId),
        });
        broadcastRoomUpdate(roomId);
        scheduleBotTurnIfNeeded(roomId);
        return;
      }

      if (!meta.guestId || !meta.roomId) {
        sendJson(ws, { type: 'error', message: 'Not subscribed to a room' });
        return;
      }

      // Basic rate limiting: 25 events per 5 seconds
      const now = Date.now();
      meta.actionTimestamps = meta.actionTimestamps.filter((t) => now - t < 5000);
      if (meta.actionTimestamps.length >= 25) {
        sendJson(ws, { type: 'error', message: 'Too many requests, please slow down.' });
        return;
      }
      meta.actionTimestamps.push(now);

      if (msg.type === 'game_action') {
        const room = getRoomById(meta.roomId);
        if (!room || !room.gameState) {
          sendJson(ws, { type: 'error', message: 'Game is not active' });
          return;
        }
        const action = msg.action as GameAction | undefined;
        if (!action || typeof action.type !== 'string' || typeof action.actionId !== 'string') {
          sendJson(ws, { type: 'error', message: 'Invalid action format' });
          return;
        }

        // Server generates authoritative dice
        const diceOverride: [number, number] | undefined =
          action.type === 'ROLL_DICE'
            ? [crypto.randomInt(1, 7), crypto.randomInt(1, 7)]
            : undefined;

        const result = applyGameAction(room.gameState, meta.guestId, action, diceOverride);
        if (!result.ok) {
          sendJson(ws, { type: 'error', message: result.error || 'Action rejected' });
          return;
        }

        room.gameState = result.state;
        room.updatedAt = Date.now();
        if (result.state.status === 'finished') {
          room.status = 'finished';
          recordGameHistory(result.state);
        }
        updateRoom(room);
        broadcastRoomUpdate(room.id);
        scheduleBotTurnIfNeeded(room.id);
        return;
      }

      if (msg.type === 'chat') {
        if (now - meta.lastChatAt < 550) {
          sendJson(ws, { type: 'error', message: 'Please wait briefly between messages.' });
          return;
        }
        const room = getRoomById(meta.roomId);
        const player = room?.players.find((p) => p.id === meta.guestId);
        if (!room || !player) return;

        const text = sanitizeChatText(msg.text);
        const emoji = typeof msg.emoji === 'string' ? msg.emoji.slice(0, 8) : undefined;
        if (!text && !emoji) return;

        meta.lastChatAt = now;
        const chatMsg: ChatMessage = {
          id: `msg_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
          roomId: room.id,
          playerId: player.id,
          nickname: player.nickname,
          avatarId: player.avatarId,
          color: player.color,
          text,
          emoji,
          createdAt: now,
        };
        saveChatMessage(chatMsg);
        broadcastChat(room.id, chatMsg);
        return;
      }
    });

    ws.on('close', () => {
      handleSocketLeave(ws);
      clientMeta.delete(ws);
    });
  });

  return wss;
}
