import { useEffect, useRef } from 'react';
import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { stompManager } from '@/lib/stomp';
import { auth } from '@/stores/authStore';
import { reissueAccessToken } from '@/lib/axios';
import { toast } from '@/stores/toastStore';
import { useMe } from '@/features/user/hooks';
import type { ChatMessage, ChatRoom, PagedResponse } from '@/types/api';
import { onFcmMessage } from '@/lib/firebase';

function currentActiveRoomId(): number | null {
  const m = window.location.pathname.match(/^\/chat\/(\d+)$/);
  return m ? Number(m[1]) : null;
}

type RawPush = {
  type?: string;
  alarmType?: string;
  roomId?: number | string;
  chatRoomId?: number | string;
  // NotificationResponse 스키마: CHAT 알림이면 targetId === chatRoomId
  targetId?: number | string;
  boardId?: number | string;
  senderId?: number | string;
  senderNickname?: string;
  senderNickName?: string;
  senderProfileImage?: string;
  senderProfileImageUrl?: string;
  content?: string;
  title?: string;
  body?: string;
};

const AUTH_ERROR_CODES = new Set([
  'INVALID_ACCESS_TOKEN',
  'INVALID_REFRESH_TOKEN',
  'INVALID_TOKEN',
  'SOCKET_CONNECT_FAILED',
]);

export function RealtimeProvider() {
  const qc = useQueryClient();
  const me = useMe();
  const myIdRef = useRef<number | null>(null);
  myIdRef.current = me.data?.userId ?? null;
  const reissueInFlightRef = useRef<Promise<string> | null>(null);
  const authRetryCountRef = useRef(0);

  useEffect(() => {
    const token = auth.getAccessToken();
    if (!token) return;

    let cancelled = false;
    const cleanups: Array<() => void> = [];
    let chatInvalidateTimer: number | null = null;

    const resolveChatRoomId = (push: RawPush, type: string): number | null => {
      const candidate =
        push.chatRoomId ?? push.roomId ?? (type === 'CHAT' ? push.targetId : undefined);
      const id = Number(candidate);
      return Number.isFinite(id) && id > 0 ? id : null;
    };

    // push 페이로드만으로 lastMessage 를 구성. messageId 가 없어 음수 임시값을 사용.
    // 채팅방 안에서 받는 케이스는 useChatRoom 의 patchChatRoomCache 가 실제 messageId 로 덮어 쓴다.
    const buildPushMessage = (roomId: number, push: RawPush): ChatMessage | null => {
      const content = push.content ?? '';
      if (!content) return null;
      const senderId = Number(push.senderId);
      return {
        messageId: -Date.now(),
        chatRoomId: roomId,
        senderId: Number.isFinite(senderId) ? senderId : 0,
        senderNickName: push.senderNickname ?? push.senderNickName ?? '',
        senderProfileImageUrl:
          push.senderProfileImage ?? push.senderProfileImageUrl ?? '',
        content,
        messageType: 'TEXT',
        createdAt: new Date().toISOString(),
      };
    };

    // chatRooms 캐시를 push 정보만으로 직접 갱신해 백엔드 재조회를 회피한다.
    // (백엔드는 메시지 시퀀스를 비동기 flush 하므로 즉시 refetch 하면 stale 한 unread=0 이 와서 덮어 씌워짐.)
    // 캐시에 방이 없으면 false → 호출자가 invalidate fallback 으로 새 방을 끌어온다.
    const patchChatRoomFromPush = (roomId: number, push: RawPush): boolean => {
      const senderId = Number(push.senderId);
      const isSelf =
        myIdRef.current != null &&
        Number.isFinite(senderId) &&
        senderId === myIdRef.current;
      const isActiveRoom = currentActiveRoomId() === roomId;
      const pushMessage = buildPushMessage(roomId, push);

      let touched = false;
      qc.setQueryData<InfiniteData<PagedResponse<ChatRoom>>>(
        ['chatRooms'],
        (prev) => {
          if (!prev) return prev;
          const newPages = prev.pages.map((page) => ({
            ...page,
            content: page.content.map((room) => {
              if (room.chatRoomId !== roomId) return room;
              touched = true;
              const next: ChatRoom = { ...room };
              if (pushMessage) next.lastMessage = pushMessage;
              if (!isSelf && !isActiveRoom) {
                next.unreadCount = (room.unreadCount ?? 0) + 1;
              }
              return next;
            }),
          }));
          if (!touched) return prev;
          return { ...prev, pages: newPages };
        },
      );
      return touched;
    };

    // 캐시에 없는 방(새로 생성된 채팅방 등)을 끌어오기 위한 fallback.
    // 기존 방의 unread/lastMessage 는 push 캐시 갱신으로 처리되므로 invalidate 가 필요 없다.
    const scheduleChatRoomsInvalidate = () => {
      if (chatInvalidateTimer != null) window.clearTimeout(chatInvalidateTimer);
      chatInvalidateTimer = window.setTimeout(() => {
        chatInvalidateTimer = null;
        qc.invalidateQueries({ queryKey: ['chatRooms'] });
      }, 600);
    };

    const handlePush = (raw: unknown) => {
      if (!raw || typeof raw !== 'object') return;
      const push = raw as RawPush;
      const type = (push.alarmType ?? push.type ?? '').toUpperCase();

      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.setQueryData(['notifications', 'unread'], { hasUnread: true });
      qc.invalidateQueries({ queryKey: ['enrolls'] });

      const isChat =
        type === 'CHAT' ||
        push.roomId != null ||
        push.chatRoomId != null ||
        (type === '' && push.targetId != null && push.content != null);
      
      let shouldShowToast = true;

      if (isChat) {
        const roomId = resolveChatRoomId(push, type);
        if (roomId != null) {
          const touched = patchChatRoomFromPush(roomId, push);
          
          // Check if this room has notifications turned off in our cache
          const cachedRooms = qc.getQueryData<InfiniteData<PagedResponse<ChatRoom>>>(['chatRooms']);
          if (cachedRooms) {
            for (const page of cachedRooms.pages) {
              const room = page.content.find(r => r.chatRoomId === roomId);
              if (room && room.notificationOn === false) {
                shouldShowToast = false;
                break;
              }
            }
          }

          // 기존 방은 push 정보로 직접 갱신하면 끝.
          // 캐시에 없는 새 방만 invalidate 로 끌어온다 (백엔드 stale unread 로 덮이는 위험 회피).
          if (!touched) scheduleChatRoomsInvalidate();
        } else {
          scheduleChatRoomsInvalidate();
        }
      }

      // 신청 관련 이벤트 (ENROLL / ENROLL_CANCEL / ENROLL_REJECT / ENROLL_ACCEPT 등)
      // - 모집장에게: 신청 생성/취소 알림
      // - 신청자에게: 수락/거절 알림 → BoardDetail의 buttonStatus 가 REJECTED/VIEW_CHAT 등으로 갱신돼야 함
      // ['enrolls']는 위에서 이미 invalidate 했으므로 board 캐시만 추가로 처리.
      const isEnrollEvent = type === 'ENROLL' || type.startsWith('ENROLL_');
      if (isEnrollEvent) {
        const bid = Number(push.boardId);
        if (Number.isFinite(bid) && bid > 0) {
          qc.invalidateQueries({ queryKey: ['board', bid] });
        } else {
          qc.invalidateQueries({ queryKey: ['board'] });
        }
      }

      // Display rich notification toast
      if (isChat) {
        if (push.content && shouldShowToast) {
          toast.chat(
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                {(push.senderProfileImage || push.senderProfileImageUrl) ? (
                  <img
                    src={push.senderProfileImage || push.senderProfileImageUrl}
                    alt={push.senderNickname || push.senderNickName || 'User'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-lg">💬</div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="mb-0.5 truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                  {push.senderNickname || push.senderNickName || '새 메시지'}
                </p>
                <p className="line-clamp-2 text-[13px] text-slate-600 dark:text-slate-300">
                  {push.content}
                </p>
              </div>
            </div>
          );
        }
      } else if (push.title) {
        toast.info(push.title);
      }
    };

    const subscribeNotifications = () => {
      const unsub = stompManager.subscribe<unknown>(
        '/user/queue/notifications',
        handlePush,
      );
      cleanups.push(unsub);
    };

    const subscribeFcmForeground = () => {
      const unsub = onFcmMessage((payload) => {
        console.log('[RealtimeProvider] Received foreground FCM message', payload);
        
        const type = (payload.data?.alarmType ?? payload.data?.type ?? '').toUpperCase();
        const isChat =
          type === 'CHAT' ||
          payload.data?.roomId != null ||
          payload.data?.chatRoomId != null;

        if (isChat) {
          const roomId = Number(payload.data?.chatRoomId ?? payload.data?.roomId);
          // 현재 유저가 머무르고 있는 활성화된 채팅방의 메시지이면 네이티브 알림을 띄우지 않음
          if (roomId === currentActiveRoomId()) {
            return;
          }
        }

        // 포그라운드 상태에서 네이티브 알림 표시
        if (Notification.permission === 'granted') {
          const title = payload.notification?.title || payload.data?.title || 'CatchMate 알림';
          const options = {
            body:
              payload.notification?.body ||
              payload.data?.body ||
              payload.data?.content ||
              '새로운 메시지가 도착했습니다.',
            icon: '/catchmate-logo.svg',
          };
          new Notification(title, options);
        }
      });
      cleanups.push(unsub);
    };

    const handleAuthFailure = async () => {
      if (reissueInFlightRef.current) return reissueInFlightRef.current;
      authRetryCountRef.current += 1;
      if (authRetryCountRef.current > 2) {
        auth.clear();
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        return Promise.reject(new Error('auth retry exhausted'));
      }
      reissueInFlightRef.current = reissueAccessToken()
        .then(async (newToken) => {
          await stompManager.connect(newToken);
          return newToken;
        })
        .finally(() => {
          reissueInFlightRef.current = null;
        });
      return reissueInFlightRef.current;
    };

    const unsubError = stompManager.onError((err) => {
      if (err.code && AUTH_ERROR_CODES.has(err.code)) {
        handleAuthFailure().catch(() => undefined);
      } else if (err.code) {
        console.warn('[stomp] error', err.code, err.message);
      }
    });
    cleanups.push(unsubError);

    const unsubReconnect = stompManager.onReconnect(() => {
      authRetryCountRef.current = 0;
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['notifications', 'unread'] });
      qc.invalidateQueries({ queryKey: ['chatRooms'] });
      qc.invalidateQueries({ queryKey: ['enrolls', 'count'] });
    });
    cleanups.push(unsubReconnect);

    subscribeNotifications();
    subscribeFcmForeground();

    (async () => {
      try {
        await stompManager.connect(token);
      } catch (err) {
        if (cancelled) return;
        const code = (err as { code?: string }).code;
        if (code && AUTH_ERROR_CODES.has(code)) {
          handleAuthFailure().catch(() => undefined);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (chatInvalidateTimer != null) {
        window.clearTimeout(chatInvalidateTimer);
        chatInvalidateTimer = null;
      }
      for (const fn of cleanups) {
        try {
          fn();
        } catch {
          /* ignore */
        }
      }
      stompManager.disconnect();
      authRetryCountRef.current = 0;
    };
  }, [qc]);

  return null;
}
