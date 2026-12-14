interface WeatherIconProps {
  icon: string;
  label: string;
  size?: number;
  variant?: 'default' | 'hero';
  className?: string;
}

export function WeatherIcon({
  icon,
  label,
  size = 40,
  variant = 'default',
  className = '',
}: WeatherIconProps) {
  const code = icon.slice(0, 2);
  const isNight = icon.endsWith('n');
  const isHero = variant === 'hero';

  const cloudFill = isHero ? '#F1F5F9' : '#E2E8F0';
  const cloudBackFill = isHero ? '#CBD5E1' : '#CBD5E1';
  const cloudStroke = isHero ? '#CBD5E1' : '#475569';
  const cloudSecondaryStroke = isHero ? '#94A3B8' : '#64748B';
  const sunFill = isHero ? '#FCD34D' : '#F59E0B';
  const sunStroke = isHero ? '#FBBF24' : '#D97706';
  const rainStroke = isHero ? '#7DD3FC' : '#0284C7';

  if (code === '01') {
    if (isNight) {
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          aria-label={label}
          role="img"
          className={className}
        >
          <path
            d="M31.5 34.5C24.596 34.5 19 28.904 19 22C19 17.752 21.118 13.998 24.355 11.737C17.484 12.238 12 17.977 12 25C12 32.18 17.82 38 25 38C29.538 38 33.533 35.672 35.862 32.144C34.488 33.635 33.045 34.5 31.5 34.5Z"
            fill={isHero ? '#E2E8F0' : '#64748B'}
            stroke={isHero ? '#F8FAFC' : '#475569'}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {isHero && (
            <>
              <circle cx="35" cy="14" r="1.5" fill="#FDE68A" />
              <circle cx="39" cy="21" r="1" fill="#E2E8F0" />
            </>
          )}
        </svg>
      );
    }
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-label={label}
        role="img"
        className={className}
      >
        <circle
          cx="24"
          cy="24"
          r="9.5"
          fill={sunFill}
          stroke={sunStroke}
          strokeWidth="2"
        />
        <path
          d="M24 6V10M24 38V42M6 24H10M38 24H42M11.27 11.27L14.1 14.1M33.9 33.9L36.73 36.73M36.73 11.27L33.9 14.1M14.1 33.9L11.27 36.73"
          stroke={sunStroke}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (code === '02') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-label={label}
        role="img"
        className={className}
      >
        <circle
          cx="19"
          cy="18"
          r="7"
          fill={sunFill}
          stroke={sunStroke}
          strokeWidth="1.8"
        />
        <path
          d="M19 7V9.5M8 18H10.5M11.2 10.2L13 12M26.8 10.2L25 12"
          stroke={sunStroke}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M17.5 35H34.5C38.09 35 41 32.09 41 28.5C41 25.13 38.43 22.36 35.14 22.03C34.04 17.98 30.35 15 25.95 15C20.69 15 16.43 19.26 16.43 24.52C16.43 24.79 16.44 25.06 16.47 25.33C13.94 25.97 12.07 28.26 12.07 31C12.07 33.21 13.86 35 16.07 35H17.5Z"
          fill={cloudFill}
          stroke={cloudSecondaryStroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (code === '03' || code === '04') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-label={label}
        role="img"
        className={className}
      >
        {code === '04' && (
          <path
            d="M19 24H35.5C38.54 24 41 21.54 41 18.5C41 15.63 38.8 13.27 36 13.02C35.06 9.56 31.91 7 28.15 7C23.65 7 20 10.65 20 15.15C20 15.37 20.01 15.59 20.03 15.81"
            fill={cloudBackFill}
            stroke={cloudSecondaryStroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}
        <path
          d="M14.5 36H33.5C37.09 36 40 33.09 40 29.5C40 26.13 37.43 23.36 34.14 23.03C33.04 18.98 29.35 16 24.95 16C19.69 16 15.43 20.26 15.43 25.52C15.43 25.79 15.44 26.06 15.47 26.33C12.44 26.92 10.15 29.59 10.15 32.8C10.15 34.57 11.58 36 13.35 36H14.5Z"
          fill={cloudFill}
          stroke={cloudStroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (code === '09' || code === '10') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-label={label}
        role="img"
        className={className}
      >
        <path
          d="M14.5 30H33.5C37.09 30 40 27.09 40 23.5C40 20.13 37.43 17.36 34.14 17.03C33.04 12.98 29.35 10 24.95 10C19.69 10 15.43 14.26 15.43 19.52C15.43 19.79 15.44 20.06 15.47 20.33C12.44 20.92 10.15 23.59 10.15 26.8C10.15 28.57 11.58 30 13.35 30H14.5Z"
          fill={cloudBackFill}
          stroke={cloudStroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M17 34.5L15 40M24 34.5L22 40M31 34.5L29 40"
          stroke={rainStroke}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (code === '11') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-label={label}
        role="img"
        className={className}
      >
        <path
          d="M14.5 29H33.5C37.09 29 40 26.09 40 22.5C40 19.13 37.43 16.36 34.14 16.03C33.04 11.98 29.35 9 24.95 9C19.69 9 15.43 13.26 15.43 18.52C15.43 18.79 15.44 19.06 15.47 19.33C12.44 19.92 10.15 22.59 10.15 25.8C10.15 27.57 11.58 29 13.35 29H14.5Z"
          fill={isHero ? '#CBD5E1' : '#94A3B8'}
          stroke={isHero ? '#E2E8F0' : '#334155'}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M25.5 29L20.5 36.5H25.5L22.5 43L30.5 34H25.5L28 29H25.5Z"
          fill="#FBBF24"
          stroke="#D97706"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (code === '13') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-label={label}
        role="img"
        className={className}
      >
        <path
          d="M14.5 29H33.5C37.09 29 40 26.09 40 22.5C40 19.13 37.43 16.36 34.14 16.03C33.04 11.98 29.35 9 24.95 9C19.69 9 15.43 13.26 15.43 18.52C15.43 18.79 15.44 19.06 15.47 19.33C12.44 19.92 10.15 22.59 10.15 25.8C10.15 27.57 11.58 29 13.35 29H14.5Z"
          fill={cloudFill}
          stroke={cloudSecondaryStroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="17" cy="36" r="2" fill={rainStroke} />
        <circle cx="24" cy="39" r="2" fill={rainStroke} />
        <circle cx="31" cy="36" r="2" fill={rainStroke} />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-label={label}
      role="img"
      className={className}
    >
      <path
        d="M10 19H38M14 25H34M9 31H39M16 37H32"
        stroke={cloudSecondaryStroke}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
