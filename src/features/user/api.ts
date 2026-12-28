import { api } from '@/lib/axios';
import type {
  AlarmType,
  BlockedUser,
  OffsetPageResponse,
  PagedResponse,
  User,
  UserAlarmSettings,
} from '@/types/api';
import { toPaged } from '@/lib/paging';

export async function fetchMe(): Promise<User> {
  const { data } = await api.get<User>('/api/users/me');
  return data;
}

export async function fetchUserProfile(userId: number): Promise<User> {
  const { data } = await api.get<User>(`/api/users/${userId}`);
  return data;
}

export type ProfileUpdateRequest = {
  nickName?: string;
  favoriteClubId?: number;
  watchStyle?: string;
};

export async function updateProfile(
  body: ProfileUpdateRequest,
  imageFile: File | null,
): Promise<User> {
  const fd = new FormData();
  fd.append(
    'request',
    new Blob([JSON.stringify(body)], { type: 'application/json' }),
  );
  if (imageFile) fd.append('profileImage', imageFile);
  const { data } = await api.patch<User>('/api/users/me', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function fetchAlarmSettings(): Promise<UserAlarmSettings> {
  const { data } = await api.get<UserAlarmSettings>('/api/users/me/alarms');
  return data;
}

export async function updateAlarmSetting(
  alarmType: AlarmType,
  isEnabled: boolean,
): Promise<{ alarmType: AlarmType; enabled: boolean }> {
  const { data } = await api.patch('/api/users/me/alarms', { alarmType, enabled: isEnabled });
  return data;
}

export async function fetchBlockedUsers(
  page: number,
  size = 10,
): Promise<PagedResponse<BlockedUser>> {
  const { data } = await api.get<OffsetPageResponse<BlockedUser>>('/api/blocks', {
    params: { page, size },
  });
  return toPaged(data);
}

export async function blockUser(targetUserId: number) {
  const { data } = await api.post('/api/blocks', { blockedUserId: targetUserId });
  return data;
}

export async function unblockUser(targetUserId: number) {
  const { data } = await api.delete(`/api/blocks/${targetUserId}`);
  return data;
}

export async function registerFcmToken(fcmToken: string): Promise<void> {
  await api.put('/api/users/me/fcm-token', { fcmToken });
}
