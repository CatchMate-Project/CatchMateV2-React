import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useMe, useUserProfile } from '@/features/user/hooks';
import { useUserBoards } from '@/features/board/hooks';
import { blockUser } from '@/features/user/api';
import { BoardCard } from '@/components/BoardCard';
import { ReportModal } from '@/components/ReportModal';
import { toast } from '@/stores/toastStore';
import { getErrorCode, getErrorMessage } from '@/lib/axios';
import { resolveTeam } from '@/lib/kbo';
import { TeamLogo } from '@/components/team/TeamLogo';
import { formatWatchStyle } from '@/components/user/WatchStylePicker';

export default function UserProfilePage() {
  const { userId: userIdParam } = useParams<{ userId: string }>();
  const userId = Number(userIdParam);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const me = useMe();
  const q = useUserProfile(userId);
  const [reportOpen, setReportOpen] = useState(false);

  const blockMut = useMutation({
    mutationFn: () => blockUser(userId),
    onSuccess: () => {
      toast.success('차단했습니다.');
      qc.invalidateQueries({ queryKey: ['boards'] });
      qc.invalidateQueries({ queryKey: ['blocks'] });
      navigate('/', { replace: true });
    },
    onError: (e) => {
      const code = getErrorCode(e);
      if (code === 'ALREADY_BLOCKED') toast.info('이미 차단한 사용자입니다.');
      else if (code === 'SELF_BLOCK_FAILED') toast.error('자기 자신은 차단할 수 없습니다.');
      else toast.error(getErrorMessage(e));
    },
  });

  // 본인 프로필이면 마이페이지로
  if (me.data?.userId != null && me.data.userId === userId) {
    return <Navigate to="/mypage" replace />;
  }

  if (q.isLoading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6">
        <div className="card animate-pulse">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-slate-200 dark:bg-slate-700" />
            <div className="flex-1 space-y-2">
              <div className="h-5 w-1/3 rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-4 w-1/2 rounded bg-slate-100 dark:bg-slate-800" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (q.isError || !q.data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6">
        <div className="card text-center text-sm text-red-500">
          유저 정보를 불러오지 못했습니다.
        </div>
      </div>
    );
  }

  const u = q.data;
  const team = resolveTeam(u.club);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-3 text-xs font-semibold text-slate-500 hover:text-brand dark:text-slate-400 dark:hover:text-brand-light"
      >
        ← 뒤로
      </button>

      {/* 프로필 카드 */}
      <div className="card mb-4">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-slate-200 ring-2 ring-brand/20 dark:bg-slate-700">
            {u.profileImageUrl ? (
              <img
                src={u.profileImageUrl}
                alt={u.nickName}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="grid h-full w-full place-items-center text-2xl">⚾</div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-bold text-slate-900 dark:text-slate-50">
              {u.nickName}
            </h1>
            {u.club?.name && (
              <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-bold text-brand dark:bg-brand/20 dark:text-brand-light">
                <TeamLogo team={team} size="sm" shape="circle" />
                {u.club.name} 팬
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm dark:border-slate-800 sm:grid-cols-4">
          <Info label="성별" value={u.gender === 'M' ? '남성' : '여성'} />
          <Info
            label="생년월일"
            value={u.birthDate ? dayjs(u.birthDate).format('YYYY.MM.DD') : '-'}
          />
          <Info
            label="관전 스타일"
            value={formatWatchStyle(u.watchStyle) || '입력 안 함'}
          />
          <Info label="응원 구단" value={u.club?.name ?? '-'} />
        </div>
      </div>

      {/* 액션 */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setReportOpen(true)}
          className="btn-secondary text-sm"
        >
          🚨 신고
        </button>
        <button
          type="button"
          onClick={() => {
            if (
              confirm(
                '이 사용자를 차단할까요? 차단하면 해당 사용자의 게시글이 보이지 않습니다.',
              )
            ) {
              blockMut.mutate();
            }
          }}
          disabled={blockMut.isPending}
          className="btn-secondary text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
        >
          🚫 차단
        </button>
      </div>

      {/* 작성글 섹션 */}
      <UserBoardsSection userId={u.userId} nickName={u.nickName} />

      <ReportModal
        open={reportOpen}
        targetUserId={u.userId}
        onClose={() => setReportOpen(false)}
      />
    </div>
  );
}

function UserBoardsSection({
  userId,
  nickName,
}: {
  userId: number;
  nickName: string;
}) {
  const q = useUserBoards(userId);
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
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && q.hasNextPage && !q.isFetchingNextPage) {
        q.fetchNextPage();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [q]);

  return (
    <section className="mt-6">
      <div className="mb-3 flex items-end justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand">
            Posts
          </p>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
            {nickName}님의 모집글
          </h2>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          총 {total}개
        </span>
      </div>

      {q.isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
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
        <div className="card flex flex-col items-center justify-center gap-2 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
          <span className="text-3xl">📭</span>
          <p>아직 작성한 모집글이 없어요.</p>
        </div>
      )}

      <div className="space-y-3">
        {items.map((b) => (
          <BoardCard key={b.boardId} board={b} />
        ))}
      </div>

      <div ref={sentinelRef} className="h-10" />
      {q.isFetchingNextPage && (
        <p className="py-3 text-center text-xs text-slate-400">불러오는 중...</p>
      )}
    </section>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
        {label}
      </div>
      <div className="mt-0.5 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
        {value}
      </div>
    </div>
  );
}
