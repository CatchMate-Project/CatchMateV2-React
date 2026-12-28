import { useEffect, useMemo, useRef, useState } from 'react';
import dayjs from 'dayjs';
import { Modal } from '@/components/Modal';
import { TeamLogo } from '@/components/team/TeamLogo';
import {
  useAdminBoard,
  useAdminBoards,
  useAdminDashboard,
  useAdminInquiries,
  useAdminInquiry,
  useAdminNotice,
  useAdminNotices,
  useAdminReport,
  useAdminReports,
  useAdminUser,
  useAdminUserBoards,
  useAdminUsers,
  useAnswerAdminInquiry,
  useCreateAdminNotice,
  useDeleteAdminNotice,
  useProcessAdminReport,
  useUpdateAdminNotice,
} from '@/features/admin/hooks';
import type {
  AdminBoardListItem,
  AdminInquiryListItem,
  AdminNoticeListItem,
  AdminReportListItem,
  AdminUserListItem,
} from '@/types/api';

type Section = 'dashboard' | 'notices' | 'inquiries' | 'reports' | 'users' | 'boards';

const SECTIONS: { key: Section; label: string }[] = [
  { key: 'dashboard', label: '대시보드' },
  { key: 'notices', label: '공지사항' },
  { key: 'inquiries', label: '문의' },
  { key: 'reports', label: '신고' },
  { key: 'users', label: '유저' },
  { key: 'boards', label: '게시글' },
];

export default function AdminPage() {
  const [section, setSection] = useState<Section>('dashboard');

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <nav className="mb-4 flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-1">
        {SECTIONS.map((s) => (
          <button
            key={s.key}
            onClick={() => setSection(s.key)}
            className={`rounded-md px-3 py-2 text-sm font-medium transition ${
              section === s.key
                ? 'bg-brand text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {s.label}
          </button>
        ))}
      </nav>

      <section className="min-w-0">

        {section === 'dashboard' && <DashboardSection onNavigate={setSection} />}
        {section === 'notices' && <NoticesSection />}
        {section === 'inquiries' && <InquiriesSection />}
        {section === 'reports' && <ReportsSection />}
        {section === 'users' && <UsersSection />}
        {section === 'boards' && <BoardsSection />}
      </section>
    </div>
  );
}

// ============================================================
// Dashboard
// ============================================================

function DashboardSection({ onNavigate }: { onNavigate: (s: Section) => void }) {
  const q = useAdminDashboard();

  if (q.isLoading) return <Skeleton />;
  if (q.isError || !q.data) return <ErrorState message="통계를 불러오지 못했습니다." />;

  const d = q.data;
  const male = d.genderRatio?.maleCount ?? 0;
  const female = d.genderRatio?.femaleCount ?? 0;
  const total = male + female;
  const malePct = total > 0 ? Math.round((male / total) * 100) : 0;
  const femalePct = total > 0 ? 100 - malePct : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">대시보드</h2>
        <span className="text-xs text-slate-400">카드를 클릭하면 해당 섹션으로 이동</span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="총 유저"
          value={d.totalUserCount}
          icon="👥"
          accent="from-indigo-500 to-indigo-600"
          onClick={() => onNavigate('users')}
        />
        <StatCard
          label="총 게시글"
          value={d.totalBoardCount}
          icon="📝"
          accent="from-emerald-500 to-emerald-600"
          onClick={() => onNavigate('boards')}
        />
        <StatCard
          label="신고"
          value={d.totalReportCount}
          icon="🚨"
          accent="from-rose-500 to-rose-600"
          badge={d.pendingReportCount > 0 ? `미처리 ${d.pendingReportCount}` : undefined}
          onClick={() => onNavigate('reports')}
        />
        <StatCard
          label="문의"
          value={d.totalInquiryCount}
          icon="💬"
          accent="from-amber-500 to-amber-600"
          badge={d.waitingInquiryCount > 0 ? `미답변 ${d.waitingInquiryCount}` : undefined}
          onClick={() => onNavigate('inquiries')}
        />
      </div>

      <div className="card space-y-3">
        <h3 className="text-sm font-semibold text-slate-500">성별 비율</h3>
        {total === 0 ? (
          <p className="text-sm text-slate-400">데이터 없음</p>
        ) : (
          <>
            <div className="flex items-center gap-2 text-xs">
              <span className="w-12 shrink-0 text-slate-500">남성</span>
              <Bar pct={malePct} color="bg-blue-500" />
              <span className="w-20 shrink-0 text-right tabular-nums">
                {male.toLocaleString()} ({malePct}%)
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="w-12 shrink-0 text-slate-500">여성</span>
              <Bar pct={femalePct} color="bg-pink-500" />
              <span className="w-20 shrink-0 text-right tabular-nums">
                {female.toLocaleString()} ({femalePct}%)
              </span>
            </div>
          </>
        )}
      </div>

      <ClubDistributionCard data={d.userCountByClub ?? {}} />

      <DistributionCard
        title="관전 스타일별 유저 수"
        data={d.userCountByWatchStyle ?? {}}
      />
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  accent,
  badge,
  onClick,
}: {
  label: string;
  value: number;
  icon: string;
  accent: string;
  badge?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-700 dark:bg-slate-900"
    >
      <div
        className={`absolute inset-y-0 left-0 w-1 bg-gradient-to-b ${accent}`}
        aria-hidden
      />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs text-slate-500">{label}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">
            {value.toLocaleString()}
          </p>
        </div>
        <span className="text-2xl opacity-80" aria-hidden>
          {icon}
        </span>
      </div>
      {badge && (
        <span className="mt-2 inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">
          • {badge}
        </span>
      )}
    </button>
  );
}

function Bar({ pct, color }: { pct: number; color: string }) {
  return (
    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
      <div
        className={`h-full transition-all ${color}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function ClubDistributionCard({ data }: { data: Record<string, number> }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = entries.reduce((m, [, v]) => Math.max(m, v), 0);
  const total = entries.reduce((s, [, v]) => s + v, 0);

  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-500">구단별 유저 수</h3>
        <span className="text-xs text-slate-400">총 {total.toLocaleString()}명</span>
      </div>
      {entries.length === 0 ? (
        <p className="text-sm text-slate-400">데이터 없음</p>
      ) : (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {entries.map(([name, count]) => {
            const pct = max > 0 ? Math.round((count / max) * 100) : 0;
            const pctOfTotal = total > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <li
                key={name}
                className="rounded-lg border border-slate-100 p-3 dark:border-slate-700"
              >
                <div className="flex items-center gap-2">
                  <TeamLogo team={name} size="sm" shape="circle" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{name || '미지정'}</p>
                    <p className="text-[10px] text-slate-400 tabular-nums">
                      {count.toLocaleString()}명 · {pctOfTotal}%
                    </p>
                  </div>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full bg-brand transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function DistributionCard({
  title,
  data,
}: {
  title: string;
  data: Record<string, number>;
}) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = entries.reduce((m, [, v]) => Math.max(m, v), 0);
  const total = entries.reduce((s, [, v]) => s + v, 0);

  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-500">{title}</h3>
        {total > 0 && (
          <span className="text-xs text-slate-400">총 {total.toLocaleString()}명</span>
        )}
      </div>
      {entries.length === 0 ? (
        <p className="text-sm text-slate-400">데이터 없음</p>
      ) : (
        <div className="space-y-2">
          {entries.map(([k, v]) => (
            <div key={k} className="flex items-center gap-2 text-xs">
              <span className="w-24 shrink-0 truncate text-slate-600 dark:text-slate-300">
                {k || '미지정'}
              </span>
              <Bar pct={max > 0 ? (v / max) * 100 : 0} color="bg-brand" />
              <span className="w-10 shrink-0 text-right tabular-nums">{v}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================
// Notices
// ============================================================

function NoticesSection() {
  const q = useAdminNotices();
  const items = useMemo<AdminNoticeListItem[]>(
    () => q.data?.pages.flatMap((p) => p.content) ?? [],
    [q.data],
  );
  const sentinel = useInfiniteSentinel(q);

  const [creating, setCreating] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">공지사항</h2>
        <button className="btn-primary px-3 py-1.5 text-sm" onClick={() => setCreating(true)}>
          + 새 공지
        </button>
      </div>

      {q.isLoading ? (
        <Skeleton />
      ) : q.isError ? (
        <ErrorState message="공지를 불러오지 못했습니다." />
      ) : items.length === 0 ? (
        <EmptyState message="등록된 공지가 없습니다." />
      ) : (
        <ul className="space-y-2">
          {items.map((n) => (
            <li
              key={n.noticeId}
              className="card flex cursor-pointer items-center justify-between gap-3 hover:bg-slate-50"
              onClick={() => setDetailId(n.noticeId)}
            >
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-semibold">{n.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {n.writerNickname} · {dayjs(n.createdAt).format('YYYY.MM.DD HH:mm')}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div ref={sentinel} className="h-10" />
      {q.isFetchingNextPage && (
        <p className="py-2 text-center text-xs text-slate-400">불러오는 중...</p>
      )}

      <NoticeFormModal
        mode="create"
        open={creating}
        onClose={() => setCreating(false)}
      />
      <NoticeDetailModal
        noticeId={detailId}
        onClose={() => setDetailId(null)}
      />
    </div>
  );
}

function NoticeFormModal({
  mode,
  open,
  onClose,
  initial,
  noticeId,
}: {
  mode: 'create' | 'edit';
  open: boolean;
  onClose: () => void;
  initial?: { title: string; content: string };
  noticeId?: number;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const createMut = useCreateAdminNotice();
  const updateMut = useUpdateAdminNotice();
  const pending = createMut.isPending || updateMut.isPending;

  useEffect(() => {
    if (open) {
      setTitle(initial?.title ?? '');
      setContent(initial?.content ?? '');
    }
  }, [open, initial?.title, initial?.content]);

  const submit = () => {
    if (!title.trim() || !content.trim()) return;
    const body = { title: title.trim(), content: content.trim() };
    if (mode === 'create') {
      createMut.mutate(body, { onSuccess: onClose });
    } else if (noticeId) {
      updateMut.mutate({ noticeId, body }, { onSuccess: onClose });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'create' ? '새 공지 작성' : '공지 수정'}
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>
            취소
          </button>
          <button
            className="btn-primary"
            disabled={pending || !title.trim() || !content.trim()}
            onClick={submit}
          >
            {pending ? '저장 중...' : '저장'}
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <label className="label">제목</label>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="공지 제목"
          />
        </div>
        <div>
          <label className="label">내용</label>
          <textarea
            className="input min-h-[140px]"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="공지 내용"
          />
        </div>
      </div>
    </Modal>
  );
}

function NoticeDetailModal({
  noticeId,
  onClose,
}: {
  noticeId: number | null;
  onClose: () => void;
}) {
  const open = noticeId != null && noticeId > 0;
  const q = useAdminNotice(open ? noticeId : null);
  const del = useDeleteAdminNotice();
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!open) setEditing(false);
  }, [open]);

  return (
    <>
      <Modal
        open={open && !editing}
        onClose={onClose}
        title="공지 상세"
        footer={
          q.data ? (
            <>
              <button
                className="btn-secondary"
                disabled={del.isPending}
                onClick={() => {
                  if (!confirm('공지를 삭제할까요?')) return;
                  del.mutate(q.data!.noticeId, { onSuccess: onClose });
                }}
              >
                삭제
              </button>
              <button className="btn-primary" onClick={() => setEditing(true)}>
                수정
              </button>
            </>
          ) : null
        }
      >
        {q.isLoading && <p className="py-4 text-center text-sm text-slate-500">불러오는 중...</p>}
        {q.isError && <p className="py-4 text-center text-sm text-red-500">불러오지 못했습니다.</p>}
        {q.data && (
          <div className="space-y-3">
            <h3 className="text-base font-semibold">{q.data.title}</h3>
            <p className="text-xs text-slate-500">
              {q.data.writerNickname} · {dayjs(q.data.createdAt).format('YYYY.MM.DD HH:mm')}
            </p>
            <p className="whitespace-pre-wrap text-sm text-slate-700">{q.data.content}</p>
          </div>
        )}
      </Modal>
      <NoticeFormModal
        mode="edit"
        open={editing && !!q.data}
        onClose={() => setEditing(false)}
        initial={q.data ? { title: q.data.title, content: q.data.content } : undefined}
        noticeId={q.data?.noticeId}
      />
    </>
  );
}

// ============================================================
// Inquiries
// ============================================================

const INQUIRY_STATUS_LABEL: Record<string, string> = {
  ANSWERED: '답변 완료',
  WAITING: '답변 대기',
};

function isInquiryAnswered(status: string | undefined): boolean {
  return status === 'ANSWERED';
}

function InquiriesSection() {
  const q = useAdminInquiries();
  const items = useMemo<AdminInquiryListItem[]>(
    () => q.data?.pages.flatMap((p) => p.content) ?? [],
    [q.data],
  );
  const sentinel = useInfiniteSentinel(q);
  const [detailId, setDetailId] = useState<number | null>(null);

  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold">문의</h2>

      {q.isLoading ? (
        <Skeleton />
      ) : q.isError ? (
        <ErrorState message="문의를 불러오지 못했습니다." />
      ) : items.length === 0 ? (
        <EmptyState message="문의가 없습니다." />
      ) : (
        <ul className="space-y-2">
          {items.map((i) => (
            <li
              key={i.inquiryId}
              className="card cursor-pointer hover:bg-slate-50"
              onClick={() => setDetailId(i.inquiryId)}
            >
              <div className="mb-1 flex items-center gap-2">
                <span className="chip">{i.type}</span>
                <span
                  className={`chip ${
                    isInquiryAnswered(i.status)
                      ? 'bg-green-100 text-green-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {INQUIRY_STATUS_LABEL[i.status] ?? i.status}
                </span>
              </div>
              <p className="line-clamp-2 text-sm text-slate-700">{i.content}</p>
              <p className="mt-1 text-xs text-slate-500">
                {i.userNickname} · {dayjs(i.createdAt).format('YYYY.MM.DD HH:mm')}
              </p>
            </li>
          ))}
        </ul>
      )}

      <div ref={sentinel} className="h-10" />
      {q.isFetchingNextPage && (
        <p className="py-2 text-center text-xs text-slate-400">불러오는 중...</p>
      )}

      <InquiryDetailModal
        inquiryId={detailId}
        onClose={() => setDetailId(null)}
      />
    </div>
  );
}

function InquiryDetailModal({
  inquiryId,
  onClose,
}: {
  inquiryId: number | null;
  onClose: () => void;
}) {
  const open = inquiryId != null && inquiryId > 0;
  const q = useAdminInquiry(open ? inquiryId : null);
  const answer = useAnswerAdminInquiry();
  const [content, setContent] = useState('');

  useEffect(() => {
    if (open) {
      setContent('');
    }
  }, [open]);

  const isAnswered = isInquiryAnswered(q.data?.status);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="문의 상세"
      footer={
        q.data && !isAnswered ? (
          <>
            <button className="btn-secondary" onClick={onClose}>
              닫기
            </button>
            <button
              className="btn-primary"
              disabled={answer.isPending || !content.trim()}
              onClick={() => {
                answer.mutate(
                  { inquiryId: q.data!.inquiryId, body: { content: content.trim() } },
                  { onSuccess: onClose },
                );
              }}
            >
              {answer.isPending ? '전송 중...' : '답변 전송'}
            </button>
          </>
        ) : null
      }
    >
      {q.isLoading && <p className="py-4 text-center text-sm text-slate-500">불러오는 중...</p>}
      {q.isError && <p className="py-4 text-center text-sm text-red-500">불러오지 못했습니다.</p>}
      {q.data && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="chip">{q.data.type}</span>
            <span
              className={`chip ${
                isAnswered ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
              }`}
            >
              {INQUIRY_STATUS_LABEL[q.data.status] ?? q.data.status}
            </span>
          </div>
          <div className="rounded-md border border-slate-100 p-3">
            <p className="text-xs text-slate-500">
              {q.data.userNickname} · {q.data.userEmail}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {dayjs(q.data.createdAt).format('YYYY.MM.DD HH:mm')}
            </p>
          </div>
          <p className="whitespace-pre-wrap rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
            {q.data.content}
          </p>
          {isAnswered && q.data.answer && (
            <div>
              <label className="label">답변 내용</label>
              <p className="whitespace-pre-wrap rounded-md bg-green-50 px-3 py-2 text-sm text-slate-700 border border-green-100">
                {q.data.answer}
              </p>
            </div>
          )}
          {!isAnswered && (
            <div>
              <label className="label">답변 내용</label>
              <textarea
                className="input min-h-[120px]"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="답변을 입력하세요"
              />
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

// ============================================================
// Reports
// ============================================================

function ReportsSection() {
  const q = useAdminReports();
  const items = useMemo<AdminReportListItem[]>(
    () => q.data?.pages.flatMap((p) => p.content) ?? [],
    [q.data],
  );
  const sentinel = useInfiniteSentinel(q);
  const [detailId, setDetailId] = useState<number | null>(null);

  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold">신고</h2>

      {q.isLoading ? (
        <Skeleton />
      ) : q.isError ? (
        <ErrorState message="신고를 불러오지 못했습니다." />
      ) : items.length === 0 ? (
        <EmptyState message="신고가 없습니다." />
      ) : (
        <ul className="space-y-2">
          {items.map((r) => (
            <li
              key={r.reportId}
              className="card cursor-pointer hover:bg-slate-50"
              onClick={() => setDetailId(r.reportId)}
            >
              <div className="mb-1 flex items-center gap-2">
                <span className="chip">{r.reason}</span>
                <span
                  className={`chip ${
                    r.completed
                      ? 'bg-green-100 text-green-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}
                >
                  {r.completed ? '처리 완료' : '미처리'}
                </span>
              </div>
              {r.description && (
                <p className="line-clamp-2 text-sm text-slate-700">{r.description}</p>
              )}
              <p className="mt-1 text-xs text-slate-500">
                신고자: {r.reporterNickname} · {dayjs(r.createdAt).format('YYYY.MM.DD HH:mm')}
              </p>
            </li>
          ))}
        </ul>
      )}

      <div ref={sentinel} className="h-10" />
      {q.isFetchingNextPage && (
        <p className="py-2 text-center text-xs text-slate-400">불러오는 중...</p>
      )}

      <ReportDetailModal reportId={detailId} onClose={() => setDetailId(null)} />
    </div>
  );
}

function ReportDetailModal({
  reportId,
  onClose,
}: {
  reportId: number | null;
  onClose: () => void;
}) {
  const open = reportId != null && reportId > 0;
  const q = useAdminReport(open ? reportId : null);
  const process = useProcessAdminReport();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="신고 상세"
      footer={
        q.data ? (
          <>
            <button className="btn-secondary" onClick={onClose}>
              닫기
            </button>
            <button
              className="btn-primary"
              disabled={q.data.completed || process.isPending}
              onClick={() => {
                if (!confirm('이 신고를 처리할까요?')) return;
                process.mutate(q.data!.reportId, { onSuccess: onClose });
              }}
            >
              {q.data.completed
                ? '처리 완료됨'
                : process.isPending
                  ? '처리 중...'
                  : '처리 완료'}
            </button>
          </>
        ) : null
      }
    >
      {q.isLoading && <p className="py-4 text-center text-sm text-slate-500">불러오는 중...</p>}
      {q.isError && <p className="py-4 text-center text-sm text-red-500">불러오지 못했습니다.</p>}
      {q.data && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="chip">{q.data.reason}</span>
            <span
              className={`chip ${
                q.data.completed
                  ? 'bg-green-100 text-green-700'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              {q.data.completed ? '처리 완료' : '미처리'}
            </span>
          </div>
          <UserMiniCard
            title="신고자"
            nickname={q.data.reporterNickname}
            email={q.data.reporterEmail}
            profileImageUrl={q.data.reporterProfileImage}
          />
          <UserMiniCard
            title="피신고자"
            nickname={q.data.reportedUserNickname}
            email={q.data.reportedUserEmail}
            profileImageUrl={q.data.reportedUserProfileImage}
          />
          {q.data.description && (
            <div>
              <h4 className="mb-1 text-xs font-semibold text-slate-500">상세 내용</h4>
              <p className="whitespace-pre-wrap rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
                {q.data.description}
              </p>
            </div>
          )}
          <p className="text-xs text-slate-400">
            {dayjs(q.data.createdAt).format('YYYY.MM.DD HH:mm')}
          </p>
        </div>
      )}
    </Modal>
  );
}

function UserMiniCard({
  title,
  nickname,
  email,
  profileImageUrl,
}: {
  title: string;
  nickname: string;
  email: string;
  profileImageUrl: string | null;
}) {
  return (
    <div>
      <h4 className="mb-1 text-xs font-semibold text-slate-500">{title}</h4>
      <div className="flex items-center gap-3 rounded-md border border-slate-100 p-3">
        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-slate-200">
          {profileImageUrl ? (
            <img
              src={profileImageUrl}
              alt={nickname}
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{nickname}</p>
          <p className="truncate text-xs text-slate-500">{email}</p>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Users
// ============================================================

function UsersSection() {
  const [searchInput, setSearchInput] = useState('');
  const [clubName, setClubName] = useState('');
  const q = useAdminUsers(clubName);
  const items = useMemo<AdminUserListItem[]>(
    () => q.data?.pages.flatMap((p) => p.content) ?? [],
    [q.data],
  );
  const sentinel = useInfiniteSentinel(q);
  const [detailId, setDetailId] = useState<number | null>(null);

  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold">유저</h2>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setClubName(searchInput.trim());
        }}
      >
        <input
          className="input"
          placeholder="구단명으로 검색 (비우면 전체)"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <button className="btn-primary px-4 py-2 text-sm" type="submit">
          검색
        </button>
      </form>

      {q.isLoading ? (
        <Skeleton />
      ) : q.isError ? (
        <ErrorState message="유저를 불러오지 못했습니다." />
      ) : items.length === 0 ? (
        <EmptyState message="유저가 없습니다." />
      ) : (
        <ul className="space-y-2">
          {items.map((u) => (
            <li
              key={u.userId}
              className="card flex cursor-pointer items-center gap-3 hover:bg-slate-50"
              onClick={() => setDetailId(u.userId)}
            >
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-slate-200">
                {u.profileImageUrl ? (
                  <img
                    src={u.profileImageUrl}
                    alt={u.nickName}
                    className="h-full w-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{u.nickName}</p>
                <p className="truncate text-xs text-slate-500">
                  {[u.email, u.clubName, u.authority].filter(Boolean).join(' · ')}
                </p>
              </div>
              <span className="text-xs text-slate-400">
                {dayjs(u.createdAt).format('YYYY.MM.DD')}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div ref={sentinel} className="h-10" />
      {q.isFetchingNextPage && (
        <p className="py-2 text-center text-xs text-slate-400">불러오는 중...</p>
      )}

      <UserDetailModal userId={detailId} onClose={() => setDetailId(null)} />
    </div>
  );
}

function UserDetailModal({
  userId,
  onClose,
}: {
  userId: number | null;
  onClose: () => void;
}) {
  const open = userId != null && userId > 0;
  const q = useAdminUser(open ? userId : null);
  const [showBoards, setShowBoards] = useState(false);

  useEffect(() => {
    if (!open) setShowBoards(false);
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="유저 상세"
      footer={
        q.data ? (
          <>
            <button className="btn-secondary" onClick={onClose}>
              닫기
            </button>
            <button
              className="btn-primary"
              onClick={() => setShowBoards((v) => !v)}
            >
              {showBoards ? '정보 보기' : '작성 게시글'}
            </button>
          </>
        ) : null
      }
    >
      {q.isLoading && <p className="py-4 text-center text-sm text-slate-500">불러오는 중...</p>}
      {q.isError && <p className="py-4 text-center text-sm text-red-500">불러오지 못했습니다.</p>}
      {q.data && !showBoards && (
        <div className="space-y-2 text-sm">
          <Row k="닉네임" v={q.data.nickName} />
          <Row k="이메일" v={q.data.email} />
          <Row k="가입 경로" v={q.data.provider} />
          <Row k="성별" v={q.data.gender === 'M' ? '남성' : q.data.gender === 'F' ? '여성' : '-'} />
          <Row k="생년월일" v={q.data.birthDate} />
          <Row k="응원 구단" v={q.data.clubName ?? '-'} />
          <Row k="관전 스타일" v={q.data.watchStyle ?? '-'} />
          <Row k="권한" v={q.data.role} />
          <Row k="신고 누적" v={q.data.reported ? '예' : '아니오'} />
          <Row k="가입일" v={dayjs(q.data.createdAt).format('YYYY.MM.DD HH:mm')} />
        </div>
      )}
      {q.data && showBoards && <UserBoardsList userId={q.data.userId} />}
    </Modal>
  );
}

function Row({ k, v }: { k: string; v: string | number }) {
  return (
    <div className="flex justify-between gap-3 border-b border-slate-100 py-1.5">
      <span className="text-xs font-semibold text-slate-500">{k}</span>
      <span className="text-right">{v}</span>
    </div>
  );
}

function UserBoardsList({ userId }: { userId: number }) {
  const q = useAdminUserBoards(userId);
  const items = useMemo<AdminBoardListItem[]>(
    () => q.data?.pages.flatMap((p) => p.content) ?? [],
    [q.data],
  );
  const sentinel = useInfiniteSentinel(q);

  if (q.isLoading) return <p className="py-4 text-center text-sm text-slate-500">불러오는 중...</p>;
  if (q.isError) return <p className="py-4 text-center text-sm text-red-500">불러오지 못했습니다.</p>;
  if (items.length === 0) return <p className="py-4 text-center text-sm text-slate-400">작성한 게시글이 없습니다.</p>;

  return (
    <div className="max-h-80 space-y-2 overflow-y-auto">
      {items.map((b) => (
        <BoardRow key={b.boardId} board={b} />
      ))}
      <div ref={sentinel} className="h-6" />
      {q.isFetchingNextPage && (
        <p className="py-1 text-center text-xs text-slate-400">불러오는 중...</p>
      )}
    </div>
  );
}

function BoardRow({ board }: { board: AdminBoardListItem }) {
  return (
    <div className="rounded-md border border-slate-100 p-3">
      <div className="mb-1 flex items-center gap-2">
        <span
          className={`chip ${
            board.completed ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
          }`}
        >
          {board.completed ? '완료' : '임시저장'}
        </span>
        <span className="chip">
          {board.currentPerson}/{board.maxPerson}명
        </span>
      </div>
      <p className="line-clamp-1 text-sm font-semibold">{board.title}</p>
      <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{board.content}</p>
      <p className="mt-1 text-xs text-slate-400">
        {dayjs(board.createdAt).format('YYYY.MM.DD HH:mm')}
      </p>
    </div>
  );
}

// ============================================================
// Boards
// ============================================================

function BoardsSection() {
  const q = useAdminBoards();
  const items = useMemo<AdminBoardListItem[]>(
    () => q.data?.pages.flatMap((p) => p.content) ?? [],
    [q.data],
  );
  const sentinel = useInfiniteSentinel(q);
  const [detailId, setDetailId] = useState<number | null>(null);

  return (
    <div className="space-y-3">
      <h2 className="text-xl font-bold">게시글</h2>

      {q.isLoading ? (
        <Skeleton />
      ) : q.isError ? (
        <ErrorState message="게시글을 불러오지 못했습니다." />
      ) : items.length === 0 ? (
        <EmptyState message="게시글이 없습니다." />
      ) : (
        <ul className="space-y-2">
          {items.map((b) => (
            <li
              key={b.boardId}
              className="card cursor-pointer hover:bg-slate-50"
              onClick={() => setDetailId(b.boardId)}
            >
              <BoardRow board={b} />
            </li>
          ))}
        </ul>
      )}

      <div ref={sentinel} className="h-10" />
      {q.isFetchingNextPage && (
        <p className="py-2 text-center text-xs text-slate-400">불러오는 중...</p>
      )}

      <BoardDetailModal boardId={detailId} onClose={() => setDetailId(null)} />
    </div>
  );
}

function BoardDetailModal({
  boardId,
  onClose,
}: {
  boardId: number | null;
  onClose: () => void;
}) {
  const open = boardId != null && boardId > 0;
  const q = useAdminBoard(open ? boardId : null);
  const d = q.data;

  return (
    <Modal open={open} onClose={onClose} title="게시글 상세">
      {q.isLoading && <p className="py-4 text-center text-sm text-slate-500">불러오는 중...</p>}
      {q.isError && <p className="py-4 text-center text-sm text-red-500">불러오지 못했습니다.</p>}
      {d && (
        <div className="space-y-3">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <span
                className={`chip ${
                  d.completed
                    ? 'bg-green-100 text-green-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {d.completed ? '완료' : '임시저장'}
              </span>
              <span className="chip">
                {d.currentPerson}/{d.maxPerson}명
              </span>
            </div>
            <h3 className="text-base font-semibold">{d.title}</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              작성자: {d.writerNickname} · {dayjs(d.createdAt).format('YYYY.MM.DD HH:mm')}
            </p>
            {d.gameStartDate && (
              <p className="mt-0.5 text-xs text-slate-500">
                경기: {dayjs(d.gameStartDate).format('YYYY.MM.DD HH:mm')}
                {d.location ? ` · ${d.location}` : ''}
              </p>
            )}
          </div>
          <p className="whitespace-pre-wrap rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
            {d.content}
          </p>
          <div>
            <h4 className="mb-2 text-xs font-semibold text-slate-500">
              신청자 ({d.enrollments?.length ?? 0})
            </h4>
            {!d.enrollments || d.enrollments.length === 0 ? (
              <p className="text-sm text-slate-400">신청자가 없습니다.</p>
            ) : (
              <ul className="space-y-2">
                {d.enrollments.map((e) => (
                  <li
                    key={e.enrollId}
                    className="flex items-center gap-3 rounded-md border border-slate-100 p-2"
                  >
                    <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-slate-200">
                      {e.profileImageUrl ? (
                        <img
                          src={e.profileImageUrl}
                          alt={e.nickName}
                          className="h-full w-full object-cover"
                          onError={(ev) => {
                            (ev.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{e.nickName}</p>
                      <p className="truncate text-xs text-slate-500">
                        {[e.clubName, e.email].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <span className="chip">{e.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

// ============================================================
// Shared helpers
// ============================================================

function EmptyState({ message }: { message: string }) {
  return (
    <div className="card text-center text-sm text-slate-500">{message}</div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="card text-center text-sm text-red-500">{message}</div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="card animate-pulse">
          <div className="mb-2 h-4 w-1/3 rounded bg-slate-200" />
          <div className="h-4 w-full rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

function useInfiniteSentinel(q: {
  hasNextPage: boolean | undefined;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && q.hasNextPage && !q.isFetchingNextPage) {
          q.fetchNextPage();
        }
      },
      { rootMargin: '200px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [q]);
  return ref;
}
