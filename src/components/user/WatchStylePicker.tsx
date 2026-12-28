export const WATCH_STYLES = [
  { label: '감독 스타일', icon: '🎬', desc: '여기선 이렇게 하고\n저기선 저렇게 했어야지' },
  { label: '어미새 스타일', icon: '🐣', desc: '못해도 너는 내 새끼\n무조건적 애정과 박수' },
  { label: '응원단장 스타일', icon: '📣', desc: '내가 바로 응원단장이고\n내가 치어리더다' },
  { label: '먹보 스타일', icon: '🍗', desc: '그래서 여기 구장 맛집이\n어디라구요?' },
  { label: '돌하르방 스타일', icon: '🗿', desc: '...' },
  { label: '보살 스타일', icon: '🧘', desc: '그래 그럴 수 있지\n그래도 잘했다' },
] as const;

export type WatchStyleLabel = (typeof WATCH_STYLES)[number]['label'];

export function getWatchStyleIcon(value: string | null | undefined): string | null {
  if (!value) return null;
  return WATCH_STYLES.find((s) => s.label === value)?.icon ?? null;
}

/** "🎬 감독 스타일" 처럼 아이콘 + 라벨을 합쳐서 반환. 매칭 안되면 원본 그대로. */
export function formatWatchStyle(value: string | null | undefined): string {
  if (!value || !value.trim()) return '';
  const icon = getWatchStyleIcon(value);
  return icon ? `${icon} ${value}` : value;
}

type Props = {
  value: string | null | undefined;
  onChange: (value: string) => void;
};

export function WatchStylePicker({ value, onChange }: Props) {
  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup">
      {WATCH_STYLES.map((s) => {
        const active = value === s.label;
        return (
          <button
            key={s.label}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(s.label)}
            className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
              active
                ? 'border-brand bg-brand/10 dark:bg-brand/20'
                : 'border-slate-200 bg-white hover:border-brand/40 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span className="text-lg leading-none">{s.icon}</span>
              <span
                className={`text-sm font-bold ${
                  active ? 'text-brand' : 'text-slate-800 dark:text-slate-100'
                }`}
              >
                {s.label}
              </span>
            </div>
            <p className="whitespace-pre-line text-[11px] leading-snug text-slate-500 dark:text-slate-400">
              {s.desc}
            </p>
          </button>
        );
      })}
    </div>
  );
}
