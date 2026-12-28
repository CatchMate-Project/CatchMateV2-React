import { api } from '@/lib/axios';
import type { Club } from '@/types/api';

export async function fetchClubs(): Promise<Club[]> {
  const { data } = await api.get<Club[]>('/api/clubs');
  return data;
}
