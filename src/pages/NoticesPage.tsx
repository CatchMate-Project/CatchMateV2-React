import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchNotices } from '@/features/notice/api';
import type { NoticeListItem } from '@/types/api';

export default function NoticesPage() {
  const q = useInfiniteQuery({
    queryKey: ['notices'],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchNotices(pageParam as number, 10),
    getNextPageParam: (last) => (last.hasNext ? last.pageNumber + 1 : undefined),
  });
  const items = useMemo<NoticeListItem[]>(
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
    <div className="mx-auto max-w-2xl px-4 py-6">
      <p className="text-xs font-bold uppercase tracking-widest text-brand">
        Newsroom
      </p>
      <h1 className="mb-4 font-display text-3xl uppercase tracking-tight text-slate-900 dark:text-white">
        공지사항
      </h1>
      {q.isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card h-16 animate-pulse" />
          ))}
        </div>
      )}
      {!q.isLoading && items.length === 0 && (
        <div className="card text-center text-sm text-slate-500 dark:text-slate-400">
          등록된 공지가 없습니다.
        </div>
      )}
      <ul className="space-y-2">
        {items.map((n) => (
          <li key={n.noticeId}>
            <Link
              to={`/notices/${n.noticeId}`}
              className="card block transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <h3 className="line-clamp-1 text-sm font-bold text-slate-900 dark:text-slate-50">
                📣 {n.title}
              </h3>
              <div className="mt-1 flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
                <span>{n.writerNickname}</span>
                <span>·</span>
                <span>{dayjs(n.createdAt).format('YYYY.MM.DD')}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <div ref={sentinelRef} className="h-10" />
    </div>
  );
}
