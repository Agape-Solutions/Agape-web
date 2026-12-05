/** Componente reutilizável do Design System: KineoLogo. */
export interface KineoLogoProps {
  compact?: boolean;
  inverted?: boolean;
}

export function KineoLogo({ compact = false, inverted = false }: KineoLogoProps) {
  const titleColor = inverted ? '#f6f5ec' : '#34495e';
  const subColor = inverted ? '#fd9bc3' : '#009688';

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
      }}
    >
      <svg
        width={compact ? 34 : 40}
        height={compact ? 34 : 40}
        viewBox="0 0 64 64"
        fill="none"
        role="img"
        aria-label="Logo Kineo"
      >
        <rect
          width="64"
          height="64"
          rx="14"
          fill={inverted ? 'rgba(246, 245, 236, 0.14)' : '#34495e'}
        />
        <path
          d="M32 51C32 51 12 39 12 24.5C12 18.4249 16.9249 13.5 23 13.5C26.943 13.5 30.3991 15.576 32 18.704C33.6009 15.576 37.057 13.5 41 13.5C47.0751 13.5 52 18.4249 52 24.5C52 39 32 51 32 51Z"
          stroke="#eb6295"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20 30H26.5L29.5 22.5L34.5 37.5L37.5 30H44"
          stroke="#5cdb95"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05 }}>
        <span
          style={{
            fontSize: compact ? '1.05rem' : '1.25rem',
            fontWeight: 700,
            letterSpacing: '0.04em',
            color: titleColor,
          }}
        >
          KINEO
        </span>
        {!compact && (
          <span
            style={{
              fontSize: '0.6875rem',
              fontWeight: 600,
              letterSpacing: '0.02em',
              color: subColor,
            }}
          >
            Ágape Solutions
          </span>
        )}
      </div>
    </div>
  );
}
