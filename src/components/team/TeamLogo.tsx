import { useMemo, useState } from 'react';
import { getKboTeam, type KboTeam } from '@/lib/kbo';

type Size = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

type Props = {
  team: number | string | KboTeam | null | undefined;
  size?: Size;
  className?: string;
  shape?: 'circle' | 'rounded';
  /** 외부 URL과 자산 시도 우회하고 즉시 모노그램 */
  noImage?: boolean;
};

const SIZE_PX: Record<Size, number> = {
  sm: 28,
  md: 40,
  lg: 56,
  xl: 72,
  '2xl': 96,
};

const SIZE_TEXT: Record<Size, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
  xl: 'text-xl',
  '2xl': 'text-2xl',
};

/**
 * KBO 팀 로고. 시도 순서:
 *   1) team.logoUrl  (위키미디어 외부 이미지)
 *   2) /teams/{id}.png  (사용자가 직접 자산 떨어뜨림)
 *   3) 모노그램 폴백 (팀 컬러 + 단축명)
 */
export function TeamLogo({
  team,
  size = 'md',
  className,
  shape = 'rounded',
  noImage = false,
}: Props) {
  const t: KboTeam =
    team && typeof team === 'object' && 'primary' in team
      ? team
      : getKboTeam(team as number | string | null | undefined);

  const sources = useMemo(
    () => [t.logoUrl, `/teams/${t.id}.png`].filter(Boolean) as string[],
    [t.logoUrl, t.id],
  );
  const [idx, setIdx] = useState(0);
  const fallback = noImage || idx >= sources.length;

  const px = SIZE_PX[size];
  const radius = shape === 'circle' ? '9999px' : `${Math.round(px * 0.22)}px`;

  if (fallback) {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden text-white shadow ${SIZE_TEXT[size]} ${className ?? ''}`}
        style={{
          width: px,
          height: px,
          borderRadius: radius,
          backgroundImage: `linear-gradient(135deg, ${t.primary} 0%, ${t.accent} 100%)`,
        }}
        aria-label={t.fullName}
      >
        <span
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,0.25) 0%, transparent 45%), radial-gradient(circle at 70% 80%, rgba(0,0,0,0.18) 0%, transparent 50%)`,
          }}
          aria-hidden
        />
        <span className="relative font-extrabold uppercase tracking-tight">
          {t.shortName}
        </span>
      </span>
    );
  }

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-white shadow ${className ?? ''}`}
      style={{ width: px, height: px, borderRadius: radius }}
    >
      <img
        key={sources[idx]}
        src={sources[idx]}
        alt={t.fullName}
        onError={() => setIdx((i) => i + 1)}
        className="h-full w-full object-contain p-1"
        loading="lazy"
        referrerPolicy="no-referrer"
      />
    </span>
  );
}
