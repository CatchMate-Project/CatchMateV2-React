import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { stompManager } from '@/lib/stomp';
import { useChatRoom } from '@/features/chat/hooks/useChatRoom';
import {
  useChatMembers,
  useChatRooms,
  useKickMember,
  useLeaveRoom,
  useToggleRoomNotification,
} from '@/features/chat/hooks';
import { useMe } from '@/features/user/hooks';
import { toast } from '@/stores/toastStore';
import type { ChatMessage, ChatRoom, PagedResponse } from '@/types/api';
import { resolveTeam } from '@/lib/kbo';
import { TeamThemeScope } from '@/components/team/TeamThemeScope';

export default function ChatRoomPage() {
  const { roomId: roomParam } = useParams<{ roomId: string }>();
  const roomId = Number(roomParam);
  const navigate = useNavigate();
  const me = useMe();
  const room = useChatRoom(roomId);
  const qc = useQueryClient();

  // 채팅방 목록 캐시에서 board/title/cheerClub 메타를 가져온다
  const roomsQuery = useChatRooms();
  const meta = useMemo(
    () =>
      (roomsQuery.data?.pages ?? [])
        .flatMap((p) => p.content)
        .find((r) => r.chatRoomId === roomId),
    [roomsQuery.data, roomId],
  );

  // 캐시 첫 페이지(20개) 밖에 있거나 staleTime 으로 아직 안 받아온 방은 meta 가 없어
  // 팀 색이 fallback(회색)으로 표시된다. 메타를 찾을 때까지 다음 페이지를 자동으로 가져온다.
  useEffect(() => {
    if (meta) return;
    if (roomsQuery.isFetching || roomsQuery.isFetchingNextPage) return;
    if (roomsQuery.hasNextPage) roomsQuery.fetchNextPage();
  }, [meta, roomsQuery]);

  const team = resolveTeam(meta?.board?.cheerClub);
  const readOnly = meta?.readOnly === true;

  const [input, setInput] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stickToBottomRef = useRef(true);
  const lastTopLoadRef = useRef<{ pending: boolean }>({ pending: false });

  useEffect(() => {
    if (!room.error) return;
    if (room.error.code === 'USER_CHATROOM_NOT_FOUND') {
      toast.error('참여 중인 채팅방이 아닙니다.');
      navigate('/chat', { replace: true });
    } else {
      toast.error(room.error.message);
    }
  }, [room.error, navigate]);

  // 원본 모집글이 삭제된 채팅방은 접근 차단
  useEffect(() => {
    if (meta && meta.board == null) {
      toast.info('삭제된 모집글의 채팅방입니다.');
      if (stompManager.isConnected()) {
        stompManager.publish('/pub/chat/read', { chatRoomId: roomId });
      }
      qc.setQueryData<InfiniteData<PagedResponse<ChatRoom>>>(
        ['chatRooms'],
        (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            pages: prev.pages.map((page) => ({
              ...page,
              content: page.content.map((r) =>
                r.chatRoomId === roomId ? { ...r, unreadCount: 0 } : r
              ),
            })),
          };
        },
      );
      navigate('/chat', { replace: true });
    }
  }, [meta, roomId, navigate, qc]);

  const lastMsgIdRef = useRef<number | null>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || room.messages.length === 0) return;
    const lastId = room.messages[room.messages.length - 1].messageId;
    const wasInitial = lastMsgIdRef.current === null;
    if (wasInitial || (stickToBottomRef.current && lastId !== lastMsgIdRef.current)) {
      requestAnimationFrame(() => {
        el.scrollTo({
          top: el.scrollHeight,
          behavior: wasInitial ? 'auto' : 'smooth',
        });
      });
      room.markRead();
    }
    lastMsgIdRef.current = lastId;
  }, [room.messages, room]);

  const onScroll = useCallback(
    async (e: React.UIEvent<HTMLDivElement>) => {
      const el = e.currentTarget;
      const isAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      const wasAtBottom = stickToBottomRef.current;
      stickToBottomRef.current = isAtBottom;

      if (isAtBottom && !wasAtBottom) {
        room.markRead();
      }

      if (el.scrollTop < 60 && room.hasMore && !lastTopLoadRef.current.pending) {
        lastTopLoadRef.current.pending = true;
        const prevHeight = el.scrollHeight;
        try {
          await room.loadMore();
          requestAnimationFrame(() => {
            const newHeight = el.scrollHeight;
            el.scrollTop = newHeight - prevHeight + el.scrollTop;
          });
        } finally {
          lastTopLoadRef.current.pending = false;
        }
      }
    },
    [room],
  );

  const handleSend = () => {
    if (readOnly) {
      toast.info('차단으로 인해 읽기 전용 채팅방입니다.');
      return;
    }
    if (!input.trim()) return;
    room.sendMessage(input);
    setInput('');
    stickToBottomRef.current = true;
  };

  const leaveMut = useLeaveRoom();
  const kickMut = useKickMember(roomId);
  const toggleNotiMut = useToggleRoomNotification(roomId);
  const membersQuery = useChatMembers(roomId, membersOpen);

  const isOwner = useMemo(() => {
    if (!me.data || !membersQuery.data?.length) return false;
    const earliest = [...membersQuery.data].sort(
      (a, b) => +new Date(a.joinedAt) - +new Date(b.joinedAt),
    )[0];
    return earliest.userId === me.data.userId;
  }, [me.data, membersQuery.data]);

  return (
    <TeamThemeScope team={team.clubId} as="div" className="flex h-[calc(100vh-3.5rem)] flex-col">
      <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
        {/* HEADER: 팀 컬러 그라데이션 */}
        <div
          className="relative flex items-center justify-between px-4 py-3 text-white"
          style={{
            backgroundImage: `linear-gradient(120deg, ${team.primary} 0%, ${team.accent} 100%)`,
          }}
        >
          <div className="ground-lines absolute inset-0 opacity-40" aria-hidden />
          <button
            onClick={() => navigate(-1)}
            className="relative rounded-md p-1 text-white/80 hover:bg-white/10 hover:text-white"
            aria-label="뒤로"
          >
            ←
          </button>
          <div className="relative min-w-0 text-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/70">
              {team.shortName} · 채팅방 #{roomId}
            </p>
            <h2 className="line-clamp-1 text-sm font-bold">
              {meta?.board?.title ?? '채팅방'}
              <span className="ml-1.5 text-xs font-normal">
                {room.isConnected ? '🟢' : '⚪️'}
              </span>
            </h2>
          </div>
          <button
            onClick={() => setShowMenu((v) => !v)}
            className="relative rounded-md p-1 text-white/80 hover:bg-white/10 hover:text-white"
            aria-label="메뉴"
          >
            ⋮
          </button>
        </div>

        {showMenu && (
          <div className="border-b border-slate-200 bg-white px-4 py-2 text-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap gap-2">
              <button
                className="btn-secondary px-3 py-1 text-xs"
                onClick={() => {
                  const targetState = !(meta?.notificationOn ?? true);
                  toggleNotiMut.mutate(targetState, {
                    onSuccess: () => {
                      toast.success(`알림을 ${targetState ? '켰습니다' : '껐습니다'}.`);
                    }
                  });
                  setShowMenu(false);
                }}
                disabled={toggleNotiMut.isPending}
              >
                {(meta?.notificationOn ?? true) ? '🔕 알림 끄기' : '🔔 알림 켜기'}
              </button>
              <button
                className="btn-secondary px-3 py-1 text-xs"
                onClick={() => {
                  setMembersOpen(true);
                  setShowMenu(false);
                }}
              >
                참여자 보기
              </button>
              <button
                className="btn-danger px-3 py-1 text-xs"
                onClick={() => {
                  if (confirm('채팅방을 나갈까요? 다시 입장할 수 없습니다.')) {
                    leaveMut.mutate(roomId, {
                      onSuccess: () => navigate('/chat', { replace: true }),
                    });
                  }
                  setShowMenu(false);
                }}
              >
                나가기
              </button>
            </div>
          </div>
        )}

        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="min-h-0 flex-1 overflow-y-auto bg-stadium-50 px-3 py-4 dark:bg-stadium-950"
        >
          {room.initialLoading && (
            <p className="py-2 text-center text-xs text-slate-400">불러오는 중…</p>
          )}
          {!room.hasMore && room.messages.length > 0 && (
            <p className="py-2 text-center text-xs text-slate-400 dark:text-slate-500">
              — 처음입니다 —
            </p>
          )}
          <ul className="space-y-2">
            {room.messages.map((m) => (
              <MessageRow
                key={m.messageId}
                m={m}
                myId={me.data?.userId}
                teamPrimary={team.primary}
                teamAccent={team.accent}
              />
            ))}
          </ul>
        </div>

        {readOnly ? (
          <div className="border-t border-slate-200 bg-slate-100 px-3 py-3 text-center text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300">
            🔒 차단으로 인해 읽기 전용 채팅방입니다.
            <br className="sm:hidden" />
            <span className="sm:ml-1">
              메시지 송신은 재신청·재수락 후 다시 가능해집니다.
            </span>
          </div>
        ) : (
          <div className="border-t border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === 'Enter' &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing &&
                    e.keyCode !== 229
                  ) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder={room.isConnected ? '메시지를 입력하세요' : '연결 중…'}
                className="input max-h-32 min-h-[40px] flex-1 resize-none"
                rows={1}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim()}
                className="btn-team h-10 px-4"
              >
                보내기
              </button>
            </div>
          </div>
        )}

        {membersOpen && (
          <MembersPanel
            roomId={roomId}
            isOwner={isOwner}
            myId={me.data?.userId}
            onClose={() => setMembersOpen(false)}
            onKick={(uid) => {
              if (confirm('이 참여자를 강퇴할까요?')) kickMut.mutate(uid);
            }}
          />
        )}
      </div>
    </TeamThemeScope>
  );
}

function MessageRow({
  m,
  myId,
  teamPrimary,
  teamAccent,
}: {
  m: ChatMessage;
  myId?: number;
  teamPrimary: string;
  teamAccent: string;
}) {
  const navigate = useNavigate();
  if (m.messageType === 'SYSTEM') {
    return (
      <li className="my-1 flex justify-center">
        <span className="rounded-full bg-slate-200/70 px-3 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800/80 dark:text-slate-400">
          {m.content}
        </span>
      </li>
    );
  }
  const mine = myId != null && m.senderId === myId;
  const openProfile = () => {
    if (!m.senderId) return;
    if (mine) navigate('/mypage');
    else navigate(`/users/${m.senderId}`);
  };
  return (
    <li className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      {!mine && (
        <button
          type="button"
          onClick={openProfile}
          aria-label={`${m.senderNickName} 프로필`}
          className="mr-2 h-7 w-7 shrink-0 overflow-hidden rounded-full bg-slate-200 ring-2 ring-white transition hover:ring-brand dark:bg-slate-700 dark:ring-slate-900 dark:hover:ring-brand-light"
        >
          {m.senderProfileImageUrl && (
            <img
              src={m.senderProfileImageUrl}
              alt={m.senderNickName}
              className="h-full w-full object-cover"
            />
          )}
        </button>
      )}
      <div className={`max-w-[75%] ${mine ? 'items-end' : 'items-start'}`}>
        {!mine && (
          <button
            type="button"
            onClick={openProfile}
            className="mb-0.5 text-[11px] text-slate-500 transition hover:text-brand dark:text-slate-400 dark:hover:text-brand-light"
          >
            {m.senderNickName}
          </button>
        )}
        <div
          className={`inline-block whitespace-pre-wrap break-words rounded-2xl px-3 py-1.5 text-sm shadow-sm ${
            mine
              ? 'rounded-br-sm text-white'
              : 'rounded-bl-sm bg-white text-slate-800 dark:bg-slate-800 dark:text-slate-100'
          }`}
          style={
            mine
              ? {
                  backgroundImage: `linear-gradient(135deg, ${teamPrimary} 0%, ${teamAccent} 100%)`,
                }
              : undefined
          }
        >
          {m.content}
        </div>
        <p
          className={`mt-0.5 text-[10px] text-slate-400 dark:text-slate-500 ${
            mine ? 'text-right' : 'text-left'
          }`}
        >
          {dayjs(m.createdAt).format('HH:mm')}
        </p>
      </div>
    </li>
  );
}

function MembersPanel({
  roomId,
  isOwner,
  myId,
  onClose,
  onKick,
}: {
  roomId: number;
  isOwner: boolean;
  myId?: number;
  onClose: () => void;
  onKick: (userId: number) => void;
}) {
  const q = useChatMembers(roomId);
  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-2xl bg-white p-4 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-xl uppercase text-slate-900 dark:text-white">
            참여자
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            ✕
          </button>
        </div>
        {q.isLoading && (
          <p className="text-sm text-slate-400 dark:text-slate-500">불러오는 중…</p>
        )}
        <ul className="space-y-1">
          {q.data?.map((mem) => (
            <li
              key={mem.memberId}
              className="flex items-center gap-3 rounded-lg p-2 transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
            >
              <Link
                to={mem.userId === myId ? '/mypage' : `/users/${mem.userId}`}
                onClick={onClose}
                className="flex flex-1 items-center gap-3 text-sm"
              >
                <div className="h-9 w-9 overflow-hidden rounded-full bg-slate-200 ring-2 ring-transparent transition group-hover:ring-brand dark:bg-slate-700">
                  {mem.profileImageUrl && (
                    <img
                      src={mem.profileImageUrl}
                      alt={mem.nickName}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="flex-1">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {mem.nickName}
                  </span>
                  {mem.userId === myId && (
                    <span className="ml-1 text-xs text-slate-400 dark:text-slate-500">
                      (나)
                    </span>
                  )}
                </div>
              </Link>
              {isOwner && mem.userId !== myId && (
                <button
                  className="text-xs font-semibold text-red-500 hover:underline"
                  onClick={() => onKick(mem.userId)}
                >
                  강퇴
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
