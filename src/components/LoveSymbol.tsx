import React from 'react';

interface LoveSymbolProps {
  className?: string;
  size?: number;
  animateBeat?: boolean;
  beatDuration?: string;
  gradientId?: string;
}

export const LoveSymbol: React.FC<LoveSymbolProps> = ({
  className = '',
  size = 64,
  animateBeat = true,
  beatDuration = '1.45s',
  gradientId = 'umbikko-heart-grad',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${animateBeat ? 'animate-heartbeat' : ''} ${className}`}
      style={
        animateBeat
          ? ({ '--beat-duration': beatDuration } as React.CSSProperties)
          : undefined
      }
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="12"
          y1="10"
          x2="52"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="52%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#9F1239" />
        </linearGradient>
      </defs>
      <path
        d="M32 55.6C31.1 55.6 30.2 55.3 29.5 54.7C17.4 44.3 7.5 34.4 7.5 22.8C7.5 14.3 14.1 8 22.2 8C26.7 8 30.2 10.1 32 13.2C33.8 10.1 37.3 8 41.8 8C49.9 8 56.5 14.3 56.5 22.8C56.5 34.4 46.6 44.3 34.5 54.7C33.8 55.3 32.9 55.6 32 55.6Z"
        fill={`url(#${gradientId})`}
      />
      <path
        d="M22.2 12.2C16.7 12.2 12.5 16.4 12.5 22.2C12.5 23.6 12.7 24.9 13.1 26.2"
        stroke="rgba(255,255,255,0.34)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
};
