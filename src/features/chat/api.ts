import { api } from '@/lib/axios';
import { normalizeChatMessage, normalizeChatMessages } from './normalize';
import type {
  ChatMessage,
  ChatRoom,
  ChatRoomMember,
  OffsetPageResponse,
  PagedResponse,
} from '@/types/api';
import { toPaged } from '@/lib/paging';

// 채팅방 목록의 board 는 game/user 키로 오지만 화면은 게시글 공통 타입(gameResponse/userResponse)을 쓴다.
type RawChatRoom = Omit<ChatRoom, 'board'> & {
  board: (Omit<NonNullable<ChatRoom['board']>, 'gameResponse' | 'userResponse'> & {
    game: NonNullable<ChatRoom['board']>['gameResponse'];
    user: NonNullable<ChatRoom['board']>['userResponse'];
  }) | null;
};

function normalizeRoom(raw: RawChatRoom): ChatRoom {
  if (!raw.board) return { ...raw, board: null };
  const { game, user, ...board } = raw.board;
  return { ...raw, board: { ...board, gameResponse: game, userResponse: user } };
}

export async function fetchChatRooms(
  page: number,
  size = 20,
): Promise<PagedResponse<ChatRoom>> {
  const { data } = await api.get<OffsetPageResponse<RawChatRoom>>('/api/chat-rooms', {
    params: { page, size },
  });
  return toPaged(data, normalizeRoom);
}

export async function fetchMessages(
  roomId: number,
  lastMessageId?: number | null,
  size = 20,
): Promise<ChatMessage[]> {
  const params: Record<string, unknown> = { size };
  // 서버 커서는 "이 메시지 ID 이전" 이라 가장 오래된 메시지 ID 를 그대로 넘긴다.
  if (lastMessageId != null && lastMessageId > 0) params.cursor = String(lastMessageId);
  const { data } = await api.get<unknown>(
    `/api/chat-rooms/${roomId}/messages`,
    { params },
  );
  const arr = Array.isArray(data)
    ? data
    : ((data as { content?: unknown[] })?.content ?? []);
  return normalizeChatMessages(arr);
}

export async function fetchSyncMessages(
  roomId: number,
  lastMessageId: number,
  size = 100,
): Promise<ChatMessage[]> {
  const { data } = await api.get<unknown>(
    `/api/chat-rooms/${roomId}/messages/sync`,
    { params: { lastMessageId, size } },
  );
  const arr = Array.isArray(data)
    ? data
    : ((data as { content?: unknown[] })?.content ?? []);
  return normalizeChatMessages(arr);
}

export async function fetchLastMessage(roomId: number): Promise<ChatMessage | null> {
  const res = await api.get<unknown>(`/api/chat-rooms/${roomId}/messages/last`, {
    validateStatus: (s) => (s >= 200 && s < 300) || s === 204,
  });
  if (res.status === 204) return null;
  return normalizeChatMessage(res.data);
}

export async function fetchMembers(roomId: number): Promise<ChatRoomMember[]> {
  const { data } = await api.get<ChatRoomMember[]>(`/api/chat-rooms/${roomId}/members`);
  return data;
}

export async function toggleRoomNotification(roomId: number, isOn: boolean) {
  const { data } = await api.put(`/api/chat-rooms/${roomId}/notifications`, {
    notificationOn: isOn,
  });
  return data;
}

export async function leaveRoom(roomId: number) {
  await api.delete(`/api/chat-rooms/${roomId}/members/me`);
}

export async function kickMember(roomId: number, targetUserId: number) {
  await api.delete(`/api/chat-rooms/${roomId}/members/${targetUserId}`);
}
