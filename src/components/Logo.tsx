type Props = {
  size?: number;
  className?: string;
};

export function Logo({ size = 32, className = '' }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cm-logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#cm-logo-bg)" />
      <circle cx="16" cy="16" r="9" fill="#FFFBEB" />
      <path
        d="M9.5 11.5 Q16 16 9.5 20.5"
        stroke="#DC2626"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M22.5 11.5 Q16 16 22.5 20.5"
        stroke="#DC2626"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
      <g stroke="#DC2626" strokeWidth="1" strokeLinecap="round">
        <line x1="10.4" y1="11.2" x2="11.4" y2="10.4" />
        <line x1="10.4" y1="20.8" x2="11.4" y2="21.6" />
        <line x1="21.6" y1="11.2" x2="20.6" y2="10.4" />
        <line x1="21.6" y1="20.8" x2="20.6" y2="21.6" />
        <line x1="11.4" y1="14.5" x2="12.4" y2="13.9" />
        <line x1="11.4" y1="17.5" x2="12.4" y2="18.1" />
        <line x1="20.6" y1="14.5" x2="19.6" y2="13.9" />
        <line x1="20.6" y1="17.5" x2="19.6" y2="18.1" />
      </g>
    </svg>
  );
}
