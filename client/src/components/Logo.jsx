export function Logo({ variant = 'color', compact = false, size = 36 }) {
  const textColor = variant === 'white' ? '#FFFCF6' : '#10201C';
  const markBg = variant === 'black' ? '#10201C' : '#0C5B49';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
        userSelect: 'none',
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="18" fill={markBg} />
        <path
          d="M20 46V18M20 34C27 34 31 20 44 20M25 33L38 46"
          stroke="#FFFCF6"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="46" cy="20" r="4" fill="#E9A23B" />
      </svg>
      {!compact && (
        <span
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: `${Math.round(size * 0.64)}px`,
            letterSpacing: '-0.02em',
            color: textColor,
            lineHeight: 1,
            display: 'inline-flex',
            alignItems: 'center',
          }}
        >
          karv
          <svg
            width={Math.round(size * 0.44)}
            height={Math.round(size * 0.44)}
            viewBox="0 0 20 20"
            fill="none"
            style={{ marginInline: '1px', transform: 'translateY(1px)' }}
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="7" stroke={textColor} strokeWidth="2.8" />
            <circle cx="10" cy="10" r="2.4" fill="#E9A23B" />
          </svg>
          n
        </span>
      )}
    </span>
  );
}
