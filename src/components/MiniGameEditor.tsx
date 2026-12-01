import {
  BookOpen,
  Calendar,
  CheckCircle2,
  CloudUpload,
  Copy,
  Download,
  Eye,
  Gamepad2,
  Gift,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  LogOut,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {
  getCachedDriveAccessToken,
  signInToGoogleDrive,
  signOutGoogleDrive,
  subscribeDriveAuthSession,
  type DriveUserSession,
} from '../services/driveAuthService';
import {
  checkExistingDriveFile,
  uploadTextFileToDrive,
} from '../services/driveUploadService';
import {
  AdventProfile,
  CrosswordCustomEntry,
  DataSourceMode,
  DayMiniGame,
  MiniGameType,
  ProfileProgress,
  QuizQuestion,
  SudokuDifficulty,
} from '../types/advent';
import {
  autoFillCalendarEmptyDays,
  generateAutoMiniGame,
  SAMPLE_GAME_TEMPLATES,
} from '../utils/miniGameAutoFill';

interface MiniGameEditorProps {
  profiles: AdventProfile[];
  progressMap: Record<string, ProfileProgress>;
  sourceMode: DataSourceMode;
  defaultProfileId: string | null;
  onSaveGameToSite: (
    profileId: string,
    day: number,
    miniGame: DayMiniGame | null
  ) => Promise<void>;
  onBatchSaveGamesToSite: (
    profileId: string,
    updates: Record<number, DayMiniGame | null>
  ) => Promise<void>;
  onDriveFileUploaded: (profileId: string) => Promise<void>;
}

const GAME_OPTIONS: Array<{
  type: MiniGameType;
  label: string;
  emoji: string;
  suffix: string;
  colorClass: string;
}> = [
  {type: 'quiz', label: 'Quiz', emoji: '❓', suffix: '_quiz.txt', colorClass: 'border-amber-400/50 bg-amber-950/40 text-amber-200'},
  {type: 'crossword', label: 'Mots fléchés', emoji: '🔤', suffix: '_motsfleches.txt', colorClass: 'border-emerald-400/50 bg-emerald-950/40 text-emerald-200'},
  {type: 'wordsearch', label: 'Mots mêlés', emoji: '🔍', suffix: '_motsmeles.txt', colorClass: 'border-cyan-400/50 bg-cyan-950/40 text-cyan-200'},
  {type: 'wordle', label: 'Mot mystère', emoji: '💡', suffix: '_motmystere.txt', colorClass: 'border-purple-400/50 bg-purple-950/40 text-purple-200'},
  {type: 'memory', label: 'Memory', emoji: '🃏', suffix: '_memory.txt', colorClass: 'border-rose-400/50 bg-rose-950/40 text-rose-200'},
  {type: 'riddle', label: 'Énigme', emoji: '📜', suffix: '_enigme.txt', colorClass: 'border-yellow-400/50 bg-yellow-950/40 text-yellow-200'},
  {type: 'sliding', label: 'Puzzle photo', emoji: '🧩', suffix: '_puzzle.txt', colorClass: 'border-blue-400/50 bg-blue-950/40 text-blue-200'},
  {type: 'sudoku', label: 'Sudoku', emoji: '🔢', suffix: '_sudoku.txt', colorClass: 'border-teal-400/50 bg-teal-950/40 text-teal-200'},
];

const SUFFIX_BY_TYPE: Record<MiniGameType, string> = {
  sudoku: '_sudoku.txt',
  crossword: '_motsfleches.txt',
  memory: '_memory.txt',
  wordsearch: '_motsmeles.txt',
  wordle: '_motmystere.txt',
  quiz: '_quiz.txt',
  sliding: '_puzzle.txt',
  riddle: '_enigme.txt',
};

function padDay(day: number): string {
  return String(day).padStart(2, '0');
}

export const MiniGameEditor: React.FC<MiniGameEditorProps> = ({
  profiles,
  progressMap,
  sourceMode,
  defaultProfileId,
  onSaveGameToSite,
  onBatchSaveGamesToSite,
  onDriveFileUploaded,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'editor' | 'tutorial'>('overview');

  const [targetProfileId, setTargetProfileId] = useState<string>(
    defaultProfileId ?? profiles[0]?.id ?? ''
  );
  const [targetDay, setTargetDay] = useState<number>(1);
  const [gameType, setGameType] = useState<MiniGameType>('quiz');
  const [title, setTitle] = useState<string>('');

  // Champs Sudoku
  const [sudokuDiff, setSudokuDiff] = useState<SudokuDifficulty>('facile');
  const [customSudoku, setCustomSudoku] = useState<string>('');

  // Champs Mots fléchés
  const [crosswordTheme, setCrosswordTheme] = useState<string>('noel');
  const [crosswordEntries, setCrosswordEntries] = useState<CrosswordCustomEntry[]>([
    {word: 'SAPIN', clue: 'Arbre décoré de guirlandes et boules'},
    {word: 'NEIGE', clue: 'Tombe en flocons blancs et silencieux'},
    {word: 'CADEAU', clue: 'Paquet déposé au pied de l’arbre'},
  ]);

  // Champs Memory
  const [memoryTheme, setMemoryTheme] = useState<string>('noel');
  const [memoryItemsText, setMemoryItemsText] = useState<string>('Sapin, Étoile, Cadeau, Flocon, Cloche, Bougie');

  // Champs Mots mêlés
  const [wordSearchTheme, setWordSearchTheme] = useState<string>('noel');
  const [wordSearchText, setWordSearchText] = useState<string>('SAPIN, RENNE, CADEAU, NEIGE, LUTIN');

  // Champs Mot mystère
  const [wordleTarget, setWordleTarget] = useState<string>('SAPIN');
  const [wordleHint, setWordleHint] = useState<string>(
    'Arbre roi de la maison couronné d’une étoile dorée.'
  );

  // Champs Quiz
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([
    {
      question: 'Quel fruit pique-t-on traditionnellement de clous de girofle à Noël ?',
      options: ['Une orange', 'Une poire', 'Une pomme'],
      correctIndex: 0,
    },
    {
      question: 'Quel est le renne célèbre au nez rouge lumineux ?',
      options: ['Rudolphe', 'Comète', 'Tonnerre'],
      correctIndex: 0,
    },
  ]);

  // Champs Puzzle
  const [puzzleSize, setPuzzleSize] = useState<3 | 4>(3);

  // Champs Énigme
  const [riddleQuestion, setRiddleQuestion] = useState<string>(
    'Je tombe du ciel sans me faire mal, je suis toute blanche et je fonds au soleil. Qui suis-je ?'
  );
  const [riddleAnswer, setRiddleAnswer] = useState<string>('NEIGE');
  const [riddleHint, setRiddleHint] = useState<string>('On en fait des bonshommes en hiver.');

  // Actions & Feedbacks
  const [autoVariant, setAutoVariant] = useState(0);
  const [savingToSite, setSavingToSite] = useState(false);
  const [batchSaving, setBatchSaving] = useState(false);
  const [confirmBatchAutoFill, setConfirmBatchAutoFill] = useState(false);
  const [siteFeedback, setSiteFeedback] = useState<{ok: boolean; message: string} | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showTxtPreview, setShowTxtPreview] = useState(false);

  // Google Drive OAuth & Upload
  const [driveSession, setDriveSession] = useState<DriveUserSession | null>(null);
  const [signingInDrive, setSigningInDrive] = useState(false);
  const [checkingDrive, setCheckingDrive] = useState(false);
  const [uploadingDrive, setUploadingDrive] = useState(false);
  const [pendingUpload, setPendingUpload] = useState<{
    existingId?: string;
    fileName: string;
    folderId: string;
    profileName: string;
    content: string;
  } | null>(null);
  const [driveUploadFeedback, setDriveUploadFeedback] = useState<{ok: boolean; message: string} | null>(null);

  useEffect(() => {
    const unsub = subscribeDriveAuthSession(setDriveSession);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (profiles.length > 0 && !profiles.some((p) => p.id === targetProfileId)) {
      setTargetProfileId(defaultProfileId ?? profiles[0].id);
    }
  }, [profiles, targetProfileId, defaultProfileId]);

  const selectedProfile = useMemo(
    () => profiles.find((p) => p.id === targetProfileId) ?? profiles[0] ?? null,
    [profiles, targetProfileId]
  );

  const selectedProgress = selectedProfile ? progressMap[selectedProfile.id] : undefined;
  const siteCustomGames = selectedProgress?.customGames ?? {};

  // Charger la configuration existante d'un jour quand on clique sur une case
  const loadDayIntoEditor = (day: number) => {
    setTargetDay(day);
    setSiteFeedback(null);
    setPendingUpload(null);

    const siteGame = siteCustomGames[day];
    const driveGame = selectedProfile?.days[day]?.miniGame;
    const existing = siteGame || driveGame;

    if (existing) {
      setGameType(existing.type);
      setTitle(existing.title ?? '');

      if (existing.type === 'sudoku') {
        setSudokuDiff(existing.difficulty ?? 'facile');
        setCustomSudoku(existing.customSudokuString ?? '');
      } else if (existing.type === 'crossword') {
        setCrosswordTheme(existing.theme ?? 'noel');
        if (existing.customEntries && existing.customEntries.length > 0) {
          setCrosswordEntries(existing.customEntries);
        }
      } else if (existing.type === 'memory') {
        setMemoryTheme(existing.theme ?? 'noel');
        if (existing.memoryItems && existing.memoryItems.length > 0) {
          setMemoryItemsText(existing.memoryItems.join(', '));
        }
      } else if (existing.type === 'wordsearch') {
        setWordSearchTheme(existing.theme ?? 'noel');
        if (existing.words && existing.words.length > 0) {
          setWordSearchText(existing.words.join(', '));
        }
      } else if (existing.type === 'wordle') {
        setWordleTarget(existing.targetWord ?? 'SAPIN');
        setWordleHint(existing.hint ?? '');
      } else if (existing.type === 'quiz') {
        if (existing.quizQuestions && existing.quizQuestions.length > 0) {
          setQuizQuestions(existing.quizQuestions);
        }
      } else if (existing.type === 'sliding') {
        setPuzzleSize(existing.gridSize ?? 3);
      } else if (existing.type === 'riddle') {
        setRiddleQuestion(existing.riddleQuestion ?? '');
        setRiddleAnswer(existing.riddleAnswer ?? '');
        setRiddleHint(existing.hint ?? '');
      }
    }

    setActiveTab('editor');
  };

  // Remplissage automatique intelligent d'un jeu
  const handleAutoFillCurrentGame = (variantDelta = 0) => {
    const nextVar = autoVariant + variantDelta;
    setAutoVariant(nextVar);
    const auto = generateAutoMiniGame(
      gameType,
      targetDay,
      selectedProfile?.name,
      nextVar
    );

    setTitle(auto.title ?? '');

    if (auto.type === 'sudoku') {
      setSudokuDiff(auto.difficulty ?? 'facile');
      setCustomSudoku('');
    } else if (auto.type === 'crossword') {
      setCrosswordTheme(auto.theme ?? 'noel');
      setCrosswordEntries(auto.customEntries ?? []);
    } else if (auto.type === 'memory') {
      setMemoryTheme(auto.theme ?? 'noel');
      setMemoryItemsText((auto.memoryItems ?? []).join(', '));
    } else if (auto.type === 'wordsearch') {
      setWordSearchTheme(auto.theme ?? 'noel');
      setWordSearchText((auto.words ?? []).join(', '));
    } else if (auto.type === 'wordle') {
      setWordleTarget(auto.targetWord ?? 'FLOCON');
      setWordleHint(auto.hint ?? '');
    } else if (auto.type === 'quiz') {
      setQuizQuestions(auto.quizQuestions ?? []);
    } else if (auto.type === 'sliding') {
      setPuzzleSize(auto.gridSize ?? 3);
    } else if (auto.type === 'riddle') {
      setRiddleQuestion(auto.riddleQuestion ?? '');
      setRiddleAnswer(auto.riddleAnswer ?? '');
      setRiddleHint(auto.hint ?? '');
    }

    setSiteFeedback({
      ok: true,
      message: `✨ Jeu "${GAME_OPTIONS.find((g) => g.type === gameType)?.label}" rempli automatiquement avec un contenu festif complet !`,
    });
  };

  // Remplissage automatique de TOUTES les cases vides d'un coup
  const handleAutoFillAllEmptyDays = async () => {
    if (!selectedProfile) return;
    setBatchSaving(true);
    setConfirmBatchAutoFill(false);
    setSiteFeedback(null);

    try {
      const generatedMap = autoFillCalendarEmptyDays(
        selectedProfile.name,
        selectedProfile.days,
        siteCustomGames
      );

      const count = Object.keys(generatedMap).length;
      if (count === 0) {
        setSiteFeedback({
          ok: true,
          message: `Toutes les cases de ${selectedProfile.name} ont déjà un mini-jeu configuré !`,
        });
        return;
      }

      await onBatchSaveGamesToSite(selectedProfile.id, generatedMap);
      setSiteFeedback({
        ok: true,
        message: `✨ Magie opérée ! ${count} mini-jeux variés ont été automatiquement créés et publiés pour ${selectedProfile.name} !`,
      });
    } catch {
      setSiteFeedback({
        ok: false,
        message: "Erreur lors de la génération automatique des mini-jeux.",
      });
    } finally {
      setBatchSaving(false);
    }
  };

  const existingSiteGame = selectedProfile ? siteCustomGames[targetDay] : undefined;

  const builtMiniGame: DayMiniGame = useMemo(() => {
    const cleanTitle = title.trim() || undefined;
    switch (gameType) {
      case 'sudoku': {
        const digits = customSudoku.replace(/[^0-9.]/g, '');
        return {
          type: 'sudoku',
          title: cleanTitle,
          difficulty: sudokuDiff,
          customSudokuString: digits.length === 81 ? digits : undefined,
        };
      }
      case 'crossword': {
        const valid = crosswordEntries
          .map((e) => ({word: e.word.trim(), clue: e.clue.trim()}))
          .filter((e) => e.word.length >= 2 && e.clue.length > 0);
        return {
          type: 'crossword',
          title: cleanTitle,
          theme: crosswordTheme,
          customEntries: valid.length >= 2 ? valid : undefined,
        };
      }
      case 'memory': {
        const items = memoryItemsText
          .split(/[\n,;]+/)
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 8);
        return {
          type: 'memory',
          title: cleanTitle,
          theme: memoryTheme,
          memoryItems: items.length >= 3 ? items : undefined,
        };
      }
      case 'wordsearch': {
        const words = wordSearchText
          .split(/[\n,;]+/)
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 8);
        return {
          type: 'wordsearch',
          title: cleanTitle,
          theme: wordSearchTheme,
          words: words.length >= 2 ? words : undefined,
        };
      }
      case 'wordle':
        return {
          type: 'wordle',
          title: cleanTitle,
          targetWord: wordleTarget.trim() || undefined,
          hint: wordleHint.trim() || undefined,
        };
      case 'quiz': {
        const validQ = quizQuestions
          .map((q) => ({
            question: q.question.trim(),
            options: q.options.map((o) => o.trim()).filter(Boolean),
            correctIndex: q.correctIndex,
          }))
          .filter((q) => q.question && q.options.length >= 2);
        return {
          type: 'quiz',
          title: cleanTitle,
          quizQuestions: validQ.length > 0 ? validQ : undefined,
        };
      }
      case 'sliding':
        return {
          type: 'sliding',
          title: cleanTitle,
          gridSize: puzzleSize,
        };
      case 'riddle':
        return {
          type: 'riddle',
          title: cleanTitle,
          riddleQuestion: riddleQuestion.trim() || undefined,
          riddleAnswer: riddleAnswer.trim() || undefined,
          hint: riddleHint.trim() || undefined,
        };
    }
  }, [
    gameType,
    title,
    sudokuDiff,
    customSudoku,
    crosswordTheme,
    crosswordEntries,
    memoryTheme,
    memoryItemsText,
    wordSearchTheme,
    wordSearchText,
    wordleTarget,
    wordleHint,
    quizQuestions,
    puzzleSize,
    riddleQuestion,
    riddleAnswer,
    riddleHint,
  ]);

  const generatedFileName = `${padDay(targetDay)}${SUFFIX_BY_TYPE[gameType]}`;

  const generatedTxtContent = useMemo(() => {
    const lines: string[] = [];
    if (builtMiniGame.title) lines.push(`titre: ${builtMiniGame.title}`);

    switch (builtMiniGame.type) {
      case 'sudoku':
        lines.push(`niveau: ${builtMiniGame.difficulty ?? 'facile'}`);
        if (builtMiniGame.customSudokuString) {
          lines.push(builtMiniGame.customSudokuString);
        }
        break;
      case 'crossword':
        if (builtMiniGame.customEntries?.length) {
          for (const e of builtMiniGame.customEntries) {
            lines.push(`${e.word.toUpperCase()} : ${e.clue}`);
          }
        } else {
          lines.push(`theme: ${builtMiniGame.theme ?? 'noel'}`);
        }
        break;
      case 'memory':
        if (builtMiniGame.memoryItems?.length) {
          lines.push(`paires: ${builtMiniGame.memoryItems.join(', ')}`);
        } else {
          lines.push(`theme: ${builtMiniGame.theme ?? 'noel'}`);
        }
        break;
      case 'wordsearch':
        if (builtMiniGame.words?.length) {
          lines.push(`mots: ${builtMiniGame.words.join(', ')}`);
        } else {
          lines.push(`theme: ${builtMiniGame.theme ?? 'noel'}`);
        }
        break;
      case 'wordle':
        if (builtMiniGame.targetWord) {
          lines.push(`mot: ${builtMiniGame.targetWord.toUpperCase()}`);
        }
        if (builtMiniGame.hint) {
          lines.push(`indice: ${builtMiniGame.hint}`);
        }
        break;
      case 'quiz':
        if (builtMiniGame.quizQuestions?.length) {
          for (const q of builtMiniGame.quizQuestions) {
            lines.push(`Q: ${q.question}`);
            q.options.forEach((opt, idx) => {
              lines.push(`${idx === q.correctIndex ? '*' : '-'} ${opt}`);
            });
          }
        }
        break;
      case 'sliding':
        lines.push(`taille: ${builtMiniGame.gridSize ?? 3}`);
        break;
      case 'riddle':
        if (builtMiniGame.riddleQuestion) {
          lines.push(`question: ${builtMiniGame.riddleQuestion}`);
        }
        if (builtMiniGame.riddleAnswer) {
          lines.push(`reponse: ${builtMiniGame.riddleAnswer}`);
        }
        if (builtMiniGame.hint) {
          lines.push(`indice: ${builtMiniGame.hint}`);
        }
        break;
    }

    return lines.join('\n');
  }, [builtMiniGame]);

  const handlePublishToSite = async () => {
    if (!selectedProfile) return;
    setSavingToSite(true);
    setSiteFeedback(null);
    try {
      await onSaveGameToSite(selectedProfile.id, targetDay, builtMiniGame);
      setSiteFeedback({
        ok: true,
        message: `Mini-jeu publié pour ${selectedProfile.name} (case ${targetDay} décembre) ! Visible immédiatement sur tous les appareils.`,
      });
    } catch {
      setSiteFeedback({
        ok: false,
        message: "Impossible d'enregistrer ce mini-jeu sur le site pour le moment.",
      });
    } finally {
      setSavingToSite(false);
    }
  };

  const handleRemoveFromSite = async () => {
    if (!selectedProfile) return;
    setSavingToSite(true);
    setSiteFeedback(null);
    try {
      await onSaveGameToSite(selectedProfile.id, targetDay, null);
      setSiteFeedback({
        ok: true,
        message: `Le mini-jeu personnalisé de la case ${targetDay} a été retiré.`,
      });
    } catch {
      setSiteFeedback({
        ok: false,
        message: 'Erreur lors de la suppression.',
      });
    } finally {
      setSavingToSite(false);
    }
  };

  const downloadTextFile = (filename: string, content: string) => {
    const blob = new Blob([content], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const copyTextToClipboard = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // ignore
    }
  };

  const handleGoogleDriveSignIn = async () => {
    setSigningInDrive(true);
    setDriveUploadFeedback(null);
    try {
      const {session} = await signInToGoogleDrive();
      setDriveSession(session);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const isUnauthorizedDomain = msg.includes('unauthorized-domain');
      setDriveUploadFeedback({
        ok: false,
        message: isUnauthorizedDomain
          ? "La connexion directe Google Drive n'est pas encore autorisée sur ce nom de domaine. Utilisez « Publier sur le site » juste au-dessus ou « Télécharger .txt »."
          : msg || 'Connexion Google Drive annulée.',
      });
    } finally {
      setSigningInDrive(false);
    }
  };

  const handlePrepareDriveUpload = async () => {
    if (!selectedProfile || sourceMode !== 'drive') return;
    setDriveUploadFeedback(null);
    setCheckingDrive(true);
    try {
      let token = getCachedDriveAccessToken();
      if (!token) {
        const res = await signInToGoogleDrive();
        setDriveSession(res.session);
        token = res.accessToken;
      }

      const existing = await checkExistingDriveFile(
        token,
        selectedProfile.id,
        generatedFileName
      );
      setPendingUpload({
        existingId: existing?.id,
        fileName: generatedFileName,
        folderId: selectedProfile.id,
        profileName: selectedProfile.name,
        content: generatedTxtContent,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setDriveUploadFeedback({
        ok: false,
        message: msg || "Impossible de vérifier le dossier Google Drive.",
      });
    } finally {
      setCheckingDrive(false);
    }
  };

  const handleConfirmDriveUpload = async () => {
    if (!pendingUpload) return;
    const token = getCachedDriveAccessToken();
    if (!token) {
      setPendingUpload(null);
      setDriveUploadFeedback({
        ok: false,
        message: 'Session Google expirée. Reconnectez-vous puis réessayez.',
      });
      return;
    }

    setUploadingDrive(true);
    setDriveUploadFeedback(null);
    try {
      const res = await uploadTextFileToDrive({
        accessToken: token,
        folderId: pendingUpload.folderId,
        fileName: pendingUpload.fileName,
        content: pendingUpload.content,
        existingFileId: pendingUpload.existingId,
      });
      setPendingUpload(null);
      await onDriveFileUploaded(pendingUpload.folderId);
      setDriveUploadFeedback({
        ok: true,
        message:
          res.action === 'updated'
            ? `${res.name} mis à jour dans le dossier Drive de ${pendingUpload.profileName} !`
            : `${res.name} créé dans le dossier Drive de ${pendingUpload.profileName} !`,
      });
    } catch (err) {
      setDriveUploadFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Échec de l'envoi vers Google Drive.",
      });
    } finally {
      setUploadingDrive(false);
    }
  };

  // Statistiques pour le profil sélectionné
  const totalDays = 24;
  const daysWithGames = useMemo(() => {
    if (!selectedProfile) return [];
    const list: number[] = [];
    for (let d = 1; d <= 24; d++) {
      if (siteCustomGames[d] || selectedProfile.days[d]?.miniGame) {
        list.push(d);
      }
    }
    return list;
  }, [selectedProfile, siteCustomGames]);

  return (
    <div className="rounded-2xl border border-[#E5A95C]/35 bg-[#12271F] p-4 sm:p-5">
      {/* En-tête avec onglets */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Gamepad2 className="h-4 w-4 text-[#E5A95C]" aria-hidden="true" />
            <span>Gestion des Mini-Jeux de l’Avent</span>
          </h3>
          <p className="mt-0.5 text-xs text-[#9CB3A8]">
            Récapitulatif des 24 cases, créateur visuel et modèles de fichiers .txt.
          </p>
        </div>

        <div className="flex rounded-xl border border-white/12 bg-[#07120E] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
              activeTab === 'overview'
                ? 'bg-[#D97736] text-white'
                : 'text-[#CBDAD3] hover:text-white'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Cases (24)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('editor')}
            className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
              activeTab === 'editor'
                ? 'bg-[#D97736] text-white'
                : 'text-[#CBDAD3] hover:text-white'
            }`}
          >
            Éditeur
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tutorial')}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
              activeTab === 'tutorial'
                ? 'bg-[#D97736] text-white'
                : 'text-[#CBDAD3] hover:text-white'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tutoriel .txt</span>
          </button>
        </div>
      </div>

      {/* Sélecteur de profil actif */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B1A14] p-3">
        <div className="flex items-center gap-2">
          <label htmlFor="top-editor-profile" className="text-xs font-medium text-[#CBDAD3]">
            Profil familial :
          </label>
          <select
            id="top-editor-profile"
            value={selectedProfile?.id ?? ''}
            onChange={(e) => {
              setTargetProfileId(e.target.value);
              setPendingUpload(null);
              setSiteFeedback(null);
              setDriveUploadFeedback(null);
            }}
            className="min-h-[36px] rounded-lg border border-white/15 bg-[#07120E] px-3 py-1 text-xs font-semibold text-[#F6D28B] focus:outline-none focus:ring-2 focus:ring-[#E5A95C]"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <span className="text-xs text-[#9CB3A8] tabular-nums">
          <strong className="text-white">{daysWithGames.length}</strong> / {totalDays} cases avec jeu
        </span>
      </div>

      {/* =====================================================================
          ONGLET 1 : VUE D'ENSEMBLE DES 24 CASES POUR CE PROFIL
          ===================================================================== */}
      {activeTab === 'overview' && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <p className="text-xs font-semibold text-white">
                Calendrier des 24 cases pour {selectedProfile?.name}
              </p>
              <p className="text-[11px] text-[#9CB3A8]">
                Touchez n’importe quelle case pour voir ou modifier son jeu.
              </p>
            </div>

            {/* Bouton Magique : Remplir automatiquement toutes les cases vides */}
            {!confirmBatchAutoFill ? (
              <button
                type="button"
                onClick={() => setConfirmBatchAutoFill(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E5A95C]/40 bg-gradient-to-r from-[#D97736] to-[#E5A95C] px-3 py-1.5 text-xs font-bold text-[#170C03] shadow-sm transition-transform active:scale-95 hover:brightness-105"
              >
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remplir automatiquement les cases vides</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={batchSaving}
                  onClick={() => void handleAutoFillAllEmptyDays()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {batchSaving
                      ? 'Génération...'
                      : `Confirmer (${totalDays - daysWithGames.length} cases vides)`}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={batchSaving}
                  onClick={() => setConfirmBatchAutoFill(false)}
                  className="min-h-[38px] rounded-xl border border-white/15 px-2.5 text-xs text-[#CBDAD3]"
                >
                  Annuler
                </button>
              </div>
            )}
          </div>

          {siteFeedback && (
            <p
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                siteFeedback.ok
                  ? 'border-[#6EE7B7]/40 bg-[#103024] text-[#6EE7B7]'
                  : 'border-red-400/40 bg-red-950/40 text-red-300'
              }`}
            >
              {siteFeedback.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              <span>{siteFeedback.message}</span>
            </p>
          )}

          {/* Grille des 24 cases (Responsive) */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {Array.from({length: 24}, (_, i) => i + 1).map((day) => {
              const dayData = selectedProfile?.days[day];
              const siteGame = siteCustomGames[day];
              const effectiveGame = siteGame || dayData?.miniGame;
              const isSite = Boolean(siteGame);
              const isCompleted = Boolean(selectedProgress?.completedGames?.[day]);

              const opt = effectiveGame
                ? GAME_OPTIONS.find((g) => g.type === effectiveGame.type)
                : null;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => loadDayIntoEditor(day)}
                  className={`flex flex-col justify-between rounded-xl border p-2.5 text-left transition-all hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-[#E5A95C] ${
                    effectiveGame
                      ? 'border-[#E5A95C]/45 bg-[#0F261D] shadow-sm'
                      : 'border-white/10 bg-[#07120E] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-black/40 text-xs font-bold text-[#F6D28B] tabular-nums">
                      {padDay(day)}
                    </span>

                    <div className="flex items-center gap-1 text-[10px] text-[#9CB3A8]">
                      {dayData?.imageUrl && (
                        <span title="Photo">
                          <ImageIcon className="h-3 w-3 text-[#E5A95C]" aria-hidden="true" />
                        </span>
                      )}
                      {dayData?.voucherText && (
                        <span title="Bon">
                          <Gift className="h-3 w-3 text-[#F6D28B]" aria-hidden="true" />
                        </span>
                      )}
                      {isCompleted && (
                        <span title="Déjà résolu">
                          <CheckCircle2 className="h-3 w-3 text-[#6EE7B7]" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-2 min-h-[38px]">
                    {effectiveGame && opt ? (
                      <div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${opt.colorClass}`}
                        >
                          <span>{opt.emoji}</span>
                          <span>{opt.label}</span>
                        </span>
                        <p className="mt-1 line-clamp-1 text-[11px] font-medium text-white">
                          {effectiveGame.title || opt.label}
                        </p>
                      </div>
                    ) : (
                      <div className="flex h-full items-center text-[11px] text-[#6A8578]">
                        <span>Aucun jeu (vide)</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-1.5 flex items-center justify-between border-t border-white/5 pt-1 text-[10px]">
                    <span className="text-[#89A396]">
                      {effectiveGame ? (isSite ? 'Publié site' : 'Drive/Démo') : '+ Ajouter'}
                    </span>
                    <span className="text-[#E5A95C] font-semibold">Éditer →</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* =====================================================================
          ONGLET 2 : ÉDITEUR VISUEL D'UN JEU SPÉCIFIQUE
          ===================================================================== */}
      {activeTab === 'editor' && (
        <div className="mt-4 space-y-4">
          {/* Sélection du jour & Type */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label htmlFor="editor-day" className="block text-[11px] font-medium text-[#CBDAD3]">
                Case du calendrier à configurer
              </label>
              <select
                id="editor-day"
                value={targetDay}
                onChange={(e) => loadDayIntoEditor(Number(e.target.value))}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#E5A95C]"
              >
                {Array.from({length: 24}, (_, i) => i + 1).map((d) => {
                  const hasG = Boolean(siteCustomGames[d] || selectedProfile?.days[d]?.miniGame);
                  return (
                    <option key={d} value={d}>
                      {d} décembre {hasG ? '★ (Jeu configuré)' : '(Vide)'}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#CBDAD3]">
                Bouton magique automatique
              </label>
              <div className="mt-1 flex gap-2">
                <button
                  type="button"
                  onClick={() => handleAutoFillCurrentGame(0)}
                  className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E5A95C]/50 bg-gradient-to-r from-[#D97736] to-[#E5A95C] px-3 text-xs font-bold text-[#170C03] shadow-sm transition-transform active:scale-95"
                >
                  <Wand2 className="h-4 w-4" aria-hidden="true" />
                  <span>Remplir ce jeu auto</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAutoFillCurrentGame(1)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-white/15 bg-[#0B1A14] px-3 text-xs font-medium text-[#F6D28B] hover:bg-[#152E23]"
                  title="Générer un autre exemple de Noël"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Varier</span>
                </button>
              </div>
            </div>
          </div>

          {/* Choix du type de jeu */}
          <div>
            <p className="text-[11px] font-medium text-[#CBDAD3]">Type de mini-jeu</p>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {GAME_OPTIONS.map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => {
                    setGameType(opt.type);
                    setPendingUpload(null);
                  }}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-xs font-medium transition-colors ${
                    gameType === opt.type
                      ? 'border-[#E5A95C] bg-[#D97736]/25 text-[#F6D28B] font-bold shadow-inner'
                      : 'border-white/10 bg-[#0B1A14] text-[#CBDAD3] hover:text-white'
                  }`}
                >
                  <span>{opt.emoji}</span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Titre affiché */}
          <div>
            <label htmlFor="editor-title" className="block text-[11px] font-medium text-[#CBDAD3]">
              Titre personnalisé affiché dans l'application (optionnel)
            </label>
            <input
              id="editor-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex : Quiz des lutins farceurs"
              className="mt-1 min-h-[40px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white placeholder-[#5E786D] focus:outline-none focus:ring-2 focus:ring-[#E5A95C]"
            />
          </div>

          {/* Configuration spécifique au type */}
          <div className="rounded-xl border border-white/10 bg-[#0B1A14] p-3.5 space-y-3">
            {gameType === 'sudoku' && (
              <>
                <div>
                  <label className="block text-[11px] font-medium text-[#CBDAD3]">Difficulté</label>
                  <div className="mt-1.5 grid grid-cols-3 gap-2">
                    {(['facile', 'moyen', 'difficile'] as SudokuDifficulty[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setSudokuDiff(lvl)}
                        className={`min-h-[36px] rounded-lg border text-xs font-medium capitalize ${
                          sudokuDiff === lvl
                            ? 'border-[#E5A95C] bg-[#D97736]/25 text-[#F6D28B]'
                            : 'border-white/10 bg-[#07120E] text-[#CBDAD3]'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="editor-sudoku-str" className="block text-[11px] font-medium text-[#CBDAD3]">
                    Grille personnalisée (optionnel, 81 chiffres — laisser vide pour générer automatiquement)
                  </label>
                  <input
                    id="editor-sudoku-str"
                    type="text"
                    value={customSudoku}
                    onChange={(e) => setCustomSudoku(e.target.value)}
                    placeholder="Laisser vide pour génération automatique"
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white placeholder-[#5E786D]"
                  />
                </div>
              </>
            )}

            {gameType === 'crossword' && (
              <>
                <div>
                  <label htmlFor="editor-cw-theme" className="block text-[11px] font-medium text-[#CBDAD3]">
                    Thème (si moins de 2 mots personnalisés)
                  </label>
                  <select
                    id="editor-cw-theme"
                    value={crosswordTheme}
                    onChange={(e) => setCrosswordTheme(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white"
                  >
                    <option value="noel">Magie de Noël</option>
                    <option value="hiver">Douceur d’hiver</option>
                    <option value="gourmandise">Gourmandises de fête</option>
                    <option value="famille">Famille</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-medium text-[#CBDAD3]">Mots & définitions personnalisés :</p>
                    <span className="text-[10px] text-[#9CB3A8]">Au moins 2 mots</span>
                  </div>
                  {crosswordEntries.map((entry, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={entry.word}
                        onChange={(e) => {
                          const next = [...crosswordEntries];
                          next[idx] = {...next[idx], word: e.target.value};
                          setCrosswordEntries(next);
                        }}
                        placeholder="MOT"
                        className="min-h-[38px] w-28 rounded-lg border border-white/15 bg-[#07120E] px-2.5 text-xs uppercase text-white font-bold"
                      />
                      <input
                        type="text"
                        value={entry.clue}
                        onChange={(e) => {
                          const next = [...crosswordEntries];
                          next[idx] = {...next[idx], clue: e.target.value};
                          setCrosswordEntries(next);
                        }}
                        placeholder="Définition / Indice..."
                        className="min-h-[38px] flex-1 rounded-lg border border-white/15 bg-[#07120E] px-2.5 text-xs text-white"
                      />
                      {crosswordEntries.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setCrosswordEntries((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label="Supprimer ce mot"
                          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-white/10 text-[#9CB3A8] hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  {crosswordEntries.length < 8 && (
                    <button
                      type="button"
                      onClick={() => setCrosswordEntries((prev) => [...prev, {word: '', clue: ''}])}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 bg-[#12271F] px-2.5 text-[11px] font-medium text-[#F6D28B]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Ajouter un mot</span>
                    </button>
                  )}
                </div>
              </>
            )}

            {gameType === 'memory' && (
              <>
                <div>
                  <label htmlFor="editor-mem-items" className="block text-[11px] font-medium text-[#CBDAD3]">
                    Cartes du Memory (séparées par des virgules) :
                  </label>
                  <input
                    id="editor-mem-items"
                    type="text"
                    value={memoryItemsText}
                    onChange={(e) => setMemoryItemsText(e.target.value)}
                    placeholder="Ex : Sapin, Étoile, Cadeau, Flocon, Cloche, Bougie"
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white"
                  />
                  <p className="mt-1 text-[10px] text-[#9CB3A8]">
                    L’application créera des paires avec de jolies icônes pour chaque élément.
                  </p>
                </div>
              </>
            )}

            {gameType === 'wordsearch' && (
              <>
                <div>
                  <label htmlFor="editor-ws-words" className="block text-[11px] font-medium text-[#CBDAD3]">
                    Mots cachés (max 8 lettres chacun, séparés par virgules) :
                  </label>
                  <input
                    id="editor-ws-words"
                    type="text"
                    value={wordSearchText}
                    onChange={(e) => setWordSearchText(e.target.value)}
                    placeholder="Ex : SAPIN, RENNE, CADEAU, NEIGE, LUTIN"
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </>
            )}

            {gameType === 'wordle' && (
              <>
                <div>
                  <label htmlFor="editor-wordle-word" className="block text-[11px] font-medium text-[#CBDAD3]">
                    Mot secret (4 à 8 lettres) :
                  </label>
                  <input
                    id="editor-wordle-word"
                    type="text"
                    maxLength={8}
                    value={wordleTarget}
                    onChange={(e) => setWordleTarget(e.target.value)}
                    placeholder="Ex : FLOCON"
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs uppercase text-white font-bold"
                  />
                </div>
                <div>
                  <label htmlFor="editor-wordle-hint" className="block text-[11px] font-medium text-[#CBDAD3]">
                    Indice pour aider le joueur :
                  </label>
                  <input
                    id="editor-wordle-hint"
                    type="text"
                    value={wordleHint}
                    onChange={(e) => setWordleHint(e.target.value)}
                    placeholder="Ex : Cristal blanc qui tombe du ciel"
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </>
            )}

            {gameType === 'quiz' && (
              <div className="space-y-3">
                {quizQuestions.map((q, qIdx) => (
                  <div key={qIdx} className="rounded-xl border border-white/10 bg-[#07120E] p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#F6D28B]">
                        Question {qIdx + 1}
                      </span>
                      {quizQuestions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setQuizQuestions((prev) => prev.filter((_, i) => i !== qIdx))}
                          className="text-[11px] text-[#9CB3A8] hover:text-red-300"
                        >
                          Supprimer
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={q.question}
                      onChange={(e) => {
                        const next = [...quizQuestions];
                        next[qIdx] = {...next[qIdx], question: e.target.value};
                        setQuizQuestions(next);
                      }}
                      placeholder="Votre question..."
                      className="min-h-[38px] w-full rounded-lg border border-white/15 bg-[#0B1A14] px-2.5 text-xs text-white"
                    />
                    <div className="space-y-1.5">
                      {q.options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`quiz-correct-${qIdx}`}
                            checked={q.correctIndex === optIdx}
                            onChange={() => {
                              const next = [...quizQuestions];
                              next[qIdx] = {...next[qIdx], correctIndex: optIdx};
                              setQuizQuestions(next);
                            }}
                            aria-label={`Bonne réponse`}
                            className="h-4 w-4 accent-[#6EE7B7]"
                          />
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const next = [...quizQuestions];
                              const opts = [...next[qIdx].options];
                              opts[optIdx] = e.target.value;
                              next[qIdx] = {...next[qIdx], options: opts};
                              setQuizQuestions(next);
                            }}
                            placeholder={`Réponse ${optIdx + 1}${
                              q.correctIndex === optIdx ? ' (bonne réponse)' : ''
                            }`}
                            className="min-h-[36px] flex-1 rounded-lg border border-white/15 bg-[#0B1A14] px-2.5 text-xs text-white"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                {quizQuestions.length < 5 && (
                  <button
                    type="button"
                    onClick={() =>
                      setQuizQuestions((prev) => [
                        ...prev,
                        {question: '', options: ['', '', ''], correctIndex: 0},
                      ])
                    }
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/15 bg-[#12271F] px-2.5 text-[11px] font-medium text-[#F6D28B]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Ajouter une question</span>
                  </button>
                )}
              </div>
            )}

            {gameType === 'sliding' && (
              <div className="space-y-2">
                <p className="text-[11px] font-medium text-[#CBDAD3]">Taille de la grille du puzzle :</p>
                <div className="grid grid-cols-2 gap-2">
                  {([3, 4] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setPuzzleSize(sz)}
                      className={`min-h-[38px] rounded-lg border text-xs font-medium ${
                        puzzleSize === sz
                          ? 'border-[#E5A95C] bg-[#D97736]/25 text-[#F6D28B]'
                          : 'border-white/10 bg-[#07120E] text-[#CBDAD3]'
                      }`}
                    >
                      {sz}×{sz} ({sz * sz - 1} pièces)
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-[#9CB3A8]">
                  Si une photo existe pour le jour {targetDay} (ex: {padDay(targetDay)}.jpg), elle est automatiquement
                  découpée en puzzle !
                </p>
              </div>
            )}

            {gameType === 'riddle' && (
              <div className="space-y-2.5">
                <div>
                  <label htmlFor="editor-riddle-q" className="block text-[11px] font-medium text-[#CBDAD3]">
                    Question ou Charade :
                  </label>
                  <textarea
                    id="editor-riddle-q"
                    rows={2}
                    value={riddleQuestion}
                    onChange={(e) => setRiddleQuestion(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-2 text-xs text-white"
                  />
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label htmlFor="editor-riddle-a" className="block text-[11px] font-medium text-[#CBDAD3]">
                      Mot réponse attendu :
                    </label>
                    <input
                      id="editor-riddle-a"
                      type="text"
                      value={riddleAnswer}
                      onChange={(e) => setRiddleAnswer(e.target.value)}
                      className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 text-xs uppercase text-white font-bold"
                    />
                  </div>
                  <div>
                    <label htmlFor="editor-riddle-h" className="block text-[11px] font-medium text-[#CBDAD3]">
                      Indice optionnel :
                    </label>
                    <input
                      id="editor-riddle-h"
                      type="text"
                      value={riddleHint}
                      onChange={(e) => setRiddleHint(e.target.value)}
                      className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action principale : Publication directe sur le site */}
          <div className="space-y-2">
            <button
              type="button"
              disabled={!selectedProfile || savingToSite}
              onClick={() => void handlePublishToSite()}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D97736] to-[#E5A95C] px-4 py-2.5 text-xs font-bold text-[#170C03] shadow-md transition-transform active:scale-[0.98] disabled:opacity-60"
            >
              <Globe className="h-4 w-4" aria-hidden="true" />
              <span>
                {savingToSite
                  ? 'Publication en cours...'
                  : `Publier sur la case ${targetDay} de ${selectedProfile?.name}`}
              </span>
            </button>

            {existingSiteGame && (
              <button
                type="button"
                disabled={savingToSite}
                onClick={() => void handleRemoveFromSite()}
                className="flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg border border-red-400/30 bg-red-950/30 px-3 text-[11px] text-red-200 hover:bg-red-900/40"
              >
                <Trash2 className="h-3 w-3" />
                <span>Retirer le mini-jeu de la case {targetDay}</span>
              </button>
            )}

            {siteFeedback && (
              <p
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                  siteFeedback.ok
                    ? 'border-[#6EE7B7]/40 bg-[#103024] text-[#6EE7B7]'
                    : 'border-red-400/40 bg-red-950/40 text-red-300'
                }`}
              >
                {siteFeedback.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                <span>{siteFeedback.message}</span>
              </p>
            )}
          </div>

          {/* Export Drive & Fichier .txt */}
          <div className="border-t border-white/10 pt-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#CBDAD3]">
                Fichier correspondant : <code className="text-[#E5A95C]">{generatedFileName}</code>
              </span>
              <button
                type="button"
                onClick={() => setShowTxtPreview((v) => !v)}
                className="text-[11px] text-[#9CB3A8] underline hover:text-white"
              >
                {showTxtPreview ? 'Masquer aperçu .txt' : 'Voir aperçu .txt'}
              </button>
            </div>

            {showTxtPreview && (
              <pre className="max-h-36 overflow-auto rounded-xl border border-white/10 bg-[#07120E] p-2.5 text-[11px] text-[#E2ECE7]">
                {generatedTxtContent}
              </pre>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadTextFile(generatedFileName, generatedTxtContent)}
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0B1A14] px-3 py-1.5 text-xs font-medium text-[#E2ECE7] hover:bg-[#163126]"
              >
                <Download className="h-3.5 w-3.5 text-[#E5A95C]" />
                <span>Télécharger {generatedFileName}</span>
              </button>
              <button
                type="button"
                onClick={() => void copyTextToClipboard(generatedTxtContent, 'current-txt')}
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0B1A14] px-3 py-1.5 text-xs font-medium text-[#E2ECE7] hover:bg-[#163126]"
              >
                <Copy className="h-3.5 w-3.5 text-[#E5A95C]" />
                <span>{copiedKey === 'current-txt' ? 'Copié !' : 'Copier le texte'}</span>
              </button>
            </div>

            {/* Google Drive Upload si mode Drive actif */}
            {sourceMode === 'drive' && selectedProfile && (
              <div className="mt-2 rounded-xl border border-white/10 bg-[#0B1A14] p-3 space-y-2">
                {!driveSession ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-[#9CB3A8]">Écrire aussi ce fichier dans Google Drive :</span>
                    <button
                      type="button"
                      disabled={signingInDrive}
                      onClick={() => void handleGoogleDriveSignIn()}
                      className="inline-flex min-h-[36px] items-center gap-2 rounded-lg bg-white px-3 py-1 text-xs font-semibold text-[#1F1F1F] hover:bg-neutral-100 disabled:opacity-60"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                      <span>{signingInDrive ? 'Connexion...' : 'Se connecter avec Google'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#CBDAD3]">Connecté : {driveSession.email}</span>
                      <button
                        type="button"
                        onClick={() => void signOutGoogleDrive()}
                        className="inline-flex items-center gap-1 text-[#9CB3A8] hover:text-white"
                      >
                        <LogOut className="h-3 w-3" />
                        <span>Déconnexion</span>
                      </button>
                    </div>

                    {pendingUpload ? (
                      <div className="rounded-lg border border-[#E5A95C]/45 bg-[#12271F] p-2.5 space-y-2">
                        <p className="text-xs font-medium text-[#F6D28B]">
                          {pendingUpload.existingId
                            ? `Remplacer « ${pendingUpload.fileName} » dans le dossier Drive de ${pendingUpload.profileName} ?`
                            : `Créer « ${pendingUpload.fileName} » dans le dossier Drive de ${pendingUpload.profileName} ?`}
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={uploadingDrive}
                            onClick={() => void handleConfirmDriveUpload()}
                            className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#D97736] px-3 text-xs font-semibold text-white hover:bg-[#c5672a] disabled:opacity-60"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>{uploadingDrive ? 'Envoi...' : 'Confirmer'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={uploadingDrive}
                            onClick={() => setPendingUpload(null)}
                            className="min-h-[36px] rounded-lg border border-white/15 px-3 text-xs text-[#CBDAD3]"
                          >
                            Annuler
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={checkingDrive}
                        onClick={() => void handlePrepareDriveUpload()}
                        className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#E5A95C]/40 bg-[#12271F] px-3 text-xs font-semibold text-[#F6D28B] hover:bg-[#19352A] disabled:opacity-60"
                      >
                        <CloudUpload className="h-4 w-4" />
                        <span>
                          {checkingDrive
                            ? 'Vérification Drive...'
                            : `Enregistrer ${generatedFileName} dans Drive`}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                {driveUploadFeedback && (
                  <p
                    className={`flex items-center gap-1 text-[11px] font-medium ${
                      driveUploadFeedback.ok ? 'text-[#6EE7B7]' : 'text-red-300'
                    }`}
                  >
                    {driveUploadFeedback.ok && <CheckCircle2 className="h-3 w-3 shrink-0" />}
                    <span>{driveUploadFeedback.message}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          ONGLET 3 : TUTORIEL GOOGLE DRIVE & MODÈLES .TXT PRÊTS À L'EMPLOI
          ===================================================================== */}
      {activeTab === 'tutorial' && (
        <div className="mt-4 space-y-4 text-xs leading-relaxed text-[#CBDAD3]">
          {/* Règle Magique : Fichier vide ou minimal */}
          <div className="rounded-xl border border-[#F6D28B]/40 bg-gradient-to-br from-[#1E3A2E] to-[#12271F] p-4 text-[#F2F6F4] shadow-md">
            <p className="flex items-center gap-2 font-display text-sm font-bold text-[#F6D28B]">
              <Sparkles className="h-4 w-4 text-[#E5A95C]" />
              <span>La règle d'or magique : rien à taper obligatoirement !</span>
            </p>
            <p className="mt-1.5 text-xs text-[#E2ECE7]">
              Si vous n'avez pas le temps d'écrire des questions ou des définitions, il suffit de
              déposer un <strong>fichier .txt complètement vide</strong> dans le dossier Drive du profil !
            </p>
            <p className="mt-1 text-[11px] text-[#A6C4B7]">
              Exemple : un simple fichier vide nommé <code className="text-[#F6D28B]">05_quiz.txt</code> créera
              automatiquement un vrai quiz festif à 3 questions pour le 5 décembre.
            </p>
          </div>

          {/* Schéma de structure de dossiers */}
          <div className="rounded-xl border border-white/10 bg-[#0B1A14] p-3.5 space-y-2">
            <p className="font-semibold text-white">📁 1. Où placer vos fichiers dans Google Drive ?</p>
            <p className="text-[11px] text-[#9CB3A8]">
              Dans votre dossier partagé Google Drive, créez un dossier par membre de la famille :
            </p>
            <pre className="overflow-x-auto rounded-lg border border-white/10 bg-[#07120E] p-2.5 font-mono text-[11px] text-[#F6D28B]">
{`📁 Mon_Calendrier_Avent/
  ├── 📁 Léa/
  │     ├── 01.jpg            (Photo surprise)
  │     ├── 01.txt            (Mot doux du jour)
  │     ├── 01_bon.txt        (Bon privilège cinéma...)
  │     └── 01_quiz.txt       (Mini-jeu Quiz du 1er décembre 👈)
  ├── 📁 Lucas/
  │     └── 02_sudoku.txt     (Mini-jeu Sudoku du 2 décembre 👈)
  └── 📁 Parents/
        └── 03_motsfleches.txt`}
            </pre>
          </div>

          {/* Tableau des 8 suffixes autorisés */}
          <div className="rounded-xl border border-white/10 bg-[#0B1A14] p-3.5 space-y-2">
            <p className="font-semibold text-white">🏷️ 2. Comment nommer votre fichier .txt ?</p>
            <p className="text-[11px] text-[#9CB3A8]">
              Le nom doit toujours commencer par le numéro du jour à 2 chiffres (<code className="text-white">01</code> à <code className="text-white">24</code>) suivi du suffixe du jeu :
            </p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 text-[11px]">
              {GAME_OPTIONS.map((g) => (
                <div key={g.type} className="rounded-lg border border-white/10 bg-[#07120E] p-2">
                  <p className="font-bold text-[#F6D28B]">
                    {g.emoji} {g.label}
                  </p>
                  <code className="text-[10px] text-white">05{g.suffix}</code>
                </div>
              ))}
            </div>
          </div>

          {/* Modèles prêts à télécharger pour chacun des 8 mini-jeux */}
          <div className="rounded-xl border border-white/10 bg-[#0B1A14] p-3.5 space-y-3">
            <p className="font-semibold text-white">📥 3. Modèles de fichiers .txt prêts à copier ou télécharger :</p>
            <p className="text-[11px] text-[#9CB3A8]">
              Téléchargez n’importe quel modèle ci-dessous et déposez-le directement dans votre dossier Drive :
            </p>

            <div className="space-y-3">
              {Object.values(SAMPLE_GAME_TEMPLATES).map((tmpl) => (
                <div key={tmpl.type} className="rounded-xl border border-white/10 bg-[#07120E] p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-white">{tmpl.label}</p>
                      <p className="text-[10px] text-[#9CB3A8]">{tmpl.description}</p>
                    </div>

                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => void copyTextToClipboard(tmpl.sampleContent, tmpl.type)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-white/15 bg-[#12271F] px-2.5 text-[11px] font-medium text-[#CBDAD3] hover:text-white"
                      >
                        <Copy className="h-3 w-3" />
                        <span>{copiedKey === tmpl.type ? 'Copié !' : 'Copier'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadTextFile(tmpl.fileName, tmpl.sampleContent)}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[#D97736] px-2.5 text-[11px] font-bold text-white hover:bg-[#c5672a]"
                      >
                        <Download className="h-3 w-3" />
                        <span>Télécharger {tmpl.fileName}</span>
                      </button>
                    </div>
                  </div>

                  <pre className="max-h-28 overflow-auto rounded-lg border border-white/5 bg-[#050D0A] p-2 text-[10px] text-[#A6C4B7]">
                    {tmpl.sampleContent}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
