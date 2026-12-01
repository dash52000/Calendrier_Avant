import {CheckCircle2, Eye, Grid2X2, RotateCcw} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {generateSlidingPuzzle, isSlidingSolved} from '../utils/extraGamesGenerator';
import {triggerHaptic} from '../utils/haptics';

interface SlidingPuzzleGameProps {
  seedKey: string;
  storageKey: string;
  title?: string;
  gridSize?: 3 | 4;
  imageUrl?: string;
  imageIsHeic?: boolean;
  completedAt?: string;
  onComplete: () => void;
}

export const SlidingPuzzleGame: React.FC<SlidingPuzzleGameProps> = ({
  seedKey,
  storageKey,
  title,
  gridSize = 3,
  imageUrl,
  imageIsHeic = false,
  completedAt,
  onComplete,
}) => {
  const initialBoard = useMemo(
    () => generateSlidingPuzzle(seedKey, gridSize),
    [seedKey, gridSize]
  );

  const [tiles, setTiles] = useState<number[]>(() => [...initialBoard]);
  const [moves, setMoves] = useState(0);
  const [showPreview, setShowPreview] = useState(false);
  const [resolvedImgUrl, setResolvedImgUrl] = useState<string | null>(
    imageUrl && !imageIsHeic ? imageUrl : null
  );
  const [replaying, setReplaying] = useState(false);

  const hydratedKeyRef = useRef<string | null>(null);

  // Résoudre l'image (y compris HEIC iPhone) si présente pour le puzzle photo
  useEffect(() => {
    let cancelled = false;
    if (!imageUrl) {
      setResolvedImgUrl(null);
      return;
    }
    if (!imageIsHeic) {
      setResolvedImgUrl(imageUrl);
      return;
    }

    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const isSafari = /safari/i.test(ua) && !/chrome|crios|fxios|android|edg/i.test(ua);
    if (isSafari) {
      setResolvedImgUrl(imageUrl);
      return;
    }

    (async () => {
      try {
        const res = await fetch(imageUrl);
        if (!res.ok) return;
        const blob = await res.blob();
        const {default: heic2any} = await import('heic2any');
        const converted = await heic2any({
          blob,
          toType: 'image/jpeg',
          quality: 0.85,
        });
        const out = Array.isArray(converted) ? converted[0] : converted;
        if (!cancelled) {
          setResolvedImgUrl(URL.createObjectURL(out));
        }
      } catch {
        if (!cancelled) setResolvedImgUrl(null);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [imageUrl, imageIsHeic]);

  useEffect(() => {
    hydratedKeyRef.current = null;
    setReplaying(false);
    setShowPreview(false);

    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {tiles?: number[]; moves?: number};
        if (Array.isArray(parsed.tiles) && parsed.tiles.length === gridSize * gridSize) {
          setTiles(parsed.tiles);
          setMoves(typeof parsed.moves === 'number' ? parsed.moves : 0);
          hydratedKeyRef.current = storageKey;
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setTiles([...initialBoard]);
    setMoves(0);
    hydratedKeyRef.current = storageKey;
  }, [storageKey, initialBoard, gridSize]);

  useEffect(() => {
    if (hydratedKeyRef.current !== storageKey) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({tiles, moves}));
    } catch {
      // ignore storage errors
    }
  }, [storageKey, tiles, moves]);

  const isSolvedLocally = isSlidingSolved(tiles);
  const showVictoryBanner = Boolean(completedAt && !replaying) || isSolvedLocally;

  const solvedBoard = useMemo(
    () =>
      Array.from({length: gridSize * gridSize}, (_, i) =>
        i === gridSize * gridSize - 1 ? 0 : i + 1
      ),
    [gridSize]
  );

  const displayTiles =
    completedAt && !replaying && !isSolvedLocally ? solvedBoard : tiles;

  const emptyIndex = displayTiles.indexOf(0);
  const emptyRow = Math.floor(emptyIndex / gridSize);
  const emptyCol = emptyIndex % gridSize;

  const handleTileClick = (index: number) => {
    if (showVictoryBanner) return;
    if (tiles[index] === 0) return;

    const r = Math.floor(index / gridSize);
    const c = index % gridSize;
    const isAdjacent = Math.abs(r - emptyRow) + Math.abs(c - emptyCol) === 1;
    if (!isAdjacent) return;

    const nextTiles = [...tiles];
    nextTiles[emptyIndex] = tiles[index];
    nextTiles[index] = 0;
    setTiles(nextTiles);
    setMoves((m) => m + 1);

    if (isSlidingSolved(nextTiles)) {
      triggerHaptic('success');
      setReplaying(false);
      onComplete();
    } else {
      triggerHaptic('light');
    }
  };

  const handleReplay = () => {
    triggerHaptic('light');
    setReplaying(true);
    setTiles([...initialBoard]);
    setMoves(0);
    setShowPreview(false);
  };

  return (
    <div className="mb-6 rounded-2xl border border-[#E5A95C]/30 bg-[#0B1A14] p-3.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#E5A95C]">
            <Grid2X2 className="h-4 w-4" aria-hidden="true" />
            <span>{title || (resolvedImgUrl ? 'Puzzle photo (Taquin)' : 'Taquin de Noël')}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#9CB3A8] tabular-nums">
            Grille {gridSize}×{gridSize} · Coups joués : {moves}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {resolvedImgUrl && !showVictoryBanner && (
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 bg-[#12271F] px-2.5 py-1 text-[11px] font-medium text-[#F6D28B] hover:bg-[#19352A]"
            >
              <Eye className="h-3 w-3" aria-hidden="true" />
              <span>{showPreview ? 'Grille' : 'Modèle'}</span>
            </button>
          )}
          {(showVictoryBanner || moves > 0) && (
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 bg-[#12271F] px-2.5 py-1 text-[11px] font-medium text-[#E2ECE7] hover:bg-[#19352A]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{showVictoryBanner ? 'Rejouer' : 'Mélanger'}</span>
            </button>
          )}
        </div>
      </div>

      {showVictoryBanner && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#6EE7B7]/35 bg-[#113326] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Bravo ! Puzzle reconstitué en {moves || 'quelques'} coups !</span>
        </div>
      )}

      {showPreview && resolvedImgUrl ? (
        <div className="mx-auto mt-3.5 max-w-[300px] overflow-hidden rounded-xl border border-[#E5A95C]/40">
          <img
            src={resolvedImgUrl}
            alt="Modèle du puzzle"
            className="aspect-square w-full object-cover"
          />
        </div>
      ) : (
        <div
          className="mx-auto mt-3.5 grid max-w-[300px] gap-1.5 rounded-xl border-2 border-[#E5A95C]/45 bg-[#07120E] p-1.5"
          style={{gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`}}
          role="grid"
          aria-label="Puzzle Taquin"
        >
          {displayTiles.map((tileNum, idx) => {
            if (tileNum === 0) {
              return (
                <div
                  key="empty"
                  className="aspect-square rounded-lg border border-dashed border-white/10 bg-[#050D0A]"
                  aria-label="Case vide"
                />
              );
            }

            const origIdx = tileNum - 1;
            const origRow = Math.floor(origIdx / gridSize);
            const origCol = origIdx % gridSize;
            const isCorrectPlace = origIdx === idx;

            const r = Math.floor(idx / gridSize);
            const c = idx % gridSize;
            const movable =
              !showVictoryBanner &&
              Math.abs(r - emptyRow) + Math.abs(c - emptyCol) === 1;

            const posX = gridSize > 1 ? (origCol / (gridSize - 1)) * 100 : 0;
            const posY = gridSize > 1 ? (origRow / (gridSize - 1)) * 100 : 0;

            return (
              <button
                key={tileNum}
                type="button"
                onClick={() => handleTileClick(idx)}
                disabled={!movable}
                aria-label={`Pièce ${tileNum}`}
                style={
                  resolvedImgUrl
                    ? {
                        backgroundImage: `url(${resolvedImgUrl})`,
                        backgroundSize: `${gridSize * 100}% ${gridSize * 100}%`,
                        backgroundPosition: `${posX}% ${posY}%`,
                      }
                    : undefined
                }
                className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-lg border text-lg font-bold tabular-nums transition-transform ${
                  movable
                    ? 'cursor-pointer active:scale-95 border-[#F6D28B]/70 shadow-md'
                    : 'border-white/15'
                } ${
                  resolvedImgUrl
                    ? ''
                    : isCorrectPlace
                      ? 'bg-gradient-to-br from-[#194A35] to-[#113123] text-[#F6D28B]'
                      : 'bg-gradient-to-br from-[#152D23] to-[#0D1E17] text-white'
                }`}
              >
                {resolvedImgUrl ? (
                  <span className="absolute left-1 top-1 flex h-5 w-5 items-center justify-center rounded-md bg-black/65 text-[10px] font-bold text-[#F6D28B]">
                    {tileNum}
                  </span>
                ) : (
                  <span>{tileNum}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
