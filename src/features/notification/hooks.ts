import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  deleteNotification,
  fetchNotificationDetail,
  fetchNotifications,
  fetchUnreadNotification,
  readAllNotifications,
  readNotification,
} from './api';
import { toast } from '@/stores/toastStore';
import { getErrorMessage } from '@/lib/axios';
import { useIsAuthenticated } from '@/stores/authStore';

export function useNotifications() {
  const isAuth = useIsAuthenticated();
  return useInfiniteQuery({
    queryKey: ['notifications'],
    enabled: isAuth,
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => fetchNotifications(pageParam),
    getNextPageParam: (last) => (last.hasNext ? last.nextCursor : undefined),
  });
}

export function useUnreadNotification() {
  const isAuth = useIsAuthenticated();
  return useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: fetchUnreadNotification,
    enabled: isAuth,
    // RealtimeProvider가 setQueryData로 실시간 갱신해주므로 stale 길게 잡아 불필요한 폴링을 막는다.
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useReadNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: number) => readNotification(notificationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['notifications', 'unread'] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useDeleteNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: number) => deleteNotification(notificationId),
    onSuccess: () => {
      toast.success('알림을 삭제했습니다.');
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['notifications', 'unread'] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useReadAllNotifications() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => readAllNotifications(),
    onSuccess: (data) => {
      if (data.updatedCount > 0) {
        toast.success(`알림 ${data.updatedCount}건을 읽음 처리했습니다.`);
      } else {
        toast.info('읽지 않은 알림이 없습니다.');
      }
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['notifications', 'unread'] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}
