import {CheckCircle2, Eraser, Grid3X3, Lightbulb, Pencil, RotateCcw, ShieldCheck} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {SudokuDifficulty} from '../types/advent';
import {triggerHaptic} from '../utils/haptics';
import {generateSudoku, isCompleteValidSudoku} from '../utils/sudokuGenerator';

interface SudokuGameProps {
  seedKey: string;
  storageKey: string;
  title?: string;
  difficulty?: SudokuDifficulty;
  customSudokuString?: string;
  completedAt?: string;
  onComplete: () => void;
}

const DIFFICULTY_LABELS: Record<SudokuDifficulty, string> = {
  facile: 'Facile',
  moyen: 'Moyen',
  difficile: 'Difficile',
};

export const SudokuGame: React.FC<SudokuGameProps> = ({
  seedKey,
  storageKey,
  title,
  difficulty = 'facile',
  customSudokuString,
  completedAt,
  onComplete,
}) => {
  const generated = useMemo(
    () => generateSudoku(seedKey, difficulty, customSudokuString),
    [seedKey, difficulty, customSudokuString]
  );

  const [board, setBoard] = useState<number[]>(() => [...generated.puzzle]);
  const [notes, setNotes] = useState<Record<number, number[]>>({});
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [noteMode, setNoteMode] = useState(false);
  const [errorIndices, setErrorIndices] = useState<Set<number>>(new Set());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [replaying, setReplaying] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const hydratedKeyRef = React.useRef<string | null>(null);

  // Charger le brouillon local quand la case change
  useEffect(() => {
    hydratedKeyRef.current = null;
    setReplaying(false);
    setSelectedIdx(null);
    setErrorIndices(new Set());
    setStatusMessage(null);
    setConfirmClearAll(false);
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          board?: number[];
          notes?: Record<number, number[]>;
        };
        if (Array.isArray(parsed.board) && parsed.board.length === 81) {
          setBoard(parsed.board);
          setNotes(parsed.notes ?? {});
          hydratedKeyRef.current = storageKey;
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setBoard([...generated.puzzle]);
    setNotes({});
    hydratedKeyRef.current = storageKey;
  }, [storageKey, generated.puzzle]);

  // Sauvegarde locale automatique du brouillon
  useEffect(() => {
    if (hydratedKeyRef.current !== storageKey) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({board, notes}));
    } catch {
      // ignore storage errors
    }
  }, [storageKey, board, notes]);

  const isSolvedLocally = useMemo(
    () => isCompleteValidSudoku(board, generated.puzzle),
    [board, generated.puzzle]
  );

  const displayBoard =
    completedAt && !replaying && !isSolvedLocally ? generated.solution : board;
  const showVictoryBanner = Boolean(completedAt && !replaying) || isSolvedLocally;

  const hasUserProgress = useMemo(() => {
    const hasDigits = board.some(
      (val, idx) => generated.puzzle[idx] === 0 && val !== 0
    );
    const hasNotes = Object.values(notes).some((arr) => arr.length > 0);
    return hasDigits || hasNotes;
  }, [board, notes, generated.puzzle]);

  const handlePlaceNumber = (num: number) => {
    if (showVictoryBanner) return;
    setConfirmClearAll(false);

    if (selectedIdx === null) {
      triggerHaptic('light');
      setStatusMessage("Touchez d'abord une case vide de la grille.");
      return;
    }
    if (generated.puzzle[selectedIdx] !== 0) {
      triggerHaptic('light');
      setStatusMessage('Case de départ non modifiable.');
      return;
    }

    setErrorIndices((prev) => {
      if (!prev.has(selectedIdx)) return prev;
      const copy = new Set(prev);
      copy.delete(selectedIdx);
      return copy;
    });
    setStatusMessage(null);

    if (noteMode) {
      triggerHaptic('light');
      setNotes((prev) => {
        const current = prev[selectedIdx] ?? [];
        const exists = current.includes(num);
        const next = exists
          ? current.filter((n) => n !== num)
          : [...current, num].sort((a, b) => a - b);
        return {...prev, [selectedIdx]: next};
      });
      return;
    }

    // Toucher le même chiffre déjà présent dans la case l'efface
    if (board[selectedIdx] === num) {
      triggerHaptic('light');
      const nextBoard = [...board];
      nextBoard[selectedIdx] = 0;
      setBoard(nextBoard);
      return;
    }

    const nextBoard = [...board];
    nextBoard[selectedIdx] = num;
    setBoard(nextBoard);
    setNotes((prev) => {
      if (!prev[selectedIdx]) return prev;
      const copy = {...prev};
      delete copy[selectedIdx];
      return copy;
    });

    if (isCompleteValidSudoku(nextBoard, generated.puzzle)) {
      triggerHaptic('success');
      setReplaying(false);
      onComplete();
    } else {
      triggerHaptic('light');
    }
  };

  const handleClearCell = () => {
    if (showVictoryBanner) return;
    setConfirmClearAll(false);

    if (selectedIdx === null) {
      triggerHaptic('light');
      setStatusMessage("Touchez d'abord une case remplie pour l'effacer.");
      return;
    }
    if (generated.puzzle[selectedIdx] !== 0) {
      triggerHaptic('light');
      setStatusMessage("Impossible d'effacer un chiffre de départ.");
      return;
    }

    const hasValue = board[selectedIdx] !== 0;
    const hasNotes = (notes[selectedIdx]?.length ?? 0) > 0;
    if (!hasValue && !hasNotes) {
      triggerHaptic('light');
      setStatusMessage('Cette case est déjà vide.');
      return;
    }

    triggerHaptic('light');
    setErrorIndices((prev) => {
      if (!prev.has(selectedIdx)) return prev;
      const copy = new Set(prev);
      copy.delete(selectedIdx);
      return copy;
    });
    setStatusMessage(null);
    setBoard((prev) => {
      const next = [...prev];
      next[selectedIdx] = 0;
      return next;
    });
    setNotes((prev) => {
      if (!prev[selectedIdx]) return prev;
      const copy = {...prev};
      delete copy[selectedIdx];
      return copy;
    });
  };

  const handleClearAll = () => {
    if (showVictoryBanner) return;
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    triggerHaptic('light');
    setConfirmClearAll(false);
    setBoard([...generated.puzzle]);
    setNotes({});
    setErrorIndices(new Set());
    setStatusMessage('Grille réinitialisée.');
  };

  const handleCheckErrors = () => {
    setConfirmClearAll(false);
    const wrong = new Set<number>();
    for (let i = 0; i < 81; i++) {
      if (board[i] !== 0 && board[i] !== generated.solution[i]) {
        wrong.add(i);
      }
    }
    setErrorIndices(wrong);
    if (wrong.size === 0) {
      triggerHaptic('light');
      setStatusMessage('Aucune erreur pour le moment !');
    } else {
      triggerHaptic('error');
      setStatusMessage(
        `${wrong.size} ${wrong.size > 1 ? 'chiffres à revoir' : 'chiffre à revoir'}.`
      );
    }
  };

  const handleHint = () => {
    if (showVictoryBanner) return;
    setConfirmClearAll(false);
    let targetIdx = selectedIdx;
    if (
      targetIdx === null ||
      generated.puzzle[targetIdx] !== 0 ||
      board[targetIdx] === generated.solution[targetIdx]
    ) {
      targetIdx = board.findIndex(
        (val, idx) => generated.puzzle[idx] === 0 && val !== generated.solution[idx]
      );
    }
    if (targetIdx === null || targetIdx === -1) return;

    const nextBoard = [...board];
    nextBoard[targetIdx] = generated.solution[targetIdx];
    setBoard(nextBoard);
    setSelectedIdx(targetIdx);
    setErrorIndices(new Set());
    setStatusMessage(null);

    if (isCompleteValidSudoku(nextBoard, generated.puzzle)) {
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
    setConfirmClearAll(false);
    setBoard([...generated.puzzle]);
    setNotes({});
    setSelectedIdx(null);
    setErrorIndices(new Set());
    setStatusMessage(null);
  };

  // Support clavier physique sur ordinateur
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (selectedIdx === null) return;

      if (e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        handlePlaceNumber(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        handleClearCell();
      } else if (e.key === 'ArrowUp' && selectedIdx >= 9) {
        e.preventDefault();
        setSelectedIdx(selectedIdx - 9);
      } else if (e.key === 'ArrowDown' && selectedIdx < 72) {
        e.preventDefault();
        setSelectedIdx(selectedIdx + 9);
      } else if (e.key === 'ArrowLeft' && selectedIdx % 9 > 0) {
        e.preventDefault();
        setSelectedIdx(selectedIdx - 1);
      } else if (e.key === 'ArrowRight' && selectedIdx % 9 < 8) {
        e.preventDefault();
        setSelectedIdx(selectedIdx + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const selectedValue = selectedIdx !== null ? displayBoard[selectedIdx] : 0;
  const selectedRow = selectedIdx !== null ? Math.floor(selectedIdx / 9) : -1;
  const selectedCol = selectedIdx !== null ? selectedIdx % 9 : -1;
  const selectedBox =
    selectedIdx !== null
      ? Math.floor(selectedRow / 3) * 3 + Math.floor(selectedCol / 3)
      : -1;

  return (
    <div className="mb-6 rounded-2xl border border-[#E5A95C]/30 bg-[#0B1A14] p-3.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#E5A95C]">
            <Grid3X3 className="h-4 w-4" aria-hidden="true" />
            <span>{title || 'Sudoku de Noël'}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#9CB3A8]">
            Niveau {DIFFICULTY_LABELS[generated.difficulty]} · Remplissez chaque ligne, colonne et carré 3×3
          </p>
        </div>

        {showVictoryBanner ? (
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#12271F] px-2.5 py-1 text-[11px] font-medium text-[#E2ECE7] hover:bg-[#19352A]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Rejouer</span>
          </button>
        ) : hasUserProgress ? (
          <button
            type="button"
            onClick={handleClearAll}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              confirmClearAll
                ? 'border-red-400/60 bg-red-600/80 text-white'
                : 'border-white/15 bg-[#12271F] text-[#CBDAD3] hover:bg-[#19352A] hover:text-white'
            }`}
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>{confirmClearAll ? 'Confirmer ?' : 'Tout effacer'}</span>
          </button>
        ) : null}
      </div>

      {showVictoryBanner && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#6EE7B7]/35 bg-[#113326] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Bravo ! Grille de Sudoku réussie !</span>
        </div>
      )}

      {/* Grille 9×9 */}
      <div
        role="grid"
        aria-label="Grille de Sudoku"
        className="mx-auto mt-3.5 grid max-w-[360px] grid-cols-9 overflow-hidden rounded-xl border-2 border-[#E5A95C]/50 bg-[#07120E]"
      >
        {displayBoard.map((val, idx) => {
          const r = Math.floor(idx / 9);
          const c = idx % 9;
          const box = Math.floor(r / 3) * 3 + Math.floor(c / 3);
          const isGiven = generated.puzzle[idx] !== 0;
          const isSelected = selectedIdx === idx;
          const isRelated =
            selectedIdx !== null &&
            !isSelected &&
            (r === selectedRow || c === selectedCol || box === selectedBox);
          const isSameNumber =
            selectedValue !== 0 && val === selectedValue && !isSelected;
          const isWrong = errorIndices.has(idx);
          const cellNotes = notes[idx] ?? [];

          const borderClasses = [
            c % 3 === 2 && c !== 8
              ? 'border-r-2 border-r-[#E5A95C]/45'
              : c !== 8
                ? 'border-r border-r-white/10'
                : '',
            r % 3 === 2 && r !== 8
              ? 'border-b-2 border-b-[#E5A95C]/45'
              : r !== 8
                ? 'border-b border-b-white/10'
                : '',
          ].join(' ');

          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setSelectedIdx(idx);
                setStatusMessage(null);
                setConfirmClearAll(false);
              }}
              aria-label={`Ligne ${r + 1} colonne ${c + 1}${val ? `, valeur ${val}` : ', vide'}`}
              className={`relative flex aspect-square items-center justify-center text-sm sm:text-base tabular-nums transition-colors focus-visible:outline-none ${borderClasses} ${
                isWrong
                  ? 'bg-red-500/30 text-red-200'
                  : isSelected
                    ? 'bg-[#D97736]/35 ring-2 ring-inset ring-[#F6D28B]'
                    : isSameNumber
                      ? 'bg-[#E5A95C]/22'
                      : isRelated
                        ? 'bg-[#122920]'
                        : isGiven
                          ? 'bg-[#0C1D16]'
                          : 'bg-[#07120E]'
              }`}
            >
              {val !== 0 ? (
                <span
                  className={
                    isGiven
                      ? 'font-bold text-[#F2F6F4]'
                      : 'font-semibold text-[#F6D28B]'
                  }
                >
                  {val}
                </span>
              ) : cellNotes.length > 0 ? (
                <span className="grid grid-cols-3 gap-0 text-[8px] leading-none text-[#9CB3A8]">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <span key={n} className="flex items-center justify-center">
                      {cellNotes.includes(n) ? n : ''}
                    </span>
                  ))}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Barre d'outils + Pavé numérique 1..9 */}
      {!showVictoryBanner && (
        <>
          <div className="mx-auto mt-3 flex max-w-[360px] flex-wrap items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => setNoteMode((prev) => !prev)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                noteMode
                  ? 'border-[#E5A95C] bg-[#D97736]/25 text-[#F6D28B]'
                  : 'border-white/10 bg-[#12271F] text-[#CBDAD3] hover:text-white'
              }`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Notes</span>
            </button>

            <button
              type="button"
              onClick={handleClearCell}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#12271F] px-3 py-1.5 text-xs font-medium text-[#CBDAD3] active:scale-95 hover:text-white"
            >
              <Eraser className="h-3.5 w-3.5 text-[#E5A95C]" aria-hidden="true" />
              <span>Effacer</span>
            </button>

            <button
              type="button"
              onClick={handleCheckErrors}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#12271F] px-3 py-1.5 text-xs font-medium text-[#CBDAD3] hover:text-white"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#E5A95C]" aria-hidden="true" />
              <span>Vérifier</span>
            </button>

            <button
              type="button"
              onClick={handleHint}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/10 bg-[#12271F] px-3 py-1.5 text-xs font-medium text-[#CBDAD3] hover:text-white"
            >
              <Lightbulb className="h-3.5 w-3.5 text-[#F6D28B]" aria-hidden="true" />
              <span>Indice</span>
            </button>
          </div>

          {statusMessage && (
            <p className="mt-2 text-center text-xs text-[#F6D28B]">{statusMessage}</p>
          )}

          <div className="mx-auto mt-3 grid max-w-[360px] grid-cols-9 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handlePlaceNumber(num)}
                className="flex min-h-[44px] items-center justify-center rounded-xl border border-white/12 bg-[#142B22] text-base font-semibold text-white tabular-nums transition-transform active:scale-95 hover:border-[#E5A95C]/45 hover:bg-[#1A382D]"
              >
                {num}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
