import { api } from '@/lib/axios';
import type {
  AdminBoardDetailWithEnroll,
  AdminBoardListItem,
  AdminDashboard,
  AdminInquiryAnswerBody,
  AdminInquiryAnswerResponse,
  AdminInquiryDetail,
  AdminInquiryListItem,
  AdminNoticeCreateBody,
  AdminNoticeCreatedResponse,
  AdminNoticeDetail,
  AdminNoticeListItem,
  AdminNoticeUpdateBody,
  AdminReportActionResponse,
  AdminReportDetail,
  AdminReportListItem,
  AdminUserDetail,
  AdminUserListItem,
  OffsetPageResponse,
  PagedResponse,
} from '@/types/api';
import { toPaged } from '@/lib/paging';

export async function fetchAdminDashboard(): Promise<AdminDashboard> {
  const { data } = await api.get<AdminDashboard>('/api/admin/dashboard/stats');
  return data;
}

// ---------- Notices ----------

export async function fetchAdminNotices(
  page: number,
  size = 10,
): Promise<PagedResponse<AdminNoticeListItem>> {
  const { data } = await api.get<OffsetPageResponse<AdminNoticeListItem>>(
    '/api/admin/notices',
    { params: { page, size } },
  );
  return toPaged(data);
}

export async function fetchAdminNotice(
  noticeId: number,
): Promise<AdminNoticeDetail> {
  const { data } = await api.get<AdminNoticeDetail>(
    `/api/admin/notices/${noticeId}`,
  );
  return data;
}

export async function createAdminNotice(
  body: AdminNoticeCreateBody,
): Promise<AdminNoticeCreatedResponse> {
  const { data } = await api.post<AdminNoticeCreatedResponse>(
    '/api/admin/notices',
    body,
  );
  return data;
}

export async function updateAdminNotice(
  noticeId: number,
  body: AdminNoticeUpdateBody,
): Promise<AdminNoticeDetail> {
  const { data } = await api.put<AdminNoticeDetail>(
    `/api/admin/notices/${noticeId}`,
    body,
  );
  return data;
}

export async function deleteAdminNotice(noticeId: number): Promise<void> {
  await api.delete(`/api/admin/notices/${noticeId}`);
}

// ---------- Inquiries ----------

export async function fetchAdminInquiries(
  page: number,
  size = 10,
): Promise<PagedResponse<AdminInquiryListItem>> {
  const { data } = await api.get<OffsetPageResponse<AdminInquiryListItem>>(
    '/api/admin/inquiries',
    { params: { page, size } },
  );
  return toPaged(data);
}

export async function fetchAdminInquiry(
  inquiryId: number,
): Promise<AdminInquiryDetail> {
  const { data } = await api.get<AdminInquiryDetail>(
    `/api/admin/inquiries/${inquiryId}`,
  );
  return data;
}

export async function answerAdminInquiry(
  inquiryId: number,
  body: AdminInquiryAnswerBody,
): Promise<AdminInquiryAnswerResponse> {
  const { data } = await api.post<AdminInquiryAnswerResponse>(
    `/api/admin/inquiries/${inquiryId}/answer`,
    body,
  );
  return data;
}

// ---------- Reports ----------

export async function fetchAdminReports(
  page: number,
  size = 10,
): Promise<PagedResponse<AdminReportListItem>> {
  const { data } = await api.get<OffsetPageResponse<AdminReportListItem>>(
    '/api/admin/reports',
    { params: { page, size } },
  );
  return toPaged(data);
}

export async function fetchAdminReport(
  reportId: number,
): Promise<AdminReportDetail> {
  const { data } = await api.get<AdminReportDetail>(
    `/api/admin/reports/${reportId}`,
  );
  return data;
}

export async function processAdminReport(
  reportId: number,
): Promise<AdminReportActionResponse> {
  const { data } = await api.post<AdminReportActionResponse>(
    `/api/admin/reports/${reportId}/process`,
  );
  return data;
}

// ---------- Users ----------

export async function fetchAdminUsers(
  page: number,
  size = 10,
  clubName?: string,
): Promise<PagedResponse<AdminUserListItem>> {
  const params: Record<string, string | number> = { page, size };
  if (clubName && clubName.trim()) params.clubName = clubName.trim();
  const { data } = await api.get<OffsetPageResponse<AdminUserListItem>>(
    '/api/admin/users',
    { params },
  );
  return toPaged(data);
}

export async function fetchAdminUser(
  userId: number,
): Promise<AdminUserDetail> {
  const { data } = await api.get<AdminUserDetail>(
    `/api/admin/users/${userId}`,
  );
  return data;
}

export async function fetchAdminUserBoards(
  userId: number,
  page: number,
  size = 10,
): Promise<PagedResponse<AdminBoardListItem>> {
  const { data } = await api.get<OffsetPageResponse<AdminBoardListItem>>(
    '/api/admin/boards',
    { params: { userId, page, size } },
  );
  return toPaged(data);
}

// ---------- Boards ----------

export async function fetchAdminBoards(
  page: number,
  size = 10,
): Promise<PagedResponse<AdminBoardListItem>> {
  const { data } = await api.get<OffsetPageResponse<AdminBoardListItem>>(
    '/api/admin/boards',
    { params: { page, size } },
  );
  return toPaged(data);
}

export async function fetchAdminBoard(
  boardId: number,
): Promise<AdminBoardDetailWithEnroll> {
  const { data } = await api.get<AdminBoardDetailWithEnroll>(
    `/api/admin/boards/${boardId}`,
  );
  return data;
}
