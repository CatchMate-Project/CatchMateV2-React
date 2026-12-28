import { useEffect, useMemo, useRef, useState } from 'react';
import dayjs, { type Dayjs } from 'dayjs';

type Props = {
  /** YYYY-MM-DD ('' = 전체) */
  value: string;
  onChange: (v: string) => void;
  inline?: boolean;
};

const DOW_LABEL = ['일', '월', '화', '수', '목', '금', '토'] as const;

export function FilterDatePicker({ value, onChange, inline = false }: Props) {
  const today = useMemo(() => dayjs().startOf('day'), []);
  const [open, setOpen] = useState(inline);
  const [cursor, setCursor] = useState<Dayjs>(() =>
    value && dayjs(value).isValid()
      ? dayjs(value).startOf('month')
      : today.startOf('month'),
  );
  const rootRef = useRef<HTMLDivElement | null>(null);

  // outside click 닫기
  useEffect(() => {
    if (!open || inline) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open, inline]);

  const triggerLabel = value
    ? `${dayjs(value).format('M/D')} (${DOW_LABEL[dayjs(value).day()]})`
    : '전체';

  const handleQuick = (d: Dayjs) => {
    onChange(d.format('YYYY-MM-DD'));
    setCursor(d.startOf('month'));
    if (!inline) setOpen(false);
  };
  const clear = () => {
    onChange('');
    if (!inline) setOpen(false);
  };

  const weekend = useMemo(() => {
    // 가장 가까운 토요일 (오늘이 토요일이면 오늘)
    const dow = today.day(); // 0=일 6=토
    const add = dow === 6 ? 0 : (6 - dow + 7) % 7;
    return today.add(add, 'day');
  }, [today]);

  const startOfMonth = cursor.startOf('month');
  const startWeekDay = startOfMonth.day();
  const daysInMonth = cursor.daysInMonth();
  const cells: (Dayjs | null)[] = [];
  for (let i = 0; i < startWeekDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(startOfMonth.date(d));
  while (cells.length % 7 !== 0) cells.push(null);

  const canGoPrev = cursor
    .subtract(1, 'month')
    .endOf('month')
    .isAfter(today.subtract(1, 'day'));

  if (inline) {
    return (
      <div className="w-full max-w-[340px] rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-950">
        {/* 빠른 선택 */}
        <div className="mb-3 flex flex-wrap gap-1.5">
          <QuickChip
            label="오늘"
            active={value === today.format('YYYY-MM-DD')}
            onClick={() => handleQuick(today)}
          />
          <QuickChip
            label="내일"
            active={value === today.add(1, 'day').format('YYYY-MM-DD')}
            onClick={() => handleQuick(today.add(1, 'day'))}
          />
          <QuickChip
            label="이번 주말"
            active={value === weekend.format('YYYY-MM-DD')}
            onClick={() => handleQuick(weekend)}
          />
        </div>

        {/* 월 네비 */}
        <header className="mb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setCursor((c) => c.subtract(1, 'month'))}
            disabled={!canGoPrev}
            className="grid h-8 w-8 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="이전 달"
          >
            ‹
          </button>
          <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {cursor.format('YYYY년 M월')}
          </div>
          <button
            type="button"
            onClick={() => setCursor((c) => c.add(1, 'month'))}
            className="grid h-8 w-8 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="다음 달"
          >
            ›
          </button>
        </header>

        {/* 요일 헤더 */}
        <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-bold uppercase tracking-widest">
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

        <div className="grid grid-cols-7 gap-0.5">
          {cells.map((c, i) =>
            c ? (
              <DayCell
                key={i}
                day={c}
                today={today}
                selectedYmd={value}
                onSelect={(ymd) => onChange(ymd)}
              />
            ) : (
              <span key={i} className="h-8" />
            ),
          )}
        </div>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="input flex h-9 items-center justify-between gap-2 py-1 text-left"
      >
        <span
          className={
            value
              ? 'font-semibold text-slate-900 dark:text-slate-100'
              : 'text-slate-400 dark:text-slate-500'
          }
        >
          {triggerLabel}
        </span>
        <span
          className={`text-slate-400 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        >
          ▾
        </span>
      </button>

      {open && (
        <div className="absolute left-0 top-full z-20 mt-1 w-[300px] rounded-xl border border-slate-200 bg-white p-3 shadow-card dark:border-slate-700 dark:bg-slate-900 dark:shadow-card-dark">
          {/* 빠른 선택 */}
          <div className="mb-3 flex flex-wrap gap-1.5">
            <QuickChip
              label="전체"
              active={!value}
              onClick={clear}
            />
            <QuickChip
              label="오늘"
              active={value === today.format('YYYY-MM-DD')}
              onClick={() => handleQuick(today)}
            />
            <QuickChip
              label="내일"
              active={value === today.add(1, 'day').format('YYYY-MM-DD')}
              onClick={() => handleQuick(today.add(1, 'day'))}
            />
            <QuickChip
              label="이번 주말"
              active={value === weekend.format('YYYY-MM-DD')}
              onClick={() => handleQuick(weekend)}
            />
          </div>

          {/* 월 네비 */}
          <header className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCursor((c) => c.subtract(1, 'month'))}
              disabled={!canGoPrev}
              className="grid h-8 w-8 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800"
              aria-label="이전 달"
            >
              ‹
            </button>
            <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {cursor.format('YYYY년 M월')}
            </div>
            <button
              type="button"
              onClick={() => setCursor((c) => c.add(1, 'month'))}
              className="grid h-8 w-8 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              aria-label="다음 달"
            >
              ›
            </button>
          </header>

          {/* 요일 헤더 */}
          <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-bold uppercase tracking-widest">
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

          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((c, i) =>
              c ? (
                <DayCell
                  key={i}
                  day={c}
                  today={today}
                  selectedYmd={value}
                  onSelect={(ymd) => {
                    onChange(ymd);
                    setOpen(false);
                  }}
                />
              ) : (
                <span key={i} className="h-8" />
              ),
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function QuickChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
        active
          ? 'bg-brand text-white shadow'
          : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
      }`}
    >
      {label}
    </button>
  );
}

function DayCell({
  day,
  today,
  selectedYmd,
  onSelect,
}: {
  day: Dayjs;
  today: Dayjs;
  selectedYmd: string;
  onSelect: (ymd: string) => void;
}) {
  const ymd = day.format('YYYY-MM-DD');
  const isPast = day.isBefore(today, 'day');
  const isToday = day.isSame(today, 'day');
  const isSelected = ymd === selectedYmd;
  const dow = day.day();
  const colorClass =
    dow === 0
      ? 'text-rose-500'
      : dow === 6
        ? 'text-sky-500'
        : 'text-slate-700 dark:text-slate-200';

  return (
    <button
      type="button"
      disabled={isPast}
      onClick={() => onSelect(ymd)}
      className={`relative grid h-8 place-items-center rounded-lg text-xs font-semibold transition disabled:cursor-not-allowed ${
        isSelected
          ? 'bg-gradient-to-br from-brand to-brand-dark text-white shadow-glow-team'
          : isPast
            ? 'text-slate-300 dark:text-slate-700'
            : `${colorClass} hover:bg-slate-100 dark:hover:bg-slate-800`
      }`}
      aria-pressed={isSelected}
    >
      {day.date()}
      {isToday && !isSelected && (
        <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-brand" aria-hidden />
      )}
    </button>
  );
}
