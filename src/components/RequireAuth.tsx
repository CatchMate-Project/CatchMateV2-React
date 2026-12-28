import { Navigate, useLocation } from 'react-router-dom';
import { useAuthReady, useIsAuthenticated } from '@/stores/authStore';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const ready = useAuthReady();
  const loggedIn = useIsAuthenticated();

  if (!ready) return null;
  if (!loggedIn) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}
