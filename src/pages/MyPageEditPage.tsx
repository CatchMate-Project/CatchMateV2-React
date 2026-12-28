import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMe } from '@/features/user/hooks';
import { useClubs } from '@/features/club/hooks';
import { updateProfile } from '@/features/user/api';
import { toast } from '@/stores/toastStore';
import { getErrorMessage } from '@/lib/axios';
import { TeamPicker } from '@/components/team/TeamPicker';
import { WatchStylePicker } from '@/components/user/WatchStylePicker';

const schema = z.object({
  nickName: z.string().min(2, '2자 이상').max(10, '10자 이내'),
  favoriteClubId: z.coerce.number().int().positive(),
  watchStyle: z.string().max(100).optional().or(z.literal('')),
});

type FormValues = z.infer<typeof schema>;

export default function MyPageEditPage() {
  const me = useMe();
  const clubs = useClubs();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      nickName: '',
      favoriteClubId: 0,
      watchStyle: '',
    },
  });

  useEffect(() => {
    if (me.data) {
      reset({
        nickName: me.data.nickName,
        favoriteClubId: me.data.club?.clubId ?? 0,
        watchStyle: me.data.watchStyle ?? '',
      });
    }
  }, [me.data, reset]);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const mut = useMutation({
    mutationFn: (values: FormValues) =>
      updateProfile(
        {
          nickName: values.nickName,
          favoriteClubId: values.favoriteClubId,
          watchStyle: values.watchStyle?.trim() ? values.watchStyle : undefined,
        },
        file,
      ),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['me'] }),
        qc.invalidateQueries({ queryKey: ['boards'] }),
        qc.invalidateQueries({ queryKey: ['chatRooms'] }),
        qc.invalidateQueries({ queryKey: ['enrolls'] }),
      ]);
      toast.success('프로필이 수정되었습니다.');
      navigate('/mypage', { replace: true });
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const currentImage = preview ?? me.data?.profileImageUrl;

  return (
    <div className="mx-auto max-w-md px-4 py-6">
      <p className="text-xs font-bold uppercase tracking-widest text-brand">
        Profile
      </p>
      <h1 className="mb-6 font-display text-3xl uppercase tracking-tight text-slate-900 dark:text-white">
        프로필 수정
      </h1>

      <form onSubmit={handleSubmit((v) => mut.mutate(v))} className="card space-y-5">
        <div className="flex flex-col items-center">
          <div className="h-24 w-24 overflow-hidden rounded-full bg-slate-200 ring-4 ring-brand/20 dark:bg-slate-700">
            {currentImage && (
              <img
                src={currentImage}
                alt="profile"
                className="h-full w-full object-cover"
              />
            )}
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary mt-3 text-xs"
          >
            📷 사진 변경
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setFile(f);
            }}
          />
          {file && (
            <button
              type="button"
              onClick={() => setFile(null)}
              className="mt-1 text-xs text-slate-400 hover:underline dark:text-slate-500"
            >
              새 사진 취소
            </button>
          )}
        </div>

        <div>
          <label className="label">닉네임</label>
          <input className="input" {...register('nickName')} />
          {errors.nickName && (
            <p className="mt-1 text-xs text-red-500">{errors.nickName.message}</p>
          )}
        </div>

        <div>
          <label className="label">응원 구단</label>
          <Controller
            control={control}
            name="favoriteClubId"
            render={({ field }) => (
              <TeamPicker
                options={clubs.data ?? []}
                value={Number(field.value) || 0}
                onChange={(id) => field.onChange(id)}
                emptyHint={clubs.isLoading ? '불러오는 중...' : undefined}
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

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-secondary flex-1"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={mut.isPending}
            className="btn-primary flex-[2]"
          >
            {mut.isPending ? '저장 중...' : '저장'}
          </button>
        </div>
      </form>
    </div>
  );
}
