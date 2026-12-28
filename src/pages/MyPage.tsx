import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { useMe } from '@/features/user/hooks';
import { api } from '@/lib/axios';
import { auth } from '@/stores/authStore';
import { toast } from '@/stores/toastStore';
import { formatWatchStyle } from '@/components/user/WatchStylePicker';

export default function MyPage() {
  const me = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleLogout = async () => {
    try {
      await api.post('/api/auth/logout');
    } catch {
      /* ignore */
    } finally {
      auth.clear();
      queryClient.clear();
      toast.info('로그아웃되었습니다.');
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <p className="text-xs font-bold uppercase tracking-widest text-brand">
        My Locker
      </p>
      <h1 className="mb-4 font-display text-3xl uppercase tracking-tight text-slate-900 dark:text-white">
        마이페이지
      </h1>

      {/* 프로필 카드 */}
      <div className="card mb-4">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-slate-200 ring-2 ring-brand/20 dark:bg-slate-700">
            {me.data?.profileImageUrl ? (
              <img
                src={me.data.profileImageUrl}
                alt={me.data.nickName}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="grid h-full w-full place-items-center text-2xl">⚾</div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold text-slate-900 dark:text-slate-50">
              {me.data?.nickName ?? '...'}
            </h2>
            <p className="truncate text-sm text-slate-500 dark:text-slate-400">
              {me.data?.email ?? ''}
            </p>
            {me.data?.club?.name && (
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-bold text-brand dark:bg-brand/20 dark:text-brand-light">
                🧢 {me.data.club.name} 팬
              </span>
            )}
          </div>
          <Link to="/mypage/edit" className="btn-secondary text-xs">
            편집
          </Link>
        </div>

        {me.data && (
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-4 dark:border-slate-800">
            <Info label="성별" value={me.data.gender === 'M' ? '남성' : '여성'} />
            <Info
              label="생년월일"
              value={dayjs(me.data.birthDate).format('YYYY.MM.DD')}
            />
            <Info
              label="관전 스타일"
              value={formatWatchStyle(me.data.watchStyle) || '입력 안 함'}
            />
            <Info label="응원 구단" value={me.data.club?.name ?? '-'} />
          </div>
        )}
      </div>

      {/* 메뉴 그리드 */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <MenuTile to="/mypage/boards" icon="📝" label="내 모집글" />
        <MenuTile to="/bookmarks" icon="⭐" label="찜한 모집글" />
        <MenuTile to="/mypage/alarms" icon="🔔" label="알림 설정" />
        <MenuTile to="/mypage/blocks" icon="🚫" label="차단 목록" />
        <MenuTile to="/mypage/inquiries" icon="💬" label="1:1 문의" />
        <MenuTile to="/notices" icon="📣" label="공지사항" />
      </div>

      <button
        onClick={handleLogout}
        className="card flex w-full items-center justify-center gap-1 text-sm font-semibold text-red-500 transition hover:bg-red-50 dark:hover:bg-red-900/20"
      >
        로그아웃
      </button>
    </div>
  );
}

function MenuTile({
  to,
  icon,
  label,
}: {
  to: string;
  icon: string;
  label: string;
}) {
  return (
    <Link
      to={to}
      className="card flex flex-col items-start gap-2 transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <span className="text-2xl">{icon}</span>
      <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
        {label}
      </span>
      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
        OPEN →
      </span>
    </Link>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
        {label}
      </div>
      <div className="mt-0.5 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
        {value}
      </div>
    </div>
  );
}
