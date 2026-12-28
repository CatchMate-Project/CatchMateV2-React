type Props = {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
};

export function MaxPersonPicker({ value, onChange, min = 2, max = 10 }: Props) {
  const options = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const safeValue = Number.isFinite(value) && value >= min && value <= max ? value : min;

  const dec = () => onChange(Math.max(min, safeValue - 1));
  const inc = () => onChange(Math.min(max, safeValue + 1));

  return (
    <div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="인원 감소"
          disabled={safeValue <= min}
          onClick={dec}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-300 bg-white text-lg font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          −
        </button>

        <div
          role="radiogroup"
          aria-label="최대 인원"
          className="flex flex-1 flex-wrap gap-1.5"
        >
          {options.map((n) => {
            const active = n === safeValue;
            return (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChange(n)}
                className={`h-10 min-w-[40px] flex-1 rounded-lg border text-sm font-semibold transition ${
                  active
                    ? 'border-brand bg-brand text-white shadow-glow-team'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {n}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-label="인원 증가"
          disabled={safeValue >= max}
          onClick={inc}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-300 bg-white text-lg font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          +
        </button>
      </div>

      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        본인 포함 <span className="font-semibold text-brand">{safeValue}명</span> 모집
        <span className="ml-1 text-slate-400">· {min}~{max}명</span>
      </p>
    </div>
  );
}
