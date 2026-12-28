import { useToastStore } from '@/stores/toastStore';

const kindClass: Record<string, string> = {
  info: 'bg-slate-800 text-white',
  success: 'bg-green-600 text-white',
  error: 'bg-red-600 text-white',
  chat: 'bg-white border border-slate-200 text-slate-900 shadow-xl dark:bg-slate-900 dark:border-slate-800 dark:text-slate-100',
};

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-3 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex w-full max-w-sm flex-col overflow-hidden rounded-xl shadow-lg transition-all animate-in fade-in slide-in-from-top-4 ${kindClass[t.kind]}`}
        >
          <div className={`flex-1 px-4 py-3 text-[15px] font-medium leading-relaxed ${t.kind === 'chat' ? 'text-left' : 'text-center'}`}>
            {t.message}
          </div>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full text-slate-400 opacity-0 hover:bg-slate-100 hover:text-slate-600 focus:opacity-100 group-hover:opacity-100 dark:hover:bg-slate-800 dark:hover:text-slate-300"
            aria-label="닫기"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
