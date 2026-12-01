import {CheckCircle2, Lightbulb, RotateCcw, Search} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {generateWordSearch} from '../utils/extraGamesGenerator';
import {triggerHaptic} from '../utils/haptics';

interface WordSearchGameProps {
  seedKey: string;
  storageKey: string;
  title?: string;
  theme?: string;
  words?: string[];
  completedAt?: string;
  onComplete: () => void;
}

interface Coord {
  r: number;
  c: number;
}

function getLineCoords(a: Coord, b: Coord): Coord[] | null {
  const dr = b.r - a.r;
  const dc = b.c - a.c;
  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  if (steps === 0) return [a];

  const isHorizontal = dr === 0;
  const isVertical = dc === 0;
  const isDiagonal = Math.abs(dr) === Math.abs(dc);
  if (!isHorizontal && !isVertical && !isDiagonal) return null;

  const stepR = Math.sign(dr);
  const stepC = Math.sign(dc);
  const coords: Coord[] = [];
  for (let i = 0; i <= steps; i++) {
    coords.push({r: a.r + stepR * i, c: a.c + stepC * i});
  }
  return coords;
}

function findWordInGrid(grid: string[][], word: string): Coord[] | null {
  const size = grid.length;
  const dirs = [
    {dr: 0, dc: 1},
    {dr: 1, dc: 0},
    {dr: 1, dc: 1},
    {dr: -1, dc: 1},
    {dr: 0, dc: -1},
    {dr: -1, dc: 0},
    {dr: -1, dc: -1},
    {dr: 1, dc: -1},
  ];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] !== word[0]) continue;
      for (const dir of dirs) {
        const endR = r + dir.dr * (word.length - 1);
        const endC = c + dir.dc * (word.length - 1);
        if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;
        const coords: Coord[] = [];
        let ok = true;
        for (let i = 0; i < word.length; i++) {
          const nr = r + dir.dr * i;
          const nc = c + dir.dc * i;
          if (grid[nr][nc] !== word[i]) {
            ok = false;
            break;
          }
          coords.push({r: nr, c: nc});
        }
        if (ok) return coords;
      }
    }
  }
  return null;
}

export const WordSearchGame: React.FC<WordSearchGameProps> = ({
  seedKey,
  storageKey,
  title,
  theme,
  words,
  completedAt,
  onComplete,
}) => {
  const puzzle = useMemo(
    () => generateWordSearch(seedKey, theme, words),
    [seedKey, theme, words]
  );

  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [foundCellKeys, setFoundCellKeys] = useState<string[]>([]);
  const [startCell, setStartCell] = useState<Coord | null>(null);
  const [hoverCell, setHoverCell] = useState<Coord | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [replaying, setReplaying] = useState(false);

  const hydratedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    hydratedKeyRef.current = null;
    setStartCell(null);
    setHoverCell(null);
    setIsDragging(false);
    setStatusMessage(null);
    setReplaying(false);

    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          foundWords?: string[];
          foundCellKeys?: string[];
        };
        if (Array.isArray(parsed.foundWords)) {
          setFoundWords(parsed.foundWords);
          setFoundCellKeys(
            Array.isArray(parsed.foundCellKeys) ? parsed.foundCellKeys : []
          );
          hydratedKeyRef.current = storageKey;
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setFoundWords([]);
    setFoundCellKeys([]);
    hydratedKeyRef.current = storageKey;
  }, [storageKey]);

  useEffect(() => {
    if (hydratedKeyRef.current !== storageKey) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({foundWords, foundCellKeys})
      );
    } catch {
      // ignore storage errors
    }
  }, [storageKey, foundWords, foundCellKeys]);

  const isSolvedLocally =
    puzzle.words.length > 0 && foundWords.length >= puzzle.words.length;
  const showVictoryBanner = Boolean(completedAt && !replaying) || isSolvedLocally;

  const foundSet = useMemo(() => new Set(foundCellKeys), [foundCellKeys]);

  const previewSet = useMemo(() => {
    const set = new Set<string>();
    if (!startCell) return set;
    const end = hoverCell ?? startCell;
    const line = getLineCoords(startCell, end);
    if (!line) {
      set.add(`${startCell.r},${startCell.c}`);
      return set;
    }
    for (const pt of line) {
      set.add(`${pt.r},${pt.c}`);
    }
    return set;
  }, [startCell, hoverCell]);

  const evaluateSelection = (a: Coord, b: Coord) => {
    const line = getLineCoords(a, b);
    if (!line || line.length < 2) return false;

    const forward = line.map((pt) => puzzle.grid[pt.r][pt.c]).join('');
    const backward = [...forward].reverse().join('');

    const matchedWord = puzzle.words.find(
      (w) => !foundWords.includes(w) && (w === forward || w === backward)
    );

    if (!matchedWord) {
      triggerHaptic('light');
      setStatusMessage("Ce tracé ne correspond pas à un mot de la liste.");
      return false;
    }

    const nextFoundWords = [...foundWords, matchedWord];
    const nextCellKeys = Array.from(
      new Set([...foundCellKeys, ...line.map((pt) => `${pt.r},${pt.c}`)])
    );
    setFoundWords(nextFoundWords);
    setFoundCellKeys(nextCellKeys);
    setStatusMessage(`Mot trouvé : ${matchedWord} !`);

    if (nextFoundWords.length >= puzzle.words.length) {
      triggerHaptic('success');
      setReplaying(false);
      onComplete();
    } else {
      triggerHaptic('success');
    }
    return true;
  };

  const handleCellPointerDown = (r: number, c: number) => {
    if (showVictoryBanner) return;
    setStatusMessage(null);

    // Mode 2 clics (début puis fin) si déjà un point de départ sélectionné sans drag
    if (startCell && !isDragging && (startCell.r !== r || startCell.c !== c)) {
      const line = getLineCoords(startCell, {r, c});
      if (line) {
        evaluateSelection(startCell, {r, c});
        setStartCell(null);
        setHoverCell(null);
        return;
      }
    }

    triggerHaptic('light');
    setStartCell({r, c});
    setHoverCell({r, c});
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !startCell) return;
    const target = document.elementFromPoint(e.clientX, e.clientY);
    const cellEl = target?.closest('[data-ws-cell]') as HTMLElement | null;
    if (!cellEl) return;
    const r = Number(cellEl.dataset.wsRow);
    const c = Number(cellEl.dataset.wsCol);
    if (!Number.isNaN(r) && !Number.isNaN(c)) {
      setHoverCell({r, c});
    }
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    if (startCell && hoverCell && (startCell.r !== hoverCell.r || startCell.c !== hoverCell.c)) {
      evaluateSelection(startCell, hoverCell);
      setStartCell(null);
      setHoverCell(null);
    }
  };

  const handleHint = () => {
    if (showVictoryBanner) return;
    const nextWord = puzzle.words.find((w) => !foundWords.includes(w));
    if (!nextWord) return;
    const coords = findWordInGrid(puzzle.grid, nextWord);
    if (!coords) return;

    const nextFoundWords = [...foundWords, nextWord];
    const nextCellKeys = Array.from(
      new Set([...foundCellKeys, ...coords.map((pt) => `${pt.r},${pt.c}`)])
    );
    setFoundWords(nextFoundWords);
    setFoundCellKeys(nextCellKeys);
    setStartCell(null);
    setHoverCell(null);
    setStatusMessage(`Indice révélé : ${nextWord}`);

    if (nextFoundWords.length >= puzzle.words.length) {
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
    setFoundWords([]);
    setFoundCellKeys([]);
    setStartCell(null);
    setHoverCell(null);
    setStatusMessage(null);
  };

  return (
    <div
      className="mb-6 rounded-2xl border border-[#E5A95C]/30 bg-[#0B1A14] p-3.5 sm:p-5"
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#E5A95C]">
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{title || 'Mots mêlés de Noël'}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#9CB3A8]">
            Glissez sur les lettres ou touchez la première puis la dernière lettre
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {!showVictoryBanner && (
            <button
              type="button"
              onClick={handleHint}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 bg-[#12271F] px-2.5 py-1 text-[11px] font-medium text-[#F6D28B] hover:bg-[#19352A]"
            >
              <Lightbulb className="h-3 w-3" aria-hidden="true" />
              <span>Indice</span>
            </button>
          )}
          {(showVictoryBanner || foundWords.length > 0) && (
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 bg-[#12271F] px-2.5 py-1 text-[11px] font-medium text-[#E2ECE7] hover:bg-[#19352A]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{showVictoryBanner ? 'Rejouer' : 'Recommencer'}</span>
            </button>
          )}
        </div>
      </div>

      {showVictoryBanner && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#6EE7B7]/35 bg-[#113326] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Bravo ! Tous les mots cachés ont été retrouvés !</span>
        </div>
      )}

      <div
        className="mx-auto mt-3.5 grid max-w-[352px] touch-none select-none grid-cols-8 gap-1 rounded-xl border border-white/12 bg-[#07120E] p-1.5"
        onPointerMove={handlePointerMove}
        role="grid"
        aria-label="Grille de mots mêlés"
      >
        {puzzle.grid.map((row, r) =>
          row.map((letter, c) => {
            const key = `${r},${c}`;
            const isPreview = previewSet.has(key);
            const isFound = foundSet.has(key);

            return (
              <button
                key={key}
                type="button"
                data-ws-cell="1"
                data-ws-row={r}
                data-ws-col={c}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleCellPointerDown(r, c);
                }}
                aria-label={`Ligne ${r + 1} colonne ${c + 1}, lettre ${letter}`}
                className={`flex aspect-square items-center justify-center rounded-lg text-sm font-bold transition-colors ${
                  isPreview
                    ? 'bg-[#D97736] text-white ring-1 ring-[#F6D28B]'
                    : isFound
                      ? 'bg-[#174834] text-[#6EE7B7] border border-[#6EE7B7]/35'
                      : 'bg-[#10241C] text-[#F2F6F4] hover:bg-[#163126]'
                }`}
              >
                {letter}
              </button>
            );
          })
        )}
      </div>

      {statusMessage && (
        <p className="mt-2 text-center text-xs text-[#F6D28B]">{statusMessage}</p>
      )}

      {/* Liste des mots à retrouver */}
      <div className="mt-3.5 flex flex-wrap justify-center gap-1.5">
        {puzzle.words.map((word) => {
          const isDone = showVictoryBanner || foundWords.includes(word);
          return (
            <span
              key={word}
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold tracking-wide transition-colors ${
                isDone
                  ? 'border-[#6EE7B7]/35 bg-[#113326] text-[#6EE7B7] line-through'
                  : 'border-white/12 bg-[#12271F] text-[#E2ECE7]'
              }`}
            >
              {word}
            </span>
          );
        })}
      </div>
    </div>
  );
};
