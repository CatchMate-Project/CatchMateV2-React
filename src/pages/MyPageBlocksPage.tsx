import { useEffect, useMemo, useRef } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchBlockedUsers, unblockUser } from '@/features/user/api';
import { toast } from '@/stores/toastStore';
import { getErrorMessage } from '@/lib/axios';
import type { BlockedUser } from '@/types/api';

export default function MyPageBlocksPage() {
  const qc = useQueryClient();
  const q = useInfiniteQuery({
    queryKey: ['blocks'],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchBlockedUsers(pageParam as number, 10),
    getNextPageParam: (last) => (last.hasNext ? last.pageNumber + 1 : undefined),
  });
  const items = useMemo<BlockedUser[]>(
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

  const unblock = useMutation({
    mutationFn: (targetUserId: number) => unblockUser(targetUserId),
    onSuccess: () => {
      toast.success('차단을 해제했습니다.');
      qc.invalidateQueries({ queryKey: ['blocks'] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <p className="text-xs font-bold uppercase tracking-widest text-brand">
        Settings
      </p>
      <h1 className="mb-4 font-display text-3xl uppercase tracking-tight text-slate-900 dark:text-white">
        차단 목록
      </h1>

      {q.isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-16 animate-pulse" />
          ))}
        </div>
      )}

      {!q.isLoading && items.length === 0 && (
        <div className="card text-center text-sm text-slate-500 dark:text-slate-400">
          차단한 사용자가 없습니다.
        </div>
      )}

      <ul className="space-y-2">
        {items.map((b) => (
          <li
            key={b.blockId}
            className="card flex items-center gap-3 p-3"
          >
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              {b.profileImageUrl && (
                <img
                  src={b.profileImageUrl}
                  alt={b.nickName}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {b.nickName}
              </div>
              {b.blockedAt && (
                <div className="text-xs text-slate-400 dark:text-slate-500">
                  차단일 {b.blockedAt}
                </div>
              )}
            </div>
            <button
              onClick={() => {
                if (confirm('차단을 해제할까요?')) unblock.mutate(b.userId);
              }}
              disabled={unblock.isPending}
              className="btn-secondary text-xs"
            >
              해제
            </button>
          </li>
        ))}
      </ul>
      <div ref={sentinelRef} className="h-10" />
    </div>
  );
}
