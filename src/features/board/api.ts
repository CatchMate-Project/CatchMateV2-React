import { api } from '@/lib/axios';
import type {
  Board,
  BoardCreateResponse,
  BoardDetail,
  CursorPagedResponse,
  OffsetPageResponse,
  PagedResponse,
} from '@/types/api';
import { toPaged } from '@/lib/paging';

export type BoardFeedParams = {
  gameDate?: string;
  maxPerson?: number;
  preferredTeamIdList?: number[];
  cursor?: string | null;
  size?: number;
};

export async function fetchBoards(
  params: BoardFeedParams,
): Promise<CursorPagedResponse<Board>> {
  const { preferredTeamIdList, ...rest } = params;
  const search = new URLSearchParams();

  if (rest.gameDate) search.append('gameDate', rest.gameDate);
  if (rest.maxPerson != null) search.append('maxPerson', String(rest.maxPerson));
  if (rest.cursor) search.append('cursor', rest.cursor);
  search.append('size', String(rest.size ?? 10));
  (preferredTeamIdList ?? []).forEach((id) =>
    search.append('preferredTeamIds', String(id)),
  );

  const { data } = await api.get<CursorPagedResponse<Board>>(
    `/api/boards?${search.toString()}`,
  );
  return data;
}

export async function fetchBoardDetail(boardId: number): Promise<BoardDetail> {
  const { data } = await api.get<BoardDetail>(`/api/boards/${boardId}`);
  return data;
}

// 서버는 추가(PUT)·해제(DELETE)가 나뉘어 있어 현재 상태를 받아 반대로 보낸다.
export async function toggleBookmark(boardId: number, bookmarked: boolean) {
  if (bookmarked) {
    await api.delete(`/api/bookmarks/${boardId}`);
  } else {
    await api.put(`/api/bookmarks/${boardId}`);
  }
  return { boardId, bookmarked: !bookmarked };
}

export async function fetchBookmarks(
  page: number,
  size = 10,
): Promise<PagedResponse<Board>> {
  const { data } = await api.get<OffsetPageResponse<Board>>('/api/bookmarks', {
    params: { page, size },
  });
  return toPaged(data);
}

export async function fetchUserBoards(
  userId: number,
  cursor: string | null,
  size = 10,
): Promise<CursorPagedResponse<Board>> {
  const params: Record<string, string | number> = { size };
  if (cursor) params.cursor = cursor;
  const { data } = await api.get<CursorPagedResponse<Board>>(
    `/api/boards/users/${userId}`,
    { params },
  );
  return data;
}

export async function liftUp(boardId: number) {
  const { data } = await api.post<{ liftedUp: boolean; remainingTime: string }>(
    `/api/boards/${boardId}/lift-up`,
  );
  return { state: data.liftedUp, remainTime: data.remainingTime };
}

export async function deleteBoard(boardId: number) {
  await api.delete(`/api/boards/${boardId}`);
}

export async function createBoard(body: unknown): Promise<BoardCreateResponse> {
  const { data } = await api.post<BoardCreateResponse>('/api/boards', body);
  return data;
}

export async function updateBoard(
  boardId: number,
  body: unknown,
): Promise<BoardCreateResponse> {
  const { data } = await api.put<BoardCreateResponse>(`/api/boards/${boardId}`, body);
  return data;
}

export type BoardTempDetail = Partial<BoardDetail> & {
  gameResponse?: BoardDetail['game'];
};

export async function fetchTempBoard(): Promise<BoardTempDetail | null> {
  const res = await api.get<BoardTempDetail>('/api/boards/me/draft', {
    validateStatus: (s) => (s >= 200 && s < 300) || s === 204,
  });
  if (res.status === 204) return null;
  return res.data;
}
