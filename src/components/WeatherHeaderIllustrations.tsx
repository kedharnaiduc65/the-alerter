import React from 'react';

export const WeatherHeaderIllustrations: React.FC = () => {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0">
      {/* Golden Sun on Upper Left / Center Backdrop */}
      <div className="absolute -top-6 -left-6 sm:left-4 w-32 h-32 opacity-95">
        <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-sm">
          {/* Subtle Sun Glow Ring */}
          <circle cx="60" cy="60" r="50" fill="#fef08a" opacity="0.4" />
          <circle cx="60" cy="60" r="40" fill="#fde047" opacity="0.6" />
          {/* Sun Core */}
          <circle cx="60" cy="60" r="28" fill="#eab308" />
          <circle cx="60" cy="60" r="24" fill="#facc15" />
          {/* Sun Rays */}
          <g stroke="#facc15" strokeWidth="3" strokeLinecap="round" opacity="0.85">
            <line x1="60" y1="18" x2="60" y2="8" />
            <line x1="60" y1="102" x2="60" y2="112" />
            <line x1="18" y1="60" x2="8" y2="60" />
            <line x1="102" y1="60" x2="112" y2="60" />
            <line x1="30" y1="30" x2="22" y2="22" />
            <line x1="90" y1="90" x2="98" y2="98" />
            <line x1="30" y1="90" x2="22" y2="98" />
            <line x1="90" y1="30" x2="98" y2="22" />
          </g>
        </svg>
      </div>

      {/* Floating Cloud 1 - Top Right */}
      <div className="absolute top-2 -right-6 sm:right-6 w-36 h-20 opacity-90 drop-shadow-xs">
        <svg viewBox="0 0 140 80" className="w-full h-full fill-white">
          <path d="M30 65 Q15 65 15 50 Q15 38 28 36 Q32 20 48 18 Q65 15 75 28 Q85 18 100 20 Q118 22 120 38 Q130 42 130 54 Q130 65 115 65 Z" />
        </svg>
      </div>

      {/* Floating Cloud 2 - Soft Layered Left */}
      <div className="absolute top-14 -left-10 w-32 h-16 opacity-75 drop-shadow-xs hidden sm:block">
        <svg viewBox="0 0 140 80" className="w-full h-full fill-sky-100">
          <path d="M25 60 Q12 60 12 48 Q12 37 24 35 Q28 22 42 20 Q56 18 65 28 Q74 20 88 22 Q102 24 105 38 Q115 42 115 52 Q115 60 102 60 Z" />
        </svg>
      </div>
    </div>
  );
};

export const LandscapeWaves: React.FC = () => {
  return (
    <div className="w-full overflow-hidden pointer-events-none select-none -mb-1 mt-6">
      <svg
        viewBox="0 0 600 90"
        preserveAspectRatio="none"
        className="w-full h-16 sm:h-20 block"
      >
        <defs>
          <linearGradient id="grad-hills-back" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#86efac" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#4ade80" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id="grad-hills-front" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#4ade80" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#22c55e" stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Background Soft Rolling Hill */}
        <path
          d="M0,50 Q120,20 250,45 T500,30 Q560,35 600,48 L600,90 L0,90 Z"
          fill="url(#grad-hills-back)"
        />

        {/* Foreground Fresh Grass Wave with Soft Silhouette Trees */}
        <path
          d="M0,60 Q80,45 180,62 Q310,40 430,65 Q520,55 600,68 L600,90 L0,90 Z"
          fill="url(#grad-hills-front)"
        />

        {/* Decorative Nature Micro-Shapes on Hills */}
        <circle cx="85" cy="44" r="5" fill="#15803d" opacity="0.6" />
        <circle cx="95" cy="48" r="4" fill="#15803d" opacity="0.5" />
        <circle cx="340" cy="40" r="6" fill="#166534" opacity="0.6" />
        <circle cx="352" cy="45" r="4.5" fill="#166534" opacity="0.5" />
        <circle cx="510" cy="38" r="5" fill="#15803d" opacity="0.5" />
      </svg>
    </div>
  );
};
