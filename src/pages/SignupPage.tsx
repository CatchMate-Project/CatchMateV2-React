import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { checkNickname, registerAdditionalInfo } from '@/features/auth/api';
import { useClubs } from '@/features/club/hooks';
import { auth } from '@/stores/authStore';
import { getErrorMessage } from '@/lib/axios';
import { toast } from '@/stores/toastStore';
import { BirthDatePicker } from '@/components/auth/BirthDatePicker';
import { TeamPicker } from '@/components/team/TeamPicker';
import { WatchStylePicker } from '@/components/user/WatchStylePicker';

const schema = z.object({
  nickName: z.string().min(2, '2자 이상').max(10, '10자 이내'),
  gender: z.enum(['M', 'F']),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD'),
  favoriteClubId: z.coerce.number().int().positive('응원 구단을 선택하세요'),
  watchStyle: z.string().max(100).optional().or(z.literal('')),
});

type FormValues = z.infer<typeof schema>;

export default function SignupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const clubsQuery = useClubs();
  const [nickStatus, setNickStatus] = useState<'idle' | 'checking' | 'ok' | 'dup'>('idle');
  const [submitting, setSubmitting] = useState(false);

  // URLSearchParams.get() can convert '+' to spaces. If the token is a JWT or Base64, we must preserve it.
  const signupToken = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    let token = params.get('signup_token');
    // If it was passed via hash in AuthCallback and reconstructed, it might be in the query now.
    // However, window.location.search raw string is safer for Base64.
    const rawSearch = window.location.search;
    const match = rawSearch.match(/[?&]signup_token=([^&]+)/);
    if (match) {
      // Decode URI component but do NOT replace '+' with space manually like URLSearchParams does
      token = decodeURIComponent(match[1]);
    }
    return token;
  }, [searchParams]);

  useEffect(() => {
    if (!signupToken) {
      toast.error('잘못된 접근입니다. 다시 로그인해주세요.');
      navigate('/login', { replace: true });
    }
  }, [signupToken, navigate]);

  const {
    control,
    register,
    handleSubmit,
    setError,
    clearErrors,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      gender: 'M',
      watchStyle: '',
    },
  });

  const nickName = watch('nickName');

  useEffect(() => {
    setNickStatus('idle');
  }, [nickName]);

  const handleNickBlur = async () => {
    if (!nickName || nickName.length < 2 || nickName.length > 10) return;
    setNickStatus('checking');
    try {
      const res = await checkNickname(nickName);
      if (res.available) {
        setNickStatus('ok');
        clearErrors('nickName');
      } else {
        setNickStatus('dup');
        setError('nickName', { message: '이미 사용 중인 닉네임입니다' });
      }
    } catch {
      setNickStatus('idle');
    }
  };

  const onSubmit = async (values: FormValues) => {
    if (!signupToken) return;
    if (nickStatus === 'idle' || nickStatus === 'checking') {
      toast.info('닉네임 중복 확인이 필요합니다.');
      return;
    }
    if (nickStatus === 'dup') {
      setError('nickName', { message: '이미 사용 중인 닉네임입니다' });
      return;
    }
    setSubmitting(true);
    try {
      const res = await registerAdditionalInfo({
        signupToken,
        gender: values.gender,
        nickName: values.nickName,
        birthDate: values.birthDate,
        favoriteClubId: values.favoriteClubId,
        watchStyle: values.watchStyle?.trim() ? values.watchStyle : undefined,
      });
      auth.setAccessToken(res.accessToken);
      auth.setReady();
      toast.success('회원가입이 완료되었습니다.');
      navigate('/', { replace: true });
    } catch (e) {
      toast.error(getErrorMessage(e, '가입에 실패했습니다.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <h1 className="mb-1 text-2xl font-bold">추가 정보 입력</h1>
      <p className="mb-6 text-sm text-slate-500">
        프로필을 완성하면 메이트 매칭이 더 정확해져요
      </p>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label">닉네임 (2~10자)</label>
          <input
            className="input"
            {...register('nickName', { onBlur: handleNickBlur })}
            placeholder="닉네임"
          />
          <div className="mt-1 text-xs">
            {nickStatus === 'checking' && <span className="text-slate-500">확인 중...</span>}
            {nickStatus === 'ok' && !errors.nickName && (
              <span className="text-green-600">사용 가능한 닉네임이에요</span>
            )}
            {errors.nickName && <span className="text-red-500">{errors.nickName.message}</span>}
          </div>
        </div>

        <div>
          <label className="label">성별</label>
          <div className="flex gap-2">
            {(['M', 'F'] as const).map((g) => (
              <label
                key={g}
                className="flex flex-1 cursor-pointer items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand/10 has-[:checked]:text-brand dark:border-slate-700"
              >
                <input type="radio" value={g} {...register('gender')} className="hidden" />
                {g === 'M' ? '남성' : '여성'}
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="label">생년월일</label>
          <Controller
            control={control}
            name="birthDate"
            render={({ field }) => (
              <BirthDatePicker
                value={field.value ?? ''}
                onChange={field.onChange}
              />
            )}
          />
          {errors.birthDate && (
            <p className="mt-1 text-xs text-red-500">{errors.birthDate.message}</p>
          )}
        </div>

        <div>
          <label className="label">응원 구단</label>
          <Controller
            control={control}
            name="favoriteClubId"
            render={({ field }) => (
              <TeamPicker
                options={clubsQuery.data ?? []}
                value={Number(field.value) || 0}
                onChange={(id) => field.onChange(id)}
              />
            )}
          />
          {errors.favoriteClubId && (
            <p className="mt-1 text-xs text-red-500">{errors.favoriteClubId.message}</p>
          )}
        </div>

        <div>
          <label className="label">관전 스타일 (선택)</label>
          <Controller
            control={control}
            name="watchStyle"
            render={({ field }) => (
              <WatchStylePicker
                value={field.value}
                onChange={(v) => field.onChange(v)}
              />
            )}
          />
        </div>

        <button type="submit" disabled={submitting} className="btn-primary h-12 w-full text-base">
          {submitting ? '가입 중...' : '가입 완료'}
        </button>
      </form>
    </div>
  );
}
