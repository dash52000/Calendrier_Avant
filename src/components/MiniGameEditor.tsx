import {
  BookOpen,
  CheckCircle2,
  CloudUpload,
  Copy,
  Download,
  Gamepad2,
  Globe,
  LogOut,
  Plus,
  Trash2,
  Upload,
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
  onDriveFileUploaded: (profileId: string) => Promise<void>;
}

const GAME_OPTIONS: Array<{type: MiniGameType; label: string; suffix: string}> = [
  {type: 'sudoku', label: 'Sudoku', suffix: '_sudoku.txt'},
  {type: 'crossword', label: 'Mots fléchés', suffix: '_motsfleches.txt'},
  {type: 'memory', label: 'Memory', suffix: '_memory.txt'},
  {type: 'wordsearch', label: 'Mots mêlés', suffix: '_motsmeles.txt'},
  {type: 'wordle', label: 'Mot mystère', suffix: '_motmystere.txt'},
  {type: 'quiz', label: 'Quiz', suffix: '_quiz.txt'},
  {type: 'sliding', label: 'Puzzle photo', suffix: '_puzzle.txt'},
  {type: 'riddle', label: 'Énigme', suffix: '_enigme.txt'},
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
  onDriveFileUploaded,
}) => {
  const [activeTab, setActiveTab] = useState<'editor' | 'tutorial'>('editor');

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
    {word: 'SAPIN', clue: 'Arbre décoré en décembre'},
    {word: 'NEIGE', clue: 'Tombe en flocons blancs'},
  ]);

  // Champs Memory
  const [memoryTheme, setMemoryTheme] = useState<string>('noel');
  const [memoryItemsText, setMemoryItemsText] = useState<string>('');

  // Champs Mots mêlés
  const [wordSearchTheme, setWordSearchTheme] = useState<string>('noel');
  const [wordSearchText, setWordSearchText] = useState<string>('');

  // Champs Mot mystère
  const [wordleTarget, setWordleTarget] = useState<string>('SAPIN');
  const [wordleHint, setWordleHint] = useState<string>(
    'On le décore avec des guirlandes et une étoile.'
  );

  // Champs Quiz
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([
    {
      question: 'Quel fruit pique-t-on de clous de girofle à Noël ?',
      options: ['Une orange', 'Une poire', 'Une banane'],
      correctIndex: 0,
    },
  ]);

  // Champs Puzzle
  const [puzzleSize, setPuzzleSize] = useState<3 | 4>(3);

  // Champs Énigme
  const [riddleQuestion, setRiddleQuestion] = useState<string>(
    'Je tombe du ciel sans me faire mal et je fonds au soleil. Qui suis-je ?'
  );
  const [riddleAnswer, setRiddleAnswer] = useState<string>('NEIGE');
  const [riddleHint, setRiddleHint] = useState<string>(
    'On en fait des bonshommes.'
  );

  // Actions et retour utilisateur
  const [savingToSite, setSavingToSite] = useState(false);
  const [siteFeedback, setSiteFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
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
  const [driveUploadFeedback, setDriveUploadFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    const unsub = subscribeDriveAuthSession(setDriveSession);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (
      profiles.length > 0 &&
      !profiles.some((p) => p.id === targetProfileId)
    ) {
      setTargetProfileId(defaultProfileId ?? profiles[0].id);
    }
  }, [profiles, targetProfileId, defaultProfileId]);

  const selectedProfile = useMemo(
    () => profiles.find((p) => p.id === targetProfileId) ?? profiles[0] ?? null,
    [profiles, targetProfileId]
  );

  const existingSiteGame = selectedProfile
    ? progressMap[selectedProfile.id]?.customGames?.[targetDay]
    : undefined;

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

  const handleDownloadTxt = () => {
    const blob = new Blob([generatedTxtContent], {type: 'text/plain;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = generatedFileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyTxt = async () => {
    try {
      await navigator.clipboard.writeText(generatedTxtContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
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
        message:
          msg ||
          "Impossible de vérifier le dossier Google Drive. Assurez-vous d'avoir les droits d'écriture sur ce dossier.",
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
        message:
          err instanceof Error
            ? err.message
            : "Échec de l'envoi vers Google Drive.",
      });
    } finally {
      setUploadingDrive(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#E5A95C]/30 bg-[#12271F] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Gamepad2 className="h-4 w-4 text-[#E5A95C]" aria-hidden="true" />
            <span>Éditeur & Tutoriel Mini-Jeux</span>
          </h3>
          <p className="mt-0.5 text-xs text-[#9CB3A8]">
            Créez des mini-jeux directement sur le site ou exportez-les vers Drive.
          </p>
        </div>

        <div className="flex rounded-xl border border-white/12 bg-[#07120E] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('editor')}
            className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
              activeTab === 'editor'
                ? 'bg-[#D97736] text-white'
                : 'text-[#CBDAD3] hover:text-white'
            }`}
          >
            Créer un jeu
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tutorial')}
            className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
              activeTab === 'tutorial'
                ? 'bg-[#D97736] text-white'
                : 'text-[#CBDAD3] hover:text-white'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tutoriel</span>
          </button>
        </div>
      </div>

      {activeTab === 'tutorial' ? (
        <div className="mt-4 space-y-3 text-xs leading-relaxed text-[#CBDAD3]">
          <div className="rounded-xl border border-white/10 bg-[#0B1A14] p-3.5">
            <p className="font-semibold text-[#F6D28B]">
              Méthode 1 : Directement sur le site (la plus rapide)
            </p>
            <p className="mt-1 text-[#9CB3A8]">
              Dans l'onglet <strong>Créer un jeu</strong>, choisissez le profil, le jour (1 à 24),
              le mini-jeu et cliquez sur <strong>Publier sur le site</strong>. Le jeu apparaît
              instantanément dans la case pour toute la famille, même sans toucher à Google Drive.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0B1A14] p-3.5">
            <p className="font-semibold text-[#F6D28B]">
              Méthode 2 : Par fichier texte dans Google Drive
            </p>
            <p className="mt-1 text-[#9CB3A8]">
              Déposez un fichier <code className="text-white">.txt</code> dans le sous-dossier du
              membre (ex : <code className="text-[#E5A95C]">Léa/05_quiz.txt</code>), ou utilisez le
              bouton <strong>Envoyer vers Google Drive</strong> de l'éditeur.
            </p>
            <ul className="mt-2.5 space-y-1.5 text-[11px]">
              <li>
                <code className="text-[#E5A95C]">05_sudoku.txt</code> — Écrivez{' '}
                <code className="text-white">facile</code>, <code className="text-white">moyen</code>{' '}
                ou <code className="text-white">difficile</code> (ou une grille de 81 chiffres).
              </li>
              <li>
                <code className="text-[#E5A95C]">05_motsfleches.txt</code> — Un thème (
                <code className="text-white">noel</code>, <code className="text-white">hiver</code>,{' '}
                <code className="text-white">gourmandise</code>,{' '}
                <code className="text-white">famille</code>) ou des lignes{' '}
                <code className="text-white">MOT : indice</code>.
              </li>
              <li>
                <code className="text-[#E5A95C]">05_memory.txt</code> — Thème ou{' '}
                <code className="text-white">paires: Sapin, Étoile, Cadeau...</code>
              </li>
              <li>
                <code className="text-[#E5A95C]">05_motsmeles.txt</code> — Thème ou{' '}
                <code className="text-white">mots: SAPIN, LUTIN, NEIGE...</code>
              </li>
              <li>
                <code className="text-[#E5A95C]">05_motmystere.txt</code> —{' '}
                <code className="text-white">mot: LUTIN</code> +{' '}
                <code className="text-white">indice: ...</code>
              </li>
              <li>
                <code className="text-[#E5A95C]">05_quiz.txt</code> —{' '}
                <code className="text-white">Q: Question ?</code> puis{' '}
                <code className="text-white">* Bonne réponse</code> et{' '}
                <code className="text-white">- Mauvaise réponse</code>.
              </li>
              <li>
                <code className="text-[#E5A95C]">05_puzzle.txt</code> —{' '}
                <code className="text-white">taille: 3</code> ou{' '}
                <code className="text-white">taille: 4</code> (découpe la photo{' '}
                <code className="text-white">05.jpg</code> du jour !).
              </li>
              <li>
                <code className="text-[#E5A95C]">05_enigme.txt</code> —{' '}
                <code className="text-white">question: ...</code> +{' '}
                <code className="text-white">reponse: ...</code> +{' '}
                <code className="text-white">indice: ...</code>.
              </li>
            </ul>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {/* Profil + Jour */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="editor-profile"
                className="block text-[11px] font-medium text-[#CBDAD3]"
              >
                Membre de la famille
              </label>
              <select
                id="editor-profile"
                value={selectedProfile?.id ?? ''}
                onChange={(e) => {
                  setTargetProfileId(e.target.value);
                  setPendingUpload(null);
                  setSiteFeedback(null);
                  setDriveUploadFeedback(null);
                }}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#E5A95C]"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="editor-day"
                className="block text-[11px] font-medium text-[#CBDAD3]"
              >
                Case du calendrier
              </label>
              <select
                id="editor-day"
                value={targetDay}
                onChange={(e) => {
                  setTargetDay(Number(e.target.value));
                  setPendingUpload(null);
                  setSiteFeedback(null);
                  setDriveUploadFeedback(null);
                }}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#E5A95C]"
              >
                {Array.from({length: 24}, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    {d} décembre
                  </option>
                ))}
              </select>
            </div>
          </div>

          {existingSiteGame && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#6EE7B7]/35 bg-[#103024] px-3 py-2 text-[11px] text-[#6EE7B7]">
              <span>
                Un jeu personnalisé ({existingSiteGame.title || existingSiteGame.type}) est déjà
                publié sur le site pour cette case.
              </span>
              <button
                type="button"
                disabled={savingToSite}
                onClick={() => void handleRemoveFromSite()}
                className="inline-flex items-center gap-1 rounded-lg border border-red-400/40 bg-red-950/50 px-2.5 py-1 text-[11px] font-medium text-red-200 hover:bg-red-900/60"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                <span>Retirer du site</span>
              </button>
            </div>
          )}

          {/* Type de jeu */}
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
                  className={`min-h-[38px] rounded-xl border px-2 py-1.5 text-xs font-medium transition-colors ${
                    gameType === opt.type
                      ? 'border-[#E5A95C] bg-[#D97736]/25 text-[#F6D28B]'
                      : 'border-white/10 bg-[#0B1A14] text-[#CBDAD3] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Titre personnalisé */}
          <div>
            <label
              htmlFor="editor-title"
              className="block text-[11px] font-medium text-[#CBDAD3]"
            >
              Titre affiché (optionnel)
            </label>
            <input
              id="editor-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex : Défi spécial du Père Noël"
              className="mt-1 min-h-[40px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white placeholder-[#5E786D] focus:outline-none focus:ring-2 focus:ring-[#E5A95C]"
            />
          </div>

          {/* Configuration spécifique par type */}
          <div className="rounded-xl border border-white/10 bg-[#0B1A14] p-3.5 space-y-3">
            {gameType === 'sudoku' && (
              <>
                <div>
                  <label className="block text-[11px] font-medium text-[#CBDAD3]">
                    Difficulté
                  </label>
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
                  <label
                    htmlFor="editor-sudoku-str"
                    className="block text-[11px] font-medium text-[#CBDAD3]"
                  >
                    Grille personnalisée (81 chiffres avec 0 pour vide — laisser vide pour
                    générer automatiquement)
                  </label>
                  <input
                    id="editor-sudoku-str"
                    type="text"
                    value={customSudoku}
                    onChange={(e) => setCustomSudoku(e.target.value)}
                    placeholder="Optionnel : 530070000..."
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white placeholder-[#5E786D]"
                  />
                </div>
              </>
            )}

            {gameType === 'crossword' && (
              <>
                <div>
                  <label
                    htmlFor="editor-cw-theme"
                    className="block text-[11px] font-medium text-[#CBDAD3]"
                  >
                    Thème (si moins de 2 mots personnalisés)
                  </label>
                  <select
                    id="editor-cw-theme"
                    value={crosswordTheme}
                    onChange={(e) => setCrosswordTheme(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white"
                  >
                    <option value="noel">Magie de Noël</option>
                    <option value="hiver">Hiver</option>
                    <option value="gourmandise">Gourmandises</option>
                    <option value="famille">Famille</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-medium text-[#CBDAD3]">
                    Mots & définitions personnalisés
                  </p>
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
                        className="min-h-[38px] w-28 rounded-lg border border-white/15 bg-[#07120E] px-2.5 text-xs uppercase text-white"
                      />
                      <input
                        type="text"
                        value={entry.clue}
                        onChange={(e) => {
                          const next = [...crosswordEntries];
                          next[idx] = {...next[idx], clue: e.target.value};
                          setCrosswordEntries(next);
                        }}
                        placeholder="Définition..."
                        className="min-h-[38px] flex-1 rounded-lg border border-white/15 bg-[#07120E] px-2.5 text-xs text-white"
                      />
                      {crosswordEntries.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCrosswordEntries((prev) => prev.filter((_, i) => i !== idx))
                          }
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
                      onClick={() =>
                        setCrosswordEntries((prev) => [...prev, {word: '', clue: ''}])
                      }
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
                  <label
                    htmlFor="editor-mem-theme"
                    className="block text-[11px] font-medium text-[#CBDAD3]"
                  >
                    Thème par défaut
                  </label>
                  <select
                    id="editor-mem-theme"
                    value={memoryTheme}
                    onChange={(e) => setMemoryTheme(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white"
                  >
                    <option value="noel">Magie de Noël</option>
                    <option value="gourmandise">Gourmandises</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="editor-mem-items"
                    className="block text-[11px] font-medium text-[#CBDAD3]"
                  >
                    Ou vos propres cartes (3 à 8 mots séparés par des virgules)
                  </label>
                  <input
                    id="editor-mem-items"
                    type="text"
                    value={memoryItemsText}
                    onChange={(e) => setMemoryItemsText(e.target.value)}
                    placeholder="Ex : Chocolat, Patins, Lutin, Sapin, Étoile, Cadeau"
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white placeholder-[#5E786D]"
                  />
                </div>
              </>
            )}

            {gameType === 'wordsearch' && (
              <>
                <div>
                  <label
                    htmlFor="editor-ws-theme"
                    className="block text-[11px] font-medium text-[#CBDAD3]"
                  >
                    Thème par défaut
                  </label>
                  <select
                    id="editor-ws-theme"
                    value={wordSearchTheme}
                    onChange={(e) => setWordSearchTheme(e.target.value)}
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white"
                  >
                    <option value="noel">Magie de Noël</option>
                    <option value="hiver">Hiver</option>
                    <option value="gourmandise">Gourmandises</option>
                    <option value="famille">Famille</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="editor-ws-words"
                    className="block text-[11px] font-medium text-[#CBDAD3]"
                  >
                    Ou vos mots personnalisés (max 8 lettres par mot, séparés par virgules)
                  </label>
                  <input
                    id="editor-ws-words"
                    type="text"
                    value={wordSearchText}
                    onChange={(e) => setWordSearchText(e.target.value)}
                    placeholder="Ex : SAPIN, RENNE, CACAO, NEIGE, ETOILE"
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white placeholder-[#5E786D]"
                  />
                </div>
              </>
            )}

            {gameType === 'wordle' && (
              <>
                <div>
                  <label
                    htmlFor="editor-wordle-word"
                    className="block text-[11px] font-medium text-[#CBDAD3]"
                  >
                    Mot secret (4 à 8 lettres)
                  </label>
                  <input
                    id="editor-wordle-word"
                    type="text"
                    maxLength={8}
                    value={wordleTarget}
                    onChange={(e) => setWordleTarget(e.target.value)}
                    placeholder="Ex : FLOCON"
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs uppercase text-white placeholder-[#5E786D]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="editor-wordle-hint"
                    className="block text-[11px] font-medium text-[#CBDAD3]"
                  >
                    Indice optionnel
                  </label>
                  <input
                    id="editor-wordle-hint"
                    type="text"
                    value={wordleHint}
                    onChange={(e) => setWordleHint(e.target.value)}
                    placeholder="Ex : Cristal blanc qui tombe du ciel"
                    className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 py-1.5 text-xs text-white placeholder-[#5E786D]"
                  />
                </div>
              </>
            )}

            {gameType === 'quiz' && (
              <div className="space-y-3">
                {quizQuestions.map((q, qIdx) => (
                  <div
                    key={qIdx}
                    className="rounded-xl border border-white/10 bg-[#07120E] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#F6D28B]">
                        Question {qIdx + 1}
                      </span>
                      {quizQuestions.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setQuizQuestions((prev) => prev.filter((_, i) => i !== qIdx))
                          }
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
                            aria-label={`Marquer l'option ${optIdx + 1} comme bonne réponse`}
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
                <p className="text-[11px] font-medium text-[#CBDAD3]">Taille de la grille</p>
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
                <p className="text-[11px] text-[#9CB3A8]">
                  Si une photo existe pour ce jour (ex. 05.jpg), elle est automatiquement découpée
                  en puzzle ; sinon, le puzzle affiche des tuiles numérotées festives.
                </p>
              </div>
            )}

            {gameType === 'riddle' && (
              <div className="space-y-2.5">
                <div>
                  <label
                    htmlFor="editor-riddle-q"
                    className="block text-[11px] font-medium text-[#CBDAD3]"
                  >
                    Question / Charade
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
                    <label
                      htmlFor="editor-riddle-a"
                      className="block text-[11px] font-medium text-[#CBDAD3]"
                    >
                      Réponse attendue
                    </label>
                    <input
                      id="editor-riddle-a"
                      type="text"
                      value={riddleAnswer}
                      onChange={(e) => setRiddleAnswer(e.target.value)}
                      className="mt-1 min-h-[38px] w-full rounded-xl border border-white/15 bg-[#07120E] px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="editor-riddle-h"
                      className="block text-[11px] font-medium text-[#CBDAD3]"
                    >
                      Indice (optionnel)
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

          {/* Bouton principal : Publication directe sur le site */}
          <div className="space-y-2">
            <button
              type="button"
              disabled={!selectedProfile || savingToSite}
              onClick={() => void handlePublishToSite()}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D97736] to-[#E5A95C] px-4 py-2.5 text-xs font-semibold text-[#170C03] shadow-md transition-transform active:scale-[0.98] disabled:opacity-60"
            >
              <Globe className="h-4 w-4" aria-hidden="true" />
              <span>
                {savingToSite
                  ? 'Publication en cours...'
                  : 'Publier directement sur le site (toute la famille)'}
              </span>
            </button>

            {siteFeedback && (
              <p
                className={`flex items-center gap-2 text-xs font-medium ${
                  siteFeedback.ok ? 'text-[#6EE7B7]' : 'text-red-300'
                }`}
              >
                {siteFeedback.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                <span>{siteFeedback.message}</span>
              </p>
            )}
          </div>

          {/* Option Google Drive + Téléchargement */}
          <div className="border-t border-white/10 pt-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#CBDAD3]">
                Exporter ou enregistrer dans Google Drive (
                <code className="text-[#E5A95C]">{generatedFileName}</code>)
              </span>
              <button
                type="button"
                onClick={() => setShowTxtPreview((v) => !v)}
                className="text-[11px] font-medium text-[#9CB3A8] underline hover:text-white"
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
                onClick={handleDownloadTxt}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0B1A14] px-3 py-2 text-xs font-medium text-[#E2ECE7] hover:bg-[#163126]"
              >
                <Download className="h-3.5 w-3.5 text-[#E5A95C]" aria-hidden="true" />
                <span>Télécharger .txt</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopyTxt()}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0B1A14] px-3 py-2 text-xs font-medium text-[#E2ECE7] hover:bg-[#163126]"
              >
                <Copy className="h-3.5 w-3.5 text-[#E5A95C]" aria-hidden="true" />
                <span>{copied ? 'Copié !' : 'Copier le texte'}</span>
              </button>
            </div>

            {sourceMode === 'drive' && selectedProfile && (
              <div className="rounded-xl border border-white/10 bg-[#0B1A14] p-3 space-y-2.5">
                {!driveSession ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-[#9CB3A8]">
                      Optionnel : écrire aussi ce fichier dans votre Google Drive
                    </span>
                    <button
                      type="button"
                      disabled={signingInDrive}
                      onClick={() => void handleGoogleDriveSignIn()}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#747775] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1F1F1F] shadow-sm transition-colors hover:bg-[#F2F2F2] disabled:opacity-60"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                      </svg>
                      <span>
                        {signingInDrive ? 'Connexion...' : 'Se connecter avec Google'}
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#CBDAD3]">
                        Compte : <strong className="text-white">{driveSession.email}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => void signOutGoogleDrive()}
                        className="inline-flex items-center gap-1 text-[#9CB3A8] hover:text-white"
                      >
                        <LogOut className="h-3 w-3" aria-hidden="true" />
                        <span>Déconnexion</span>
                      </button>
                    </div>

                    {pendingUpload ? (
                      <div className="rounded-lg border border-[#E5A95C]/45 bg-[#12271F] p-3 space-y-2">
                        <p className="text-xs font-medium text-[#F6D28B]">
                          {pendingUpload.existingId
                            ? `Remplacer le fichier existant « ${pendingUpload.fileName} » dans le dossier Drive de ${pendingUpload.profileName} ?`
                            : `Créer le fichier « ${pendingUpload.fileName} » dans le dossier Drive de ${pendingUpload.profileName} ?`}
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={uploadingDrive}
                            onClick={() => void handleConfirmDriveUpload()}
                            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#D97736] px-3 text-xs font-semibold text-white hover:bg-[#c5672a] disabled:opacity-60"
                          >
                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              {uploadingDrive ? 'Envoi...' : "Confirmer l'envoi"}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={uploadingDrive}
                            onClick={() => setPendingUpload(null)}
                            className="min-h-[38px] rounded-lg border border-white/15 px-3 text-xs font-medium text-[#CBDAD3] hover:text-white"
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
                        className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#E5A95C]/45 bg-[#12271F] px-3 py-2 text-xs font-semibold text-[#F6D28B] hover:bg-[#19352A] disabled:opacity-60"
                      >
                        <CloudUpload className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {checkingDrive
                            ? 'Vérification du dossier Drive...'
                            : `Enregistrer dans le dossier Drive de ${selectedProfile.name}`}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                {driveUploadFeedback && (
                  <p
                    className={`flex items-center gap-1.5 text-[11px] font-medium ${
                      driveUploadFeedback.ok ? 'text-[#6EE7B7]' : 'text-red-300'
                    }`}
                  >
                    {driveUploadFeedback.ok && (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{driveUploadFeedback.message}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
