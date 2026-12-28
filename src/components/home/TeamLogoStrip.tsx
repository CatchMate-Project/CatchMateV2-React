import { KBO_TEAMS } from '@/lib/kbo';
import { TeamLogo } from '@/components/team/TeamLogo';

type Props = {
  selected: number[];
  onToggle: (clubId: number) => void;
};

export function TeamLogoStrip({ selected, onToggle }: Props) {
  return (
    <div className="-mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto scrollbar-hide px-1 pb-1">
      {KBO_TEAMS.map((t) => {
        const active = selected.includes(t.clubId);
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onToggle(t.clubId)}
            aria-pressed={active}
            className={`group flex w-16 shrink-0 snap-start flex-col items-center gap-1 rounded-xl p-1.5 transition ${
              active
                ? 'bg-brand/10 dark:bg-brand/20'
                : 'hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            style={
              active
                ? { boxShadow: `0 0 0 2px ${t.primary} inset` }
                : undefined
            }
            title={t.fullName}
          >
            <TeamLogo team={t} size="md" shape="circle" />
            <span
              className={`truncate text-[10px] font-bold ${
                active
                  ? 'text-slate-900 dark:text-slate-100'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
              style={active ? { color: t.primary } : undefined}
            >
              {t.shortName}
            </span>
          </button>
        );
      })}
    </div>
  );
}
