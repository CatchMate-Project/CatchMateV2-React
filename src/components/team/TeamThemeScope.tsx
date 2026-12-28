import { type CSSProperties, type ReactNode } from 'react';
import { getKboTeam } from '@/lib/kbo';

type Props = {
  /** clubId 또는 팀 이름 */
  team?: number | string | null;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  as?: 'div' | 'section' | 'article' | 'li';
};

/**
 * 자식 트리에 KBO 팀 컬러 CSS 변수(--team-primary 등)를 주입한다.
 * Tailwind의 `team-*` 컬러 / `bg-team-hero` 그라데이션이 자동으로 해당 컬러를 사용한다.
 */
export function TeamThemeScope({
  team,
  className,
  style,
  children,
  as = 'div',
}: Props) {
  const t = getKboTeam(team ?? null);
  const Tag = as;
  return (
    <Tag
      className={className}
      style={
        {
          ...style,
          '--team-primary': t.primary,
          '--team-accent': t.accent,
          '--team-secondary': t.secondary,
        } as CSSProperties
      }
    >
      {children}
    </Tag>
  );
}
