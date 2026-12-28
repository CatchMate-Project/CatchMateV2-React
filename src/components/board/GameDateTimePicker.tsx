import { useEffect, useMemo, useState } from 'react';
import dayjs, { type Dayjs } from 'dayjs';

type Props = {
  /** form 값 (YYYY-MM-DDTHH:mm) */
  value: string;
  onChange: (next: string) => void;
};

const DOW_LABEL = ['일', '월', '화', '수', '목', '금', '토'] as const;

function toKrTime(t: string): string {
  const [hh, mm] = t.split(':').map(Number);
  if (Number.isNaN(hh)) return t;
  const ampm = hh >= 12 ? '오후' : '오전';
  const h12 = ((hh + 11) % 12) + 1;
  return mm === 0 ? `${ampm} ${h12}시` : `${ampm} ${h12}시 ${mm}분`;
}

export function GameDateTimePicker({ value, onChange }: Props) {
  const [datePart, setDatePart] = useState('');
  const [timePart, setTimePart] = useState('');
  const [isHoliday, setIsHoliday] = useState(false);
  const [calOpen, setCalOpen] = useState(false);

  // 외부 value → 내부 동기화 (edit 모드 초기 로드)
  useEffect(() => {
    if (!value) return;
    const d = dayjs(value);
    if (!d.isValid()) return;
    setDatePart((cur) => cur || d.format('YYYY-MM-DD'));
    setTimePart((cur) => cur || d.format('HH:mm'));
  }, [value]);

  const dow = datePart ? dayjs(datePart).day() : null;

  const timeOptions = useMemo<string[]>(() => {
    if (dow == null) return [];
    if (isHoliday || dow === 0) return ['14:00', '17:00'];
    if (dow === 6) return ['17:00'];
    return ['18:30'];
  }, [dow, isHoliday]);

  useEffect(() => {
    if (timeOptions.length === 0) {
      if (timePart) setTimePart('');
      return;
    }
    if (timeOptions.length === 1) {
      if (timePart !== timeOptions[0]) setTimePart(timeOptions[0]);
      return;
    }
    if (!timeOptions.includes(timePart)) {
      setTimePart(timeOptions[0]);
    }
  }, [timeOptions, timePart]);

  useEffect(() => {
    if (datePart && timePart) {
      const next = `${datePart}T${timePart}`;
      if (next !== value) onChange(next);
    } else if (!datePart && value) {
      onChange('');
    }
  }, [datePart, timePart, onChange, value]);

  const triggerLabel = datePart
    ? `${dayjs(datePart).format('YYYY년 M월 D일')} (${DOW_LABEL[dow!]})`
    : '날짜 선택';

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setCalOpen((v) => !v)}
        className="input flex h-11 items-center justify-between gap-2 text-left"
      >
        <span className="flex items-center gap-2">
          <span aria-hidden>📅</span>
          <span
            className={
              datePart
                ? 'font-semibold text-slate-900 dark:text-slate-100'
                : 'text-slate-400 dark:text-slate-500'
            }
          >
            {triggerLabel}
          </span>
        </span>
        <span
          className={`text-slate-400 transition-transform ${
            calOpen ? 'rotate-180' : ''
          }`}
        >
          ▾
        </span>
      </button>

      {calOpen && (
        <Calendar
          value={datePart}
          onSelect={(d) => {
            setDatePart(d);
            setCalOpen(false);
          }}
        />
      )}

      {datePart && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              {DOW_LABEL[dow!]}요일
              <span className="ml-1 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                {isHoliday || dow === 0
                  ? '일·공휴일'
                  : dow === 6
                    ? '토요일'
                    : '평일'}
              </span>
            </span>
            {dow !== 0 && (
              <label className="inline-flex cursor-pointer items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <input
                  type="checkbox"
                  className="h-3.5 w-3.5 accent-brand"
                  checked={isHoliday}
                  onChange={(e) => setIsHoliday(e.target.checked)}
                />
                공휴일
              </label>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {timeOptions.map((t) => {
              const on = t === timePart;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTimePart(t)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-bold transition ${
                    on
                      ? 'bg-brand text-white shadow'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {toKrTime(t)}
                </button>
              );
            })}
          </div>

          {timeOptions.length === 1 && (
            <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
              {dow === 6
                ? '토요일 경기는 오후 5시에 시작합니다'
                : '평일 경기는 오후 6시 30분에 시작합니다'}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------- 캘린더 -------------------------- */

function Calendar({
  value,
  onSelect,
}: {
  value: string;
  onSelect: (ymd: string) => void;
}) {
  const today = useMemo(() => dayjs().startOf('day'), []);
  const [cursor, setCursor] = useState<Dayjs>(() =>
    value && dayjs(value).isValid() ? dayjs(value).startOf('month') : today.startOf('month'),
  );

  const startOfMonth = cursor.startOf('month');
  const startWeekDay = startOfMonth.day();
  const daysInMonth = cursor.daysInMonth();

  const cells: (Dayjs | null)[] = [];
  for (let i = 0; i < startWeekDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(startOfMonth.date(d));
  // 6주 그리드 (42칸) 맞춰서 채우기
  while (cells.length % 7 !== 0) cells.push(null);
  while (cells.length < 42) cells.push(null);

  const canGoPrev = cursor.subtract(1, 'month').endOf('month').isAfter(today.subtract(1, 'day'));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-card dark:border-slate-700 dark:bg-slate-900 dark:shadow-card-dark">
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

      <div className="grid grid-cols-7 gap-1">
        {cells.map((c, i) =>
          c ? (
            <DayCell
              key={i}
              day={c}
              today={today}
              selectedYmd={value}
              onSelect={onSelect}
            />
          ) : (
            <span key={i} className="h-9" />
          ),
        )}
      </div>
    </div>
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
    dow === 0 ? 'text-rose-500' : dow === 6 ? 'text-sky-500' : 'text-slate-700 dark:text-slate-200';

  return (
    <button
      type="button"
      disabled={isPast}
      onClick={() => onSelect(ymd)}
      className={`relative grid h-9 place-items-center rounded-lg text-sm font-semibold transition disabled:cursor-not-allowed ${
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
        <span className="absolute bottom-1 h-1 w-1 rounded-full bg-brand" aria-hidden />
      )}
    </button>
  );
}
