import React from 'react';
import {DayState, OrnamentPosition} from '../types/advent';

interface OrnamentButtonProps {
  ornament: OrnamentPosition;
  state: DayState;
  isShaking: boolean;
  hasVoucher: boolean;
  hasGame?: boolean;
  gameType?: string;
  onClick: () => void;
}

export const OrnamentButton: React.FC<OrnamentButtonProps> = ({
  ornament,
  state,
  isShaking,
  hasVoucher,
  hasGame = false,
  gameType,
  onClick,
}) => {
  const {day, x, y, type, hue} = ornament;

  const isStar = type === 'star';
  const isGift = type === 'gift';

  const openColorMap: Record<OrnamentPosition['hue'], string> = {
    gold: 'border-[#FFE8B8] bg-[#C88424]/95 text-white',
    copper: 'border-[#FFD8B8] bg-[#B8531E]/95 text-white',
    frost: 'border-[#E0F2FE] bg-[#256D91]/95 text-white',
    emerald: 'border-[#A7F3D0] bg-[#146B49]/95 text-white',
  };

  const shapeClass = isGift ? 'rounded-md' : 'rounded-full';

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
      className={`group absolute -translate-x-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D28B] ${
        isShaking ? 'animate-gentle-shake' : ''
      }`}
    >
      {/* Halo lumineux pour le jour disponible aujourd'hui */}
      {state === 'available' && (
        <span
          aria-hidden="true"
          className="animate-halo-pulse pointer-events-none absolute h-9 w-9 rounded-full bg-[#F6D28B]/70 blur-[5px]"
        />
      )}

      {/* Pastille compacte mais très lisible grâce au fond contrasté et au contour net */}
      <span
        className={`relative flex items-center justify-center transition-transform duration-200 group-hover:scale-120 group-active:scale-95 ${shapeClass} ${
          isStar
            ? 'h-7 w-7 sm:h-8 sm:w-8'
            : state === 'available'
              ? 'h-7 w-7 sm:h-[30px] sm:w-[30px]'
              : 'h-6 w-6 sm:h-[26px] sm:w-[26px]'
        } ${
          state === 'locked'
            ? 'border border-[#E2E8F0]/65 bg-[#08120E]/88 text-[#F8FAFC] shadow-[0_2px_10px_rgba(0,0,0,0.9)] backdrop-blur-[2px]'
            : state === 'available'
              ? 'border-2 border-white bg-gradient-to-br from-[#FFF0BE] via-[#E5A95C] to-[#C86428] text-[#1A0E04] shadow-[0_0_16px_rgba(246,210,139,0.95)]'
              : `border ${openColorMap[hue]} shadow-[0_2px_10px_rgba(0,0,0,0.85)]`
        }`}
      >
        <span className="relative z-10 font-sans-ui text-[11px] sm:text-xs font-bold leading-none tabular-nums drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]">
          {day}
        </span>

        {hasVoucher && state !== 'locked' && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full border border-[#08120E] bg-[#FFE8B8]"
            title="Contient un bon privilège"
          />
        )}

        {hasGame && (
          <span
            aria-hidden="true"
            className="absolute -bottom-1 -left-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#08120E] bg-gradient-to-br from-[#D97736] to-[#E5A95C] text-[8px] text-[#1A0E04] shadow-xs"
            title={gameType ? `Contient un mini-jeu (${gameType})` : 'Contient un mini-jeu'}
          >
            🎮
          </span>
        )}
      </span>
    </button>
  );
};
