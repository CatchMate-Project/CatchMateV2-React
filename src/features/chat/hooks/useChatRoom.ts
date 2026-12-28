import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { fetchMessages, fetchSyncMessages } from '@/features/chat/api';
import { normalizeChatMessage } from '@/features/chat/normalize';
import { stompManager } from '@/lib/stomp';
import { getErrorCode, getErrorMessage } from '@/lib/axios';
import type { ChatMessage, ChatRoom, PagedResponse } from '@/types/api';

const PAGE = 20;
const READ_DEBOUNCE_MS = 500;

export type UseChatRoomResult = {
  messages: ChatMessage[];
  sendMessage: (content: string) => void;
  loadMore: () => Promise<number>;
  markRead: () => void;
  isConnected: boolean;
  hasMore: boolean;
  initialLoading: boolean;
  error: { code?: string; message: string } | null;
};

export function useChatRoom(roomId: number): UseChatRoomResult {
  const qc = useQueryClient();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(stompManager.isConnected());
  const [error, setError] = useState<UseChatRoomResult['error']>(null);

  const lastSeenIdRef = useRef(0);
  const readTimerRef = useRef<number | null>(null);

  const upsert = useCallback((incoming: ChatMessage[]) => {
    if (!incoming.length) return;
    setMessages((prev) => {
      const map = new Map<number, ChatMessage>();
      for (const m of prev) map.set(m.messageId, m);
      for (const m of incoming) map.set(m.messageId, m);
      return Array.from(map.values()).sort((a, b) => {
        const ta = Date.parse(a.createdAt) || 0;
        const tb = Date.parse(b.createdAt) || 0;
        if (ta !== tb) return ta - tb;
        return a.messageId - b.messageId;
      });
    });
    let maxId = lastSeenIdRef.current;
    for (const m of incoming) {
      if (m.messageId > 0 && m.messageId > maxId) maxId = m.messageId;
    }
    lastSeenIdRef.current = maxId;
  }, []);

  // chatRooms 캐시에서 해당 방의 lastMessage/unread를 직접 업데이트.
  // invalidate를 부르지 않아야 백엔드 DB 커밋과의 race를 피할 수 있음.
  const patchChatRoomCache = useCallback(
    (patch: (room: ChatRoom) => ChatRoom) => {
      qc.setQueryData<InfiniteData<PagedResponse<ChatRoom>>>(
        ['chatRooms'],
        (prev) => {
          if (!prev) return prev;
          let touched = false;
          const newPages = prev.pages.map((page) => ({
            ...page,
            content: page.content.map((room) => {
              if (room.chatRoomId !== roomId) return room;
              touched = true;
              return patch(room);
            }),
          }));
          if (!touched) return prev;
          return { ...prev, pages: newPages };
        },
      );
    },
    [qc, roomId],
  );

  // 메시지 전체를 처음부터 다시 받아옴 (DB 삭제·운영 변경 등 외부 변경 동기화용).
  // 로컬 state를 비우고 lastSeenIdRef 도 리셋 → fetchMessages 결과로 완전히 교체.
  const reloadAll = useCallback(async () => {
    if (!Number.isFinite(roomId) || roomId <= 0) return;
    try {
      const initial = await fetchMessages(roomId, undefined, PAGE);
      setMessages([]);
      lastSeenIdRef.current = 0;
      setHasMore(initial.length >= PAGE);
      upsert(initial);
    } catch {
      /* ignore */
    }
  }, [roomId, upsert]);

  useEffect(() => {
    if (!Number.isFinite(roomId) || roomId <= 0) return;
    let cancelled = false;
    setInitialLoading(true);
    setError(null);
    setMessages([]);
    setHasMore(true);
    lastSeenIdRef.current = 0;

    // 방 진입 즉시 unread = 0 으로 캐시 갱신 (백엔드 read 처리는 markRead로 별도 진행)
    patchChatRoomCache((room) => ({ ...room, unreadCount: 0 }));

    (async () => {
      try {
        const initial = await fetchMessages(roomId, undefined, PAGE);
        if (cancelled) return;
        upsert(initial);
        setHasMore(initial.length >= PAGE);
      } catch (e) {
        if (cancelled) return;
        setError({
          code: getErrorCode(e),
          message: getErrorMessage(e, '메시지를 불러오지 못했습니다.'),
        });
      } finally {
        if (!cancelled) setInitialLoading(false);
      }
    })();

    const unsubChat = stompManager.subscribe<unknown>(
      `/sub/chat/room/${roomId}`,
      (raw) => {
        const msg = normalizeChatMessage(raw);
        if (!msg) return;
        upsert([msg]);
        // 활성 방이므로 unread는 0 유지, lastMessage만 갱신
        patchChatRoomCache((room) => ({
          ...room,
          lastMessage: msg,
          unreadCount: 0,
        }));
      },
    );

    // NOTE: /pub/chat/enter도 자동 호출하지 않음.
    // 백엔드가 이를 presence가 아닌 입장 이벤트로 처리해 시스템 메시지를 뿌리기 때문.
    // 실제 입장은 신청 수락 시점에 서버가 자동 처리한다.

    const unsubReconnect = stompManager.onReconnect(async () => {
      if (lastSeenIdRef.current > 0) {
        try {
          const missed = await fetchSyncMessages(
            roomId,
            lastSeenIdRef.current,
            100,
          );
          if (missed.length) upsert(missed);
        } catch {
          /* ignore */
        }
      }
    });

    // 윈도우 포커스 / visibility 변경 시 메시지 전체를 새로 가져와 외부 삭제·수정 반영
    const onFocus = () => {
      void reloadAll();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void reloadAll();
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);

    const interval = window.setInterval(() => {
      setIsConnected(stompManager.isConnected());
    }, 1500);
    setIsConnected(stompManager.isConnected());

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      if (readTimerRef.current) {
        window.clearTimeout(readTimerRef.current);
        readTimerRef.current = null;
      }
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      // NOTE: /pub/chat/leave는 절대 자동 호출하지 않는다.
      // 실제 퇴장은 DELETE /api/chat/rooms/:id (메뉴 → 나가기)만 트리거.
      unsubChat();
      unsubReconnect();
    };
  }, [roomId, upsert, qc, patchChatRoomCache, reloadAll]);

  const sendMessage = useCallback(
    (content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      stompManager.publish('/pub/chat/message', {
        chatRoomId: roomId,
        content: trimmed,
        messageType: 'TEXT',
      });
    },
    [roomId],
  );

  const loadMore = useCallback(async (): Promise<number> => {
    if (!hasMore || messages.length === 0) return 0;
    const realIds = messages.map((m) => m.messageId).filter((id) => id > 0);
    if (realIds.length === 0) return 0;
    const oldest = Math.min(...realIds);
    const more = await fetchMessages(roomId, oldest, PAGE);
    upsert(more);
    if (more.length < PAGE) setHasMore(false);
    return more.length;
  }, [hasMore, messages, roomId, upsert]);

  const markRead = useCallback(() => {
    if (readTimerRef.current) window.clearTimeout(readTimerRef.current);
    readTimerRef.current = window.setTimeout(() => {
      stompManager.publish('/pub/chat/read', { chatRoomId: roomId });
      // 캐시도 즉시 0으로 (백엔드 read 처리 race 회피)
      patchChatRoomCache((room) => ({ ...room, unreadCount: 0 }));
    }, READ_DEBOUNCE_MS);
  }, [roomId, patchChatRoomCache]);

  return useMemo(
    () => ({
      messages,
      sendMessage,
      loadMore,
      markRead,
      isConnected,
      hasMore,
      initialLoading,
      error,
    }),
    [messages, sendMessage, loadMore, markRead, isConnected, hasMore, initialLoading, error],
  );
}
