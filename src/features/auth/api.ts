import { api } from '@/lib/axios';
import type {
  NicknameCheckResponse,
  UserRegisterRequest,
  UserRegisterResponse,
} from '@/types/api';

export async function checkNickname(nickName: string): Promise<NicknameCheckResponse> {
  const { data } = await api.get<NicknameCheckResponse>('/api/users/nickname-availability', {
    params: { nickName },
  });
  return data;
}

export async function registerAdditionalInfo(
  req: UserRegisterRequest,
): Promise<UserRegisterResponse> {
  const { data } = await api.post<UserRegisterResponse>(
    '/api/oauth/signup',
    req,
  );
  return data;
}
