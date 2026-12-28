import { Link, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import type { Board } from '@/types/api';
import { useToggleBookmark } from '@/features/board/hooks';
import { resolveTeam, type KboTeam } from '@/lib/kbo';
import { TeamThemeScope } from '@/components/team/TeamThemeScope';
import { TeamLogo } from '@/components/team/TeamLogo';

type Props = {
  board: Board;
};

export function BoardCard({ board }: Props) {
  const toggle = useToggleBookmark();
  const navigate = useNavigate();

  const handleBookmark = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggle.mutate({ boardId: board.boardId, bookmarked: board.bookMarked });
  };

  const handleWriterClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (board.userResponse?.userId) {
      navigate(`/users/${board.userResponse.userId}`);
    }
  };

  const game = board.gameResponse;
  const writer = board.userResponse;
  const cheer = resolveTeam(board.cheerClub);
  const home = resolveTeam(game?.homeClub);
  const away = resolveTeam(game?.awayClub);

  const cheerSide: 'home' | 'away' | 'none' =
    cheer.clubId === home.clubId
      ? 'home'
      : cheer.clubId === away.clubId
        ? 'away'
        : 'none';

  const full = board.currentPerson >= board.maxPerson;
  const remaining = Math.max(0, board.maxPerson - board.currentPerson);

  return (
    <TeamThemeScope team={cheer.clubId} className="block">
      <Link
        to={`/board/${board.boardId}`}
        className="group block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:shadow-card-dark dark:hover:border-slate-700"
      >
        {/* 응원팀 컬러 얇은 상단 스트라이프 */}
        <div className="h-1 w-full" style={{ background: cheer.primary }} />

        <div className="space-y-3 p-5">
          {/* 상단: 상태 + 일정 + 찜 */}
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
                {board.currentPerson}/{board.maxPerson}명
              </span>
            </div>
            <button
              onClick={handleBookmark}
              aria-label="찜"
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition ${
                board.bookMarked
                  ? 'bg-amber-100 text-amber-500 hover:bg-amber-200 dark:bg-amber-900/30'
                  : 'bg-slate-100 text-slate-400 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-500 dark:hover:bg-slate-700'
              }`}
            >
              <span className="text-lg">{board.bookMarked ? '★' : '☆'}</span>
            </button>
          </div>

          {/* 제목 + 본문 */}
          <div>
            <h3 className="line-clamp-2 text-lg font-bold leading-snug text-slate-900 dark:text-slate-50 sm:text-xl">
              {board.title}
            </h3>
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {board.content}
            </p>
          </div>

          {/* 매치업 패널 (라이트 톤) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <TeamSide team={home} side="홈" isCheer={cheerSide === 'home'} align="left" />
              <span className="text-sm font-extrabold text-slate-400 dark:text-slate-500">
                VS
              </span>
              <TeamSide team={away} side="원정" isCheer={cheerSide === 'away'} align="right" />
            </div>
            {cheerSide === 'none' && cheer.clubId > 0 && (
              <div className="mt-2 flex items-center justify-center gap-1.5 border-t border-slate-200 pt-2 dark:border-slate-700">
                <TeamLogo team={cheer} size="sm" shape="circle" />
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  응원: {cheer.fullName}
                </span>
              </div>
            )}
          </div>

          {/* 일정/장소/작성자 */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1 font-semibold">
                <span aria-hidden>📅</span>
                {dayjs(game?.gameStartDate).format('M/D (ddd) HH:mm')}
              </span>
              <span className="text-slate-300 dark:text-slate-600">·</span>
              <span className="inline-flex items-center gap-1">
                <span aria-hidden>📍</span>
                {game?.location ?? '-'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleWriterClick}
              className="flex items-center gap-1.5 rounded-full px-1 py-0.5 text-slate-500 transition hover:bg-slate-100 hover:text-brand dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-brand-light"
            >
              <span className="h-5 w-5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                {writer?.profileImageUrl && (
                  <img
                    src={writer.profileImageUrl}
                    alt={writer.nickName}
                    className="h-full w-full object-cover"
                  />
                )}
              </span>
              <span className="font-semibold">@{writer?.nickName}</span>
            </button>
          </div>
        </div>
      </Link>
    </TeamThemeScope>
  );
}

function TeamSide({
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
      className={`flex min-w-0 items-center gap-2.5 ${
        align === 'right' ? 'flex-row-reverse text-right' : ''
      }`}
    >
      <TeamLogo team={team} size="lg" shape="rounded" />
      <div className="min-w-0">
        <div
          className={`flex items-center gap-1 ${
            align === 'right' ? 'justify-end' : ''
          }`}
        >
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
