import { api } from '@/lib/axios';
import type { NoticeDetail, NoticeListItem, OffsetPageResponse, PagedResponse } from '@/types/api';
import { toPaged } from '@/lib/paging';

export async function fetchNotices(
  page: number,
  size = 10,
): Promise<PagedResponse<NoticeListItem>> {
  const { data } = await api.get<OffsetPageResponse<NoticeListItem>>('/api/notices', {
    params: { page, size },
  });
  return toPaged(data);
}

export async function fetchNoticeDetail(noticeId: number): Promise<NoticeDetail> {
  const { data } = await api.get<NoticeDetail>(`/api/notices/${noticeId}`);
  return data;
}
