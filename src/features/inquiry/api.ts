import { api } from '@/lib/axios';
import type { InquiryDetail, InquiryType, OffsetPageResponse, PagedResponse } from '@/types/api';
import { toPaged } from '@/lib/paging';

export type InquiryCreateRequest = {
  type: InquiryType;
  content: string;
};

export async function createInquiry(
  req: InquiryCreateRequest,
): Promise<{ inquiryId: number; createdAt: string }> {
  const { data } = await api.post('/api/inquiries', req);
  return data;
}

export async function fetchInquiryDetail(inquiryId: number): Promise<InquiryDetail> {
  const { data } = await api.get<InquiryDetail>(`/api/inquiries/${inquiryId}`);
  return data;
}

export async function fetchInquiries(
  page: number,
  size = 10,
): Promise<PagedResponse<InquiryDetail>> {
  const { data } = await api.get<OffsetPageResponse<InquiryDetail>>('/api/inquiries', {
    params: { page, size },
  });
  return toPaged(data);
}
