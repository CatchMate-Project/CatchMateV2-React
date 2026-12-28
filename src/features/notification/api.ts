import { api } from '@/lib/axios';
import type { CursorPagedResponse, Notification } from '@/types/api';

export type UnreadNotificationResponse = { hasUnread: boolean };

export async function fetchNotifications(
  cursor: string | null,
  size = 10,
): Promise<CursorPagedResponse<Notification>> {
  const params: Record<string, string | number> = { size };
  if (cursor) params.cursor = cursor;
  const { data } = await api.get<CursorPagedResponse<Notification>>('/api/notifications', {
    params,
  });
  return data;
}

export async function fetchUnreadNotification(): Promise<UnreadNotificationResponse> {
  const { data } = await api.get<UnreadNotificationResponse>('/api/notifications/unread');
  return data;
}

export async function fetchNotificationDetail(
  notificationId: number,
): Promise<Notification> {
  const { data } = await api.get<Notification>(`/api/notifications/${notificationId}`);
  return data;
}

export async function deleteNotification(notificationId: number): Promise<void> {
  await api.delete(`/api/notifications/${notificationId}`);
}

export async function readNotification(notificationId: number): Promise<void> {
  await api.post(`/api/notifications/${notificationId}/read`);
}

export async function readAllNotifications(): Promise<{ updatedCount: number }> {
  const { data } = await api.post<{ updatedCount: number }>(
    '/api/notifications/read-all',
  );
  return data;
}
