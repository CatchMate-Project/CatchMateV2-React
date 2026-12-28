import { useState } from 'react';
import dayjs from 'dayjs';
import { useGames } from '@/features/game/hooks';
import { TeamLogo } from '@/components/team/TeamLogo';
import { FilterDatePicker } from '@/components/feed/FilterDatePicker';
import { resolveTeam } from '@/lib/kbo';
import type { Club, Game } from '@/types/api';

type Props = {
  clubs: Club[];
  value: number | null | undefined;
  onChange: (game: Game | null) => void;
  selectedGame: Game | null;
};

const DOW_KOREAN = ['일', '월', '화', '수', '목', '금', '토'];
const getDow = (dateStr: string) => DOW_KOREAN[dayjs(dateStr).day()];

export function GameSelector({ clubs, value, onChange, selectedGame }: Props) {
  const [filterDate, setFilterDate] = useState<string>(() => dayjs().format('YYYY-MM-DD'));
  const [filterClubId, setFilterClubId] = useState<number | undefined>(undefined);
  const [isChanging, setIsChanging] = useState(false);

  const { data: games, isLoading } = useGames({
    gameDate: filterDate || undefined,
    clubId: filterClubId,
  });

  const handleSelectGame = (game: Game) => {
    onChange(game);
    setIsChanging(false);
  };

  const showSelectionPanel = !selectedGame || isChanging;

  if (!showSelectionPanel && selectedGame) {
    return (
      <div className="relative rounded-xl border border-brand bg-brand/5 dark:bg-brand/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="text-xs font-bold text-brand flex items-center gap-2">
            <span>🏟️ KBO 경기 정보</span>
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            <span>
              {dayjs(selectedGame.gameStartDate).format('YYYY년 M월 D일')} ({getDow(selectedGame.gameStartDate)}) {dayjs(selectedGame.gameStartDate).format('HH:mm')}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-1">
            <div className="flex items-center gap-2">
              <TeamLogo team={resolveTeam(selectedGame.homeClub)} size="md" shape="circle" />
              <span className="font-bold text-slate-900 dark:text-slate-100">{selectedGame.homeClub.name}</span>
            </div>
            <span className="text-xs font-black text-slate-400">VS</span>
            <div className="flex items-center gap-2">
              <TeamLogo team={resolveTeam(selectedGame.awayClub)} size="md" shape="circle" />
              <span className="font-bold text-slate-900 dark:text-slate-100">{selectedGame.awayClub.name}</span>
            </div>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
            📍 {selectedGame.location}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsChanging(true)}
          className="btn-secondary h-9 px-4 text-xs font-bold shrink-0 self-end sm:self-center"
        >
          다른 경기 선택
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-900/30">
      {/* 필터 영역 */}
      <div className="flex flex-col gap-4">
        {selectedGame && isChanging && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setIsChanging(false)}
              className="text-xs text-slate-500 hover:text-slate-700 underline font-medium"
            >
              취소
            </button>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">날짜 선택</span>
          <div className="flex justify-center">
            <FilterDatePicker value={filterDate} onChange={(d) => setFilterDate(d)} inline />
          </div>
        </div>

        <div>
          <span className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">구단 필터</span>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
            <button
              type="button"
              onClick={() => setFilterClubId(undefined)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                filterClubId === undefined
                  ? 'border-brand bg-brand/10 text-brand'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              전체
            </button>
            {clubs.map((c) => {
              const team = resolveTeam(c);
              const active = filterClubId === c.clubId;
              return (
                <button
                  key={c.clubId}
                  type="button"
                  onClick={() => setFilterClubId(active ? undefined : c.clubId)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-brand bg-brand/10 text-brand'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <TeamLogo team={team} size="sm" shape="circle" />
                  <span>{team.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 경기 리스트 */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
        <span className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
          경기 선택 {games ? `(${games.length})` : ''}
        </span>
        <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
          {isLoading ? (
            <div className="animate-pulse space-y-2">
              {[1, 2].map((n) => (
                <div key={n} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          ) : games && games.length > 0 ? (
            games.map((game) => {
              const homeTeam = resolveTeam(game.homeClub);
              const awayTeam = resolveTeam(game.awayClub);
              const time = dayjs(game.gameStartDate).format('HH:mm');
              const isSelected = value === game.gameId;

              return (
                <button
                  key={game.gameId}
                  type="button"
                  onClick={() => handleSelectGame(game)}
                  className={`w-full flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                    isSelected
                      ? 'border-brand bg-brand/5 dark:bg-brand/10'
                      : 'border-slate-200 bg-white hover:border-brand/40 hover:bg-slate-50/50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                      {time}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1.5">
                        <TeamLogo team={homeTeam} size="sm" shape="circle" />
                        <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{homeTeam.shortName}</span>
                      </span>
                      <span className="text-xs text-slate-400 font-semibold">vs</span>
                      <span className="flex items-center gap-1.5">
                        <TeamLogo team={awayTeam} size="sm" shape="circle" />
                        <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{awayTeam.shortName}</span>
                      </span>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 font-medium">
                    {game.location}
                  </span>
                </button>
              );
            })
          ) : (
            <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500">
              해당 구단/날짜에 등록된 경기가 없습니다.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
