import { useQuery } from '@tanstack/react-query';
import { fetchGames, type FetchGamesParams } from './api';

export function useGames(params: FetchGamesParams) {
  return useQuery({
    queryKey: ['games', params],
    queryFn: () => fetchGames(params),
  });
}
