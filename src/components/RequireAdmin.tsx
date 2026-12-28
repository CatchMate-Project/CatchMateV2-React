import { Navigate } from 'react-router-dom';
import { useMe } from '@/features/user/hooks';

export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { data: me, isLoading } = useMe();
  if (isLoading) return null;
  if (!me || me.authority !== 'ROLE_ADMIN') {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}
