import {motion} from 'motion/react';
import React from 'react';

interface TreeGiftsPileProps {
  openedDays: number[];
  onGiftClick: (day: number) => void;
}

const GIFT_PALETTES = [
  {box: '#9B2C2C', ribbon: '#F6D28B', w: 26, h: 22},
  {box: '#1F513D', ribbon: '#E5A95C', w: 30, h: 24},
  {box: '#C0632B', ribbon: '#F7EFE2', w: 24, h: 26},
  {box: '#E6D8C3', ribbon: '#9B2C2C', w: 28, h: 20},
  {box: '#1D4958', ribbon: '#F6D28B', w: 26, h: 25},
  {box: '#6D3B24', ribbon: '#E5A95C', w: 31, h: 22},
];

/**
 * Empilement progressif de cadeaux au pied du sapin :
 * chaque case ouverte ajoute un nouveau paquet cadeau cliquable sur le tapis.
 */
export const TreeGiftsPile: React.FC<TreeGiftsPileProps> = ({
  openedDays,
  onGiftClick,
}) => {
  if (openedDays.length === 0) return null;

  return (
    <div
      aria-label={`${openedDays.length} cadeaux sous le sapin`}
      className="pointer-events-auto absolute inset-x-[14%] bottom-[3.5%] z-10 flex flex-wrap-reverse items-end justify-center gap-1.5 sm:gap-2"
    >
      {openedDays.map((day, idx) => {
        const style = GIFT_PALETTES[(day + idx) % GIFT_PALETTES.length];
        return (
          <motion.button
            key={day}
            type="button"
            onClick={() => onGiftClick(day)}
            initial={{scale: 0, y: -14, opacity: 0}}
            animate={{scale: 1, y: 0, opacity: 1}}
            transition={{
              type: 'spring',
              stiffness: 340,
              damping: 20,
            }}
            whileHover={{scale: 1.12, y: -2}}
            whileTap={{scale: 0.94}}
            title={`Cadeau du ${day} décembre — cliquer pour relire`}
            aria-label={`Cadeau du ${day} décembre`}
            className="group relative flex items-end justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D28B] rounded"
          >
            <svg
              width={style.w}
              height={style.h + 6}
              viewBox={`0 0 ${style.w} ${style.h + 6}`}
              className="drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)]"
            >
              {/* Noeud du ruban */}
              <path
                d={`M ${style.w / 2} 6 C ${style.w / 2 - 7} 0, ${style.w / 2 - 9} 6, ${style.w / 2} 6 C ${style.w / 2 + 9} 6, ${style.w / 2 + 7} 0, ${style.w / 2} 6`}
                fill="none"
                stroke={style.ribbon}
                strokeWidth="2"
              />
              {/* Boîte */}
              <rect
                x="1"
                y="6"
                width={style.w - 2}
                height={style.h - 1}
                rx="3"
                fill={style.box}
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1"
              />
              {/* Couvercle */}
              <rect
                x="0"
                y="5"
                width={style.w}
                height="5"
                rx="1.5"
                fill={style.box}
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="0.8"
              />
              {/* Ruban vertical */}
              <rect
                x={style.w / 2 - 2}
                y="5"
                width="4"
                height={style.h}
                fill={style.ribbon}
              />
              {/* Ruban horizontal */}
              <rect
                x="1"
                y={6 + style.h * 0.44}
                width={style.w - 2}
                height="3.5"
                fill={style.ribbon}
              />
            </svg>
            <span className="pointer-events-none absolute -top-4 rounded bg-[#0B1712]/90 px-1 py-0.5 text-[9px] font-semibold text-[#F6D28B] opacity-0 shadow transition-opacity group-hover:opacity-100 tabular-nums">
              {day}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
};
