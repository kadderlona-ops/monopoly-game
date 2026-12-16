import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ChatMessage, GameState, PlayerState, RoomSummary, TokenType } from '../shared/types';

export interface StoredGuest {
  guestId: string;
  tokenHash: string;
  nickname: string;
  avatarId: string;
  tokenId?: TokenType;
  color: string;
  createdAt: number;
  lastSeen: number;
}

export interface RoomPlayerRecord {
  id: string;
  nickname: string;
  avatarId: string;
  tokenId?: TokenType;
  color: string;
  isBot: boolean;
  isHost: boolean;
  isReady: boolean;
  connected: boolean;
}

export interface StoredRoom {
  id: string;
  code: string;
  name: string;
  isPublic: boolean;
  status: 'waiting' | 'playing' | 'finished';
  maxPlayers: number;
  hostId: string;
  players: RoomPlayerRecord[];
  gameState: GameState | null;
  createdAt: number;
  updatedAt: number;
}

const DB_PATH = process.env.DB_PATH || path.resolve(process.cwd(), 'data', 'monopoly.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS guest_sessions (
    guest_id TEXT PRIMARY KEY,
    token_hash TEXT NOT NULL,
    nickname TEXT NOT NULL,
    avatar_id TEXT NOT NULL,
    color TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    last_seen INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS rooms (
    id TEXT PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    is_public INTEGER NOT NULL,
    status TEXT NOT NULL,
    max_players INTEGER NOT NULL,
    host_id TEXT NOT NULL,
    players_json TEXT NOT NULL,
    game_state_json TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY,
    room_id TEXT NOT NULL,
    player_id TEXT NOT NULL,
    nickname TEXT NOT NULL,
    avatar_id TEXT NOT NULL,
    color TEXT NOT NULL,
    text TEXT NOT NULL,
    emoji TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS game_history (
    id TEXT PRIMARY KEY,
    room_id TEXT NOT NULL,
    winner_id TEXT NOT NULL,
    winner_name TEXT NOT NULL,
    players_json TEXT NOT NULL,
    turn_count INTEGER NOT NULL,
    duration_ms INTEGER NOT NULL,
    finished_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_rooms_code ON rooms(code);
  CREATE INDEX IF NOT EXISTS idx_rooms_public ON rooms(is_public, status);
  CREATE INDEX IF NOT EXISTS idx_chat_room ON chat_messages(room_id, created_at);
`);

try {
  db.exec('ALTER TABLE guest_sessions ADD COLUMN token_id TEXT');
} catch {
  // Column already exists
}

export function saveGuestSession(guest: StoredGuest): void {
  const stmt = db.prepare(`
    INSERT INTO guest_sessions (guest_id, token_hash, nickname, avatar_id, token_id, color, created_at, last_seen)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(guest_id) DO UPDATE SET
      token_hash = excluded.token_hash,
      nickname = excluded.nickname,
      avatar_id = excluded.avatar_id,
      token_id = excluded.token_id,
      color = excluded.color,
      last_seen = excluded.last_seen
  `);
  stmt.run(
    guest.guestId,
    guest.tokenHash,
    guest.nickname,
    guest.avatarId,
    guest.tokenId ?? 'car',
    guest.color,
    guest.createdAt,
    guest.lastSeen
  );
}

export function getGuestSession(guestId: string): StoredGuest | null {
  const row = db
    .prepare('SELECT * FROM guest_sessions WHERE guest_id = ?')
    .get(guestId) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    guestId: String(row.guest_id),
    tokenHash: String(row.token_hash),
    nickname: String(row.nickname),
    avatarId: String(row.avatar_id),
    tokenId: (row.token_id ? String(row.token_id) : 'car') as TokenType,
    color: String(row.color),
    createdAt: Number(row.created_at),
    lastSeen: Number(row.last_seen),
  };
}

export function touchGuestSession(guestId: string): void {
  db.prepare('UPDATE guest_sessions SET last_seen = ? WHERE guest_id = ?').run(Date.now(), guestId);
}

function parseRoomRow(row: Record<string, unknown>): StoredRoom {
  return {
    id: String(row.id),
    code: String(row.code),
    name: String(row.name),
    isPublic: Number(row.is_public) === 1,
    status: String(row.status) as StoredRoom['status'],
    maxPlayers: Number(row.max_players),
    hostId: String(row.host_id),
    players: JSON.parse(String(row.players_json)) as RoomPlayerRecord[],
    gameState: row.game_state_json
      ? (JSON.parse(String(row.game_state_json)) as GameState)
      : null,
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
  };
}

export function createRoom(room: StoredRoom): void {
  db.prepare(`
    INSERT INTO rooms (id, code, name, is_public, status, max_players, host_id, players_json, game_state_json, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    room.id,
    room.code,
    room.name,
    room.isPublic ? 1 : 0,
    room.status,
    room.maxPlayers,
    room.hostId,
    JSON.stringify(room.players),
    room.gameState ? JSON.stringify(room.gameState) : null,
    room.createdAt,
    room.updatedAt
  );
}

export function updateRoom(room: StoredRoom): void {
  db.prepare(`
    UPDATE rooms SET
      name = ?,
      is_public = ?,
      status = ?,
      max_players = ?,
      host_id = ?,
      players_json = ?,
      game_state_json = ?,
      updated_at = ?
    WHERE id = ?
  `).run(
    room.name,
    room.isPublic ? 1 : 0,
    room.status,
    room.maxPlayers,
    room.hostId,
    JSON.stringify(room.players),
    room.gameState ? JSON.stringify(room.gameState) : null,
    room.updatedAt,
    room.id
  );
}

export function getRoomById(id: string): StoredRoom | null {
  const row = db.prepare('SELECT * FROM rooms WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? parseRoomRow(row) : null;
}

export function getRoomByCode(code: string): StoredRoom | null {
  const row = db
    .prepare('SELECT * FROM rooms WHERE UPPER(code) = UPPER(?)')
    .get(code.trim()) as Record<string, unknown> | undefined;
  return row ? parseRoomRow(row) : null;
}

export function deleteRoom(id: string): void {
  db.prepare('DELETE FROM chat_messages WHERE room_id = ?').run(id);
  db.prepare('DELETE FROM rooms WHERE id = ?').run(id);
}

export function toRoomSummary(room: StoredRoom): RoomSummary {
  const host = room.players.find((p) => p.id === room.hostId) ?? room.players[0];
  return {
    id: room.id,
    code: room.code,
    name: room.name,
    isPublic: room.isPublic,
    status: room.status,
    playerCount: room.players.length,
    maxPlayers: room.maxPlayers,
    hostName: host?.nickname ?? 'Host',
    players: room.players,
    createdAt: room.createdAt,
  };
}

export function listPublicRooms(): RoomSummary[] {
  const rows = db
    .prepare(
      `SELECT * FROM rooms WHERE is_public = 1 AND status IN ('waiting', 'playing') ORDER BY updated_at DESC LIMIT 30`
    )
    .all() as Record<string, unknown>[];
  return rows.map((r) => toRoomSummary(parseRoomRow(r)));
}

export function resetAllPlayerConnectionsOnBoot(): void {
  const rows = db
    .prepare(`SELECT * FROM rooms WHERE status IN ('waiting', 'playing')`)
    .all() as Record<string, unknown>[];
  for (const row of rows) {
    const room = parseRoomRow(row);
    let changed = false;
    room.players = room.players.map((p) => {
      if (!p.isBot && p.connected) {
        changed = true;
        return { ...p, connected: false };
      }
      return p;
    });
    if (room.gameState) {
      room.gameState.players = room.gameState.players.map((p) =>
        !p.isBot && p.connected ? { ...p, connected: false } : p
      );
    }
    if (changed) {
      updateRoom(room);
    }
  }
}

export function cleanupExpiredRooms(): number {
  const now = Date.now();
  const waitingCutoff = now - 4 * 60 * 60 * 1000;
  const finishedCutoff = now - 24 * 60 * 60 * 1000;
  const playingCutoff = now - 12 * 60 * 60 * 1000;
  const res1 = db
    .prepare(`DELETE FROM rooms WHERE status = 'waiting' AND updated_at < ?`)
    .run(waitingCutoff);
  const res2 = db
    .prepare(`DELETE FROM rooms WHERE status = 'finished' AND updated_at < ?`)
    .run(finishedCutoff);
  const res3 = db
    .prepare(`DELETE FROM rooms WHERE status = 'playing' AND updated_at < ?`)
    .run(playingCutoff);
  return Number(res1.changes) + Number(res2.changes) + Number(res3.changes);
}

export function saveChatMessage(msg: ChatMessage): void {
  db.prepare(`
    INSERT INTO chat_messages (id, room_id, player_id, nickname, avatar_id, color, text, emoji, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    msg.id,
    msg.roomId,
    msg.playerId,
    msg.nickname,
    msg.avatarId,
    msg.color,
    msg.text,
    msg.emoji ?? null,
    msg.createdAt
  );
}

export function getRoomChatMessages(roomId: string, limit = 50): ChatMessage[] {
  const rows = db
    .prepare(`SELECT * FROM chat_messages WHERE room_id = ? ORDER BY created_at DESC LIMIT ?`)
    .all(roomId, limit) as Record<string, unknown>[];
  return rows
    .map((r) => ({
      id: String(r.id),
      roomId: String(r.room_id),
      playerId: String(r.player_id),
      nickname: String(r.nickname),
      avatarId: String(r.avatar_id),
      color: String(r.color),
      text: String(r.text),
      emoji: r.emoji ? String(r.emoji) : undefined,
      createdAt: Number(r.created_at),
    }))
    .reverse();
}

export function recordGameHistory(state: GameState): void {
  if (!state.winnerId) return;
  const winner = state.players.find((p) => p.id === state.winnerId);
  const duration = (state.finishedAt ?? Date.now()) - (state.startedAt ?? Date.now());
  db.prepare(`
    INSERT OR IGNORE INTO game_history (id, room_id, winner_id, winner_name, players_json, turn_count, duration_ms, finished_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    `hist_${state.roomId}_${state.finishedAt ?? Date.now()}`,
    state.roomId,
    state.winnerId,
    winner?.nickname ?? 'Winner',
    JSON.stringify(
      state.players.map((p: PlayerState) => ({
        id: p.id,
        nickname: p.nickname,
        cash: p.cash,
        bankrupt: p.bankrupt,
        isBot: p.isBot,
      }))
    ),
    state.turnNumber,
    Math.max(0, duration),
    state.finishedAt ?? Date.now()
  );
}
