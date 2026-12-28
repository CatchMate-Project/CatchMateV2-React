import { useEffect, useMemo, useState } from 'react';
import dayjs, { type Dayjs } from 'dayjs';

type Props = {
  /** YYYY-MM-DD */
  value: string;
  onChange: (next: string) => void;
};

const DOW_LABEL = ['일', '월', '화', '수', '목', '금', '토'] as const;

export function BirthDatePicker({ value, onChange }: Props) {
  const today = useMemo(() => dayjs().startOf('day'), []);
  const minYear = 1920;
  const maxYear = today.year();

  const initial = value && dayjs(value).isValid() ? dayjs(value) : dayjs('2000-01-01');
  const [year, setYear] = useState<number>(initial.year());
  const [month, setMonth] = useState<number>(initial.month()); // 0~11
  const [open, setOpen] = useState(false);

  // 외부 value 동기화
  useEffect(() => {
    if (!value) return;
    const d = dayjs(value);
    if (!d.isValid()) return;
    setYear(d.year());
    setMonth(d.month());
  }, [value]);

  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = maxYear; y >= minYear; y--) list.push(y);
    return list;
  }, [maxYear, minYear]);

  const cursor = dayjs().year(year).month(month).startOf('month');
  const startWeekDay = cursor.day();
  const daysInMonth = cursor.daysInMonth();
  const cells: (Dayjs | null)[] = [];
  for (let i = 0; i < startWeekDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(cursor.date(d));
  while (cells.length % 7 !== 0) cells.push(null);
  while (cells.length < 42) cells.push(null);

  const triggerLabel = value
    ? dayjs(value).format('YYYY년 M월 D일')
    : '생년월일 선택';

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="input flex h-11 items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2">
          <span aria-hidden>🎂</span>
          <span
            className={
              value
                ? 'font-semibold text-slate-900 dark:text-slate-100'
                : 'text-slate-400 dark:text-slate-500'
            }
          >
            {triggerLabel}
          </span>
        </span>
        <span
          className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        >
          ▾
        </span>
      </button>

      {open && (
        <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-card dark:border-slate-700 dark:bg-slate-900 dark:shadow-card-dark">
          {/* 연/월 셀렉트 */}
          <div className="mb-3 flex items-center gap-2">
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="input h-9 flex-1 py-0 text-sm"
              aria-label="연도"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}년
                </option>
              ))}
            </select>
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="input h-9 w-24 py-0 text-sm"
              aria-label="월"
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i}>
                  {i + 1}월
                </option>
              ))}
            </select>
          </div>

          {/* 요일 헤더 */}
          <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-bold uppercase tracking-widest">
            {DOW_LABEL.map((d, i) => (
              <span
                key={d}
                className={
                  i === 0
                    ? 'text-rose-500'
                    : i === 6
                      ? 'text-sky-500'
                      : 'text-slate-400 dark:text-slate-500'
                }
              >
                {d}
              </span>
            ))}
          </div>

          {/* 날짜 그리드 */}
          <div className="grid grid-cols-7 gap-1">
            {cells.map((c, i) => {
              if (!c) return <span key={i} className="h-9" />;
              const ymd = c.format('YYYY-MM-DD');
              const isFuture = c.isAfter(today, 'day');
              const isSelected = ymd === value;
              const dow = c.day();
              const colorClass =
                dow === 0
                  ? 'text-rose-500'
                  : dow === 6
                    ? 'text-sky-500'
                    : 'text-slate-700 dark:text-slate-200';
              return (
                <button
                  key={i}
                  type="button"
                  disabled={isFuture}
                  onClick={() => {
                    onChange(ymd);
                    setOpen(false);
                  }}
                  className={`grid h-9 place-items-center rounded-lg text-sm font-semibold transition disabled:cursor-not-allowed ${
                    isSelected
                      ? 'bg-gradient-to-br from-brand to-brand-dark text-white shadow-glow-team'
                      : isFuture
                        ? 'text-slate-300 dark:text-slate-700'
                        : `${colorClass} hover:bg-slate-100 dark:hover:bg-slate-800`
                  }`}
                  aria-pressed={isSelected}
                >
                  {c.date()}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
