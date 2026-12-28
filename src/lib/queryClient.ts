import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      // 화면 진입(마운트)·재포커스·재연결 시 항상 fresh 데이터를 받아오도록 자동 갱신 활성화.
      // 개별 쿼리(useMe 등)에서 staleTime을 따로 지정한 곳은 그쪽 설정이 우선 적용됨.
      staleTime: 0,
      refetchOnMount: true,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});
