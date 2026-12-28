import { api } from '@/lib/axios';
import type { ReportRequest } from '@/types/api';

export async function submitReport(
  req: ReportRequest,
): Promise<{ reportId: number; createdAt: string }> {
  const { data } = await api.post('/api/reports', req);
  return data;
}
