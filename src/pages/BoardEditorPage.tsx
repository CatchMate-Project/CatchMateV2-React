import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import {
  createBoard,
  fetchBoardDetail,
  fetchTempBoard,
  updateBoard,
  type BoardTempDetail,
} from '@/features/board/api';
import { useClubs } from '@/features/club/hooks';
import { Modal } from '@/components/Modal';
import { GameSelector } from '@/components/board/GameSelector';
import { MaxPersonPicker } from '@/components/board/MaxPersonPicker';
import { TeamPicker } from '@/components/team/TeamPicker';
import { toast } from '@/stores/toastStore';
import { getErrorCode, getErrorMessage } from '@/lib/axios';
import { resolveTeam } from '@/lib/kbo';
import type { BoardDetail, Game } from '@/types/api';

const AGE_OPTIONS = ['10대', '20대', '30대', '40대', '50대 이상'] as const;
const GENDER_OPTIONS = ['ANY', 'M', 'F'] as const;
const GENDER_LABEL: Record<(typeof GENDER_OPTIONS)[number], string> = {
  ANY: '무관',
  M: '남성',
  F: '여성',
};

const RECRUIT_OPTIONS = ['APPROVAL', 'FIRST_COME'] as const;
const RECRUIT_LABEL: Record<(typeof RECRUIT_OPTIONS)[number], string> = {
  APPROVAL: '승인제',
  FIRST_COME: '⚡ 선착순',
};

// 최대 인원 상한 (작성자 포함). 선착순 상한은 서버도 검증한다.
const MAX_PERSON: Record<(typeof RECRUIT_OPTIONS)[number], number> = {
  APPROVAL: 10,
  FIRST_COME: 100,
};

const schema = z.object({
  title: z.string().trim().min(1, '제목을 입력하세요').max(60, '60자 이내'),
  content: z.string().trim().min(1, '내용을 입력하세요'),
  maxPerson: z.coerce.number().int().min(2, '2명 이상'),
  cheerClubId: z.coerce.number().int().positive('응원 구단을 선택하세요'),
  preferredGender: z.enum(GENDER_OPTIONS),
  preferredAgeRange: z.array(z.string()).default([]),
  gameId: z.coerce.number().int().positive('경기를 선택하세요'),
  recruitType: z.enum(RECRUIT_OPTIONS),
  firstComeOpenAt: z.string(),
}).refine((v) => v.recruitType !== 'FIRST_COME' || v.firstComeOpenAt !== '', {
  path: ['firstComeOpenAt'],
  message: '오픈 시각을 선택하세요',
}).superRefine((v, ctx) => {
  const max = MAX_PERSON[v.recruitType];
  if (v.maxPerson > max) {
    ctx.addIssue({ code: 'custom', path: ['maxPerson'], message: `${max}명 이하` });
  }
});

type FormValues = z.infer<typeof schema>;

const DEFAULTS: FormValues = {
  title: '',
  content: '',
  maxPerson: 2,
  cheerClubId: 0,
  preferredGender: 'ANY',
  preferredAgeRange: [],
  gameId: 0,
  recruitType: 'APPROVAL',
  firstComeOpenAt: '',
};

function mapDetailToForm(detail: BoardDetail | BoardTempDetail): Partial<FormValues> {
  const anyDetail = detail as Partial<BoardDetail> & {
    gameResponse?: BoardDetail['game'];
  };
  const game = anyDetail.game ?? anyDetail.gameResponse;
  return {
    title: detail.title ?? '',
    content: detail.content ?? '',
    maxPerson: detail.maxPerson ?? 2,
    cheerClubId: detail.cheerClub?.clubId ?? 0,
    preferredGender:
      (detail.preferredGender as FormValues['preferredGender']) &&
      GENDER_OPTIONS.includes(detail.preferredGender as (typeof GENDER_OPTIONS)[number])
        ? (detail.preferredGender as FormValues['preferredGender'])
        : 'ANY',
    preferredAgeRange: detail.preferredAgeRange ?? [],
    gameId: game?.gameId ?? 0,
    recruitType: detail.firstComeOpenAt ? 'FIRST_COME' : 'APPROVAL',
    firstComeOpenAt: detail.firstComeOpenAt ?? '',
  };
}

export default function BoardEditorPage() {
  const { boardId: boardIdParam } = useParams<{ boardId: string }>();
  const isEdit = Boolean(boardIdParam);
  const boardId = Number(boardIdParam);
  const navigate = useNavigate();

  const clubsQuery = useClubs();
  const qc = useQueryClient();
  const [tempCandidate, setTempCandidate] = useState<BoardTempDetail | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: DEFAULTS,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (isEdit) {
          const detail = await fetchBoardDetail(boardId);
          if (!cancelled) {
            reset({ ...DEFAULTS, ...mapDetailToForm(detail) });
            const game = detail.game;
            if (game) setSelectedGame(game);
          }
        } else {
          const temp = await fetchTempBoard();
          if (!cancelled && temp) setTempCandidate(temp);
        }
      } catch (e) {
        toast.error(getErrorMessage(e, '초기 데이터를 불러오지 못했습니다.'));
      } finally {
        if (!cancelled) setLoadingInitial(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, boardId, reset]);

  const submitMut = useMutation({
    mutationFn: async (params: { values: FormValues; completed: boolean }) => {
      const { values, completed } = params;
      const idOrNull = (n: number) => (Number.isFinite(n) && n > 0 ? n : null);
      const strOrNull = (s: string | undefined) => {
        const t = (s ?? '').trim();
        return t ? t : null;
      };

      const payload = {
        title: completed ? values.title.trim() : strOrNull(values.title),
        content: completed ? values.content.trim() : strOrNull(values.content),
        maxPerson: values.maxPerson,
        cheerClubId: completed ? values.cheerClubId : idOrNull(values.cheerClubId),
        preferredGender: values.preferredGender,
        preferredAgeRange: values.preferredAgeRange,
        completed,
        gameId: idOrNull(values.gameId),
      };
      if (isEdit) return updateBoard(boardId, payload);
      return createBoard({
        ...payload,
        firstComeOpenAt: values.recruitType === 'FIRST_COME' ? values.firstComeOpenAt : null,
      });
    },
    onSuccess: async (res, vars) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['board', res.boardId] }),
        qc.invalidateQueries({ queryKey: ['boards'] }),
      ]);
      if (vars.completed) {
        toast.success(isEdit ? '게시글이 수정되었습니다.' : '게시글이 등록되었습니다.');
        navigate(`/board/${res.boardId}`, { replace: true });
      } else {
        toast.success('임시저장 되었습니다.');
        navigate('/', { replace: true });
      }
    },
    onError: (e) => {
      const code = getErrorCode(e);
      if (code === 'BOARD_CANNOT_UPDATE_AFTER_ENROLL') {
        toast.error('참여 인원이 있어 수정할 수 없습니다.');
      } else if (code === 'BOARD_UPDATE_BAD_REQUEST') {
        toast.error('본인 글만 수정할 수 있습니다.');
      } else {
        toast.error(getErrorMessage(e));
      }
    },
  });

  const onSubmit = (values: FormValues) =>
    submitMut.mutate({ values, completed: true });

  const onSaveDraft = () =>
    submitMut.mutate({ values: getValues(), completed: false });

  const acceptTemp = () => {
    if (!tempCandidate) return;
    reset({ ...DEFAULTS, ...mapDetailToForm(tempCandidate) });
    const game = tempCandidate.game ?? tempCandidate.gameResponse;
    if (game) setSelectedGame(game);
    setTempCandidate(null);
    toast.info('임시저장 글을 불러왔습니다.');
  };

  const dismissTemp = () => setTempCandidate(null);

  const watchedAges = watch('preferredAgeRange') ?? [];
  const cheerId = watch('cheerClubId');
  const isFirstCome = watch('recruitType') === 'FIRST_COME';

  const clubOptions = useMemo(() => clubsQuery.data ?? [], [clubsQuery.data]);

  // 응원 구단 후보 = 현재 선택된 홈팀 + 원정팀
  const cheerCandidates = useMemo(() => {
    if (!selectedGame) return [];
    return clubOptions.filter((c) =>
      [selectedGame.homeClub.clubId, selectedGame.awayClub.clubId].includes(c.clubId)
    );
  }, [clubOptions, selectedGame]);

  // 홈/원정이 바뀌어 cheerClubId가 후보에 없으면 초기화
  useEffect(() => {
    const id = Number(cheerId);
    if (!id) return;
    if (!cheerCandidates.some((c) => c.clubId === id)) {
      setValue('cheerClubId', 0, { shouldValidate: false, shouldDirty: true });
    }
  }, [cheerCandidates, cheerId, setValue]);

  if (loadingInitial) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6">
        <div className="card animate-pulse">
          <div className="mb-3 h-6 w-1/3 rounded bg-slate-200" />
          <div className="h-40 w-full rounded bg-slate-100" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pb-32 pt-6">
      <h1 className="mb-1 text-xl font-bold">
        {isEdit ? '게시글 수정' : '직관 메이트 모집글 작성'}
      </h1>
      <p className="mb-6 text-sm text-slate-500">
        함께 가고 싶은 경기와 분위기를 자세히 적어주세요
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Section title="경기 정보">
          <Controller
            control={control}
            name="gameId"
            render={({ field }) => (
              <GameSelector
                clubs={clubOptions}
                value={field.value}
                selectedGame={selectedGame}
                onChange={(game) => {
                  field.onChange(game ? game.gameId : 0);
                  setSelectedGame(game);
                }}
              />
            )}
          />
          {errors.gameId && <FieldError msg={errors.gameId.message} />}
        </Section>

        <Section title="모집 정보">
          <div>
            <label className="label">제목</label>
            <input
              className="input"
              placeholder="예: 7/12 LG vs 두산 같이 가실 분"
              {...register('title')}
            />
            {errors.title && <FieldError msg={errors.title.message} />}
          </div>
          <div>
            <label className="label">내용</label>
            <textarea
              className="input min-h-[140px]"
              placeholder="응원 스타일, 만남 시간, 좌석 위치 등 자유롭게"
              {...register('content')}
            />
            {errors.content && <FieldError msg={errors.content.message} />}
          </div>
          <div>
            <label className="label">최대 인원</label>
            <Controller
              control={control}
              name="maxPerson"
              render={({ field }) =>
                isFirstCome ? (
                  <>
                    <input
                      type="number"
                      min={2}
                      inputMode="numeric"
                      aria-label="최대 인원"
                      className="input"
                      value={field.value}
                      onChange={field.onChange}
                    />
                    <p className="mt-1 text-xs text-slate-400">
                      본인 포함 2~{MAX_PERSON.FIRST_COME}명
                    </p>
                  </>
                ) : (
                  <MaxPersonPicker
                    value={Number(field.value) || 2}
                    onChange={(n) => field.onChange(n)}
                    max={MAX_PERSON.APPROVAL}
                  />
                )
              }
            />
            {errors.maxPerson && <FieldError msg={errors.maxPerson.message} />}
          </div>
          <div>
            <label className="label">응원 구단</label>
            <Controller
              control={control}
              name="cheerClubId"
              render={({ field }) => (
                <TeamPicker
                  options={cheerCandidates}
                  value={Number(field.value) || 0}
                  onChange={(id) => field.onChange(id)}
                  columns={2}
                  emptyHint="홈/원정팀을 먼저 선택하세요"
                />
              )}
            />
            {errors.cheerClubId && <FieldError msg={errors.cheerClubId.message} />}
          </div>
          {isEdit ? (
            isFirstCome && (
              <p className="text-xs text-slate-500">
                ⚡ 선착순 모집 · {dayjs(getValues('firstComeOpenAt')).format('YYYY.MM.DD HH:mm')} 오픈
                (모집 방식과 오픈 시각은 바꿀 수 없어요)
              </p>
            )
          ) : (
            <div>
              <label className="label">모집 방식</label>
              <div className="flex gap-2">
                {RECRUIT_OPTIONS.map((r) => (
                  <label
                    key={r}
                    className="flex flex-1 cursor-pointer items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand/10 has-[:checked]:text-brand"
                  >
                    <input
                      type="radio"
                      value={r}
                      {...register('recruitType', {
                        // 승인제는 상한이 낮다. 선착순에서 넣은 큰 값이 남지 않게 줄인다.
                        onChange: (e) => {
                          if (e.target.value === 'APPROVAL') {
                            setValue(
                              'maxPerson',
                              Math.min(Number(getValues('maxPerson')) || 2, MAX_PERSON.APPROVAL),
                            );
                          }
                        },
                      })}
                      className="hidden"
                    />
                    {RECRUIT_LABEL[r]}
                  </label>
                ))}
              </div>
              {isFirstCome && (
                <div className="mt-3">
                  <label className="label" htmlFor="firstComeOpenAt">
                    오픈 시각
                  </label>
                  <input
                    id="firstComeOpenAt"
                    type="datetime-local"
                    className="input"
                    {...register('firstComeOpenAt')}
                  />
                  {errors.firstComeOpenAt && <FieldError msg={errors.firstComeOpenAt.message} />}
                  <p className="mt-1 text-xs text-slate-400">
                    이 시각부터 승인 없이 먼저 참여한 순서대로 확정돼요. 등록한 뒤에는 바꿀 수 없어요.
                  </p>
                </div>
              )}
            </div>
          )}
        </Section>

        <Section title="선호 메이트">
          <div>
            <label className="label">성별</label>
            <div className="flex gap-2">
              {GENDER_OPTIONS.map((g) => (
                <label
                  key={g}
                  className="flex flex-1 cursor-pointer items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand/10 has-[:checked]:text-brand"
                >
                  <input
                    type="radio"
                    value={g}
                    {...register('preferredGender')}
                    className="hidden"
                  />
                  {GENDER_LABEL[g]}
                </label>
              ))}
            </div>
          </div>
          <Controller
            control={control}
            name="preferredAgeRange"
            render={({ field }) => (
              <div>
                <label className="label">연령대 (복수 선택)</label>
                <div className="flex flex-wrap gap-2">
                  {AGE_OPTIONS.map((age) => {
                    const active = field.value?.includes(age);
                    return (
                      <button
                        type="button"
                        key={age}
                        onClick={() => {
                          const next = active
                            ? field.value.filter((v) => v !== age)
                            : [...field.value, age];
                          field.onChange(next);
                        }}
                        className={`rounded-full px-3 py-1 text-xs transition ${
                          active
                            ? 'bg-brand text-white'
                            : 'border border-slate-300 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {age}
                      </button>
                    );
                  })}
                </div>
                {watchedAges.length === 0 && (
                  <p className="mt-1 text-xs text-slate-400">선택하지 않으면 무관으로 처리돼요</p>
                )}
              </div>
            )}
          />
        </Section>

        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-2xl gap-2">
            {/* 서버의 임시저장 응답에 오픈 시각이 없어, 선착순은 저장해도 불러올 때 승인제로 바뀐다. */}
            {!isEdit && !isFirstCome && (
              <button
                type="button"
                onClick={onSaveDraft}
                disabled={submitMut.isPending || (!isDirty && !tempCandidate)}
                className="btn-secondary h-12 flex-1 text-base"
              >
                임시저장
              </button>
            )}
            <button
              type="submit"
              disabled={submitMut.isPending}
              className="btn-primary h-12 flex-[2] text-base"
            >
              {submitMut.isPending ? '저장 중...' : isEdit ? '수정 완료' : '등록하기'}
            </button>
          </div>
        </div>
      </form>

      <Modal
        open={Boolean(tempCandidate)}
        onClose={dismissTemp}
        title="임시저장된 글이 있어요"
        footer={
          <>
            <button className="btn-secondary" onClick={dismissTemp}>
              새로 작성
            </button>
            <button className="btn-primary" onClick={acceptTemp}>
              이어서 작성
            </button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          <span className="font-medium text-slate-900">
            {tempCandidate?.title?.trim() || '제목 없음'}
          </span>
          <br />
          마지막으로 작성하던 내용을 불러올까요?
        </p>
      </Modal>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card space-y-4">
      <h2 className="text-sm font-semibold text-slate-500">{title}</h2>
      {children}
    </section>
  );
}

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p className="mt-1 text-xs text-red-500">{msg}</p>;
}
