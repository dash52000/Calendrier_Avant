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
      <ellipse cx="185" cy="580" rx="165" ry="48" fill={p.rug} opacity="0.88" />
      <ellipse
        cx="185"
        cy="580"
        rx="145"
        ry="38"
        fill="none"
        stroke="#E5A95C"
        strokeOpacity="0.35"
        strokeWidth="2"
      />

      {/* Cheminée chaleureuse en arrière-plan à gauche */}
      <rect x="-10" y="290" width="96" height="230" rx="4" fill="#2F2A27" />
      <path d="M 0 515 L 0 390 Q 35 358 72 390 L 72 515 Z" fill="#140C08" />
      <path d="M 10 505 Q 28 415 44 505 Z" fill="#E06D22" opacity="0.9" />
      <path d="M 28 505 Q 45 430 62 505 Z" fill="#F6B856" opacity="0.85" />

      {/* Grand sapin occupant l'essentiel de la scène */}
      <rect x="184" y="505" width="30" height="45" fill="#4A2E1D" />
      <path d="M200 285 L344 515 Q200 540 56 515 Z" fill={`url(#bough-${variant})`} />
      <path d="M200 190 L328 408 Q200 432 72 408 Z" fill={`url(#bough-${variant})`} />
      <path d="M200 102 L302 290 Q200 312 98 290 Z" fill={`url(#bough-${variant})`} />
      <path d="M200 32 L268 182 Q200 198 132 182 Z" fill={`url(#bough-${variant})`} />

      {/* Guirlandes & décorations chaleureuses */}
      <path
        d="M 155 152 Q 200 176 248 148 M 122 258 Q 200 286 278 254 M 92 372 Q 200 404 308 368 M 70 475 Q 200 508 328 470"
        fill="none"
        stroke="#F6D28B"
        strokeOpacity="0.65"
        strokeWidth="3"
        strokeDasharray="3 7"
      />
      <circle cx="176" cy="135" r="7" fill="#C53030" />
      <circle cx="228" cy="198" r="7.5" fill="#E5A95C" />
      <circle cx="145" cy="245" r="7.5" fill="#C53030" />
      <circle cx="255" cy="312" r="8" fill="#F6D28B" />
      <circle cx="122" cy="358" r="8" fill="#E5A95C" />
      <circle cx="272" cy="430" r="8.5" fill="#C53030" />
      <circle cx="178" cy="458" r="8" fill="#F6D28B" />
    </svg>
  );
};
