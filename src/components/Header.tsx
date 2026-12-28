import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuthReady, useIsAuthenticated } from '@/stores/authStore';
import { useUnreadEnrollCount } from '@/features/enroll/hooks';
import { useChatRooms } from '@/features/chat/hooks';
import { useUnreadNotification } from '@/features/notification/hooks';
import { useMe } from '@/features/user/hooks';
import { Logo } from '@/components/Logo';

export function Header() {
  const ready = useAuthReady();
  const loggedIn = useIsAuthenticated();
  const location = useLocation();
  const enrollCountQuery = useUnreadEnrollCount();
  const enrollCount = enrollCountQuery.data ?? 0;
  const meQuery = useMe();
  const isAdmin = meQuery.data?.authority === 'ROLE_ADMIN';

  const activeRoomId = (() => {
    const m = location.pathname.match(/^\/chat\/(\d+)$/);
    return m ? Number(m[1]) : null;
  })();

  const chatRoomsQuery = useChatRooms();
  const chatUnread = (chatRoomsQuery.data?.pages ?? [])
    .flatMap((p) => p.content)
    .filter((r) => r.chatRoomId !== activeRoomId && r.board != null)
    .reduce((sum, r) => sum + (r.unreadCount ?? 0), 0);

  const unreadNotiQuery = useUnreadNotification();
  const hasUnreadNoti = !!unreadNotiQuery.data?.hasUnread;

  const onAuthPage =
    location.pathname === '/login' ||
    location.pathname === '/signup' ||
    location.pathname === '/auth/callback';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-stadium-950/90 text-white backdrop-blur supports-[backdrop-filter]:bg-stadium-950/70">
      <div className="ground-lines absolute inset-0 opacity-50" aria-hidden />
      <div className="relative mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
          <Logo size={32} className="shadow-glow-team rounded-lg" />
          <span className="hidden font-display text-2xl uppercase sm:inline">
            Catchmate
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm sm:gap-2">
          {ready && !onAuthPage &&
            (loggedIn ? (
              <>
                <Tab to="/" label="피드" />
                <Tab to="/enrolls" label="신청함" badge={enrollCount} />
                <Tab to="/chat" label="채팅" badge={chatUnread} />
                <BellTab to="/notifications" hasUnread={hasUnreadNoti} />
                <Tab to="/mypage" label="마이" />
                {isAdmin && <Tab to="/admin" label="관리자" />}
              </>
            ) : (
              <Link to="/login" className="btn-primary px-3 py-1.5">
                로그인
              </Link>
            ))}
        </nav>
      </div>
    </header>
  );
}

function BellTab({ to, hasUnread }: { to: string; hasUnread: boolean }) {
  return (
    <NavLink
      to={to}
      aria-label="알림"
      className={({ isActive }) =>
        `nav-link relative inline-flex items-center justify-center ${
          isActive ? 'bg-white/10 text-white' : ''
        }`
      }
    >
      <span className="text-base leading-none">🔔</span>
      {hasUnread && (
        <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500 ring-2 ring-stadium-950" />
      )}
    </NavLink>
  );
}

function Tab({
  to,
  label,
  badge,
}: {
  to: string;
  label: string;
  badge?: number;
}) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `nav-link relative inline-flex whitespace-nowrap ${isActive ? 'bg-white/10 text-white' : ''}`
      }
    >
      {label}
      {badge && badge > 0 ? (
        <span className="absolute -right-3 -top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow">
          {badge > 99 ? '99+' : badge}
        </span>
      ) : null}
    </NavLink>
  );
}
