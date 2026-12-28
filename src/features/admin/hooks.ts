import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  answerAdminInquiry,
  createAdminNotice,
  deleteAdminNotice,
  fetchAdminBoard,
  fetchAdminBoards,
  fetchAdminDashboard,
  fetchAdminInquiries,
  fetchAdminInquiry,
  fetchAdminNotice,
  fetchAdminNotices,
  fetchAdminReport,
  fetchAdminReports,
  fetchAdminUser,
  fetchAdminUserBoards,
  fetchAdminUsers,
  processAdminReport,
  updateAdminNotice,
} from './api';
import { toast } from '@/stores/toastStore';
import { getErrorMessage } from '@/lib/axios';
import type {
  AdminInquiryAnswerBody,
  AdminNoticeCreateBody,
  AdminNoticeUpdateBody,
} from '@/types/api';

// ---------- Dashboard ----------

export function useAdminDashboard() {
  return useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: fetchAdminDashboard,
    staleTime: 60 * 1000,
  });
}

// ---------- Notices ----------

export function useAdminNotices() {
  return useInfiniteQuery({
    queryKey: ['admin', 'notices'],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchAdminNotices(pageParam as number),
    getNextPageParam: (last) => (last.hasNext ? last.pageNumber + 1 : undefined),
  });
}

export function useAdminNotice(noticeId: number | null | undefined) {
  return useQuery({
    queryKey: ['admin', 'notice', noticeId],
    queryFn: () => fetchAdminNotice(noticeId as number),
    enabled: Number.isFinite(noticeId) && (noticeId as number) > 0,
  });
}

export function useCreateAdminNotice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AdminNoticeCreateBody) => createAdminNotice(body),
    onSuccess: () => {
      toast.success('공지사항을 등록했습니다.');
      qc.invalidateQueries({ queryKey: ['admin', 'notices'] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      qc.invalidateQueries({ queryKey: ['notices'] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useUpdateAdminNotice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      noticeId,
      body,
    }: {
      noticeId: number;
      body: AdminNoticeUpdateBody;
    }) => updateAdminNotice(noticeId, body),
    onSuccess: (_data, vars) => {
      toast.success('공지사항을 수정했습니다.');
      qc.invalidateQueries({ queryKey: ['admin', 'notices'] });
      qc.invalidateQueries({ queryKey: ['admin', 'notice', vars.noticeId] });
      qc.invalidateQueries({ queryKey: ['notices'] });
      qc.invalidateQueries({ queryKey: ['notice', vars.noticeId] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

export function useDeleteAdminNotice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (noticeId: number) => deleteAdminNotice(noticeId),
    onSuccess: (_data, noticeId) => {
      toast.success('공지사항을 삭제했습니다.');
      qc.invalidateQueries({ queryKey: ['admin', 'notices'] });
      qc.invalidateQueries({ queryKey: ['notices'] });
      qc.removeQueries({ queryKey: ['notice', noticeId] });
      qc.removeQueries({ queryKey: ['admin', 'notice', noticeId] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

// ---------- Inquiries ----------

export function useAdminInquiries() {
  return useInfiniteQuery({
    queryKey: ['admin', 'inquiries'],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchAdminInquiries(pageParam as number),
    getNextPageParam: (last) => (last.hasNext ? last.pageNumber + 1 : undefined),
  });
}

export function useAdminInquiry(inquiryId: number | null | undefined) {
  return useQuery({
    queryKey: ['admin', 'inquiry', inquiryId],
    queryFn: () => fetchAdminInquiry(inquiryId as number),
    enabled: Number.isFinite(inquiryId) && (inquiryId as number) > 0,
  });
}

export function useAnswerAdminInquiry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      inquiryId,
      body,
    }: {
      inquiryId: number;
      body: AdminInquiryAnswerBody;
    }) => answerAdminInquiry(inquiryId, body),
    onSuccess: (_data, vars) => {
      toast.success('답변을 등록했습니다.');
      qc.invalidateQueries({ queryKey: ['admin', 'inquiries'] });
      qc.invalidateQueries({ queryKey: ['admin', 'inquiry', vars.inquiryId] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

// ---------- Reports ----------

export function useAdminReports() {
  return useInfiniteQuery({
    queryKey: ['admin', 'reports'],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchAdminReports(pageParam as number),
    getNextPageParam: (last) => (last.hasNext ? last.pageNumber + 1 : undefined),
  });
}

export function useAdminReport(reportId: number | null | undefined) {
  return useQuery({
    queryKey: ['admin', 'report', reportId],
    queryFn: () => fetchAdminReport(reportId as number),
    enabled: Number.isFinite(reportId) && (reportId as number) > 0,
  });
}

export function useProcessAdminReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reportId: number) => processAdminReport(reportId),
    onSuccess: (_data, reportId) => {
      toast.success('신고를 처리했습니다.');
      qc.invalidateQueries({ queryKey: ['admin', 'reports'] });
      qc.invalidateQueries({ queryKey: ['admin', 'report', reportId] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });
}

// ---------- Users ----------

export function useAdminUsers(clubName: string) {
  return useInfiniteQuery({
    queryKey: ['admin', 'users', clubName],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      fetchAdminUsers(pageParam as number, 10, clubName),
    getNextPageParam: (last) => (last.hasNext ? last.pageNumber + 1 : undefined),
  });
}

export function useAdminUser(userId: number | null | undefined) {
  return useQuery({
    queryKey: ['admin', 'user', userId],
    queryFn: () => fetchAdminUser(userId as number),
    enabled: Number.isFinite(userId) && (userId as number) > 0,
  });
}

export function useAdminUserBoards(userId: number | null | undefined) {
  return useInfiniteQuery({
    queryKey: ['admin', 'user-boards', userId],
    initialPageParam: 0,
    enabled: Number.isFinite(userId) && (userId as number) > 0,
    queryFn: ({ pageParam }) =>
      fetchAdminUserBoards(userId as number, pageParam as number),
    getNextPageParam: (last) => (last.hasNext ? last.pageNumber + 1 : undefined),
  });
}

// ---------- Boards ----------

export function useAdminBoards() {
  return useInfiniteQuery({
    queryKey: ['admin', 'boards'],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchAdminBoards(pageParam as number),
    getNextPageParam: (last) => (last.hasNext ? last.pageNumber + 1 : undefined),
  });
}

export function useAdminBoard(boardId: number | null | undefined) {
  return useQuery({
    queryKey: ['admin', 'board', boardId],
    queryFn: () => fetchAdminBoard(boardId as number),
    enabled: Number.isFinite(boardId) && (boardId as number) > 0,
  });
}
