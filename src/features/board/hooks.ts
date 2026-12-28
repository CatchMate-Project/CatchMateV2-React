import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  fetchBoardDetail,
  fetchBoards,
  fetchUserBoards,
  toggleBookmark,
  type BoardFeedParams,
} from './api';
import type { Board, CursorPagedResponse } from '@/types/api';

export type BoardFeedFilters = Omit<BoardFeedParams, 'cursor' | 'size'>;

export function useBoardFeed(filters: BoardFeedFilters) {
  return useInfiniteQuery<
    CursorPagedResponse<Board>,
    Error,
    { pages: CursorPagedResponse<Board>[]; pageParams: unknown[] },
    [string, BoardFeedFilters],
    string | null
  >({
    queryKey: ['boards', filters],
    initialPageParam: null,
    queryFn: ({ pageParam }) => fetchBoards({ ...filters, cursor: pageParam, size: 10 }),
    getNextPageParam: (last) => (last.hasNext ? last.nextCursor : undefined),
  });
}

export function useBoardDetail(boardId: number) {
  return useQuery({
    queryKey: ['board', boardId],
    queryFn: () => fetchBoardDetail(boardId),
    enabled: Number.isFinite(boardId) && boardId > 0,
  });
}

export function useUserBoards(userId: number | null | undefined) {
  return useInfiniteQuery({
    queryKey: ['userBoards', userId],
    initialPageParam: null as string | null,
    enabled: Number.isFinite(userId) && (userId as number) > 0,
    queryFn: ({ pageParam }) => fetchUserBoards(userId as number, pageParam, 10),
    getNextPageParam: (last) => (last.hasNext ? last.nextCursor : undefined),
  });
}

export function useToggleBookmark() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ boardId, bookmarked }: { boardId: number; bookmarked: boolean }) =>
      toggleBookmark(boardId, bookmarked),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['boards'] });
      qc.invalidateQueries({ queryKey: ['board', data.boardId] });
      qc.invalidateQueries({ queryKey: ['bookmarks'] });
    },
  });
}
