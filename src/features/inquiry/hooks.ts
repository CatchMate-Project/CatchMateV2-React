import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchInquiries } from './api';
import { useIsAuthenticated } from '@/stores/authStore';

export function useInquiries() {
  const isAuth = useIsAuthenticated();
  return useInfiniteQuery({
    queryKey: ['inquiries'],
    enabled: isAuth,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchInquiries(pageParam as number),
    getNextPageParam: (last) => (last.hasNext ? last.pageNumber + 1 : undefined),
  });
}
