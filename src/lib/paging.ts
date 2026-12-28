import type { OffsetPageResponse, PagedResponse } from '@/types/api';

// 서버는 page/size 만 주므로 화면이 쓰던 pageNumber/totalPages 를 여기서 만든다.
export function toPaged<T, R = T>(
  raw: OffsetPageResponse<T>,
  map?: (item: T) => R,
): PagedResponse<R> {
  return {
    content: map ? raw.content.map(map) : (raw.content as unknown as R[]),
    pageNumber: raw.page,
    totalPages: raw.size > 0 ? Math.ceil(raw.totalElements / raw.size) : 0,
    totalElements: raw.totalElements,
    hasNext: raw.hasNext,
  };
}
