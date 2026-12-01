import {CheckCircle2, Delete, Lightbulb, RotateCcw, Sparkles} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {normalizeFrenchWord} from '../utils/crosswordGenerator';
import {resolveWordleConfig} from '../utils/extraGamesGenerator';
import {triggerHaptic} from '../utils/haptics';

interface WordleGameProps {
  seedKey: string;
  storageKey: string;
  title?: string;
  targetWord?: string;
  hint?: string;
  completedAt?: string;
  onComplete: () => void;
}

type LetterStatus = 'correct' | 'present' | 'absent';

const MAX_ATTEMPTS = 6;

const AZERTY_ROWS = [
  ['A', 'Z', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['Q', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'M'],
  ['⌫', 'W', 'X', 'C', 'V', 'B', 'N', 'OK'],
];

function evaluateGuess(guess: string, target: string): LetterStatus[] {
  const result: LetterStatus[] = Array(target.length).fill('absent');
  const remainingCounts: Record<string, number> = {};

  for (let i = 0; i < target.length; i++) {
    if (guess[i] === target[i]) {
      result[i] = 'correct';
    } else {
      const ch = target[i];
      remainingCounts[ch] = (remainingCounts[ch] ?? 0) + 1;
    }
  }

  for (let i = 0; i < target.length; i++) {
    if (result[i] === 'correct') continue;
    const ch = guess[i];
    if ((remainingCounts[ch] ?? 0) > 0) {
      result[i] = 'present';
      remainingCounts[ch] -= 1;
    }
  }

  return result;
}

export const WordleGame: React.FC<WordleGameProps> = ({
  seedKey,
  storageKey,
  title,
  targetWord,
  hint,
  completedAt,
  onComplete,
}) => {
  const config = useMemo(
    () => resolveWordleConfig(seedKey, targetWord, hint),
    [seedKey, targetWord, hint]
  );
  const wordLen = config.word.length;

  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState<string>('');
  const [showHint, setShowHint] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [replaying, setReplaying] = useState(false);

  const hydratedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    hydratedKeyRef.current = null;
    setCurrentGuess('');
    setStatusMessage(null);
    setReplaying(false);
    setShowHint(false);

    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {guesses?: string[]};
        if (Array.isArray(parsed.guesses)) {
          setGuesses(
            parsed.guesses.filter((g) => typeof g === 'string' && g.length === wordLen)
          );
          hydratedKeyRef.current = storageKey;
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setGuesses([]);
    hydratedKeyRef.current = storageKey;
  }, [storageKey, wordLen]);

  useEffect(() => {
    if (hydratedKeyRef.current !== storageKey) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({guesses}));
    } catch {
      // ignore storage errors
    }
  }, [storageKey, guesses]);

  const isWonLocally = guesses.includes(config.word);
  const isLostLocally = !isWonLocally && guesses.length >= MAX_ATTEMPTS;
  const showVictoryBanner = Boolean(completedAt && !replaying) || isWonLocally;

  const keyStatuses = useMemo(() => {
    const map: Record<string, LetterStatus> = {};
    const priority: Record<LetterStatus, number> = {
      absent: 1,
      present: 2,
      correct: 3,
    };

    for (const g of guesses) {
      const statuses = evaluateGuess(g, config.word);
      for (let i = 0; i < g.length; i++) {
        const ch = g[i];
        const st = statuses[i];
        if (!map[ch] || priority[st] > priority[map[ch]]) {
          map[ch] = st;
        }
      }
    }
    return map;
  }, [guesses, config.word]);

  const handleKeyPress = useCallback(
    (key: string) => {
      if (showVictoryBanner || isLostLocally) return;
      setStatusMessage(null);

      if (key === '⌫' || key === 'BACKSPACE') {
        triggerHaptic('light');
        setCurrentGuess((prev) => prev.slice(0, -1));
        return;
      }

      if (key === 'OK' || key === 'ENTER') {
        if (currentGuess.length < wordLen) {
          triggerHaptic('error');
          setStatusMessage(`Complétez les ${wordLen} lettres du mot.`);
          return;
        }
        const nextGuesses = [...guesses, currentGuess];
        setGuesses(nextGuesses);
        setCurrentGuess('');

        if (currentGuess === config.word) {
          triggerHaptic('success');
          setReplaying(false);
          onComplete();
        } else if (nextGuesses.length >= MAX_ATTEMPTS) {
          triggerHaptic('error');
        } else {
          triggerHaptic('light');
        }
        return;
      }

      const norm = normalizeFrenchWord(key).slice(0, 1);
      if (norm && /^[A-Z]$/.test(norm) && currentGuess.length < wordLen) {
        triggerHaptic('light');
        setCurrentGuess((prev) => prev + norm);
      }
    },
    [
      showVictoryBanner,
      isLostLocally,
      currentGuess,
      wordLen,
      guesses,
      config.word,
      onComplete,
    ]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleKeyPress('BACKSPACE');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleKeyPress('ENTER');
      } else if (/^[a-zA-ZÀ-ÿ]$/.test(e.key)) {
        handleKeyPress(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKeyPress]);

  const handleReplay = () => {
    triggerHaptic('light');
    setReplaying(true);
    setGuesses([]);
    setCurrentGuess('');
    setStatusMessage(null);
  };

  const rowsToRender =
    completedAt && !replaying && !isWonLocally
      ? [config.word]
      : Array.from({length: MAX_ATTEMPTS}, (_, idx) => {
          if (idx < guesses.length) return guesses[idx];
          if (idx === guesses.length && !showVictoryBanner && !isLostLocally) {
            return currentGuess;
          }
          return '';
        });

  return (
    <div className="mb-6 rounded-2xl border border-[#E5A95C]/30 bg-[#0B1A14] p-3.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#E5A95C]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{title || 'Mot mystère'}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#9CB3A8] tabular-nums">
            Mot de {wordLen} lettres · {MAX_ATTEMPTS} essais maximum
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {config.hint && !showVictoryBanner && (
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 bg-[#12271F] px-2.5 py-1 text-[11px] font-medium text-[#F6D28B] hover:bg-[#19352A]"
            >
              <Lightbulb className="h-3 w-3" aria-hidden="true" />
              <span>{showHint ? 'Masquer indice' : 'Indice'}</span>
            </button>
          )}
          {(showVictoryBanner || isLostLocally || guesses.length > 0) && (
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 bg-[#12271F] px-2.5 py-1 text-[11px] font-medium text-[#E2ECE7] hover:bg-[#19352A]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{showVictoryBanner || isLostLocally ? 'Rejouer' : 'Recommencer'}</span>
            </button>
          )}
        </div>
      </div>

      {showHint && config.hint && (
        <p className="mt-2.5 rounded-xl border border-[#E5A95C]/25 bg-[#12271F] px-3 py-2 text-xs italic text-[#F6D28B]">
          Indice : {config.hint}
        </p>
      )}

      {showVictoryBanner && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#6EE7B7]/35 bg-[#113326] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Bravo ! Le mot mystère était bien {config.word} !</span>
        </div>
      )}

      {isLostLocally && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-red-400/35 bg-red-950/40 px-3 py-2 text-xs text-red-200">
          <span>
            Dommage ! Le mot était <strong className="text-white">{config.word}</strong>.
          </span>
          <button
            type="button"
            onClick={handleReplay}
            className="rounded-lg bg-red-500/30 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-500/45"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* Grille des essais */}
      <div className="mx-auto mt-3.5 flex max-w-[300px] flex-col gap-1.5">
        {rowsToRender.map((rowWord, rIdx) => {
          const isSubmitted =
            rIdx < guesses.length || (Boolean(completedAt && !replaying) && rIdx === 0);
          const statuses = isSubmitted ? evaluateGuess(rowWord, config.word) : null;

          return (
            <div
              key={rIdx}
              className="grid gap-1.5"
              style={{gridTemplateColumns: `repeat(${wordLen}, minmax(0, 1fr))`}}
            >
              {Array.from({length: wordLen}, (_, cIdx) => {
                const ch = rowWord[cIdx] ?? '';
                const st = statuses?.[cIdx];
                return (
                  <div
                    key={cIdx}
                    className={`flex aspect-square items-center justify-center rounded-xl border text-base font-bold uppercase transition-colors ${
                      st === 'correct'
                        ? 'border-[#6EE7B7]/60 bg-[#1B5E42] text-white'
                        : st === 'present'
                          ? 'border-[#F6D28B]/70 bg-[#B66A20] text-white'
                          : st === 'absent'
                            ? 'border-white/10 bg-[#07120E] text-[#7B9488]'
                            : ch
                              ? 'border-[#E5A95C]/70 bg-[#142D23] text-white'
                              : 'border-white/12 bg-[#081510] text-white'
                    }`}
                  >
                    {ch}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {statusMessage && (
        <p className="mt-2 text-center text-xs text-[#F6D28B]">{statusMessage}</p>
      )}

      {/* Clavier tactile AZERTY */}
      {!showVictoryBanner && !isLostLocally && (
        <div className="mx-auto mt-3.5 max-w-[360px] space-y-1.5">
          {AZERTY_ROWS.map((row, idx) => (
            <div key={idx} className="flex justify-center gap-1">
              {row.map((key) => {
                const st = keyStatuses[key];
                const isAction = key === '⌫' || key === 'OK';
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleKeyPress(key)}
                    aria-label={key === '⌫' ? 'Effacer' : key === 'OK' ? 'Valider' : key}
                    className={`flex min-h-[42px] items-center justify-center rounded-lg border text-xs font-bold transition-transform active:scale-95 ${
                      isAction ? 'px-2.5 sm:px-3' : 'flex-1'
                    } ${
                      key === 'OK'
                        ? 'border-[#E5A95C]/50 bg-[#D97736] text-white'
                        : st === 'correct'
                          ? 'border-[#6EE7B7]/50 bg-[#1B5E42] text-white'
                          : st === 'present'
                            ? 'border-[#F6D28B]/60 bg-[#B66A20] text-white'
                            : st === 'absent'
                              ? 'border-white/8 bg-[#07120E] text-[#5E786D]'
                              : 'border-white/12 bg-[#142B22] text-[#F2F6F4] hover:bg-[#1A382D]'
                    }`}
                  >
                    {key === '⌫' ? <Delete className="h-4 w-4" aria-hidden="true" /> : key}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
