import {
  Apple,
  Bell,
  Candy,
  CheckCircle2,
  Coffee,
  Cookie,
  Flame,
  Gift,
  Heart,
  Music,
  RotateCcw,
  Snowflake,
  Sparkles,
  Star,
  Trees,
} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {generateMemoryDeck} from '../utils/extraGamesGenerator';
import {triggerHaptic} from '../utils/haptics';

interface MemoryGameProps {
  seedKey: string;
  storageKey: string;
  title?: string;
  theme?: string;
  memoryItems?: string[];
  completedAt?: string;
  onComplete: () => void;
}

function renderCardIcon(iconKey: string) {
  const cls = 'h-6 w-6 text-[#F6D28B] sm:h-7 sm:w-7';
  switch (iconKey) {
    case 'tree':
      return <Trees className={cls} aria-hidden="true" />;
    case 'star':
      return <Star className={cls} aria-hidden="true" />;
    case 'gift':
      return <Gift className={cls} aria-hidden="true" />;
    case 'snow':
      return <Snowflake className={cls} aria-hidden="true" />;
    case 'bell':
      return <Bell className={cls} aria-hidden="true" />;
    case 'flame':
      return <Flame className={cls} aria-hidden="true" />;
    case 'heart':
      return <Heart className={cls} aria-hidden="true" />;
    case 'music':
      return <Music className={cls} aria-hidden="true" />;
    case 'coffee':
      return <Coffee className={cls} aria-hidden="true" />;
    case 'cookie':
      return <Cookie className={cls} aria-hidden="true" />;
    case 'candy':
      return <Candy className={cls} aria-hidden="true" />;
    case 'apple':
      return <Apple className={cls} aria-hidden="true" />;
    default:
      return <Sparkles className={cls} aria-hidden="true" />;
  }
}

export const MemoryGame: React.FC<MemoryGameProps> = ({
  seedKey,
  storageKey,
  title,
  theme,
  memoryItems,
  completedAt,
  onComplete,
}) => {
  const deck = useMemo(
    () => generateMemoryDeck(seedKey, theme, memoryItems),
    [seedKey, theme, memoryItems]
  );

  const totalPairs = deck.length / 2;
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState<number>(0);
  const [lockedBoard, setLockedBoard] = useState(false);
  const [replaying, setReplaying] = useState(false);

  const hydratedKeyRef = useRef<string | null>(null);
  const flipTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (flipTimerRef.current) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    hydratedKeyRef.current = null;
    setFlippedIndices([]);
    setLockedBoard(false);
    setReplaying(false);

    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          matchedPairIds?: string[];
          moves?: number;
        };
        if (Array.isArray(parsed.matchedPairIds)) {
          setMatchedPairIds(parsed.matchedPairIds);
          setMoves(typeof parsed.moves === 'number' ? parsed.moves : 0);
          hydratedKeyRef.current = storageKey;
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setMatchedPairIds([]);
    setMoves(0);
    hydratedKeyRef.current = storageKey;
  }, [storageKey]);

  useEffect(() => {
    if (hydratedKeyRef.current !== storageKey) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({matchedPairIds, moves})
      );
    } catch {
      // ignore storage errors
    }
  }, [storageKey, matchedPairIds, moves]);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    };
  }, []);

  const isSolvedLocally = totalPairs > 0 && matchedPairIds.length >= totalPairs;
  const showVictoryBanner = Boolean(completedAt && !replaying) || isSolvedLocally;

  const handleCardClick = (index: number) => {
    if (showVictoryBanner || lockedBoard) return;
    const card = deck[index];
    if (!card) return;
    if (matchedPairIds.includes(card.pairId)) return;
    if (flippedIndices.includes(index)) return;

    triggerHaptic('light');
    const nextFlipped = [...flippedIndices, index];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const firstCard = deck[nextFlipped[0]];
      const secondCard = deck[nextFlipped[1]];

      if (firstCard.pairId === secondCard.pairId) {
        const nextMatched = [...matchedPairIds, firstCard.pairId];
        setMatchedPairIds(nextMatched);
        setFlippedIndices([]);
        if (nextMatched.length >= totalPairs) {
          triggerHaptic('success');
          setReplaying(false);
          onComplete();
        }
      } else {
        setLockedBoard(true);
        flipTimerRef.current = window.setTimeout(() => {
          setFlippedIndices([]);
          setLockedBoard(false);
        }, 700);
      }
    }
  };

  const handleReplay = () => {
    if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    triggerHaptic('light');
    setReplaying(true);
    setMatchedPairIds([]);
    setFlippedIndices([]);
    setMoves(0);
    setLockedBoard(false);
  };

  const gridColsClass = deck.length <= 8 ? 'grid-cols-4' : 'grid-cols-4';

  return (
    <div className="mb-6 rounded-2xl border border-[#E5A95C]/30 bg-[#0B1A14] p-3.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#E5A95C]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{title || 'Memory de Noël'}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#9CB3A8] tabular-nums">
            Paires trouvées : {showVictoryBanner ? totalPairs : matchedPairIds.length} /{' '}
            {totalPairs} · Essais : {moves}
          </p>
        </div>

        {(showVictoryBanner || matchedPairIds.length > 0 || moves > 0) && (
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#12271F] px-2.5 py-1 text-[11px] font-medium text-[#E2ECE7] hover:bg-[#19352A]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>{showVictoryBanner ? 'Rejouer' : 'Recommencer'}</span>
          </button>
        )}
      </div>

      {showVictoryBanner && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#6EE7B7]/35 bg-[#113326] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Bravo ! Toutes les paires ont été retrouvées !</span>
        </div>
      )}

      <div
        className={`mx-auto mt-4 grid max-w-[360px] ${gridColsClass} gap-2`}
        role="grid"
        aria-label="Cartes du Memory"
      >
        {deck.map((card, idx) => {
          const isMatched = showVictoryBanner || matchedPairIds.includes(card.pairId);
          const isRevealed = isMatched || flippedIndices.includes(idx);

          return (
            <button
              key={card.cardId}
              type="button"
              onClick={() => handleCardClick(idx)}
              disabled={isRevealed || lockedBoard}
              aria-label={isRevealed ? card.label : `Carte cachée ${idx + 1}`}
              className={`flex aspect-square min-h-[64px] flex-col items-center justify-center gap-1 rounded-xl border p-1.5 text-center transition-all active:scale-95 ${
                isMatched
                  ? 'border-[#6EE7B7]/45 bg-[#133527] text-[#E6FAF0]'
                  : isRevealed
                    ? 'border-[#E5A95C] bg-[#183328] text-white shadow-inner'
                    : 'border-white/12 bg-gradient-to-br from-[#163126] to-[#0D1E17] text-[#E5A95C]/50 hover:border-[#E5A95C]/45'
              }`}
            >
              {isRevealed ? (
                <>
                  {renderCardIcon(card.iconKey)}
                  <span className="line-clamp-1 text-[10px] font-medium leading-tight text-[#E2ECE7]">
                    {card.label}
                  </span>
                </>
              ) : (
                <Star className="h-5 w-5 opacity-60" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
