import { useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/ko';
import {
  useDeleteNotification,
  useNotifications,
  useReadAllNotifications,
  useReadNotification,
} from '@/features/notification/hooks';
import { fetchBoardDetail } from '@/features/board/api';
import { useMe } from '@/features/user/hooks';
import type { AlarmType, ChatRoom, Notification, PagedResponse } from '@/types/api';

dayjs.extend(relativeTime);
dayjs.locale('ko');

const ALARM_LABEL: Record<AlarmType, string> = {
  ALL: '알림',
  CHAT: '채팅',
  ENROLL: '신청',
  EVENT: '이벤트',
  INQUIRY_ANSWER: '문의 답변',
};

function deepLinkFor(n: Notification): string | null {
  switch (n.alarmType) {
    case 'CHAT':
      return n.targetId ? `/chat/${n.targetId}` : '/chat';
    case 'ENROLL':
      // ACCEPTED 는 resolveDeepLink 에서 채팅방으로 따로 분기.
      // 그 외(신청 도착 PENDING / 거절 / 취소)는 해당 게시글의 받은 신청 목록으로.
      return n.boardId ? `/board/${n.boardId}/enrolls` : '/enrolls';
    case 'EVENT':
      return n.targetId ? `/notices/${n.targetId}` : '/notices';
    case 'INQUIRY_ANSWER':
      return '/mypage/inquiries';
    case 'ALL':
    default:
      return null;
  }
}

export default function NotificationListPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const q = useNotifications();
  const read = useReadNotification();
  const remove = useDeleteNotification();
  const readAll = useReadAllNotifications();
  const me = useMe();

  // ['chatRooms'] 캐시(Header가 항상 구독)에서 boardId 로 ChatRoom 찾기.
  // 대부분 hit. miss 시 BoardDetail 로 fallback.
  const findCachedRoom = (boardId: number): ChatRoom | null => {
    const cached = qc.getQueryData<InfiniteData<PagedResponse<ChatRoom>>>(['chatRooms']);
    if (!cached) return null;
    for (const page of cached.pages) {
      for (const room of page.content) {
        if (room.board?.boardId === boardId) return room;
      }
    }
    return null;
  };

  const resolveDeepLink = async (n: Notification): Promise<string | null> => {
    // 신청 수락 완료(ACCEPTED) 알림: 신청자는 채팅방으로, 호스트는 받은 신청 목록으로.
    if (n.alarmType === 'ENROLL' && n.acceptStatus === 'ACCEPTED' && n.boardId) {
      const enrollsPath = `/board/${n.boardId}/enrolls`;
      const myUserId = me.data?.userId;

      let chatRoomId: number | null = null;
      let hostUserId: number | undefined;

      const cachedRoom = findCachedRoom(n.boardId);
      if (cachedRoom) {
        chatRoomId = cachedRoom.chatRoomId;
        hostUserId = cachedRoom.board?.userResponse?.userId;
      } else {
        try {
          const detail = await fetchBoardDetail(n.boardId);
          chatRoomId = detail.chatRoomId ?? null;
          hostUserId = detail.user?.userId;
        } catch {
          return enrollsPath;
        }
      }

      const isHost = myUserId != null && hostUserId === myUserId;
      if (isHost) return enrollsPath;
      return chatRoomId != null ? `/chat/${chatRoomId}` : enrollsPath;
    }
    return deepLinkFor(n);
  };

  const items = useMemo<Notification[]>(
    () => q.data?.pages.flatMap((p) => p.content) ?? [],
    [q.data],
  );

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && q.hasNextPage && !q.isFetchingNextPage) {
          q.fetchNextPage();
        }
      },
      { rootMargin: '200px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [q]);

  const handleClick = async (n: Notification) => {
    if (!n.read) read.mutate(n.id);
    const to = await resolveDeepLink(n);
    if (to) navigate(to);
  };

  const handleDelete = (id: number) => {
    if (confirm('이 알림을 삭제할까요?')) remove.mutate(id);
  };

  const hasUnread = items.some((n) => !n.read);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand">
            Notifications
          </p>
          <h1 className="font-display text-3xl uppercase tracking-tight text-slate-900 dark:text-white">
            알림
          </h1>
        </div>
        <button
          type="button"
          disabled={!hasUnread || readAll.isPending}
          onClick={() => readAll.mutate()}
          className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
        >
          {readAll.isPending ? '처리 중...' : '모두 읽음'}
        </button>
      </div>

      {q.isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-20 animate-pulse" />
          ))}
        </div>
      )}

      {q.isError && (
        <div className="card text-center text-sm text-red-500">
          알림을 불러오지 못했습니다.
          <button
            onClick={() => q.refetch()}
            className="mt-2 block w-full text-xs text-slate-500 hover:underline dark:text-slate-400"
          >
            다시 시도
          </button>
        </div>
      )}

      {!q.isLoading && !q.isError && items.length === 0 && (
        <div className="card text-center text-sm text-slate-500 dark:text-slate-400">
          받은 알림이 없습니다.
        </div>
      )}

      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((n) => (
            <li key={n.id} className="relative">
              <button
                type="button"
                onClick={() => handleClick(n)}
                className={`card flex w-full items-start gap-3 pr-12 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                  n.read ? '' : 'border-brand/40 bg-brand/[0.03] dark:bg-brand/[0.06]'
                }`}
              >
                <div className="relative shrink-0">
                  <div className="h-10 w-10 overflow-hidden rounded-full bg-slate-200">
                    {n.senderProfileImageUrl ? (
                      <img
                        src={n.senderProfileImageUrl}
                        alt={n.senderNickname ?? ''}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-base">
                        🔔
                      </div>
                    )}
                  </div>
                  {!n.read && (
                    <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white dark:ring-stadium-950" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-1.5">
                    <span className="chip bg-brand/10 text-brand">
                      {ALARM_LABEL[n.alarmType] ?? n.alarmType}
                    </span>
                    {n.senderNickname && (
                      <span className="text-xs text-slate-500">{n.senderNickname}</span>
                    )}
                  </div>
                  <p
                    className={`line-clamp-2 text-sm ${
                      n.read
                        ? 'text-slate-600 dark:text-slate-300'
                        : 'font-semibold text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {n.title}
                  </p>
                  {n.gameInfo && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                      {n.gameInfo}
                    </p>
                  )}
                  <p className="mt-1 text-[11px] text-slate-400">
                    {dayjs(n.createdAt).fromNow()}
                  </p>
                </div>
              </button>

              <button
                type="button"
                aria-label="알림 삭제"
                onClick={() => handleDelete(n.id)}
                className="absolute right-3 top-3 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-500 dark:hover:bg-slate-800"
              >
                🗑
              </button>
            </li>
          ))}
          <div ref={sentinelRef} className="h-10" />
          {q.isFetchingNextPage && (
            <p className="py-2 text-center text-xs text-slate-400">불러오는 중...</p>
          )}
        </ul>
      )}
    </div>
  );
}
