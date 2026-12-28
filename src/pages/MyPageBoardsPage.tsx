import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useMe } from '@/features/user/hooks';
import { useUserBoards } from '@/features/board/hooks';
import { BoardCard } from '@/components/BoardCard';

export default function MyPageBoardsPage() {
  const me = useMe();
  const q = useUserBoards(me.data?.userId);
  const items = useMemo(
    () => q.data?.pages.flatMap((p) => p.content) ?? [],
    [q.data],
  );
  // 커서 페이징이라 서버가 전체 개수를 주지 않는다. 불러온 개수를 보여준다.
  const total = items.length;

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && q.hasNextPage && !q.isFetchingNextPage) {
          q.fetchNextPage();
        }
      },
      { rootMargin: '200px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [q]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand">
            My Posts
          </p>
          <h1 className="font-display text-3xl uppercase tracking-tight text-slate-900 dark:text-white">
            내 모집글
          </h1>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          총 {total}개
        </span>
      </div>

      {q.isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-32 animate-pulse" />
          ))}
        </div>
      )}

      {q.isError && (
        <div className="card text-center text-sm text-red-500">
          작성글을 불러오지 못했습니다.
        </div>
      )}

      {!q.isLoading && items.length === 0 && (
        <div className="card flex flex-col items-center justify-center gap-3 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          <span className="text-4xl">📭</span>
          <p>아직 작성한 모집글이 없어요.</p>
          <Link to="/board/new" className="btn-primary text-xs">
            모집글 작성하기 →
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {items.map((b) => (
          <BoardCard key={b.boardId} board={b} />
        ))}
      </div>

      <div ref={sentinelRef} className="h-12" />
      {q.isFetchingNextPage && (
        <p className="py-4 text-center text-sm text-slate-400">불러오는 중...</p>
      )}
    </div>
  );
}
