import { useQuery } from '@tanstack/react-query';
import { fetchMe, fetchUserProfile } from './api';
import { useIsAuthenticated } from '@/stores/authStore';

export function useMe() {
  const isAuth = useIsAuthenticated();
  return useQuery({
    queryKey: ['me'],
    queryFn: fetchMe,
    enabled: isAuth,
    staleTime: 5 * 60 * 1000,
  });
}

export function useUserProfile(userId: number | null | undefined) {
  return useQuery({
    queryKey: ['user', userId],
    queryFn: () => fetchUserProfile(userId as number),
    enabled: Number.isFinite(userId) && (userId as number) > 0,
    staleTime: 60 * 1000,
  });
}
