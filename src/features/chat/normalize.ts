import type { ChatMessage, MessageType } from '@/types/api';

type RawChatMessage = {
  messageId?: number | null;
  id?: number | null;
  chatRoomId?: number;
  roomId?: number;
  senderId?: number;
  senderNickName?: string;
  senderNickname?: string;
  senderProfileImageUrl?: string | null;
  senderProfileImage?: string | null;
  content?: string;
  messageType?: MessageType;
  createdAt?: string;
};

let tempSeq = -1;

export function normalizeChatMessage(raw: unknown): ChatMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as RawChatMessage;
  const messageId = r.messageId ?? r.id;
  return {
    messageId: messageId == null ? tempSeq-- : messageId,
    chatRoomId: r.chatRoomId ?? r.roomId ?? 0,
    senderId: r.senderId ?? 0,
    senderNickName: r.senderNickName ?? r.senderNickname ?? '',
    senderProfileImageUrl: r.senderProfileImageUrl ?? r.senderProfileImage ?? '',
    content: r.content ?? '',
    messageType: r.messageType ?? 'TEXT',
    createdAt:
      typeof r.createdAt === 'string'
        ? r.createdAt.replace(' ', 'T')
        : new Date().toISOString(),
  };
}

export function normalizeChatMessages(list: unknown[]): ChatMessage[] {
  const out: ChatMessage[] = [];
  for (const item of list) {
    const m = normalizeChatMessage(item);
    if (m) out.push(m);
  }
  return out;
}
