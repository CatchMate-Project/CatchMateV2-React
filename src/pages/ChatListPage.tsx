import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  useChatRooms,
  useLeaveRoom,
  useToggleRoomNotification,
} from '@/features/chat/hooks';
import type { ChatRoom } from '@/types/api';
import { resolveTeam } from '@/lib/kbo';
import { TeamThemeScope } from '@/components/team/TeamThemeScope';
import { TeamLogo } from '@/components/team/TeamLogo';

export default function ChatListPage() {
  const q = useChatRooms();
  // 원본 모집글이 삭제된 채팅방(board=null)은 목록에서 숨김
  const items = useMemo<ChatRoom[]>(
    () =>
      (q.data?.pages.flatMap((p) => p.content) ?? []).filter(
        (r) => r.board != null,
      ),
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand">
            Dugout Chat
          </p>
          <h1 className="font-display text-3xl uppercase tracking-tight text-slate-900 dark:text-white">
            채팅
          </h1>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {items.length}개의 방
        </span>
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
          채팅방 목록을 불러오지 못했습니다. (서버 오류)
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
          참여 중인 채팅방이 없어요. 신청이 수락되면 자동으로 생성돼요.
        </div>
      )}

      <ul className="space-y-2">
        {items.map((room) => (
          <RoomItem key={room.chatRoomId} room={room} />
        ))}
      </ul>

      <div ref={sentinelRef} className="h-10" />
    </div>
  );
}

function RoomItem({ room }: { room: ChatRoom }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const toggleNotif = useToggleRoomNotification(room.chatRoomId);
  const leave = useLeaveRoom();

  // 메뉴 외부 클릭/터치 또는 ESC 로 닫기.
  // onMouseLeave 만 쓰면 마우스가 메뉴에 한 번도 enter 하지 않은 경우 leave 가 발사되지 않아 닫히지 않는다.
  useEffect(() => {
    if (!menuOpen) return;
    function handlePointer(e: MouseEvent | TouchEvent) {
      const target = e.target as Node | null;
      if (!target) return;
      if (menuRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      setMenuOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('touchstart', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('touchstart', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);
  // 게시글이 삭제된 채팅방은 board === null 로 응답됨
  const board = room.board;
  const boardDeleted = !board;
  const title = board?.title ?? '삭제된 모집글';
  const last = room.lastMessage;
  const team = resolveTeam(board?.cheerClub);
  const unread = room.unreadCount > 0;

  return (
    <TeamThemeScope
      team={team.clubId}
      as="li"
      className={menuOpen ? 'relative z-20' : ''}
    >
      <div
        className={`card-team-stripe relative flex items-center gap-3 overflow-visible p-3 transition hover:-translate-y-0.5 hover:shadow-lg ${
          unread ? 'ring-1 ring-team-primary/30' : ''
        }`}
      >
        <Link
          to={`/chat/${room.chatRoomId}`}
          className="flex min-w-0 flex-1 items-center gap-3"
        >
          {room.chatRoomImageUrl ? (
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-700">
              <img
                src={room.chatRoomImageUrl}
                alt={title}
                className="h-full w-full object-cover"
              />
            </div>
          ) : boardDeleted ? (
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-slate-200 text-xl text-slate-400 dark:bg-slate-700 dark:text-slate-500">
              🗑️
            </div>
          ) : (
            <TeamLogo team={team} size="lg" shape="rounded" />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              {!boardDeleted && (
                <span className="chip-team shrink-0 whitespace-nowrap !px-2 !py-0 text-[10px]">
                  {team.shortName}
                </span>
              )}
              <h3
                className={`line-clamp-1 text-sm font-bold ${
                  boardDeleted
                    ? 'text-slate-500 dark:text-slate-400'
                    : 'text-slate-900 dark:text-slate-50'
                }`}
              >
                {title}
              </h3>
              {boardDeleted && (
                <span className="rounded bg-slate-200 px-1 py-px text-[10px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                  🗑️ 삭제됨
                </span>
              )}
              {room.readOnly && (
                <span
                  className="rounded bg-slate-200 px-1 py-px text-[10px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                  title="차단으로 인한 읽기 전용"
                >
                  🔒 읽기 전용
                </span>
              )}
              {!room.notificationOn && (
                <span className="text-xs text-slate-400 dark:text-slate-500" title="알림 꺼짐">
                  🔕
                </span>
              )}
            </div>
            <p
              className={`mt-0.5 line-clamp-1 text-xs ${
                unread
                  ? 'font-semibold text-slate-800 dark:text-slate-100'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {last?.messageType === 'SYSTEM'
                ? `· ${last.content}`
                : last?.content ?? '아직 메시지가 없어요'}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              {last ? dayjs(last.createdAt).format('M/D HH:mm') : ''}
            </span>
            {unread && (
              <span
                className="flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold text-white shadow"
                style={{ background: team.primary }}
              >
                {room.unreadCount > 99 ? '99+' : room.unreadCount}
              </span>
            )}
          </div>
        </Link>
        <button
          ref={triggerRef}
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="채팅방 메뉴"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          ⋮
        </button>
        {menuOpen && (
          <div
            ref={menuRef}
            role="menu"
            className="absolute right-2 top-12 z-10 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white text-sm shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            <button
              className="block w-full px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
              onClick={() => {
                toggleNotif.mutate(!room.notificationOn);
                setMenuOpen(false);
              }}
            >
              {room.notificationOn ? '🔕 알림 끄기' : '🔔 알림 켜기'}
            </button>
            <button
              className="block w-full px-3 py-2 text-left text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
              onClick={() => {
                if (confirm('채팅방을 나갈까요? 다시 입장할 수 없습니다.')) {
                  leave.mutate(room.chatRoomId);
                }
                setMenuOpen(false);
              }}
            >
              채팅방 나가기
            </button>
          </div>
        )}
      </div>
    </TeamThemeScope>
  );
}
