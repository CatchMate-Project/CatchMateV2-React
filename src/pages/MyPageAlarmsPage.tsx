import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchAlarmSettings, updateAlarmSetting } from '@/features/user/api';
import { toast } from '@/stores/toastStore';
import { getErrorMessage } from '@/lib/axios';
import type { AlarmType, UserAlarmSettings } from '@/types/api';

const ITEMS: {
  key: keyof UserAlarmSettings;
  type: AlarmType;
  label: string;
  desc: string;
}[] = [
  { key: 'allAlarm', type: 'ALL', label: '전체 알림', desc: '아래 알림을 한꺼번에 켜고 끕니다' },
  { key: 'chatAlarm', type: 'CHAT', label: '채팅 알림', desc: '새 메시지가 도착하면 알려요' },
  { key: 'enrollAlarm', type: 'ENROLL', label: '신청 알림', desc: '내 글에 신청이 오거나 내 신청이 처리되면 알려요' },
  { key: 'eventAlarm', type: 'EVENT', label: '이벤트 알림', desc: '공지/이벤트 소식을 받습니다' },
];

export default function MyPageAlarmsPage() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['alarmSettings'],
    queryFn: fetchAlarmSettings,
  });

  const mut = useMutation({
    mutationFn: ({ type, enabled }: { type: AlarmType; enabled: boolean }) =>
      updateAlarmSetting(type, enabled),
    onMutate: async ({ type, enabled }) => {
      await qc.cancelQueries({ queryKey: ['alarmSettings'] });
      const prev = qc.getQueryData<UserAlarmSettings>(['alarmSettings']);
      qc.setQueryData<UserAlarmSettings>(['alarmSettings'], (cur) => {
        if (!cur) return cur;
        // ALL 토글이면 모든 항목 cascade (백엔드 동작과 일치)
        if (type === 'ALL') {
          return {
            allAlarm: enabled,
            chatAlarm: enabled,
            enrollAlarm: enabled,
            eventAlarm: enabled,
          };
        }
        const keyMap: Record<Exclude<AlarmType, 'ALL'>, keyof UserAlarmSettings> = {
          CHAT: 'chatAlarm',
          ENROLL: 'enrollAlarm',
          EVENT: 'eventAlarm',
          INQUIRY_ANSWER: 'eventAlarm',
        };
        const k = keyMap[type as Exclude<AlarmType, 'ALL'>];
        return k ? { ...cur, [k]: enabled } : cur;
      });
      return { prev };
    },
    onError: (e, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(['alarmSettings'], ctx.prev);
      toast.error(getErrorMessage(e));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['alarmSettings'] }),
  });

  const settings = q.data;

  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <p className="text-xs font-bold uppercase tracking-widest text-brand">
        Settings
      </p>
      <h1 className="mb-6 font-display text-3xl uppercase tracking-tight text-slate-900 dark:text-white">
        알림 설정
      </h1>

      {q.isLoading && !settings && (
        <div className="card animate-pulse">
          <div className="h-6 w-full rounded bg-slate-100 dark:bg-slate-700" />
        </div>
      )}

      {settings && (
        <ul className="card divide-y divide-slate-100 p-0 dark:divide-slate-800">
          {ITEMS.map((item) => {
            const checked = settings[item.key];
            const disabled = item.key !== 'allAlarm' && !settings.allAlarm;
            return (
              <li key={item.key} className="flex items-center justify-between p-4">
                <div>
                  <div
                    className={`text-sm font-semibold ${
                      disabled
                        ? 'text-slate-400 dark:text-slate-600'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {item.label}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {item.desc}
                  </div>
                </div>
                <Toggle
                  checked={checked}
                  disabled={disabled}
                  onChange={(v) => mut.mutate({ type: item.type, enabled: v })}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Toggle({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        checked
          ? 'bg-gradient-to-r from-brand to-brand-light shadow-glow-team'
          : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}
