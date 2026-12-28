import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useBoardFeed } from '@/features/board/hooks';
import { BoardCard } from '@/components/BoardCard';
import { TeamLogoStrip } from '@/components/home/TeamLogoStrip';
import { FilterDatePicker } from '@/components/feed/FilterDatePicker';
import type { BoardFeedFilters } from '@/features/board/hooks';

export default function HomePage() {
  const [keyword, setKeyword] = useState('');
  const [gameDate, setGameDate] = useState('');
  const [maxPerson, setMaxPerson] = useState<number | ''>('');
  const [teamIds, setTeamIds] = useState<number[]>([]);

  // maxPerson은 클라이언트 측에서 "남은 자리 >= 선택값" 으로 필터링 (백엔드 의미가 불명확해 서버 측 필터는 끔)
  const filters = useMemo<BoardFeedFilters>(
    () => ({
      gameDate: gameDate || undefined,
      preferredTeamIdList: teamIds.length ? teamIds : undefined,
    }),
    [gameDate, teamIds],
  );

  const feed = useBoardFeed(filters);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && feed.hasNextPage && !feed.isFetchingNextPage) {
          feed.fetchNextPage();
        }
      },
      { rootMargin: '200px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [feed]);

  const toggleTeam = (id: number) => {
    setTeamIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const allItems = feed.data?.pages.flatMap((p) => p.content) ?? [];
  const items = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    const minSlots = maxPerson === '' ? 0 : maxPerson;
    return allItems.filter((b) => {
      // 인원: 남은 자리(maxPerson - currentPerson) >= 선택값 인 글 전부 포함
      if (minSlots > 0) {
        const remaining = (b.maxPerson ?? 0) - (b.currentPerson ?? 0);
        if (remaining < minSlots) return false;
      }
      if (kw) {
        return (
          b.title?.toLowerCase().includes(kw) ||
          b.content?.toLowerCase().includes(kw)
        );
      }
      return true;
    });
  }, [allItems, keyword, maxPerson]);

  const activeFilterCount =
    (gameDate ? 1 : 0) + (maxPerson !== '' ? 1 : 0) + teamIds.length;
  const resetFilters = () => {
    setGameDate('');
    setMaxPerson('');
    setTeamIds([]);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand">
            Catchmate Feed
          </p>
          <h1 className="font-display text-3xl uppercase tracking-tight text-slate-900 dark:text-white">
            동행자 모집
          </h1>
        </div>
        <Link to="/board/new" className="btn-primary hidden text-sm sm:inline-flex">
          + 새 모집글 작성
        </Link>
      </div>

      {/* 모바일 FAB */}
      <Link
        to="/board/new"
        aria-label="새 모집글 작성"
        className="fixed bottom-6 right-6 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-dark text-2xl text-white shadow-glow-team transition hover:scale-105 sm:hidden"
      >
        +
      </Link>

      {/* SEARCH BAR + FILTERS */}
      <div className="sticky top-14 z-10 -mx-4 mb-4 border-b border-slate-200 bg-stadium-50/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-stadium-950/95">
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-slate-400">
            🔍
          </span>
          <input
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="제목, 본문 검색"
            className="input pl-9"
          />
          {keyword && (
            <button
              onClick={() => setKeyword('')}
              aria-label="검색어 지우기"
              className="absolute inset-y-0 right-3 grid place-items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              ✕
            </button>
          )}
        </div>

        <div className="mt-3">
          {activeFilterCount > 0 && (
            <div className="mb-1.5 flex items-center justify-end">
              <button
                type="button"
                onClick={resetFilters}
                className="text-[11px] font-semibold text-slate-500 hover:text-brand dark:text-slate-400 dark:hover:text-brand-light"
              >
                초기화
              </button>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                📅 경기 날짜
              </span>
              <FilterDatePicker value={gameDate} onChange={setGameDate} />
            </div>
            <div className="flex flex-col gap-0.5">
              <label
                htmlFor="filter-slots"
                className="text-[10px] font-bold text-slate-500 dark:text-slate-400"
              >
                👥 남은 자리
              </label>
              <select
                id="filter-slots"
                value={maxPerson}
                onChange={(e) =>
                  setMaxPerson(e.target.value === '' ? '' : Number(e.target.value))
                }
                className="input h-9 py-1"
              >
                <option value="">전체</option>
                <option value={1}>1자리 이상</option>
                <option value={2}>2자리 이상</option>
                <option value={3}>3자리 이상</option>
                <option value={4}>4자리 이상</option>
                <option value={5}>5자리 이상</option>
              </select>
            </div>
          </div>
        </div>

        {/* 팀 로고 스트립 (응원팀 필터) */}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
              🧢 응원팀
              {teamIds.length > 0 && (
                <span className="ml-1 rounded-full bg-brand px-1.5 text-[10px] tabular-nums text-white">
                  {teamIds.length}
                </span>
              )}
            </span>
          </div>
          <TeamLogoStrip selected={teamIds} onToggle={toggleTeam} />
        </div>
      </div>

      {feed.isLoading && <SkeletonList />}

      {feed.isError && (
        <div className="card text-center text-sm text-red-500">
          목록을 불러오지 못했습니다. 잠시 후 다시 시도해주세요.
        </div>
      )}

      {!feed.isLoading && allItems.length === 0 && (
        <div className="card flex flex-col items-center justify-center gap-3 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          <p>조건에 맞는 모집글이 아직 없어요.</p>
          <Link to="/board/new" className="btn-primary text-xs">
            내가 먼저 모집글 올리기 →
          </Link>
        </div>
      )}

      {!feed.isLoading && allItems.length > 0 && items.length === 0 && (
        <div className="card text-center text-sm text-slate-500 dark:text-slate-400">
          "{keyword}" 검색 결과가 없어요.
        </div>
      )}

      <div className="space-y-3">
        {items.map((b) => (
          <BoardCard key={b.boardId} board={b} />
        ))}
      </div>

      <div ref={sentinelRef} className="h-12" />
      {feed.isFetchingNextPage && (
        <p className="py-4 text-center text-sm text-slate-400">불러오는 중...</p>
      )}
    </div>
  );
}

function SkeletonList() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="card animate-pulse">
          <div className="mb-3 h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="mb-2 h-5 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800" />
          <div className="mt-3 h-3 w-1/2 rounded bg-slate-100 dark:bg-slate-800" />
        </div>
      ))}
    </div>
  );
}
