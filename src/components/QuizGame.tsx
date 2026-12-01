import {ArrowRight, CheckCircle2, HelpCircle, RotateCcw, XCircle} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {QuizQuestion} from '../types/advent';
import {resolveQuizQuestions} from '../utils/extraGamesGenerator';
import {triggerHaptic} from '../utils/haptics';

interface QuizGameProps {
  seedKey: string;
  storageKey: string;
  title?: string;
  quizQuestions?: QuizQuestion[];
  completedAt?: string;
  onComplete: () => void;
}

export const QuizGame: React.FC<QuizGameProps> = ({
  seedKey,
  storageKey,
  title,
  quizQuestions,
  completedAt,
  onComplete,
}) => {
  const questions = useMemo(
    () => resolveQuizQuestions(seedKey, quizQuestions),
    [seedKey, quizQuestions]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answeredCorrectly, setAnsweredCorrectly] = useState<boolean[]>([]);
  const [replaying, setReplaying] = useState(false);

  const hydratedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    hydratedKeyRef.current = null;
    setSelectedOption(null);
    setReplaying(false);

    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          currentIndex?: number;
          answeredCorrectly?: boolean[];
        };
        if (Array.isArray(parsed.answeredCorrectly)) {
          const validLen = Math.min(
            parsed.currentIndex ?? 0,
            Math.max(0, questions.length - 1)
          );
          setCurrentIndex(validLen);
          setAnsweredCorrectly(parsed.answeredCorrectly);
          hydratedKeyRef.current = storageKey;
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setCurrentIndex(0);
    setAnsweredCorrectly([]);
    hydratedKeyRef.current = storageKey;
  }, [storageKey, questions.length]);

  useEffect(() => {
    if (hydratedKeyRef.current !== storageKey) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({currentIndex, answeredCorrectly})
      );
    } catch {
      // ignore storage errors
    }
  }, [storageKey, currentIndex, answeredCorrectly]);

  const isSolvedLocally =
    questions.length > 0 &&
    answeredCorrectly.length >= questions.length &&
    answeredCorrectly.every(Boolean);
  const showVictoryBanner = Boolean(completedAt && !replaying) || isSolvedLocally;

  const currentQuestion = questions[currentIndex];
  const isCurrentCorrect =
    selectedOption !== null && selectedOption === currentQuestion?.correctIndex;

  const handleSelectOption = (idx: number) => {
    if (showVictoryBanner || !currentQuestion) return;
    setSelectedOption(idx);

    if (idx === currentQuestion.correctIndex) {
      triggerHaptic('success');
      const nextCorrect = [...answeredCorrectly];
      nextCorrect[currentIndex] = true;
      setAnsweredCorrectly(nextCorrect);

      if (currentIndex === questions.length - 1) {
        setReplaying(false);
        onComplete();
      }
    } else {
      triggerHaptic('error');
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      triggerHaptic('light');
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const handleReplay = () => {
    triggerHaptic('light');
    setReplaying(true);
    setCurrentIndex(0);
    setSelectedOption(null);
    setAnsweredCorrectly([]);
  };

  return (
    <div className="mb-6 rounded-2xl border border-[#E5A95C]/30 bg-[#0B1A14] p-3.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#E5A95C]">
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            <span>{title || 'Quiz de Noël'}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#9CB3A8] tabular-nums">
            {showVictoryBanner
              ? `${questions.length} / ${questions.length} bonnes réponses`
              : `Question ${currentIndex + 1} sur ${questions.length}`}
          </p>
        </div>

        {(showVictoryBanner || currentIndex > 0) && (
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

      {showVictoryBanner ? (
        <div className="mt-3 space-y-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-[#6EE7B7]/35 bg-[#113326] px-3 py-2 text-xs font-semibold text-[#6EE7B7]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Bravo ! Quiz terminé avec succès !</span>
          </div>
          <div className="space-y-1.5">
            {questions.map((q, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-white/8 bg-[#12271F] px-3 py-2 text-xs"
              >
                <p className="font-medium text-[#E2ECE7]">{q.question}</p>
                <p className="mt-0.5 font-semibold text-[#6EE7B7]">
                  Réponse : {q.options[q.correctIndex]}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        currentQuestion && (
          <div className="mt-3.5 space-y-2.5">
            <p className="rounded-xl border border-white/10 bg-[#12271F] p-3.5 text-sm font-medium leading-relaxed text-white">
              {currentQuestion.question}
            </p>

            <div className="space-y-2">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isRight = idx === currentQuestion.correctIndex;
                const showRight = isSelected && isRight;
                const showWrong = isSelected && !isRight;

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectOption(idx)}
                    disabled={isCurrentCorrect}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors sm:text-sm ${
                      showRight
                        ? 'border-[#6EE7B7]/60 bg-[#143D2C] text-[#E6FAF0]'
                        : showWrong
                          ? 'border-red-400/55 bg-red-950/45 text-red-200'
                          : 'border-white/12 bg-[#0F221A] text-[#E2ECE7] hover:border-[#E5A95C]/50 hover:bg-[#152E23]'
                    }`}
                  >
                    <span>{opt}</span>
                    {showRight && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6EE7B7]" aria-hidden="true" />
                    )}
                    {showWrong && (
                      <XCircle className="h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && !isCurrentCorrect && (
              <p className="text-center text-xs text-red-300">
                Ce n'est pas celle-ci — essayez une autre réponse !
              </p>
            )}

            {isCurrentCorrect && currentIndex < questions.length - 1 && (
              <button
                type="button"
                onClick={handleNext}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D97736] to-[#E5A95C] px-4 py-2 text-xs font-semibold text-[#170C03] transition-transform active:scale-[0.98]"
              >
                <span>Question suivante</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        )
      )}
    </div>
  );
};
