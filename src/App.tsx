import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Header } from './components/Header';
import { Toaster } from './components/Toaster';
import { RequireAuth } from './components/RequireAuth';
import { RequireAdmin } from './components/RequireAdmin';
import { RealtimeProvider } from './providers/RealtimeProvider';
import { auth, useAuthReady, useIsAuthenticated } from './stores/authStore';
import { reissueAccessToken } from './lib/axios';
import { requestFcmToken } from './lib/firebase';
import { registerFcmToken } from './features/user/api';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import AuthCallbackPage from './pages/AuthCallbackPage';
import HomePage from './pages/HomePage';
import BoardDetailPage from './pages/BoardDetailPage';
import BoardEditorPage from './pages/BoardEditorPage';
import EnrollsPage from './pages/EnrollsPage';
import ChatListPage from './pages/ChatListPage';
import ChatRoomPage from './pages/ChatRoomPage';
import MyPage from './pages/MyPage';
import MyPageEditPage from './pages/MyPageEditPage';
import MyPageAlarmsPage from './pages/MyPageAlarmsPage';
import MyPageBlocksPage from './pages/MyPageBlocksPage';
import MyPageInquiriesPage from './pages/MyPageInquiriesPage';
import MyPageBoardsPage from './pages/MyPageBoardsPage';
import NoticesPage from './pages/NoticesPage';
import NoticeDetailPage from './pages/NoticeDetailPage';
import BoardEnrollsPage from './pages/BoardEnrollsPage';
import BookmarksPage from './pages/BookmarksPage';
import UserProfilePage from './pages/UserProfilePage';
import NotificationListPage from './pages/NotificationListPage';
import AdminPage from './pages/AdminPage';

// On hard reload, the in-memory access token is gone but the refresh cookie may still
// be valid. Try one reissue; either succeeds and seeds the access token, or fails and
// leaves the user unauthenticated. Skip on /auth/callback (token comes from URL).
function useAuthBootstrap() {
  useEffect(() => {
    const path = window.location.pathname;
    if (path === '/auth/callback' || path === '/signup' || path === '/login') return;

    let cancelled = false;
    (async () => {
      try {
        await reissueAccessToken();
      } catch {
        auth.clear();
      } finally {
        if (!cancelled) auth.setReady();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
}

function useFcmRegistration() {
  const ready = useAuthReady();
  const loggedIn = useIsAuthenticated();
  
  useEffect(() => {
    if (!ready || !loggedIn) return;
    
    // Only attempt to register if we haven't already done so in this session
    const registered = sessionStorage.getItem('fcm_registered');
    if (registered) return;

    requestFcmToken().then((token) => {
      if (token) {
        registerFcmToken(token)
          .then(() => {
            sessionStorage.setItem('fcm_registered', 'true');
            console.log('FCM Token successfully registered with backend.');
          })
          .catch((err) => console.error('Failed to register FCM token with backend:', err));
      }
    });
  }, [ready, loggedIn]);
}

export default function App() {
  const location = useLocation();
  useAuthBootstrap();
  useFcmRegistration();
  const ready = useAuthReady();
  const loggedIn = useIsAuthenticated();
  const onAuthPage =
    location.pathname === '/login' ||
    location.pathname === '/signup' ||
    location.pathname === '/auth/callback';
  return (
    <div className="min-h-screen bg-stadium-50 text-slate-900 transition-colors dark:bg-stadium-950 dark:text-slate-100">
      {ready && loggedIn && !onAuthPage && <RealtimeProvider />}
      <Header />
      <main>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route
            path="/"
            element={
              <RequireAuth>
                <HomePage />
              </RequireAuth>
            }
          />
          <Route
            path="/board/new"
            element={
              <RequireAuth>
                <BoardEditorPage />
              </RequireAuth>
            }
          />
          <Route
            path="/enrolls"
            element={
              <RequireAuth>
                <EnrollsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/chat"
            element={
              <RequireAuth>
                <ChatListPage />
              </RequireAuth>
            }
          />
          <Route
            path="/chat/:roomId"
            element={
              <RequireAuth>
                <ChatRoomPage />
              </RequireAuth>
            }
          />
          <Route
            path="/mypage"
            element={
              <RequireAuth>
                <MyPage />
              </RequireAuth>
            }
          />
          <Route
            path="/mypage/edit"
            element={
              <RequireAuth>
                <MyPageEditPage />
              </RequireAuth>
            }
          />
          <Route
            path="/mypage/alarms"
            element={
              <RequireAuth>
                <MyPageAlarmsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/mypage/blocks"
            element={
              <RequireAuth>
                <MyPageBlocksPage />
              </RequireAuth>
            }
          />
          <Route
            path="/mypage/inquiries"
            element={
              <RequireAuth>
                <MyPageInquiriesPage />
              </RequireAuth>
            }
          />
          <Route
            path="/mypage/boards"
            element={
              <RequireAuth>
                <MyPageBoardsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/notices"
            element={
              <RequireAuth>
                <NoticesPage />
              </RequireAuth>
            }
          />
          <Route
            path="/notices/:noticeId"
            element={
              <RequireAuth>
                <NoticeDetailPage />
              </RequireAuth>
            }
          />
          <Route
            path="/bookmarks"
            element={
              <RequireAuth>
                <BookmarksPage />
              </RequireAuth>
            }
          />
          <Route
            path="/notifications"
            element={
              <RequireAuth>
                <NotificationListPage />
              </RequireAuth>
            }
          />
          <Route
            path="/users/:userId"
            element={
              <RequireAuth>
                <UserProfilePage />
              </RequireAuth>
            }
          />
          <Route
            path="/board/:boardId/edit"
            element={
              <RequireAuth>
                <BoardEditorPage />
              </RequireAuth>
            }
          />
          <Route
            path="/board/:boardId/enrolls"
            element={
              <RequireAuth>
                <BoardEnrollsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/board/:boardId"
            element={
              <RequireAuth>
                <BoardDetailPage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth>
                <RequireAdmin>
                  <AdminPage />
                </RequireAdmin>
              </RequireAuth>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Toaster />
    </div>
  );
}
