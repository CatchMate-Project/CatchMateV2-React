import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  acceptEnroll,
  cancelEnroll,
  cancelFirstCome,
  fetchBoardEnrollApplicants,
  fetchEnrollCount,
  fetchEnrollDetail,
  fetchReceivedEnrolls,
  fetchSentEnrolls,
  readEnroll,
  rejectEnroll,
} from './api';
import { getErrorCode, getErrorMessage } from '@/lib/axios';
import { toast } from '@/stores/toastStore';
import { useIsAuthenticated } from '@/stores/authStore';

export function useSentEnrolls() {
  return useInfiniteQuery({
    queryKey: ['enrolls', 'sent'],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchSentEnrolls(pageParam as number),
    getNextPageParam: (last) => (last.hasNext ? last.pageNumber + 1 : undefined),
  });
}

export function useReceivedEnrolls() {
  return useInfiniteQuery({
    queryKey: ['enrolls', 'received'],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchReceivedEnrolls(pageParam as number),
    getNextPageParam: (last) => (last.hasNext ? last.pageNumber + 1 : undefined),
  });
}

export function useBoardEnrollApplicants(boardId: number) {
  return useInfiniteQuery({
    queryKey: ['enrolls', 'board', boardId],
    initialPageParam: 0,
    enabled: Number.isFinite(boardId) && boardId > 0,
    queryFn: ({ pageParam }) =>
      fetchBoardEnrollApplicants(boardId, pageParam as number),
    getNextPageParam: (last) => (last.hasNext ? last.pageNumber + 1 : undefined),
  });
}

export function useEnrollCount() {
  const isAuth = useIsAuthenticated();
  return useQuery({
    queryKey: ['enrolls', 'count'],
    queryFn: fetchEnrollCount,
    enabled: isAuth,
    refetchInterval: 5 * 60 * 1000,
    staleTime: 60 * 1000,
  });
}

export function useUnreadEnrollCount() {
  const isAuth = useIsAuthenticated();
  return useQuery({
    queryKey: ['enrolls', 'unread-count'],
    queryFn: async () => {
      const data = await fetchReceivedEnrolls(0, 50);
      return data.content.reduce(
        (sum, item) => sum + (item.enrollResponses ?? []).filter((e) => e.newEnroll).length,
        0,
      );
    },
    enabled: isAuth,
    refetchInterval: 5 * 60 * 1000,
    staleTime: 60 * 1000,
  });
}

export function useEnrollDetail(enrollId: number | null | undefined) {
  return useQuery({
    queryKey: ['enrolls', 'detail', enrollId],
    queryFn: () => fetchEnrollDetail(enrollId as number),
    enabled: Number.isFinite(enrollId) && (enrollId as number) > 0,
  });
}

function invalidateAll(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ['enrolls'] });
  qc.invalidateQueries({ queryKey: ['boards'] });
  qc.invalidateQueries({ queryKey: ['board'] });
}

export function useAcceptEnroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (enrollId: number) => acceptEnroll(enrollId),
    onSuccess: () => {
      toast.success('수락했습니다.');
      invalidateAll(qc);
    },
    onError: (e) => {
      const code = getErrorCode(e);
      if (code === 'DUPLICATE_ENROLL_ACCEPT_REQUEST') return;
      if (code === 'FULL_PERSON') {
        toast.error('해당 게시글은 마감되었습니다.');
        invalidateAll(qc);
        return;
      }
      toast.error(getErrorMessage(e));
    },
  });
}

export function useRejectEnroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (enrollId: number) => rejectEnroll(enrollId),
    onSuccess: () => {
      toast.info('거절했습니다.');
      invalidateAll(qc);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useCancelEnroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (enrollId: number) => cancelEnroll(enrollId),
    onSuccess: () => {
      toast.success('신청을 취소했습니다.');
      invalidateAll(qc);
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useCancelFirstCome() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (enrollId: number) => cancelFirstCome(enrollId),
    onSuccess: () => toast.success('참여를 취소했습니다.'),
    onError: (e) => toast.error(getErrorMessage(e)),
    // 다른 기기에서 이미 취소한 경우에도 화면을 서버 상태로 맞춘다.
    onSettled: () => {
      invalidateAll(qc);
      qc.invalidateQueries({ queryKey: ['chatRooms'] });
    },
  });
}

export function useReadEnroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (enrollId: number) => readEnroll(enrollId),
    onSuccess: () => {
      invalidateAll(qc);
    },
  });
}
