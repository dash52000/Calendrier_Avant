import {CheckCircle2, Lightbulb, MessageCircleQuestion, RotateCcw, Send} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {normalizeFrenchWord} from '../utils/crosswordGenerator';
import {resolveRiddleConfig} from '../utils/extraGamesGenerator';
import {triggerHaptic} from '../utils/haptics';

interface RiddleGameProps {
  seedKey: string;
  storageKey: string;
  title?: string;
  riddleQuestion?: string;
  riddleAnswer?: string;
  hint?: string;
  completedAt?: string;
  onComplete: () => void;
}

function stripFrenchArticle(norm: string): string {
  return norm.replace(/^(LE|LA|LES|UN|UNE|DES|L)\s*/, '');
}

export const RiddleGame: React.FC<RiddleGameProps> = ({
  seedKey,
  storageKey,
  title,
  riddleQuestion,
  riddleAnswer,
  hint,
  completedAt,
  onComplete,
}) => {
  const config = useMemo(
    () => resolveRiddleConfig(seedKey, riddleQuestion, riddleAnswer, hint),
    [seedKey, riddleQuestion, riddleAnswer, hint]
  );

  const [answerInput, setAnswerInput] = useState('');
  const [solvedLocally, setSolvedLocally] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [errorFeedback, setErrorFeedback] = useState(false);
  const [replaying, setReplaying] = useState(false);

  const hydratedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    hydratedKeyRef.current = null;
    setErrorFeedback(false);
    setShowHint(false);
    setReplaying(false);

    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {solved?: boolean; answerInput?: string};
        if (parsed.solved) {
          setSolvedLocally(true);
          setAnswerInput(parsed.answerInput ?? config.answer);
          hydratedKeyRef.current = storageKey;
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setSolvedLocally(false);
    setAnswerInput('');
    hydratedKeyRef.current = storageKey;
  }, [storageKey, config.answer]);

  useEffect(() => {
    if (hydratedKeyRef.current !== storageKey) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({solved: solvedLocally, answerInput})
      );
    } catch {
      // ignore storage errors
    }
  }, [storageKey, solvedLocally, answerInput]);

  const showVictoryBanner = Boolean(completedAt && !replaying) || solvedLocally;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (showVictoryBanner) return;

    const userNorm = stripFrenchArticle(normalizeFrenchWord(answerInput));
    const expectedNorm = stripFrenchArticle(normalizeFrenchWord(config.answer));

    if (!userNorm) {
      triggerHaptic('light');
      return;
    }

    if (userNorm === expectedNorm) {
      triggerHaptic('success');
      setSolvedLocally(true);
      setErrorFeedback(false);
      setReplaying(false);
      onComplete();
    } else {
      triggerHaptic('error');
      setErrorFeedback(true);
    }
  };

  const handleReplay = () => {
    triggerHaptic('light');
    setReplaying(true);
    setSolvedLocally(false);
    setAnswerInput('');
    setErrorFeedback(false);
  };

  return (
    <div className="mb-6 rounded-2xl border border-[#E5A95C]/30 bg-[#0B1A14] p-3.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#E5A95C]">
            <MessageCircleQuestion className="h-4 w-4" aria-hidden="true" />
            <span>{title || 'Énigme de Noël'}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#9CB3A8]">
            Trouvez le mot secret pour débloquer le succès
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
          {showVictoryBanner && (
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 bg-[#12271F] px-2.5 py-1 text-[11px] font-medium text-[#E2ECE7] hover:bg-[#19352A]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Rejouer</span>
            </button>
          )}
        </div>
      </div>

      <p className="mt-3.5 rounded-xl border border-white/10 bg-[#12271F] p-3.5 text-sm leading-relaxed text-[#F2F6F4]">
        {config.question}
      </p>

      {showHint && config.hint && !showVictoryBanner && (
        <p className="mt-2.5 rounded-xl border border-[#E5A95C]/25 bg-[#12271F]/80 px-3 py-2 text-xs italic text-[#F6D28B]">
          Indice : {config.hint}
        </p>
      )}

      {showVictoryBanner ? (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#6EE7B7]/35 bg-[#113326] px-3 py-2.5 text-xs font-semibold text-[#6EE7B7]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Bravo ! La réponse était bien « {config.answer} » !</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-3.5 flex items-center gap-2">
          <input
            type="text"
            value={answerInput}
            onChange={(e) => {
              setAnswerInput(e.target.value);
              setErrorFeedback(false);
            }}
            placeholder="Votre réponse..."
            aria-label="Votre réponse à l'énigme"
            className={`min-h-[44px] flex-1 rounded-xl border bg-[#07120E] px-3.5 py-2 text-sm text-white placeholder-[#5E786D] focus:outline-none focus:ring-2 focus:ring-[#E5A95C] ${
              errorFeedback ? 'border-red-400 animate-gentle-shake' : 'border-white/15'
            }`}
          />
          <button
            type="submit"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D97736] to-[#E5A95C] px-4 py-2 text-xs font-semibold text-[#170C03] transition-transform active:scale-95"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Valider</span>
          </button>
        </form>
      )}

      {errorFeedback && !showVictoryBanner && (
        <p className="mt-2 text-xs text-red-300">
          Ce n'est pas encore la bonne réponse — essayez encore !
        </p>
      )}
    </div>
  );
};
