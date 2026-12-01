import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Delete,
  Eraser,
  LayoutGrid,
  Lightbulb,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {CrosswordCustomEntry} from '../types/advent';
import {
  generateCrossword,
  normalizeFrenchWord,
  PlacedCrosswordWord,
} from '../utils/crosswordGenerator';
import {triggerHaptic} from '../utils/haptics';

interface CrosswordGameProps {
  seedKey: string;
  storageKey: string;
  title?: string;
  theme?: string;
  customEntries?: CrosswordCustomEntry[];
  completedAt?: string;
  onComplete: () => void;
}

const KEYBOARD_ROWS = [
  ['A', 'Z', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['Q', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'M'],
  ['W', 'X', 'C', 'V', 'B', 'N'],
];

function cellKey(r: number, c: number): string {
  return `${r},${c}`;
}

export const CrosswordGame: React.FC<CrosswordGameProps> = ({
  seedKey,
  storageKey,
  title,
  theme,
  customEntries,
  completedAt,
  onComplete,
}) => {
  const customEntriesKey = JSON.stringify(customEntries ?? []);

  const puzzle = useMemo(
    () => generateCrossword(seedKey, theme, customEntries),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seedKey, theme, customEntriesKey]
  );

  const [entries, setEntries] = useState<Record<string, string>>({});
  const [activeWordId, setActiveWordId] = useState<string>(
    puzzle.words[0]?.id ?? ''
  );
  const [cursor, setCursor] = useState<{row: number; col: number} | null>(() =>
    puzzle.words[0] ? {row: puzzle.words[0].row, col: puzzle.words[0].col} : null
  );
  const [wrongCells, setWrongCells] = useState<Set<string>>(new Set());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [replaying, setReplaying] = useState(false);
  const hydratedKeyRef = React.useRef<string | null>(null);

  // Charger le brouillon local
  useEffect(() => {
    hydratedKeyRef.current = null;
    setReplaying(false);
    setWrongCells(new Set());
    setStatusMessage(null);
    const firstWord = puzzle.words[0];
    setActiveWordId(firstWord?.id ?? '');
    setCursor(firstWord ? {row: firstWord.row, col: firstWord.col} : null);

    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        if (parsed && typeof parsed === 'object') {
          setEntries(parsed);
          hydratedKeyRef.current = storageKey;
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setEntries({});
    hydratedKeyRef.current = storageKey;
  }, [storageKey, puzzle]);

  // Sauvegarder localement
  useEffect(() => {
    if (hydratedKeyRef.current !== storageKey) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(entries));
    } catch {
      // ignore storage errors
    }
  }, [storageKey, entries]);

  const letterCells = useMemo(() => {
    const list: Array<{row: number; col: number; solutionChar: string}> = [];
    for (const row of puzzle.grid) {
      for (const cell of row) {
        if (cell.kind === 'letter' && cell.solutionChar) {
          list.push({
            row: cell.row,
            col: cell.col,
            solutionChar: cell.solutionChar,
          });
        }
      }
    }
    return list;
  }, [puzzle]);

  const isSolvedLocally = useMemo(() => {
    if (letterCells.length === 0) return false;
    return letterCells.every(
      (c) => (entries[cellKey(c.row, c.col)] ?? '') === c.solutionChar
    );
  }, [letterCells, entries]);

  const showVictoryBanner = Boolean(completedAt && !replaying) || isSolvedLocally;

  const activeWord: PlacedCrosswordWord | undefined =
    puzzle.words.find((w) => w.id === activeWordId) ?? puzzle.words[0];

  const activeWordCells = useMemo(() => {
    const set = new Set<string>();
    if (!activeWord) return set;
    const dr = activeWord.direction === 'V' ? 1 : 0;
    const dc = activeWord.direction === 'H' ? 1 : 0;
    for (let i = 0; i < activeWord.word.length; i++) {
      set.add(cellKey(activeWord.row + dr * i, activeWord.col + dc * i));
    }
    return set;
  }, [activeWord]);

  const getWordPositions = (w: PlacedCrosswordWord) => {
    const dr = w.direction === 'V' ? 1 : 0;
    const dc = w.direction === 'H' ? 1 : 0;
    return Array.from({length: w.word.length}, (_, i) => ({
      row: w.row + dr * i,
      col: w.col + dc * i,
    }));
  };

  const focusWord = (word: PlacedCrosswordWord) => {
    setActiveWordId(word.id);
    const positions = getWordPositions(word);
    const firstEmpty = positions.find(
      (p) => !(entries[cellKey(p.row, p.col)] ?? '')
    );
    setCursor(firstEmpty ?? positions[0]);
  };

  const cycleWord = (delta: number) => {
    if (puzzle.words.length === 0) return;
    const idx = puzzle.words.findIndex((w) => w.id === activeWord?.id);
    const nextIdx =
      ((idx === -1 ? 0 : idx) + delta + puzzle.words.length) % puzzle.words.length;
    triggerHaptic('light');
    focusWord(puzzle.words[nextIdx]);
  };

  const handleCellClick = (r: number, c: number) => {
    const cell = puzzle.grid[r]?.[c];
    if (!cell) return;

    if (cell.kind === 'clue' && cell.clueWordId) {
      const target = puzzle.words.find((w) => w.id === cell.clueWordId);
      if (target) {
        triggerHaptic('light');
        focusWord(target);
      }
      return;
    }

    if (cell.kind === 'letter') {
      const wordIds = cell.wordIds ?? [];
      if (wordIds.length === 0) return;
      const isSameCursor = cursor?.row === r && cursor?.col === c;
      if (isSameCursor && wordIds.length > 1) {
        const nextWordId = wordIds.find((id) => id !== activeWordId) ?? wordIds[0];
        setActiveWordId(nextWordId);
      } else if (!wordIds.includes(activeWordId)) {
        setActiveWordId(wordIds[0]);
      }
      setCursor({row: r, col: c});
      triggerHaptic('light');
    }
  };

  const checkSolvedWithEntries = (nextEntries: Record<string, string>) => {
    return (
      letterCells.length > 0 &&
      letterCells.every(
        (c) => (nextEntries[cellKey(c.row, c.col)] ?? '') === c.solutionChar
      )
    );
  };

  const handleTypeLetter = (rawChar: string) => {
    if (showVictoryBanner || !cursor || !activeWord) return;
    const clean = normalizeFrenchWord(rawChar).slice(0, 1);
    if (!clean) return;

    setWrongCells(new Set());
    setStatusMessage(null);

    const k = cellKey(cursor.row, cursor.col);
    const nextEntries = {...entries, [k]: clean};
    setEntries(nextEntries);

    if (checkSolvedWithEntries(nextEntries)) {
      triggerHaptic('success');
      setReplaying(false);
      onComplete();
      return;
    }

    triggerHaptic('light');

    // Avancer vers la prochaine case du mot actif (en privilégiant une case vide après)
    const positions = getWordPositions(activeWord);
    const currentIdx = positions.findIndex(
      (p) => p.row === cursor.row && p.col === cursor.col
    );
    if (currentIdx !== -1 && currentIdx < positions.length - 1) {
      const nextEmptyAfter = positions
        .slice(currentIdx + 1)
        .find((p) => !(nextEntries[cellKey(p.row, p.col)] ?? ''));
      setCursor(nextEmptyAfter ?? positions[currentIdx + 1]);
    }
  };

  const handleBackspace = () => {
    if (showVictoryBanner || !cursor || !activeWord) return;
    setWrongCells(new Set());
    setStatusMessage(null);

    const k = cellKey(cursor.row, cursor.col);
    const currentVal = entries[k] ?? '';
    const positions = getWordPositions(activeWord);
    const currentIdx = positions.findIndex(
      (p) => p.row === cursor.row && p.col === cursor.col
    );

    if (currentVal) {
      const next = {...entries};
      delete next[k];
      setEntries(next);
      triggerHaptic('light');
    } else if (currentIdx > 0) {
      const prevPos = positions[currentIdx - 1];
      const prevKey = cellKey(prevPos.row, prevPos.col);
      const next = {...entries};
      delete next[prevKey];
      setEntries(next);
      setCursor(prevPos);
      triggerHaptic('light');
    }
  };

  const handleCheck = () => {
    const wrong = new Set<string>();
    for (const c of letterCells) {
      const val = entries[cellKey(c.row, c.col)] ?? '';
      if (val && val !== c.solutionChar) {
        wrong.add(cellKey(c.row, c.col));
      }
    }
    setWrongCells(wrong);
    if (wrong.size === 0) {
      triggerHaptic('light');
      setStatusMessage('Toutes les lettres posées sont justes !');
    } else {
      triggerHaptic('error');
      setStatusMessage(
        `${wrong.size} ${wrong.size > 1 ? 'lettres à corriger' : 'lettre à corriger'}.`
      );
    }
  };

  const handleHint = () => {
    if (showVictoryBanner) return;
    let targetCell = cursor
      ? letterCells.find(
          (c) =>
            c.row === cursor.row &&
            c.col === cursor.col &&
            (entries[cellKey(c.row, c.col)] ?? '') !== c.solutionChar
        )
      : undefined;

    if (!targetCell && activeWord) {
      const positions = getWordPositions(activeWord);
      for (const pos of positions) {
        const match = letterCells.find(
          (c) =>
            c.row === pos.row &&
            c.col === pos.col &&
            (entries[cellKey(c.row, c.col)] ?? '') !== c.solutionChar
        );
        if (match) {
          targetCell = match;
          break;
        }
      }
    }

    if (!targetCell) {
      targetCell = letterCells.find(
        (c) => (entries[cellKey(c.row, c.col)] ?? '') !== c.solutionChar
      );
    }

    if (!targetCell) return;

    const nextEntries = {
      ...entries,
      [cellKey(targetCell.row, targetCell.col)]: targetCell.solutionChar,
    };
    setEntries(nextEntries);
    setCursor({row: targetCell.row, col: targetCell.col});
    setWrongCells(new Set());
    setStatusMessage(null);

    if (checkSolvedWithEntries(nextEntries)) {
      triggerHaptic('success');
      setReplaying(false);
      onComplete();
    } else {
      triggerHaptic('light');
    }
  };

  const handleClearActiveWord = () => {
    if (!activeWord || showVictoryBanner) return;
    triggerHaptic('light');
    const positions = getWordPositions(activeWord);
    const next = {...entries};
    for (const pos of positions) {
      const k = cellKey(pos.row, pos.col);
      // Ne pas effacer les lettres appartenant à un autre mot déjà entièrement juste? Plus simple : effacer les lettres du mot sauf celles qu'on veut revoir
      delete next[k];
    }
    setEntries(next);
    setCursor(positions[0]);
    setWrongCells(new Set());
    setStatusMessage(null);
  };

  const handleReplay = () => {
    triggerHaptic('light');
    setReplaying(true);
    setEntries({});
    setWrongCells(new Set());
    setStatusMessage(null);
    if (puzzle.words[0]) {
      setActiveWordId(puzzle.words[0].id);
      setCursor({row: puzzle.words[0].row, col: puzzle.words[0].col});
    }
  };

  // Support clavier physique sur ordinateur
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (showVictoryBanner) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (/^[a-zA-ZÀ-ÿ]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        handleTypeLetter(e.key);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        cycleWord(e.shiftKey ? -1 : 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="mb-6 rounded-2xl border border-[#E5A95C]/30 bg-[#0B1A14] p-3.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#E5A95C]">
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            <span>{title || 'Mots fléchés de Noël'}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#9CB3A8]">
            {puzzle.themeLabel} · {puzzle.words.length} mots à retrouver
          </p>
        </div>

        {showVictoryBanner && (
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#12271F] px-2.5 py-1 text-[11px] font-medium text-[#E2ECE7] hover:bg-[#19352A]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Rejouer</span>
          </button>
        )}
      </div>

      {showVictoryBanner && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#6EE7B7]/35 bg-[#113326] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Bravo ! Grille de Mots fléchés complétée !</span>
        </div>
      )}

      {/* Bandeau de définition active */}
      {activeWord && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#E5A95C]/35 bg-[#132920] px-2.5 py-2">
          <button
            type="button"
            onClick={() => cycleWord(-1)}
            className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0C1D16] text-[#CBDAD3] hover:text-white"
            aria-label="Définition précédente"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#E5A95C]">
              {activeWord.direction === 'H' ? (
                <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {activeWord.direction === 'H' ? 'Horizontal' : 'Vertical'} ·{' '}
                {activeWord.word.length} lettres
              </span>
            </p>
            <p className="mt-0.5 text-xs leading-snug text-white">
              {activeWord.clue}
            </p>
          </div>

          <button
            type="button"
            onClick={() => cycleWord(1)}
            className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0C1D16] text-[#CBDAD3] hover:text-white"
            aria-label="Définition suivante"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Grille de Mots fléchés */}
      <div
        style={{
          gridTemplateColumns: `repeat(${puzzle.cols}, minmax(0, 1fr))`,
        }}
        className="mx-auto mt-3 grid max-w-[390px] gap-1 rounded-xl border border-white/10 bg-[#060F0B] p-1.5"
      >
        {puzzle.grid.flat().map((cell) => {
          const k = cellKey(cell.row, cell.col);

          if (cell.kind === 'empty') {
            return (
              <div
                key={k}
                aria-hidden="true"
                className="aspect-square rounded-md bg-[#040A07]/60"
              />
            );
          }

          if (cell.kind === 'clue') {
            const isActiveClue = cell.clueWordId === activeWord?.id;
            return (
              <button
                key={k}
                type="button"
                onClick={() => handleCellClick(cell.row, cell.col)}
                title={cell.clueFullText}
                aria-label={`Définition ${cell.clueDirection === 'H' ? 'horizontale' : 'verticale'} : ${cell.clueFullText}`}
                className={`relative flex aspect-square flex-col items-center justify-between overflow-hidden rounded-md border p-0.5 text-center transition-colors focus-visible:outline-none ${
                  isActiveClue
                    ? 'border-[#F6D28B] bg-[#D97736]/30 text-[#FFE8B8]'
                    : 'border-[#E5A95C]/25 bg-[#173025] text-[#D7E3DC] hover:border-[#E5A95C]/50'
                }`}
              >
                <span className="flex w-full flex-1 items-center justify-center overflow-hidden px-0.5 text-[7px] leading-[1.08] font-medium line-clamp-3">
                  {cell.clueShortLabel}
                </span>
                <span className="flex w-full items-center justify-end text-[#F6D28B]">
                  {cell.clueDirection === 'H' ? (
                    <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
                  ) : (
                    <ArrowDown className="h-2.5 w-2.5" aria-hidden="true" />
                  )}
                </span>
              </button>
            );
          }

          const letter =
            completedAt && !replaying && !isSolvedLocally
              ? cell.solutionChar ?? ''
              : entries[k] ?? '';
          const isCursor = cursor?.row === cell.row && cursor?.col === cell.col;
          const isInActiveWord = activeWordCells.has(k);
          const isWrong = wrongCells.has(k);

          return (
            <button
              key={k}
              type="button"
              onClick={() => handleCellClick(cell.row, cell.col)}
              aria-label={`Case ${cell.row + 1}-${cell.col + 1}${letter ? `, lettre ${letter}` : ', vide'}`}
              className={`flex aspect-square items-center justify-center rounded-md border text-sm sm:text-base font-bold uppercase transition-colors focus-visible:outline-none ${
                isWrong
                  ? 'border-red-400 bg-red-500/30 text-red-100'
                  : isCursor && !showVictoryBanner
                    ? 'border-[#F6D28B] bg-[#D97736]/35 text-white ring-1 ring-[#F6D28B]'
                    : showVictoryBanner
                      ? 'border-[#6EE7B7]/35 bg-[#113326] text-[#D1FAE5]'
                      : isInActiveWord
                        ? 'border-[#E5A95C]/45 bg-[#173529] text-[#F6D28B]'
                        : 'border-white/15 bg-[#0C1D16] text-white'
              }`}
            >
              {letter}
            </button>
          );
        })}
      </div>

      {/* Outils + Clavier AZERTY tactile */}
      {!showVictoryBanner && (
        <>
          <div className="mx-auto mt-3 flex max-w-[390px] flex-wrap items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={handleClearActiveWord}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-white/10 bg-[#12271F] px-2.5 py-1 text-[11px] font-medium text-[#CBDAD3] hover:text-white"
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Effacer mot</span>
            </button>

            <button
              type="button"
              onClick={handleCheck}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-white/10 bg-[#12271F] px-2.5 py-1 text-[11px] font-medium text-[#CBDAD3] hover:text-white"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#E5A95C]" aria-hidden="true" />
              <span>Vérifier</span>
            </button>

            <button
              type="button"
              onClick={handleHint}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-white/10 bg-[#12271F] px-2.5 py-1 text-[11px] font-medium text-[#CBDAD3] hover:text-white"
            >
              <Lightbulb className="h-3.5 w-3.5 text-[#F6D28B]" aria-hidden="true" />
              <span>Indice</span>
            </button>
          </div>

          {statusMessage && (
            <p className="mt-2 text-center text-xs text-[#F6D28B]">{statusMessage}</p>
          )}

          {/* Clavier tactile AZERTY adapté mobile */}
          <div className="mx-auto mt-3 max-w-[390px] space-y-1.5">
            {KEYBOARD_ROWS.map((rowKeys, rIdx) => (
              <div key={rIdx} className="flex items-center justify-center gap-1">
                {rowKeys.map((letter) => (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => handleTypeLetter(letter)}
                    className="flex h-10 min-w-0 flex-1 items-center justify-center rounded-lg border border-white/12 bg-[#142B22] text-xs sm:text-sm font-semibold text-white transition-transform active:scale-95 hover:border-[#E5A95C]/45 hover:bg-[#1B392E]"
                  >
                    {letter}
                  </button>
                ))}
                {rIdx === 2 && (
                  <button
                    type="button"
                    onClick={handleBackspace}
                    aria-label="Effacer la lettre"
                    className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg border border-[#E5A95C]/30 bg-[#1A3329] text-[#F6D28B] transition-transform active:scale-95 hover:bg-[#224135]"
                  >
                    <Delete className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
