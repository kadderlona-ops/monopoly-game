import { GameState, GuestProfile, RoomSummary, TokenType } from '../shared/types';

const GUEST_STORAGE_KEY = 'monopoly_online_guest_v1';

export function loadStoredGuest(): GuestProfile | null {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuestProfile;
    if (!parsed.guestId || !parsed.token || !parsed.nickname) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredGuest(profile: GuestProfile): void {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

function authHeaders(guest: GuestProfile): HeadersInit {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${guest.token}`,
    'X-Guest-Id': guest.guestId,
  };
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function createOrUpdateGuest(
  payload: { nickname: string; avatarId: string; tokenId?: TokenType; color: string },
  existing?: GuestProfile | null
): Promise<GuestProfile> {
  const headers: HeadersInit = existing
    ? authHeaders(existing)
    : { 'Content-Type': 'application/json' };
  const res = await fetch('/api/guest', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const profile = await parseJson<GuestProfile>(res);
  saveStoredGuest(profile);
  return profile;
}

export async function verifyGuestSession(guest: GuestProfile): Promise<boolean> {
  try {
    const res = await fetch('/api/guest/me', {
      headers: authHeaders(guest),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchPublicRooms(): Promise<RoomSummary[]> {
  const res = await fetch('/api/rooms');
  const data = await parseJson<{ rooms: RoomSummary[] }>(res);
  return data.rooms;
}

export async function fetchRoomByCode(code: string): Promise<RoomSummary> {
  const res = await fetch(`/api/rooms/by-code/${encodeURIComponent(code)}`);
  const data = await parseJson<{ room: RoomSummary }>(res);
  return data.room;
}

export async function createRoomApi(
  guest: GuestProfile,
  opts: {
    name: string;
    isPublic: boolean;
    maxPlayers: number;
    botCount: number;
    autoStart?: boolean;
  }
): Promise<{ room: RoomSummary; gameState: GameState | null }> {
  const res = await fetch('/api/rooms', {
    method: 'POST',
    headers: authHeaders(guest),
    body: JSON.stringify(opts),
  });
  return parseJson(res);
}

export async function joinRoomApi(
  guest: GuestProfile,
  opts: { code?: string; roomId?: string }
): Promise<{ room: RoomSummary; gameState: GameState | null }> {
  const res = await fetch('/api/rooms/join', {
    method: 'POST',
    headers: authHeaders(guest),
    body: JSON.stringify(opts),
  });
  return parseJson(res);
}

export async function toggleReadyApi(
  guest: GuestProfile,
  roomId: string,
  ready: boolean
): Promise<{ room: RoomSummary }> {
  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/ready`, {
    method: 'POST',
    headers: authHeaders(guest),
    body: JSON.stringify({ ready }),
  });
  return parseJson(res);
}

export async function manageBotApi(
  guest: GuestProfile,
  roomId: string,
  action: 'add' | 'remove',
  botId?: string
): Promise<{ room: RoomSummary }> {
  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/bots`, {
    method: 'POST',
    headers: authHeaders(guest),
    body: JSON.stringify({ action, botId }),
  });
  return parseJson(res);
}

export async function startRoomApi(
  guest: GuestProfile,
  roomId: string
): Promise<{ room: RoomSummary; gameState: GameState }> {
  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/start`, {
    method: 'POST',
    headers: authHeaders(guest),
    body: JSON.stringify({}),
  });
  return parseJson(res);
}

export async function rematchRoomApi(
  guest: GuestProfile,
  roomId: string
): Promise<{ room: RoomSummary; gameState: GameState }> {
  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/rematch`, {
    method: 'POST',
    headers: authHeaders(guest),
    body: JSON.stringify({}),
  });
  return parseJson(res);
}

export async function leaveRoomApi(guest: GuestProfile, roomId: string): Promise<void> {
  await fetch(`/api/rooms/${encodeURIComponent(roomId)}/leave`, {
    method: 'POST',
    headers: authHeaders(guest),
    body: JSON.stringify({}),
  });
}
