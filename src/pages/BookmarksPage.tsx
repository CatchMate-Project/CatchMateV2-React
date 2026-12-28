import { useEffect, useMemo, useRef } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchBookmarks } from '@/features/board/api';
import { BoardCard } from '@/components/BoardCard';
import { useIsAuthenticated } from '@/stores/authStore';
import type { Board } from '@/types/api';

export default function BookmarksPage() {
  const isAuth = useIsAuthenticated();
  const q = useInfiniteQuery({
    queryKey: ['bookmarks'],
    initialPageParam: 0,
    enabled: isAuth,
    queryFn: ({ pageParam }) => fetchBookmarks(pageParam as number, 10),
    getNextPageParam: (last) => (last.hasNext ? last.pageNumber + 1 : undefined),
  });

  const items = useMemo<Board[]>(
    () => q.data?.pages.flatMap((p) => p.content) ?? [],
    [q.data],
  );

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && q.hasNextPage && !q.isFetchingNextPage) {
        q.fetchNextPage();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [q]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-4 text-xl font-bold">찜한 모집글</h1>

      {q.isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-28 animate-pulse" />
          ))}
        </div>
      )}

      {q.isError && (
        <div className="card text-center text-sm text-red-500">
          찜 목록을 불러오지 못했습니다.
          <button
            onClick={() => q.refetch()}
            className="mt-2 block w-full text-xs text-slate-500 hover:underline"
          >
            다시 시도
          </button>
        </div>
      )}

      {!q.isLoading && !q.isError && items.length === 0 && (
        <div className="card text-center text-sm text-slate-500">
          아직 찜한 게시글이 없어요. 메인 피드에서 ☆ 아이콘으로 저장해보세요.
        </div>
      )}

      <div className="space-y-3">
        {items.map((b) => (
          <BoardCard key={b.boardId} board={b} />
        ))}
      </div>

      <div ref={sentinelRef} className="h-10" />
      {q.isFetchingNextPage && (
        <p className="py-4 text-center text-sm text-slate-400">불러오는 중...</p>
      )}
    </div>
  );
}
