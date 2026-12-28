import { useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  useAcceptEnroll,
  useBoardEnrollApplicants,
  useRejectEnroll,
} from '@/features/enroll/hooks';
import { useBoardDetail } from '@/features/board/hooks';
import type { BoardEnrollApplicantItem, EnrollApplicant } from '@/types/api';
import { formatWatchStyle } from '@/components/user/WatchStylePicker';

export default function BoardEnrollsPage() {
  const { boardId: boardIdParam } = useParams<{ boardId: string }>();
  const boardId = Number(boardIdParam);
  const navigate = useNavigate();

  const detail = useBoardDetail(boardId);
  const q = useBoardEnrollApplicants(boardId);
  const items = useMemo<BoardEnrollApplicantItem[]>(
    () => q.data?.pages.flatMap((p) => p.content) ?? [],
    [q.data],
  );
  const accept = useAcceptEnroll();
  const reject = useRejectEnroll();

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
      <button
        onClick={() => navigate(-1)}
        className="mb-3 text-sm text-slate-500 hover:text-slate-800"
      >
        ← 게시글로
      </button>

      {detail.data && (
        <div className="card mb-4">
          <h1 className="line-clamp-1 text-lg font-bold">{detail.data.title}</h1>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
            <span className="chip bg-brand/10 text-brand">
              {detail.data.cheerClub.name}
            </span>
            <span>
              {detail.data.currentPerson}/{detail.data.maxPerson}명 확정
            </span>
            <span>·</span>
            <span>
              {dayjs(detail.data.game.gameStartDate).format('YYYY.MM.DD HH:mm')}
            </span>
          </div>
        </div>
      )}

      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-base font-semibold">
          받은 신청{' '}
          <span className="text-slate-400">
            {q.data?.pages[0]?.totalElements ?? items.length}
          </span>
        </h2>
      </div>

      {q.isLoading && (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card h-24 animate-pulse" />
          ))}
        </div>
      )}

      {!q.isLoading && items.length === 0 && (
        <div className="card text-center text-sm text-slate-500">
          아직 받은 신청이 없어요.
        </div>
      )}

      <ul className="space-y-2">
        {items.map((it) => (
          <li key={it.enrollId} className="card flex items-start gap-3">
            <Link
              to={`/users/${it.applicantView.userId}`}
              aria-label={`${it.applicantView.nickname ?? '익명'} 프로필`}
            >
              <ApplicantAvatar applicant={it.applicantView} />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <Link
                  to={`/users/${it.applicantView.userId}`}
                  className="text-sm font-semibold text-slate-900 hover:text-brand dark:text-slate-100 dark:hover:text-brand-light"
                >
                  {it.applicantView.nickname ?? '익명'}
                </Link>
                {it.newEnroll && (
                  <span className="chip bg-red-100 text-red-600">NEW</span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {[
                  it.applicantView.favoriteClub,
                  formatWatchStyle(it.applicantView.watchStyle),
                ]
                  .filter(Boolean)
                  .join(' · ') || '소개 없음'}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                {it.description?.trim() || '메시지 없음'}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                {dayjs(it.requestDate).format('YYYY.MM.DD HH:mm')}
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-1.5">
              <button
                className="btn-primary px-3 py-1 text-xs"
                disabled={accept.isPending || reject.isPending}
                onClick={() => accept.mutate(it.enrollId)}
              >
                수락
              </button>
              <button
                className="btn-secondary px-3 py-1 text-xs"
                disabled={accept.isPending || reject.isPending}
                onClick={() => {
                  if (confirm('이 신청을 거절할까요?')) reject.mutate(it.enrollId);
                }}
              >
                거절
              </button>
            </div>
          </li>
        ))}
      </ul>
      <div ref={sentinelRef} className="h-10" />
    </div>
  );
}

function ApplicantAvatar({ applicant }: { applicant: EnrollApplicant }) {
  return (
    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-slate-200">
      {applicant.profileImageUrl ? (
        <img
          src={applicant.profileImageUrl}
          alt={applicant.nickname}
          className="h-full w-full object-cover"
        />
      ) : null}
    </div>
  );
}
