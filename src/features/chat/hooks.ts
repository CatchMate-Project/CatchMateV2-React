import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import {
  fetchChatRooms,
  fetchMembers,
  leaveRoom,
  toggleRoomNotification,
  kickMember,
} from './api';
import { toast } from '@/stores/toastStore';
import { getErrorMessage } from '@/lib/axios';
import { useIsAuthenticated } from '@/stores/authStore';
import type { ChatRoom, PagedResponse } from '@/types/api';

export function useChatRooms() {
  const isAuth = useIsAuthenticated();
  return useInfiniteQuery({
    queryKey: ['chatRooms'],
    initialPageParam: 0,
    enabled: isAuth,
    queryFn: ({ pageParam }) => fetchChatRooms(pageParam as number),
    getNextPageParam: (last) => (last.hasNext ? last.pageNumber + 1 : undefined),
    // unread/lastMessage 는 RealtimeProvider 가 push 로 실시간 갱신한다.
    // 페이지 mount 마다 refetch 하면 백엔드의 비동기 sequence flush 가 늦어
    // unread=0 stale 응답이 캐시를 덮어 "안 읽었는데 읽음" 처럼 보이므로 막는다.
    // 새 방 생성·알림 토글·퇴장·소켓 reconnect 시점엔 명시적 invalidate 로 갱신된다.
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useChatMembers(roomId: number, enabled = true) {
  return useQuery({
    queryKey: ['chatRoom', roomId, 'members'],
    queryFn: () => fetchMembers(roomId),
    enabled: enabled && Number.isFinite(roomId) && roomId > 0,
  });
}

export function useToggleRoomNotification(roomId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (isOn: boolean) => toggleRoomNotification(roomId, isOn),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['chatRooms'] }),
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useLeaveRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (roomId: number) => leaveRoom(roomId),
    onSuccess: (_, roomId) => {
      toast.success('채팅방을 나갔습니다.');
      qc.setQueryData<InfiniteData<PagedResponse<ChatRoom>>>(
        ['chatRooms'],
        (prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            pages: prev.pages.map((page) => ({
              ...page,
              content: page.content.filter((room) => room.chatRoomId !== roomId),
            })),
          };
        },
      );
      qc.invalidateQueries({ queryKey: ['chatRooms'] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useKickMember(roomId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (targetUserId: number) => kickMember(roomId, targetUserId),
    onSuccess: () => {
      toast.success('내보냈습니다.');
      qc.invalidateQueries({ queryKey: ['chatRoom', roomId, 'members'] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}
