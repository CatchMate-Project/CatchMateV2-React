import { TeamLogo } from '@/components/team/TeamLogo';
import { resolveTeam } from '@/lib/kbo';
import type { Club } from '@/types/api';

type Props = {
  options: Club[];
  /** 선택된 clubId. 0 또는 null = 미선택 */
  value: number | null | undefined;
  onChange: (clubId: number) => void;
  /** 제외할 clubId 리스트 (예: 원정팀에서 홈팀 제외) */
  exclude?: number[];
  /** 그리드 컬럼 수 (sm 이상). 기본 5 */
  columns?: 2 | 3 | 4 | 5;
  /** 비어있을 때 안내 메세지 */
  emptyHint?: string;
  disabled?: boolean;
};

const COLS: Record<NonNullable<Props['columns']>, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-3 sm:grid-cols-3',
  4: 'grid-cols-4 sm:grid-cols-4',
  5: 'grid-cols-4 sm:grid-cols-5',
};

export function TeamPicker({
  options,
  value,
  onChange,
  exclude = [],
  columns = 5,
  emptyHint,
  disabled = false,
}: Props) {
  const filtered = options.filter((c) => !exclude.includes(c.clubId));

  if (filtered.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-400 dark:border-slate-700 dark:text-slate-500">
        {emptyHint ?? '선택할 수 있는 구단이 없습니다'}
      </div>
    );
  }

  return (
    <div
      className={`grid gap-2 ${COLS[columns]} ${
        disabled ? 'pointer-events-none opacity-50' : ''
      }`}
      role="radiogroup"
    >
      {filtered.map((c) => {
        const team = resolveTeam(c);
        const active = c.clubId === value;
        return (
          <button
            key={c.clubId}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(c.clubId)}
            className={`group flex flex-col items-center gap-1.5 rounded-xl border p-2 transition ${
              active
                ? 'border-transparent bg-brand/10 dark:bg-brand/20'
                : 'border-slate-200 bg-white hover:border-brand/40 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'
            }`}
            style={
              active
                ? { boxShadow: `0 0 0 2px ${team.primary} inset` }
                : undefined
            }
            title={team.fullName}
          >
            <TeamLogo team={team} size="md" shape="circle" />
            <span
              className={`truncate text-[11px] font-bold ${
                active
                  ? 'text-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
              style={active ? { color: team.primary } : undefined}
            >
              {team.shortName}
            </span>
          </button>
        );
      })}
    </div>
  );
}
