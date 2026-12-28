import { useQuery } from '@tanstack/react-query';
import { fetchClubs } from './api';

export function useClubs() {
  return useQuery({
    queryKey: ['clubs'],
    queryFn: fetchClubs,
    staleTime: 1000 * 60 * 60,
  });
}
