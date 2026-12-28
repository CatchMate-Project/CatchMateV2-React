import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { createInquiry, fetchInquiryDetail } from '@/features/inquiry/api';
import { useInquiries } from '@/features/inquiry/hooks';
import { toast } from '@/stores/toastStore';
import { getErrorMessage } from '@/lib/axios';
import type { InquiryDetail, InquiryType } from '@/types/api';

const TYPES: { value: InquiryType; label: string }[] = [
  { value: 'ACCOUNT', label: '계정/로그인' },
  { value: 'POST', label: '게시글' },
  { value: 'CHAT', label: '채팅' },
  { value: 'USER', label: '유저' },
  { value: 'OTHER', label: '기타' },
];

export default function MyPageInquiriesPage() {
  const qc = useQueryClient();
  const [type, setType] = useState<InquiryType>('ACCOUNT');
  const [content, setContent] = useState('');
  const [submittedId, setSubmittedId] = useState<number | null>(null);

  const submit = useMutation({
    mutationFn: () => createInquiry({ type, content: content.trim() }),
    onSuccess: (res) => {
      toast.success('문의가 접수되었습니다.');
      setSubmittedId(res.inquiryId);
      setContent('');
      qc.invalidateQueries({ queryKey: ['inquiries'] });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const detail = useQuery({
    queryKey: ['inquiry', submittedId],
    queryFn: () => fetchInquiryDetail(submittedId!),
    enabled: submittedId != null,
  });

  const listQuery = useInquiries();
  const items = useMemo<InquiryDetail[]>(
    () => listQuery.data?.pages.flatMap((p) => p.content) ?? [],
    [listQuery.data],
  );

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && listQuery.hasNextPage && !listQuery.isFetchingNextPage) {
          listQuery.fetchNextPage();
        }
      },
      { rootMargin: '200px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [listQuery]);

  const [openId, setOpenId] = useState<number | null>(null);
  const toggleOpen = (id: number) => setOpenId((cur) => (cur === id ? null : id));

  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <p className="text-xs font-bold uppercase tracking-widest text-brand">
        Support
      </p>
      <h1 className="mb-1 font-display text-3xl uppercase tracking-tight text-slate-900 dark:text-white">
        1:1 문의
      </h1>
      <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
        궁금하거나 불편한 점을 남겨주세요. 운영팀이 확인 후 답변드려요.
      </p>

      <div className="card space-y-4">
        <div>
          <label className="label">문의 유형</label>
          <select
            className="input"
            value={type}
            onChange={(e) => setType(e.target.value as InquiryType)}
          >
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">내용</label>
          <textarea
            className="input min-h-[160px]"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="자세히 적어주실수록 빠르게 도와드릴 수 있어요"
          />
        </div>
        <button
          className="btn-primary h-11 w-full text-base"
          disabled={submit.isPending || !content.trim()}
          onClick={() => submit.mutate()}
        >
          {submit.isPending ? '제출 중...' : '문의 보내기'}
        </button>
      </div>

      {submittedId && detail.data && (
        <div className="card mt-6 space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              접수 완료
            </span>
            <span className="chip">{detail.data.status}</span>
          </div>
          <div className="text-slate-500 dark:text-slate-400">
            유형: {detail.data.type}
          </div>
          <div className="whitespace-pre-wrap rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {detail.data.content}
          </div>
          {detail.data.answer && (
            <>
              <div className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                운영팀 답변
              </div>
              <div className="whitespace-pre-wrap rounded-md bg-brand/10 px-3 py-2 text-xs text-slate-700 dark:bg-brand/20 dark:text-slate-100">
                {detail.data.answer}
              </div>
            </>
          )}
        </div>
      )}

      <h2 className="mb-2 mt-8 font-display text-xl uppercase tracking-tight text-slate-900 dark:text-white">
        내 문의 내역
      </h2>

      {listQuery.isLoading && (
        <div className="card h-20 animate-pulse" />
      )}

      {!listQuery.isLoading && items.length === 0 && (
        <div className="card text-center text-sm text-slate-500 dark:text-slate-400">
          아직 접수한 문의가 없어요.
        </div>
      )}

      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((it) => {
            const open = openId === it.inquiryId;
            const answered = !!it.answer;
            return (
              <li key={it.inquiryId}>
                <button
                  type="button"
                  onClick={() => toggleOpen(it.inquiryId)}
                  className="card flex w-full flex-col gap-1 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="chip bg-brand/10 text-brand">{it.type}</span>
                      <span
                        className={`chip ${
                          answered
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : ''
                        }`}
                      >
                        {it.status}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {dayjs(it.createdAt).format('YYYY.MM.DD')}
                    </span>
                  </div>
                  <p
                    className={`text-sm text-slate-700 dark:text-slate-200 ${
                      open ? 'whitespace-pre-wrap' : 'line-clamp-2'
                    }`}
                  >
                    {it.content}
                  </p>
                  {open && answered && (
                    <div className="mt-2 space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                        운영팀 답변
                      </div>
                      <div className="whitespace-pre-wrap rounded-md bg-brand/10 px-3 py-2 text-xs text-slate-700 dark:bg-brand/20 dark:text-slate-100">
                        {it.answer}
                      </div>
                    </div>
                  )}
                </button>
              </li>
            );
          })}
          <div ref={sentinelRef} className="h-8" />
          {listQuery.isFetchingNextPage && (
            <p className="py-2 text-center text-xs text-slate-400">불러오는 중...</p>
          )}
        </ul>
      )}
    </div>
  );
}
