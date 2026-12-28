import { useNavigate, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { useQuery } from '@tanstack/react-query';
import { fetchNoticeDetail } from '@/features/notice/api';

export default function NoticeDetailPage() {
  const { noticeId } = useParams<{ noticeId: string }>();
  const navigate = useNavigate();
  const id = Number(noticeId);
  const q = useQuery({
    queryKey: ['notice', id],
    queryFn: () => fetchNoticeDetail(id),
    enabled: Number.isFinite(id) && id > 0,
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <button
        onClick={() => navigate(-1)}
        className="mb-3 text-sm text-slate-500 hover:text-slate-800"
      >
        ← 공지 목록
      </button>

      {q.isLoading && (
        <div className="card animate-pulse">
          <div className="mb-3 h-6 w-2/3 rounded bg-slate-200" />
          <div className="h-24 w-full rounded bg-slate-100" />
        </div>
      )}

      {q.isError && (
        <div className="card text-center text-sm text-red-500">
          공지를 불러오지 못했습니다.
        </div>
      )}

      {q.data && (
        <article className="card">
          <h1 className="text-lg font-bold">{q.data.title}</h1>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
            <span>{q.data.writerNickname}</span>
            <span>·</span>
            <span>{dayjs(q.data.createdAt).format('YYYY.MM.DD HH:mm')}</span>
          </div>
          <div className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
            {q.data.content}
          </div>
        </article>
      )}
    </div>
  );
}
