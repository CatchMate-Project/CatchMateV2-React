import { api } from '@/lib/axios';
import type { Game } from '@/types/api';

export type FetchGamesParams = {
  gameDate?: string;
  clubId?: number;
};

export async function fetchGames(params: FetchGamesParams): Promise<Game[]> {
  const search = new URLSearchParams();
  if (params.gameDate) {
    search.append('gameDate', params.gameDate);
  }
  if (params.clubId) {
    search.append('clubId', String(params.clubId));
  }

  const queryString = search.toString();
  const url = `/api/games${queryString ? `?${queryString}` : ''}`;
  const { data } = await api.get<Game[]>(url);
  return data;
}
