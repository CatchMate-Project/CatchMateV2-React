import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import {
  useAcceptEnroll,
  useCancelEnroll,
  useEnrollDetail,
  useReceivedEnrolls,
  useReadEnroll,
  useRejectEnroll,
  useSentEnrolls,
} from '@/features/enroll/hooks';
import { Modal } from '@/components/Modal';
import { formatWatchStyle } from '@/components/user/WatchStylePicker';
import type {
  AcceptStatus,
  EnrollApplicant,
  EnrollReceiveItem,
  EnrollRequestItem,
  BoardEnrollApplicantItem,
  PagedResponse,
} from '@/types/api';

type Tab = 'received' | 'sent';

export default function EnrollsPage() {
  const [tab, setTab] = useState<Tab>('received');
  const q = useReceivedEnrolls();
  const items = q.data?.pages.flatMap((p) => p.content) ?? [];
  const unreadCount = items.reduce(
    (sum, item) => sum + (item.enrollResponses ?? []).filter((e) => e.newEnroll).length,
    0,
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand">
            My Enrolls
          </p>
          <h1 className="flex items-center gap-2 font-display text-3xl uppercase tracking-tight text-slate-900 dark:text-white">
            신청함
            {unreadCount > 0 && (
              <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-semibold text-white">
                {unreadCount}
              </span>
            )}
          </h1>
        </div>
      </div>

      <div className="mb-4 flex rounded-lg border border-slate-200 bg-white p-1">
        <TabBtn active={tab === 'received'} onClick={() => setTab('received')}>
          받은 신청
        </TabBtn>
        <TabBtn active={tab === 'sent'} onClick={() => setTab('sent')}>
          보낸 신청
        </TabBtn>
      </div>

      {tab === 'received' ? <ReceivedList /> : <SentList />}
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
        active ? 'bg-brand text-white' : 'text-slate-600 hover:bg-slate-50'
      }`}
    >
      {children}
    </button>
  );
}

function ReceivedList() {
  const q = useReceivedEnrolls();
  const items = useMemo<EnrollReceiveItem[]>(
    () => q.data?.pages.flatMap((p) => p.content) ?? [],
    [q.data],
  );
  const sentinel = useInfiniteSentinel(q);

  if (q.isLoading) return <SkeletonList />;
  if (q.isError)
    return <EmptyState message="신청을 불러오지 못했습니다." error />;
  if (items.length === 0)
    return <EmptyState message="받은 신청이 없어요. 내 글이 등록되면 여기서 확인할 수 있어요." />;

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <BoardWithApplicants key={item.boardResponse.boardId} item={item} />
      ))}
      <div ref={sentinel} className="h-10" />
      {q.isFetchingNextPage && (
        <p className="py-2 text-center text-xs text-slate-400">불러오는 중...</p>
      )}
    </div>
  );
}

function BoardWithApplicants({ item }: { item: EnrollReceiveItem }) {
  const [open, setOpen] = useState(true);
  const [detailEnrollId, setDetailEnrollId] = useState<number | null>(null);
  const accept = useAcceptEnroll();
  const reject = useRejectEnroll();
  const readMut = useReadEnroll();

  const board = item.boardResponse;
  const enrolls = item.enrollResponses ?? [];
  const unreadCount = enrolls.filter((e) => e.newEnroll).length;

  return (
    <div className="card">
      <EnrollDetailModal
        enrollId={detailEnrollId}
        onClose={() => setDetailEnrollId(null)}
      />
      <Link
        to={`/board/${board.boardId}`}
        className="mb-3 flex items-center justify-between gap-3"
      >
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2">
            <span className="chip bg-brand/10 text-brand">{board.clubView?.name ?? '구단 미정'}</span>
            <span className="chip">
              {board.currentPerson}/{board.maxPerson}명
            </span>
          </div>
          <h3 className="line-clamp-1 text-sm font-semibold">{board.title}</h3>
          <p className="text-xs text-slate-500">
            {board.gameView ? dayjs(board.gameView.gameStartDate).format('YYYY.MM.DD HH:mm') : '일정 미정'} ·{' '}
            {board.gameView?.location ?? '장소 미정'}
          </p>
        </div>
        {unreadCount > 0 && (
          <span className="rounded-full bg-red-500 px-2 py-0.5 text-xs font-semibold text-white">
            {unreadCount}
          </span>
        )}
      </Link>

      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full rounded-md bg-slate-50 px-3 py-1.5 text-left text-xs text-slate-600 hover:bg-slate-100"
      >
        {open ? '신청자 접기' : `신청자 ${enrolls.length}명 보기`}
      </button>

      {open && (
        <ul className="mt-3 space-y-2">
          {enrolls.map((e) => (
            <li
              key={e.enrollId}
              className="flex items-start gap-3 rounded-lg border border-slate-100 p-3"
            >
              <Link
                to={`/users/${e.applicantView.userId}`}
                aria-label={`${e.applicantView.nickname ?? '익명'} 프로필`}
              >
                <ApplicantAvatar applicant={e.applicantView} />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <Link
                    to={`/users/${e.applicantView.userId}`}
                    className="text-sm font-semibold text-slate-900 hover:text-brand dark:text-slate-100 dark:hover:text-brand-light"
                  >
                    {e.applicantView.nickname ?? '익명'}
                  </Link>
                  {e.newEnroll && (
                    <span className="chip bg-red-100 text-red-600">NEW</span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {[e.applicantView.favoriteClub, formatWatchStyle(e.applicantView.watchStyle)]
                    .filter(Boolean)
                    .join(' · ') || '소개 없음'}
                </p>
                <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-slate-700">
                  {e.description?.trim() || '메시지 없음'}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {dayjs(e.requestDate).format('YYYY.MM.DD HH:mm')}
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-1.5">
                <button
                  className="btn-primary px-3 py-1 text-xs"
                  disabled={accept.isPending || reject.isPending}
                  onClick={() => accept.mutate(e.enrollId)}
                >
                  수락
                </button>
                <button
                  className="btn-secondary px-3 py-1 text-xs"
                  disabled={accept.isPending || reject.isPending}
                  onClick={() => {
                    if (confirm('이 신청을 거절할까요?')) reject.mutate(e.enrollId);
                  }}
                >
                  거절
                </button>
                <button
                  className="rounded-md border border-slate-200 px-3 py-1 text-xs text-slate-600 hover:bg-slate-50"
                  onClick={() => {
                    setDetailEnrollId(e.enrollId);
                    if (e.newEnroll) {
                      readMut.mutate(e.enrollId);
                    }
                  }}
                >
                  상세
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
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
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
      ) : null}
    </div>
  );
}

function SentList() {
  const q = useSentEnrolls();
  const items = useMemo<EnrollRequestItem[]>(
    () => q.data?.pages.flatMap((p) => p.content) ?? [],
    [q.data],
  );
  const sentinel = useInfiniteSentinel(q);

  if (q.isLoading) return <SkeletonList />;
  if (q.isError) return <EmptyState message="신청을 불러오지 못했습니다." error />;
  if (items.length === 0)
    return <EmptyState message="아직 보낸 신청이 없어요. 마음에 드는 모집글에 신청해보세요." />;

  return (
    <div className="space-y-3">
      {items.map((e) => (
        <SentItem key={e.enrollId} item={e} />
      ))}
      <div ref={sentinel} className="h-10" />
      {q.isFetchingNextPage && (
        <p className="py-2 text-center text-xs text-slate-400">불러오는 중...</p>
      )}
    </div>
  );
}

function SentItem({ item }: { item: EnrollRequestItem }) {
  const cancel = useCancelEnroll();
  const qc = useQueryClient();
  const [detailOpen, setDetailOpen] = useState(false);
  const board = item.boardView;
  const isPending = item.acceptStatus === 'PENDING';

  return (
    <div className="card">
      <EnrollDetailModal
        enrollId={detailOpen ? item.enrollId : null}
        onClose={() => setDetailOpen(false)}
      />
      <div className="mb-2 flex items-center justify-between gap-2">
        <AcceptBadge status={item.acceptStatus} />
        <span className="text-xs text-slate-400">
          {dayjs(item.requestDate).format('YYYY.MM.DD HH:mm')}
        </span>
      </div>
      <Link to={`/board/${board.boardId}`} className="block">
        <div className="mb-1 flex items-center gap-2">
          <span className="chip bg-brand/10 text-brand">{board.clubView?.name ?? '구단 미정'}</span>
          <span className="chip">
            {board.currentPerson}/{board.maxPerson}명
          </span>
        </div>
        <h3 className="line-clamp-1 text-sm font-semibold text-slate-900">
          {board.title}
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          {board.gameView ? dayjs(board.gameView.gameStartDate).format('YYYY.MM.DD HH:mm') : '일정 미정'} ·{' '}
          {board.gameView?.location ?? '장소 미정'}
        </p>
      </Link>

      {item.description?.trim() && (
        <p className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
          “{item.description}”
        </p>
      )}

      <div className="mt-3 flex justify-end gap-2">
        <button
          className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
          onClick={() => setDetailOpen(true)}
        >
          상세
        </button>
        {isPending && (
          <button
            className="btn-secondary px-3 py-1.5 text-xs"
            disabled={cancel.isPending}
            onClick={() => {
              if (!confirm('신청을 취소할까요?')) return;
              const enrollId = item.enrollId;
              const boardId = board.boardId;

              // 보낸 신청 목록에서 즉시 제거
              qc.setQueryData<InfiniteData<{ content: EnrollRequestItem[]; hasNext: boolean; pageNumber: number; totalPages: number; totalElements: number }>>(
                ['enrolls', 'sent'],
                (prev) => {
                  if (!prev) return prev;
                  return {
                    ...prev,
                    pages: prev.pages.map((page) => ({
                      ...page,
                      content: page.content.filter((it) => it.enrollId !== enrollId),
                    })),
                  };
                },
              );

              // 모집장이 같은 클라이언트에 캐시를 가지고 있다면 받은 신청에서도 제거
              qc.setQueryData<InfiniteData<PagedResponse<BoardEnrollApplicantItem>>>(
                ['enrolls', 'board', boardId],
                (prev) => {
                  if (!prev) return prev;
                  return {
                    ...prev,
                    pages: prev.pages.map((page) => ({
                      ...page,
                      content: page.content.filter((a) => a.enrollId !== enrollId),
                    })),
                  };
                },
              );

              cancel.mutate(enrollId);
            }}
          >
            ✕ 신청 취소
          </button>
        )}
      </div>
    </div>
  );
}

const BADGE_STYLE: Record<AcceptStatus, { label: string; cls: string }> = {
  PENDING: { label: '대기중', cls: 'bg-amber-100 text-amber-700' },
  ACCEPTED: { label: '수락됨', cls: 'bg-green-100 text-green-700' },
  REJECTED: { label: '거절됨', cls: 'bg-slate-200 text-slate-600' },
  CANCELLED: { label: '참여 취소', cls: 'bg-slate-200 text-slate-600' },
  ALREADY_ACCEPTED: { label: '이미 수락', cls: 'bg-green-100 text-green-700' },
  ALREADY_REJECTED: { label: '이미 거절', cls: 'bg-slate-200 text-slate-600' },
  NOT_APPLIED: { label: '미신청', cls: 'bg-slate-100 text-slate-500' },
};

function AcceptBadge({ status }: { status: AcceptStatus }) {
  const s = BADGE_STYLE[status] ?? BADGE_STYLE.PENDING;
  return (
    <span className={`chip ${s.cls}`}>{s.label}</span>
  );
}

function EnrollDetailModal({
  enrollId,
  onClose,
}: {
  enrollId: number | null;
  onClose: () => void;
}) {
  const open = enrollId != null && enrollId > 0;
  const q = useEnrollDetail(open ? enrollId : null);
  const d = q.data;

  return (
    <Modal open={open} onClose={onClose} title="신청 상세">
      {q.isLoading && (
        <p className="py-6 text-center text-sm text-slate-500">불러오는 중...</p>
      )}
      {q.isError && (
        <p className="py-6 text-center text-sm text-red-500">
          상세 정보를 불러오지 못했습니다.
        </p>
      )}
      {d && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <AcceptBadge status={d.acceptStatus} />
            <span className="text-xs text-slate-400">
              {dayjs(d.requestDate).format('YYYY.MM.DD HH:mm')}
            </span>
          </div>

          <section>
            <h4 className="mb-1.5 text-xs font-semibold text-slate-500">신청자</h4>
            <Link
              to={`/users/${d.applicantDetailView.userId}`}
              className="flex items-center gap-3 rounded-lg border border-slate-100 p-3 hover:bg-slate-50"
            >
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-slate-200">
                {d.applicantDetailView.profileImageUrl ? (
                  <img
                    src={d.applicantDetailView.profileImageUrl}
                    alt={d.applicantDetailView.nickName}
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">
                  {d.applicantDetailView.nickName}
                </p>
                <p className="text-xs text-slate-500">
                  {[
                    d.applicantDetailView.club?.name,
                    d.applicantDetailView.gender === 'M'
                      ? '남성'
                      : d.applicantDetailView.gender === 'F'
                        ? '여성'
                        : null,
                    d.applicantDetailView.birthDate
                      ? `${dayjs().diff(d.applicantDetailView.birthDate, 'year')}세`
                      : null,
                    formatWatchStyle(d.applicantDetailView.watchStyle),
                  ]
                    .filter(Boolean)
                    .join(' · ') || '소개 없음'}
                </p>
              </div>
            </Link>
          </section>

          <section>
            <h4 className="mb-1.5 text-xs font-semibold text-slate-500">메시지</h4>
            <p className="whitespace-pre-wrap rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
              {d.description?.trim() || '메시지 없음'}
            </p>
          </section>

          <section>
            <h4 className="mb-1.5 text-xs font-semibold text-slate-500">모집글</h4>
            <Link
              to={`/board/${d.boardView.boardId}`}
              className="block rounded-lg border border-slate-100 p-3 hover:bg-slate-50"
            >
              <div className="mb-1 flex items-center gap-2">
                <span className="chip bg-brand/10 text-brand">
                  {d.boardView.clubView?.name ?? '구단 미정'}
                </span>
                <span className="chip">
                  {d.boardView.currentPerson}/{d.boardView.maxPerson}명
                </span>
              </div>
              <p className="line-clamp-1 text-sm font-semibold text-slate-900">
                {d.boardView.title}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {d.boardView.gameView
                  ? dayjs(d.boardView.gameView.gameStartDate).format('YYYY.MM.DD HH:mm')
                  : '일정 미정'}{' '}
                · {d.boardView.gameView?.location ?? '장소 미정'}
              </p>
            </Link>
          </section>
        </div>
      )}
    </Modal>
  );
}

function EmptyState({ message, error }: { message: string; error?: boolean }) {
  return (
    <div className={`card text-center text-sm ${error ? 'text-red-500' : 'text-slate-500'}`}>
      {message}
    </div>
  );
}

function SkeletonList() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="card animate-pulse">
          <div className="mb-3 h-4 w-1/3 rounded bg-slate-200" />
          <div className="mb-2 h-5 w-2/3 rounded bg-slate-200" />
          <div className="h-4 w-full rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

function useInfiniteSentinel(q: {
  hasNextPage: boolean | undefined;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = ref.current;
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
  return ref;
}
