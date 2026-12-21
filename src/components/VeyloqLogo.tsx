import React from 'react';

interface VeyloqLogoProps {
  className?: string;
}

export const VeyloqLogo: React.FC<VeyloqLogoProps> = ({ className = 'h-9 w-9' }) => {
  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      <div className="absolute inset-0 rounded-xl bg-[#06B6D4]/20 blur-md" />
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative h-full w-full drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="veyloq-hex-grad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
          <linearGradient id="veyloq-fill-grad" x1="8" y1="4" x2="32" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0E131F" />
            <stop offset="100%" stopColor="#05070C" />
          </linearGradient>
        </defs>

        {/* Outer Hexagon */}
        <path
          d="M20 2.5L35 11.25V28.75L20 37.5L5 28.75V11.25L20 2.5Z"
          fill="url(#veyloq-fill-grad)"
          stroke="url(#veyloq-hex-grad)"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />

        {/* Inner Neural Lattice */}
        <path
          d="M20 9.5L28.5 14.5V25.5L20 30.5L11.5 25.5V14.5L20 9.5Z"
          stroke="rgba(6, 182, 212, 0.35)"
          strokeWidth="1"
        />

        {/* Neural Bridges */}
        <path
          d="M20 9.5V20M28.5 14.5L20 20M28.5 25.5L20 20M20 30.5V20M11.5 25.5L20 20M11.5 14.5L20 20"
          stroke="url(#veyloq-hex-grad)"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />

        {/* Outer Neural Nodes */}
        <circle cx="20" cy="9.5" r="1.7" fill="#06B6D4" />
        <circle cx="28.5" cy="14.5" r="1.7" fill="#06B6D4" />
        <circle cx="28.5" cy="25.5" r="1.7" fill="#10B981" />
        <circle cx="20" cy="30.5" r="1.7" fill="#10B981" />
        <circle cx="11.5" cy="25.5" r="1.7" fill="#06B6D4" />
        <circle cx="11.5" cy="14.5" r="1.7" fill="#06B6D4" />

        {/* Central Neural Core */}
        <circle cx="20" cy="20" r="3.4" fill="#05070C" stroke="#10B981" strokeWidth="1.5" />
        <circle cx="20" cy="20" r="1.6" fill="#06B6D4" />
      </svg>
    </div>
  );
};
