import crypto from 'node:crypto';
import { AVATAR_OPTIONS, PLAYER_COLORS, TOKEN_OPTIONS } from '../shared/boardData';
import { TokenType } from '../shared/types';

export function generateGuestId(): string {
  return `g_${crypto.randomBytes(8).toString('hex')}`;
}

export function generateSessionToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function verifyTokenHash(token: string, expectedHash: string): boolean {
  if (!token || !expectedHash) return false;
  const actual = Buffer.from(hashToken(token), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function sanitizeNickname(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim();
  if (cleaned.length < 2 || cleaned.length > 20) return null;
  return cleaned;
}

export function sanitizeRoomName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Grand Table';
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 32);
  return cleaned.length >= 2 ? cleaned : 'Grand Table';
}

export function sanitizeChatText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 220);
}

export function isValidAvatar(avatarId: unknown): avatarId is string {
  return typeof avatarId === 'string' && AVATAR_OPTIONS.some((a) => a.id === avatarId);
}

export function isValidColor(color: unknown): color is string {
  return typeof color === 'string' && PLAYER_COLORS.some((c) => c.hex === color);
}

export function isValidToken(tokenId: unknown): tokenId is TokenType {
  return typeof tokenId === 'string' && TOKEN_OPTIONS.some((t) => t.id === tokenId);
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return code;
}
