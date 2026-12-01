import {
  CheckCircle2,
  ExternalLink,
  Film,
  Heart,
  ImageOff,
  Smile,
  Sparkles,
  Star,
  Ticket,
  X,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import React, {useEffect, useState} from 'react';
import {DaySurprise, ReactionId} from '../types/advent';
import {CrosswordGame} from './CrosswordGame';
import {HeicAwareImage} from './HeicAwareImage';
import {MemoryGame} from './MemoryGame';
import {QuizGame} from './QuizGame';
import {RiddleGame} from './RiddleGame';
import {SlidingPuzzleGame} from './SlidingPuzzleGame';
import {SudokuGame} from './SudokuGame';
import {WordSearchGame} from './WordSearchGame';
import {WordleGame} from './WordleGame';

interface SurpriseModalProps {
  isOpen: boolean;
  calendarId: string;
  profileId: string;
  profileName: string;
  surprise: DaySurprise | null;
  redeemedAt?: string;
  gameCompletedAt?: string;
  reaction?: ReactionId;
  note?: string;
  onClose: () => void;
  onRedeemVoucher: (day: number) => void;
  onCompleteGame: (day: number) => void;
  onSelectReaction: (day: number, reaction: ReactionId | null) => void;
  onSaveNote: (day: number, note: string) => void;
}

const REACTION_OPTIONS: Array<{
  id: ReactionId;
  label: string;
  Icon: React.FC<{className?: string}>;
}> = [
  {id: 'heart', label: 'Coup de cœur', Icon: Heart},
  {id: 'magic', label: 'Magique', Icon: Sparkles},
  {id: 'joy', label: 'Joyeux', Icon: Smile},
  {id: 'star', label: 'Inoubliable', Icon: Star},
];

export const SurpriseModal: React.FC<SurpriseModalProps> = ({
  isOpen,
  calendarId,
  profileId,
  profileName,
  surprise,
  redeemedAt,
  gameCompletedAt,
  reaction,
  note,
  onClose,
  onRedeemVoucher,
  onCompleteGame,
  onSelectReaction,
  onSaveNote,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [draftNote, setDraftNote] = useState(note ?? '');
  const [noteSavedFeedback, setNoteSavedFeedback] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    setVideoFailed(false);
    setDraftNote(note ?? '');
    setNoteSavedFeedback(false);
  }, [surprise?.day, surprise?.imageUrl, surprise?.videoUrl, note]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const formattedRedeemedDate = redeemedAt
    ? new Date(redeemedAt).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
      })
    : null;

  const handleSaveNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!surprise) return;
    onSaveNote(surprise.day, draftNote.trim());
    setNoteSavedFeedback(true);
    window.setTimeout(() => setNoteSavedFeedback(false), 2200);
  };

  return (
    <AnimatePresence>
      {isOpen && surprise && (
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.2}}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="surprise-modal-title"
        >
          <motion.article
            initial={{opacity: 0, y: 44, scale: 0.98}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 36, scale: 0.98}}
            transition={{duration: 0.26, ease: [0.16, 1, 0.3, 1]}}
            onClick={(e) => e.stopPropagation()}
            className="card-grain relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-[#E5A95C]/30 bg-[#0E2019] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[#F2F6F4] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.9)] sm:max-h-[90dvh] sm:rounded-3xl sm:p-8"
          >
            {/* Poignée visuelle de feuille mobile */}
            <div
              aria-hidden="true"
              className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/25 sm:hidden"
            />
            {/* En-tête de la carte de vœux */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#E5A95C]">
                  <span>Calendrier de {profileName}</span>
                  <span aria-hidden="true" className="mx-2 text-[#5E786D]">
                    ·
                  </span>
                  <span className="tabular-nums">Case {surprise.day} / 24</span>
                </p>
                <h2
                  id="surprise-modal-title"
                  className="mt-1 font-display text-3xl font-semibold text-white sm:text-4xl"
                >
                  {surprise.day} Décembre
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/10 bg-[#142B22] text-[#CBDAD3] transition-colors hover:bg-[#1A372C] hover:text-white"
                aria-label="Fermer la carte surprise"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="my-5 h-px w-full bg-gradient-to-r from-[#E5A95C]/40 via-white/10 to-transparent" />

            {/* Vidéo surprise si présente (01.mp4 / 01.mov / 01.m4v / 01.webm) */}
            {surprise.videoUrl && (
              <div className="mb-6 overflow-hidden rounded-2xl border border-white/10 bg-[#081510]">
                {!videoFailed ? (
                  <video
                    src={surprise.videoUrl}
                    controls
                    playsInline
                    preload="metadata"
                    onError={() => setVideoFailed(true)}
                    className="max-h-[55dvh] w-full object-contain bg-black"
                  />
                ) : (
                  <div className="flex h-44 flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#10241C] to-[#081510] p-4 text-center text-xs text-[#9CB3A8]">
                    <Film className="h-6 w-6 text-[#E5A95C]/70" aria-hidden="true" />
                    <span>
                      Vidéo indisponible dans ce navigateur (format iPhone HEVC ou hors ligne).
                    </span>
                    <a
                      href={surprise.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E5A95C]/40 bg-[#D97736]/25 px-3.5 py-1.5 text-xs font-medium text-[#F6D28B] hover:bg-[#D97736]/35"
                    >
                      <span>Ouvrir la vidéo</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Photo surprise affichée en entier sans rognage (inclut HEIC iPhone) */}
            {surprise.imageUrl && (
              <div className="mb-6 overflow-hidden rounded-2xl border border-white/10 bg-[#081510]">
                {!imgFailed ? (
                  <HeicAwareImage
                    src={surprise.imageUrl}
                    alt={`Surprise photo du ${surprise.day} décembre`}
                    isHeic={surprise.imageIsHeic}
                    onError={() => setImgFailed(true)}
                    className="max-h-[55dvh] w-full object-contain"
                  />
                ) : (
                  <div className="flex h-48 flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#10241C] to-[#081510] p-4 text-center text-xs text-[#9CB3A8]">
                    <ImageOff className="h-6 w-6 text-[#E5A95C]/70" aria-hidden="true" />
                    <span>Image indisponible hors ligne ou accès restreint.</span>
                  </div>
                )}
              </div>
            )}

            {/* Mot doux / texte si présent */}
            {surprise.text && (
              <div className="mb-6 rounded-2xl border border-white/8 bg-[#12271F]/80 p-5">
                <p className="font-display text-lg italic leading-relaxed text-[#F2F6F4] sm:text-xl">
                  « {surprise.text} »
                </p>
              </div>
            )}

            {/* Mini-jeu du jour (8 types disponibles) */}
            {surprise.miniGame?.type === 'sudoku' && (
              <SudokuGame
                seedKey={`${calendarId}:${profileId}:${surprise.day}`}
                storageKey={`avent_sudoku_v1_${calendarId}_${profileId}_${surprise.day}`}
                title={surprise.miniGame.title}
                difficulty={surprise.miniGame.difficulty}
                customSudokuString={surprise.miniGame.customSudokuString}
                completedAt={gameCompletedAt}
                onComplete={() => onCompleteGame(surprise.day)}
              />
            )}

            {surprise.miniGame?.type === 'crossword' && (
              <CrosswordGame
                seedKey={`${calendarId}:${profileId}:${surprise.day}`}
                storageKey={`avent_crossword_v1_${calendarId}_${profileId}_${surprise.day}`}
                title={surprise.miniGame.title}
                theme={surprise.miniGame.theme}
                customEntries={surprise.miniGame.customEntries}
                completedAt={gameCompletedAt}
                onComplete={() => onCompleteGame(surprise.day)}
              />
            )}

            {surprise.miniGame?.type === 'memory' && (
              <MemoryGame
                seedKey={`${calendarId}:${profileId}:${surprise.day}`}
                storageKey={`avent_memory_v1_${calendarId}_${profileId}_${surprise.day}`}
                title={surprise.miniGame.title}
                theme={surprise.miniGame.theme}
                memoryItems={surprise.miniGame.memoryItems}
                completedAt={gameCompletedAt}
                onComplete={() => onCompleteGame(surprise.day)}
              />
            )}

            {surprise.miniGame?.type === 'wordsearch' && (
              <WordSearchGame
                seedKey={`${calendarId}:${profileId}:${surprise.day}`}
                storageKey={`avent_wordsearch_v1_${calendarId}_${profileId}_${surprise.day}`}
                title={surprise.miniGame.title}
                theme={surprise.miniGame.theme}
                words={surprise.miniGame.words}
                completedAt={gameCompletedAt}
                onComplete={() => onCompleteGame(surprise.day)}
              />
            )}

            {surprise.miniGame?.type === 'wordle' && (
              <WordleGame
                seedKey={`${calendarId}:${profileId}:${surprise.day}`}
                storageKey={`avent_wordle_v1_${calendarId}_${profileId}_${surprise.day}`}
                title={surprise.miniGame.title}
                targetWord={surprise.miniGame.targetWord}
                hint={surprise.miniGame.hint}
                completedAt={gameCompletedAt}
                onComplete={() => onCompleteGame(surprise.day)}
              />
            )}

            {surprise.miniGame?.type === 'quiz' && (
              <QuizGame
                seedKey={`${calendarId}:${profileId}:${surprise.day}`}
                storageKey={`avent_quiz_v1_${calendarId}_${profileId}_${surprise.day}`}
                title={surprise.miniGame.title}
                quizQuestions={surprise.miniGame.quizQuestions}
                completedAt={gameCompletedAt}
                onComplete={() => onCompleteGame(surprise.day)}
              />
            )}

            {surprise.miniGame?.type === 'sliding' && (
              <SlidingPuzzleGame
                seedKey={`${calendarId}:${profileId}:${surprise.day}`}
                storageKey={`avent_sliding_v1_${calendarId}_${profileId}_${surprise.day}`}
                title={surprise.miniGame.title}
                gridSize={surprise.miniGame.gridSize}
                imageUrl={surprise.imageUrl}
                imageIsHeic={surprise.imageIsHeic}
                completedAt={gameCompletedAt}
                onComplete={() => onCompleteGame(surprise.day)}
              />
            )}

            {surprise.miniGame?.type === 'riddle' && (
              <RiddleGame
                seedKey={`${calendarId}:${profileId}:${surprise.day}`}
                storageKey={`avent_riddle_v1_${calendarId}_${profileId}_${surprise.day}`}
                title={surprise.miniGame.title}
                riddleQuestion={surprise.miniGame.riddleQuestion}
                riddleAnswer={surprise.miniGame.riddleAnswer}
                hint={surprise.miniGame.hint}
                completedAt={gameCompletedAt}
                onComplete={() => onCompleteGame(surprise.day)}
              />
            )}

            {/* Bon cadeau / Ticket privilège (_bon.txt) */}
            {surprise.voucherText && (
              <div className="voucher-perforated relative mb-6 rounded-2xl border border-[#E5A95C]/45 bg-gradient-to-br from-[#193328] via-[#132920] to-[#0D1E17] px-7 py-6 shadow-inner">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#E5A95C]">
                      <Ticket className="h-4 w-4" aria-hidden="true" />
                      <span>Bon Privilège</span>
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#F2F6F4] sm:text-base">
                      {surprise.voucherText}
                    </p>
                  </div>

                  {/* Sceau doré en relief */}
                  <div
                    aria-hidden="true"
                    className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-full border-2 border-[#F6D28B]/70 bg-gradient-to-br from-[#F6D28B] via-[#D97736] to-[#9A4A1A] text-center text-[#1B0F04] shadow-lg"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span className="mt-0.5 text-[9px] font-bold leading-none">
                      NOËL
                    </span>
                  </div>
                </div>

                <div className="mt-5 border-t border-dashed border-[#E5A95C]/30 pt-4">
                  {redeemedAt ? (
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#6EE7B7]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Bon validé et utilisé le {formattedRedeemedDate}</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRedeemVoucher(surprise.day)}
                      className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#D97736] to-[#E5A95C] px-4 py-2.5 text-sm font-semibold text-[#170C03] shadow-md transition-transform active:scale-[0.98] hover:brightness-105"
                    >
                      Valider / Utiliser ce bon
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Cas d'un jour sans fichier dans le dossier Drive */}
            {!surprise.hasContent && (
              <div className="mb-6 rounded-2xl border border-white/10 bg-[#12271F] p-5 text-center">
                <Sparkles className="mx-auto h-6 w-6 text-[#E5A95C]" aria-hidden="true" />
                <p className="mt-2 font-display text-lg text-[#F2F6F4]">
                  Une douce pensée hivernale
                </p>
                <p className="mt-1 text-xs text-[#9CB3A8]">
                  Aucun fichier n'a été déposé pour le {surprise.day} décembre dans ce dossier.
                </p>
              </div>
            )}

            {/* Réaction & petit mot souvenir mémorisés localement */}
            <div className="mb-5 rounded-2xl border border-white/10 bg-[#0B1913]/85 p-4">
              <p className="text-xs font-medium text-[#CBDAD3]">
                Votre réaction sur cette surprise
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {REACTION_OPTIONS.map(({id, label, Icon}) => {
                  const selected = reaction === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() =>
                        onSelectReaction(surprise.day, selected ? null : id)
                      }
                      className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        selected
                          ? 'border-[#E5A95C] bg-[#D97736]/25 text-[#F6D28B]'
                          : 'border-white/10 bg-[#12271F] text-[#B6C7BF] hover:border-white/20 hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`h-3.5 w-3.5 ${selected ? 'fill-current' : ''}`}
                      />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleSaveNoteSubmit} className="mt-3">
                <label htmlFor="day-memory-note" className="sr-only">
                  Ajouter un petit mot souvenir
                </label>
                <textarea
                  id="day-memory-note"
                  rows={2}
                  value={draftNote}
                  onChange={(e) => {
                    setDraftNote(e.target.value);
                    setNoteSavedFeedback(false);
                  }}
                  placeholder="Écrire un petit mot souvenir pour cette journée..."
                  className="w-full rounded-xl border border-white/12 bg-[#07120E] px-3 py-2 text-xs text-white placeholder-[#6A8377] focus:outline-none focus:ring-2 focus:ring-[#E5A95C]"
                />
                <div className="mt-2 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-[#6EE7B7]">
                    {noteSavedFeedback ? 'Petit mot enregistré' : ''}
                  </span>
                  <button
                    type="submit"
                    className="min-h-[36px] rounded-lg border border-white/12 bg-[#142B22] px-3 py-1.5 text-xs font-medium text-[#E2ECE7] transition-colors hover:bg-[#1B382D] hover:text-white"
                  >
                    Enregistrer le mot
                  </button>
                </div>
              </form>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] rounded-xl border border-white/12 bg-[#142B22] px-4 py-2.5 text-sm font-medium text-[#E2ECE7] transition-colors hover:bg-[#1B382D] hover:text-white"
            >
              Retourner au sapin
            </button>
          </motion.article>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
