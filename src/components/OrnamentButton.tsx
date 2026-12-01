import React from 'react';
import {DayState, OrnamentPosition} from '../types/advent';

interface OrnamentButtonProps {
  ornament: OrnamentPosition;
  state: DayState;
  isShaking: boolean;
  hasVoucher: boolean;
  onClick: () => void;
}

export const OrnamentButton: React.FC<OrnamentButtonProps> = ({
  ornament,
  state,
  isShaking,
  hasVoucher,
  onClick,
}) => {
  const {day, x, y, type, hue} = ornament;

  const isStar = type === 'star';
  const isGift = type === 'gift';

  const openColorMap: Record<OrnamentPosition['hue'], string> = {
    gold: 'border-[#F6D28B]/75 bg-[#D99B3C]/75 text-[#1B1004]',
    copper: 'border-[#F6C49F]/70 bg-[#C86428]/75 text-white',
    frost: 'border-[#E0F2FE]/70 bg-[#3B82A6]/75 text-white',
    emerald: 'border-[#A7F3D0]/70 bg-[#197D56]/75 text-white',
  };

  const shapeClass = isGift ? 'rounded-[5px]' : 'rounded-full';

  const stateLabel =
    state === 'locked'
      ? `Jour ${day} décembre, verrouillé`
      : state === 'available'
        ? `Jour ${day} décembre, disponible à ouvrir`
        : `Jour ${day} décembre, déjà ouvert`;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={stateLabel}
      style={{left: `${x}%`, top: `${y}%`}}
      className={`group absolute -translate-x-1/2 -translate-y-1/2 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D28B] ${
        isShaking ? 'animate-gentle-shake' : ''
      }`}
    >
      {/* Halo discret pour la case du jour disponible */}
      {state === 'available' && (
        <span
          aria-hidden="true"
          className="animate-halo-pulse pointer-events-none absolute h-7 w-7 rounded-full bg-[#E5A95C]/55 blur-[4px]"
        />
      )}

      {/* Pastille très discrète intégrée au sapin */}
      <span
        className={`relative flex items-center justify-center transition-all duration-200 group-hover:scale-125 group-active:scale-95 ${shapeClass} ${
          isStar
            ? 'h-6 w-6 sm:h-[26px] sm:w-[26px]'
            : 'h-[18px] w-[18px] sm:h-[21px] sm:w-[21px]'
        } ${
          state === 'locked'
            ? 'border border-white/25 bg-[#0A1410]/35 text-white/75 backdrop-blur-[1px] opacity-65 group-hover:opacity-100'
            : state === 'available'
              ? 'border border-[#FFE8B8] bg-gradient-to-br from-[#FCE2A6] via-[#E5A95C] to-[#C86428] text-[#1A0E04] shadow-[0_0_10px_rgba(246,210,139,0.85)]'
              : `border ${openColorMap[hue]} opacity-80 group-hover:opacity-100`
        }`}
      >
        <span className="relative z-10 font-sans-ui text-[9px] sm:text-[10px] font-bold leading-none tabular-nums">
          {day}
        </span>

        {hasVoucher && state !== 'locked' && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-[#FFE8B8]"
            title="Contient un bon privilège"
          />
        )}
      </span>
    </button>
  );
};
