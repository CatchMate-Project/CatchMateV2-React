import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useBoardDetail, useToggleBookmark } from '@/features/board/hooks';
import type { BoardDetail, BoardEnrollApplicantItem, PagedResponse } from '@/types/api';
import { createEnroll, joinFirstCome } from '@/features/enroll/api';
import { useCancelEnroll, useCancelFirstCome } from '@/features/enroll/hooks';
import { deleteBoard, liftUp } from '@/features/board/api';
import { Modal } from '@/components/Modal';
import { ReportModal } from '@/components/ReportModal';
import { blockUser } from '@/features/user/api';
import { useMe } from '@/features/user/hooks';
import { toast } from '@/stores/toastStore';
import { getErrorCode, getErrorMessage } from '@/lib/axios';
import { resolveTeam, type KboTeam } from '@/lib/kbo';
import { TeamThemeScope } from '@/components/team/TeamThemeScope';
import { TeamLogo } from '@/components/team/TeamLogo';
import type { BoardButtonStatus } from '@/types/api';

export default function BoardDetailPage() {
  const { boardId: boardIdParam } = useParams<{ boardId: string }>();
  const boardId = Number(boardIdParam);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const detailQuery = useBoardDetail(boardId);
  const toggleBookmark = useToggleBookmark();
  const me = useMe();
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [liftConfirmOpen, setLiftConfirmOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [blockConfirmOpen, setBlockConfirmOpen] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [firstComeCancelOpen, setFirstComeCancelOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const firstComeOpenAt = detailQuery.data?.firstComeOpenAt ?? null;
  const firstComeOpened = useHasPassed(firstComeOpenAt);

  const blockMut = useMutation({
    mutationFn: (uid: number) => blockUser(uid),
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

  const enrollMut = useMutation({
    mutationFn: () => createEnroll(boardId, description.trim()),
    onSuccess: () => {
      toast.success('신청을 보냈습니다.');
      setEnrollOpen(false);
      setDescription('');
      qc.invalidateQueries({ queryKey: ['board', boardId] });
      qc.invalidateQueries({ queryKey: ['boards'] });
    },
    onError: (e) => {
      const code = getErrorCode(e);
      if (code === 'FULL_PERSON') {
        toast.error('해당 게시글은 마감되었습니다.');
        qc.invalidateQueries({ queryKey: ['board', boardId] });
      } else if (code === 'ENROLL_ALREADY_EXIST' || code === 'ALREADY_ENROLL_PENDING') {
        toast.info('이미 신청한 게시글입니다.');
      } else if (code === 'ENROLL_BAD_REQUEST') {
        toast.error('자신의 게시글에는 신청할 수 없습니다.');
      } else {
        toast.error(getErrorMessage(e));
      }
    },
  });

  const joinMut = useMutation({
    mutationFn: () => joinFirstCome(boardId, description.trim()),
    onSuccess: () => {
      toast.success('참여가 확정되었습니다.');
      setDescription('');
      qc.invalidateQueries({ queryKey: ['chatRooms'] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
    // 마감·중복 참여로 거절돼도 인원과 버튼을 서버 상태로 맞춘다.
    onSettled: () => {
      setEnrollOpen(false);
      qc.invalidateQueries({ queryKey: ['board', boardId] });
      qc.invalidateQueries({ queryKey: ['boards'] });
      qc.invalidateQueries({ queryKey: ['enrolls'] });
    },
  });

  const cancelMut = useCancelEnroll();
  const firstComeCancelMut = useCancelFirstCome();

  const liftMut = useMutation({
    mutationFn: () => liftUp(boardId),
    onSuccess: (res) => {
      if (res.state) {
        toast.success('끌어올렸습니다.');
        qc.invalidateQueries({ queryKey: ['board', boardId] });
        qc.invalidateQueries({ queryKey: ['boards'] });
      } else {
        toast.info(`아직 ${res.remainTime} 남았어요.`);
      }
    },
    onError: (e) => {
      const code = getErrorCode(e);
      if (code === 'BOARD_NOT_ALLOWED_UPDATE_LIFT_UPDATE') {
        toast.info('마지막 끌어올림 후 3일이 지나야 가능합니다.');
      } else {
        toast.error(getErrorMessage(e));
      }
    },
  });

  const deleteMut = useMutation({
    mutationFn: () => deleteBoard(boardId),
    onSuccess: () => {
      toast.success('게시글이 삭제되었습니다.');
      qc.invalidateQueries({ queryKey: ['boards'] });
      qc.invalidateQueries({ queryKey: ['chatRooms'] });
      navigate('/', { replace: true });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  if (detailQuery.isLoading) {
    return (
      <div className="mx-auto max-w-3xl animate-pulse px-4 py-6">
        <div className="card">
          <div className="mb-3 h-5 w-1/3 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="mb-2 h-7 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-24 w-full rounded bg-slate-100 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    const code = getErrorCode(detailQuery.error);
    const isDeleted = code === 'BOARD_NOT_FOUND';
    return (
      <div className="mx-auto max-w-3xl px-4 py-6">
        <div className="card flex flex-col items-center justify-center gap-3 py-12 text-center">
          {isDeleted ? (
            <>
              <span className="text-5xl" aria-hidden>
                🗑️
              </span>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
                삭제된 게시글이에요
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                이 게시글은 작성자가 삭제했거나 더 이상 존재하지 않습니다.
              </p>
              <Link to="/" className="btn-primary mt-2 text-sm">
                다른 모집글 보러가기 →
              </Link>
            </>
          ) : (
            <>
              <span className="text-4xl" aria-hidden>
                ⚠️
              </span>
              <h2 className="text-base font-bold text-red-500">
                게시글을 불러오지 못했습니다
              </h2>
              <button
                type="button"
                onClick={() => detailQuery.refetch()}
                className="btn-secondary mt-1 text-xs"
              >
                다시 시도
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  const detail = detailQuery.data;
  const isMine = me.data?.userId != null && detail.user?.userId === me.data.userId;
  const game = detail.game;
  const cheer = resolveTeam(detail.cheerClub);
  const home = resolveTeam(game?.homeClub);
  const away = resolveTeam(game?.awayClub);
  const cheerSide: 'home' | 'away' | 'none' =
    cheer.clubId === home.clubId
      ? 'home'
      : cheer.clubId === away.clubId
        ? 'away'
        : 'none';
  const full = detail.currentPerson >= detail.maxPerson;
  const remaining = Math.max(0, detail.maxPerson - detail.currentPerson);
  const isFirstCome = firstComeOpenAt != null;
  const applyMut = isFirstCome ? joinMut : enrollMut;

  return (
    <TeamThemeScope team={cheer.clubId} className="block">
      <div className="mx-auto max-w-3xl px-4 pb-28 pt-6">
        {/* 메인 카드 */}
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900 dark:shadow-card-dark">
          <div className="h-1 w-full" style={{ background: cheer.primary }} />

          <div className="space-y-4 p-5">
            {/* 상태 + 우상단 액션 */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    full
                      ? 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      : 'bg-sky-50 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      full ? 'bg-slate-400' : 'bg-sky-500'
                    }`}
                  />
                  {full ? '마감' : `모집중 · ${remaining}자리`}
                </span>
                <span className="text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400">
                  {detail.currentPerson}/{detail.maxPerson}명
                </span>
                {isFirstCome && (
                  <span className="chip">
                    ⚡ 선착순
                    {!firstComeOpened && ` · ${dayjs(firstComeOpenAt).format('M/D HH:mm')} 오픈`}
                  </span>
                )}
                {detail.preferredGender && detail.preferredGender !== 'ANY' && (
                  <span className="chip">
                    선호 {detail.preferredGender === 'M' ? '남성' : '여성'}
                  </span>
                )}
                {detail.preferredAgeRange?.length > 0 && (
                  <span className="chip">{detail.preferredAgeRange.join(', ')}</span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => toggleBookmark.mutate({ boardId: detail.boardId, bookmarked: detail.bookMarked })}
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition ${
                    detail.bookMarked
                      ? 'bg-amber-100 text-amber-500 hover:bg-amber-200 dark:bg-amber-900/30'
                      : 'bg-slate-100 text-slate-400 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-500 dark:hover:bg-slate-700'
                  }`}
                  aria-label="찜"
                >
                  <span className="text-lg">{detail.bookMarked ? '★' : '☆'}</span>
                </button>
                {!isMine && me.data && detail.user.userId !== me.data.userId && (
                  <AuthorMenu
                    onReport={() => setReportOpen(true)}
                    onBlock={() => setBlockConfirmOpen(true)}
                  />
                )}
              </div>
            </div>

            {/* 제목 + 본문 */}
            <div>
              <h1 className="text-2xl font-extrabold leading-snug text-slate-900 dark:text-slate-50">
                {detail.title}
              </h1>
              <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-slate-700 dark:text-slate-200">
                {detail.content}
              </p>
            </div>

            {/* 작성자 (클릭 시 프로필) */}
            <button
              type="button"
              onClick={() => {
                if (isMine) navigate('/mypage');
                else navigate(`/users/${detail.user.userId}`);
              }}
              className="flex w-full items-center gap-3 rounded-xl border-t border-slate-100 pt-3 text-left transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
            >
              <div className="h-9 w-9 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                {detail.user.profileImageUrl && (
                  <img
                    src={detail.user.profileImageUrl}
                    alt={detail.user.nickName}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
                  @{detail.user.nickName}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  최근 활동 {dayjs(detail.liftUpDate).format('YYYY.MM.DD HH:mm')}
                </div>
              </div>
              <span className="text-slate-300 dark:text-slate-600">›</span>
            </button>
          </div>
        </article>

        {/* 경기 정보 카드 */}
        <section className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card dark:border-slate-800 dark:bg-slate-900 dark:shadow-card-dark">
          <header className="flex items-center justify-between border-b border-slate-100 px-5 py-3 dark:border-slate-800">
            <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
              경기 정보
            </h2>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {dayjs(game.gameStartDate).format('YYYY년 M월 D일 (ddd)')}
            </span>
          </header>
          <div className="p-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                <BigTeam team={home} side="홈" isCheer={cheerSide === 'home'} align="left" />
                <div className="flex flex-col items-center">
                  <span className="text-base font-extrabold text-slate-400 dark:text-slate-500">
                    VS
                  </span>
                  <span className="mt-1 text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200">
                    {dayjs(game.gameStartDate).format('HH:mm')}
                  </span>
                </div>
                <BigTeam team={away} side="원정" isCheer={cheerSide === 'away'} align="right" />
              </div>
              <div className="mt-3 flex items-center justify-center gap-1 border-t border-slate-200 pt-2 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300">
                <span aria-hidden>📍</span>
                <span className="font-semibold">{game.location}</span>
              </div>
            </div>
            {cheerSide === 'none' && cheer.clubId > 0 && (
              <div className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                <TeamLogo team={cheer} size="sm" shape="circle" />
                <span className="font-bold">응원팀: {cheer.fullName}</span>
              </div>
            )}
          </div>
        </section>

        {/* 작성자 도구 */}
        {isMine && (
          <div className="mt-3 space-y-2">
            <button
              className="btn-primary h-12 w-full text-base"
              onClick={() => navigate(`/board/${boardId}/enrolls`)}
            >
              받은 신청 보기
            </button>
            <div className="flex gap-2">
              <button
                className="btn-secondary flex-1"
                onClick={() => navigate(`/board/${boardId}/edit`)}
              >
                수정
              </button>
              <button
                className="btn-secondary flex-1"
                onClick={() => setLiftConfirmOpen(true)}
                disabled={liftMut.isPending}
              >
                끌어올리기
              </button>
              <button
                className="btn-danger flex-1"
                onClick={() => setDeleteConfirmOpen(true)}
                disabled={deleteMut.isPending}
              >
                삭제
              </button>
            </div>
          </div>
        )}

        <BottomCta
          status={detail.buttonStatus}
          isMine={isMine}
          full={full}
          firstComeOpenAt={firstComeOpenAt}
          firstComeOpened={firstComeOpened}
          onApply={() => setEnrollOpen(true)}
          onCancel={() => setCancelConfirmOpen(true)}
          onCancelFirstCome={() => setFirstComeCancelOpen(true)}
          onViewChat={() => {
            if (detail.chatRoomId) navigate(`/chat/${detail.chatRoomId}`);
          }}
        />

        <Modal
          open={blockConfirmOpen}
          onClose={() => setBlockConfirmOpen(false)}
          title="사용자 차단"
          footer={
            <>
              <button className="btn-secondary" onClick={() => setBlockConfirmOpen(false)}>
                취소
              </button>
              <button
                className="btn-danger"
                onClick={() => {
                  setBlockConfirmOpen(false);
                  blockMut.mutate(detail.user.userId);
                }}
                disabled={blockMut.isPending}
              >
                차단하기
              </button>
            </>
          }
        >
          <div className="space-y-3 py-2">
            <p className="text-base font-bold text-slate-900 dark:text-white">
              이 사용자를 차단하시겠습니까?
            </p>
            <ul className="list-inside list-disc space-y-1 text-sm text-slate-500 dark:text-slate-400">
              <li>차단한 사용자의 게시글이 목록에서 보이지 않게 됩니다.</li>
              <li>상대방은 회원님의 게시글에 더 이상 신청할 수 없습니다.</li>
              <li>차단 해제는 마이페이지에서 가능합니다.</li>
            </ul>
          </div>
        </Modal>

        <Modal
          open={cancelConfirmOpen}
          onClose={() => setCancelConfirmOpen(false)}
          title="신청 취소"
          footer={
            <>
              <button className="btn-secondary" onClick={() => setCancelConfirmOpen(false)}>
                닫기
              </button>
              <button
                className="btn-danger"
                onClick={() => {
                  if (!detail.myEnrollId) return;
                  const enrollId = detail.myEnrollId;
                  setCancelConfirmOpen(false);

                  // Optimistic Update
                  const prevDetail = qc.getQueryData<BoardDetail>(['board', boardId]);
                  qc.setQueryData<BoardDetail | undefined>(['board', boardId], (old) =>
                    old ? { ...old, buttonStatus: 'APPLY', myEnrollId: null } : old,
                  );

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

                  cancelMut.mutate(enrollId, {
                    onError: () => {
                      if (prevDetail) qc.setQueryData(['board', boardId], prevDetail);
                    },
                  });
                }}
                disabled={cancelMut.isPending}
              >
                신청 취소하기
              </button>
            </>
          }
        >
          <p className="py-4 text-base font-bold text-slate-900 dark:text-white">
            보낸 신청을 취소하시겠습니까?
          </p>
        </Modal>

        <Modal
          open={firstComeCancelOpen}
          onClose={() => setFirstComeCancelOpen(false)}
          title="참여 취소"
          footer={
            <>
              <button className="btn-secondary" onClick={() => setFirstComeCancelOpen(false)}>
                닫기
              </button>
              <button
                className="btn-danger"
                onClick={() => {
                  if (!detail.myEnrollId) return;
                  setFirstComeCancelOpen(false);
                  firstComeCancelMut.mutate(detail.myEnrollId);
                }}
                disabled={firstComeCancelMut.isPending}
              >
                참여 취소하기
              </button>
            </>
          }
        >
          <div className="space-y-3 py-2">
            <p className="text-base font-bold text-slate-900 dark:text-white">
              참여를 취소하시겠습니까?
            </p>
            <ul className="list-inside list-disc space-y-1 text-sm text-slate-500 dark:text-slate-400">
              <li>취소하면 이 모집에 다시 참여할 수 없습니다.</li>
              <li>채팅방에서도 나가게 됩니다.</li>
            </ul>
          </div>
        </Modal>

        <Modal
          open={deleteConfirmOpen}
          onClose={() => setDeleteConfirmOpen(false)}
          title="게시글 삭제"
          footer={
            <>
              <button className="btn-secondary" onClick={() => setDeleteConfirmOpen(false)}>
                취소
              </button>
              <button
                className="btn-danger"
                onClick={() => {
                  setDeleteConfirmOpen(false);
                  deleteMut.mutate();
                }}
                disabled={deleteMut.isPending}
              >
                삭제하기
              </button>
            </>
          }
        >
          <div className="space-y-3 py-2">
            <div className="flex items-center gap-2 text-red-500">
              <span className="text-xl">⚠️</span>
              <p className="text-base font-bold">정말로 삭제하시겠습니까?</p>
            </div>
            <ul className="list-inside list-disc space-y-1 text-sm text-slate-500 dark:text-slate-400">
              <li>이 게시글로 생성된 채팅방이 함께 삭제됩니다.</li>
              <li>참여자들과 더 이상 대화할 수 없게 됩니다.</li>
              <li>삭제된 데이터는 복구할 수 없습니다.</li>
            </ul>
          </div>
        </Modal>

        <Modal
          open={liftConfirmOpen}
          onClose={() => setLiftConfirmOpen(false)}
          title="게시글 끌어올리기"
          footer={
            <>
              <button className="btn-secondary" onClick={() => setLiftConfirmOpen(false)}>
                취소
              </button>
              <button
                className="btn-primary"
                onClick={() => {
                  setLiftConfirmOpen(false);
                  liftMut.mutate();
                }}
                disabled={liftMut.isPending}
              >
                확인
              </button>
            </>
          }
        >
          <div className="space-y-3 py-2">
            <p className="text-base font-bold text-slate-900 dark:text-white">
              게시글을 목록 가장 위로 올릴까요?
            </p>
            <ul className="list-inside list-disc space-y-1 text-sm text-slate-500 dark:text-slate-400">
              <li>다른 사용자들에게 내 모집글이 더 잘 보이게 됩니다.</li>
              <li>마지막 끌어올림 후 3일이 지나야 다시 할 수 있습니다.</li>
            </ul>
          </div>
        </Modal>

        <Modal
          open={enrollOpen}
          onClose={() => setEnrollOpen(false)}
          title={isFirstCome ? '선착순 참여' : '직관 신청'}
          footer={
            <>
              <button className="btn-secondary" onClick={() => setEnrollOpen(false)}>
                취소
              </button>
              <button
                className="btn-primary"
                onClick={() => applyMut.mutate()}
                disabled={applyMut.isPending}
              >
                {applyMut.isPending ? '전송 중...' : isFirstCome ? '참여하기' : '신청 보내기'}
              </button>
            </>
          }
        >
          <p className="mb-2 text-sm text-slate-600 dark:text-slate-300">
            {isFirstCome
              ? '승인 없이 바로 참여가 확정돼요. 취소하면 다시 참여할 수 없어요.'
              : '글쓴이에게 보낼 인사말을 남겨보세요.'}
          </p>
          <textarea
            className="input min-h-[120px]"
            placeholder="예: 응원 진심으로 좋아해요! 같이 가요 😊"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Modal>

        <ReportModal
          open={reportOpen}
          targetUserId={detail.user.userId}
          onClose={() => setReportOpen(false)}
        />
      </div>
    </TeamThemeScope>
  );
}

function BigTeam({
  team,
  side,
  isCheer,
  align,
}: {
  team: KboTeam;
  side: '홈' | '원정';
  isCheer: boolean;
  align: 'left' | 'right';
}) {
  return (
    <div
      className={`flex min-w-0 flex-col items-center gap-2 ${
        align === 'right' ? '' : ''
      }`}
    >
      <TeamLogo team={team} size="xl" shape="rounded" />
      <div className="text-center">
        <div className="flex items-center justify-center gap-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            {side}
          </span>
          {isCheer && (
            <span className="rounded bg-amber-400 px-1 py-px text-[9px] font-bold text-slate-900">
              응원
            </span>
          )}
        </div>
        <p className="truncate text-base font-extrabold leading-tight text-slate-900 dark:text-slate-50">
          {team.shortName}
        </p>
        <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
          {team.region}
        </p>
      </div>
    </div>
  );
}

function AuthorMenu({
  onReport,
  onBlock,
}: {
  onReport: () => void;
  onBlock: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="더보기"
        className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700"
      >
        ⋮
      </button>
      {open && (
        <div
          className="absolute right-0 top-10 z-10 w-32 overflow-hidden rounded-lg border border-slate-200 bg-white text-sm shadow-lg dark:border-slate-700 dark:bg-slate-900"
          onMouseLeave={() => setOpen(false)}
        >
          <button
            onClick={() => {
              setOpen(false);
              onReport();
            }}
            className="block w-full px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            신고
          </button>
          <button
            onClick={() => {
              setOpen(false);
              onBlock();
            }}
            className="block w-full px-3 py-2 text-left text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            차단
          </button>
        </div>
      )}
    </div>
  );
}

// setTimeout 은 약 24.8일을 넘는 지연을 즉시 실행하므로 그 안에서 끊어 다시 건다.
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

/** 시각이 지났는지 알려주고, 화면을 열어 둔 채 그 시각이 되면 다시 렌더링한다. */
function useHasPassed(at: string | null): boolean {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!at) return;
    const left = dayjs(at).valueOf() - Date.now();
    if (left <= 0) {
      setNow(Date.now());
      return;
    }
    const timer = setTimeout(() => setNow(Date.now()), Math.min(left, MAX_TIMEOUT_MS));
    return () => clearTimeout(timer);
  }, [at, now]);
  return at != null && dayjs(at).valueOf() <= now;
}

function BottomCta({
  status,
  isMine,
  full,
  firstComeOpenAt,
  firstComeOpened,
  onApply,
  onCancel,
  onCancelFirstCome,
  onViewChat,
}: {
  status: BoardButtonStatus;
  isMine: boolean;
  full: boolean;
  firstComeOpenAt: string | null;
  firstComeOpened: boolean;
  onApply: () => void;
  onCancel: () => void;
  onCancelFirstCome: () => void;
  onViewChat: () => void;
}) {
  if (isMine && status !== 'VIEW_CHAT') return null;

  let content: React.ReactNode = null;
  switch (status) {
    case 'APPLY':
      content = full ? (
        <button
          disabled
          className="btn h-12 w-full bg-slate-200 text-base text-slate-500 dark:bg-slate-800 dark:text-slate-500"
        >
          🔒 마감된 모집
        </button>
      ) : firstComeOpenAt && !firstComeOpened ? (
        <button
          disabled
          className="btn h-12 w-full bg-slate-200 text-base text-slate-500 dark:bg-slate-800 dark:text-slate-500"
        >
          ⏰ {dayjs(firstComeOpenAt).format('M월 D일 HH:mm')} 오픈
        </button>
      ) : (
        <button onClick={onApply} className="btn-primary h-12 w-full text-base">
          {firstComeOpenAt ? '⚡ 선착순 참여하기' : '직관 신청하기'}
        </button>
      );
      break;
    case 'CANCEL':
      content = (
        <button onClick={onCancel} className="btn-secondary h-12 w-full text-base">
          ✕ 신청 취소
        </button>
      );
      break;
    case 'VIEW_CHAT':
      content = (
        <div className="flex gap-2">
          {firstComeOpenAt && !isMine && (
            <button onClick={onCancelFirstCome} className="btn-secondary h-12 flex-1 text-base">
              ✕ 참여 취소
            </button>
          )}
          <button onClick={onViewChat} className="btn-primary h-12 flex-[2] text-base">
            💬 채팅방 입장
          </button>
        </div>
      );
      break;
    case 'REJECTED':
      content = (
        <button
          disabled
          className="btn h-12 w-full bg-slate-200 text-base text-slate-500 dark:bg-slate-800 dark:text-slate-500"
        >
          거절된 신청
        </button>
      );
      break;
    case 'CANCELLED':
      content = (
        <button
          disabled
          className="btn h-12 w-full bg-slate-200 text-base text-slate-500 dark:bg-slate-800 dark:text-slate-500"
        >
          참여를 취소한 모집이에요
        </button>
      );
      break;
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto max-w-3xl">{content}</div>
    </div>
  );
}
