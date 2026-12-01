import React from 'react';

interface TreeSvgFallbackProps {
  variant?: number;
  className?: string;
}

export const TreeSvgFallback: React.FC<TreeSvgFallbackProps> = ({
  variant = 0,
  className = '',
}) => {
  const palettes = [
    {wall: '#1B1410', treeLight: '#285B46', treeDark: '#102C21', rug: '#5A2923'},
    {wall: '#161412', treeLight: '#245448', treeDark: '#0F2722', rug: '#4A2B26'},
    {wall: '#181511', treeLight: '#2E664E', treeDark: '#123023', rug: '#522C24'},
  ];
  const p = palettes[variant % palettes.length];

  return (
    <svg
      viewBox="0 0 360 640"
      preserveAspectRatio="xMidYMid slice"
      className={`h-full w-full ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`hearth-${variant}`} cx="10%" cy="62%" r="55%">
          <stop offset="0%" stopColor="#FF9E42" stopOpacity="0.52" />
          <stop offset="55%" stopColor="#D97736" stopOpacity="0.18" />
          <stop offset="100%" stopColor={p.wall} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`bough-${variant}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.treeLight} />
          <stop offset="100%" stopColor={p.treeDark} />
        </linearGradient>
      </defs>

      {/* Salon sombre boisé */}
      <rect width="360" height="640" fill={p.wall} />
      <rect width="360" height="640" fill={`url(#hearth-${variant})`} />

      {/* Plancher & tapis chaleureux */}
      <rect x="0" y="510" width="360" height="130" fill="#231711" />
      <ellipse cx="180" cy="580" rx="160" ry="48" fill={p.rug} opacity="0.88" />
      <ellipse
        cx="180"
        cy="580"
        rx="140"
        ry="38"
        fill="none"
        stroke="#E5A95C"
        strokeOpacity="0.35"
        strokeWidth="2"
      />

      {/* Cheminée chaleureuse en arrière-plan à gauche */}
      <rect x="-10" y="290" width="84" height="230" rx="4" fill="#2F2A27" />
      <path d="M 0 515 L 0 390 Q 32 358 64 390 L 64 515 Z" fill="#140C08" />
      <path d="M 8 505 Q 24 415 40 505 Z" fill="#E06D22" opacity="0.9" />
      <path d="M 24 505 Q 40 430 56 505 Z" fill="#F6B856" opacity="0.85" />

      {/* Grand sapin centré occupant le cœur de la scène */}
      <rect x="165" y="505" width="30" height="45" fill="#4A2E1D" />
      <path d="M180 285 L318 515 Q180 540 42 515 Z" fill={`url(#bough-${variant})`} />
      <path d="M180 190 L302 408 Q180 432 58 408 Z" fill={`url(#bough-${variant})`} />
      <path d="M180 105 L278 290 Q180 312 82 290 Z" fill={`url(#bough-${variant})`} />
      <path d="M180 42 L246 184 Q180 200 114 184 Z" fill={`url(#bough-${variant})`} />

      {/* Guirlandes & décorations chaleureuses */}
      <path
        d="M 136 152 Q 180 176 224 148 M 104 258 Q 180 286 256 254 M 76 372 Q 180 404 284 368 M 56 475 Q 180 508 304 470"
        fill="none"
        stroke="#F6D28B"
        strokeOpacity="0.65"
        strokeWidth="3"
        strokeDasharray="3 7"
      />
      <circle cx="158" cy="135" r="7" fill="#C53030" />
      <circle cx="206" cy="198" r="7.5" fill="#E5A95C" />
      <circle cx="128" cy="245" r="7.5" fill="#C53030" />
      <circle cx="234" cy="312" r="8" fill="#F6D28B" />
      <circle cx="106" cy="358" r="8" fill="#E5A95C" />
      <circle cx="250" cy="430" r="8.5" fill="#C53030" />
      <circle cx="162" cy="458" r="8" fill="#F6D28B" />
    </svg>
  );
};
