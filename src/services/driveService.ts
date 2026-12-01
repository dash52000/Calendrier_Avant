import {TREE_GALLERY} from '../config/adventConfig';
import {AdventProfile, DayMiniGame, DaySurprise} from '../types/advent';

interface DriveFileEntry {
  id: string;
  name: string;
  mimeType: string;
}

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3/files';

function buildDriveMediaUrl(fileId: string, apiKey: string): string {
  return `${DRIVE_API_BASE}/${encodeURIComponent(fileId)}?alt=media&key=${encodeURIComponent(apiKey)}`;
}

async function fetchDriveJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {cache: 'no-store'});
  if (!response.ok) {
    let reason = `HTTP ${response.status}`;
    try {
      const errBody = (await response.json()) as {error?: {message?: string}};
      if (errBody?.error?.message) {
        reason = errBody.error.message;
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(`Google Drive API : ${reason}`);
  }
  return (await response.json()) as T;
}

/**
 * Liste les sous-dossiers directs du dossier racine Google Drive.
 * Chaque sous-dossier représente un profil utilisateur.
 */
export async function fetchDriveProfiles(
  apiKey: string,
  rootFolderId: string
): Promise<AdventProfile[]> {
  const query = `'${rootFolderId.replace(/'/g, "\\'")}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const url = `${DRIVE_API_BASE}?q=${encodeURIComponent(
    query
  )}&fields=files(id,name,mimeType)&orderBy=name&pageSize=50&key=${encodeURIComponent(
    apiKey
  )}`;

  const data = await fetchDriveJson<{files?: DriveFileEntry[]}>(url);
  const folders = data.files ?? [];

  return folders.map((folder, index) => {
    const fallbackIdx = index % TREE_GALLERY.length;
    return {
      id: folder.id,
      name: folder.name,
      treeImageUrl: TREE_GALLERY[fallbackIdx],
      treeFallbackIndex: fallbackIdx,
      isCustomDriveTree: false,
      days: {},
      loaded: false,
    };
  });
}

function parseQuizLines(lines: string[]): DayMiniGame['quizQuestions'] {
  const questions: NonNullable<DayMiniGame['quizQuestions']> = [];
  let currentQ: {question: string; options: string[]; correctIndex: number} | null =
    null;

  for (const line of lines) {
    if (/^(?:titre|title|th[èe]me|type)\s*[:=]/i.test(line)) continue;

    const qMatch = /^(?:q|question)\s*\d*\s*[:=]\s*(.+)$/i.exec(line);
    if (qMatch) {
      if (currentQ && currentQ.options.length >= 2) {
        questions.push(currentQ);
      }
      currentQ = {question: qMatch[1].trim(), options: [], correctIndex: 0};
      continue;
    }

    if (currentQ) {
      const rightMatch = /^(?:\*|bonne|r[ée]ponse)\s*[:=]?\s*(.+)$/i.exec(line);
      if (rightMatch) {
        currentQ.correctIndex = currentQ.options.length;
        currentQ.options.push(rightMatch[1].trim());
        continue;
      }

      const optMatch = /^(?:-|[a-d]\)|[a-d]\s*[:.])\s*(.+)$/i.exec(line);
      if (optMatch) {
        currentQ.options.push(optMatch[1].trim());
        continue;
      }

      // Ligne libre rattachée comme option si la question est ouverte
      currentQ.options.push(line);
    }
  }

  if (currentQ && currentQ.options.length >= 2) {
    questions.push(currentQ);
  }
  return questions.length > 0 ? questions : undefined;
}

function parseMiniGameFile(
  suffix: string,
  rawContent: string
): DaySurprise['miniGame'] {
  const lines = rawContent
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let title: string | undefined;
  let theme: string | undefined;
  let explicitType: string | undefined;
  let difficulty: 'facile' | 'moyen' | 'difficile' = 'facile';
  let targetWord: string | undefined;
  let hint: string | undefined;
  let riddleQuestion: string | undefined;
  let riddleAnswer: string | undefined;
  let gridSize: 3 | 4 = 3;
  const customEntries: Array<{word: string; clue: string}> = [];
  const wordList: string[] = [];

  for (const line of lines) {
    const typeMatch = /^type\s*[:=]\s*(.+)$/i.exec(line);
    if (typeMatch) {
      explicitType = typeMatch[1].trim().toLowerCase();
      continue;
    }

    const titleMatch = /^(?:titre|title)\s*[:=]\s*(.+)$/i.exec(line);
    if (titleMatch) {
      title = titleMatch[1].trim().slice(0, 80);
      continue;
    }

    const themeMatch = /^(?:th[èe]me)\s*[:=]\s*(.+)$/i.exec(line);
    if (themeMatch) {
      theme = themeMatch[1].trim();
      continue;
    }

    const hintMatch = /^indice\s*[:=]\s*(.+)$/i.exec(line);
    if (hintMatch) {
      hint = hintMatch[1].trim();
      continue;
    }

    const motMatch = /^(?:mot|mot\s*myst[èe]re)\s*[:=]\s*(.+)$/i.exec(line);
    if (motMatch) {
      targetWord = motMatch[1].trim();
      continue;
    }

    const wordsMatch = /^(?:mots|paires|cartes)\s*[:=]\s*(.+)$/i.exec(line);
    if (wordsMatch) {
      wordList.push(
        ...wordsMatch[1]
          .split(/[,;]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      );
      continue;
    }

    const questionMatch = /^(?:[ée]nigme|question|devinette)\s*[:=]\s*(.+)$/i.exec(line);
    if (questionMatch) {
      riddleQuestion = questionMatch[1].trim();
      continue;
    }

    const answerMatch = /^(?:r[ée]ponse|solution)\s*[:=]\s*(.+)$/i.exec(line);
    if (answerMatch) {
      riddleAnswer = answerMatch[1].trim();
      continue;
    }

    const sizeMatch = /^(?:taille|grille)\s*[:=]\s*([34])/i.exec(line);
    if (sizeMatch) {
      gridSize = sizeMatch[1] === '4' ? 4 : 3;
      continue;
    }

    const diffMatch = /^(?:niveau|difficult[ée])?\s*[:=]?\s*(facile|moyen|difficile)\b/i.exec(
      line
    );
    if (diffMatch) {
      difficulty = diffMatch[1].toLowerCase() as 'facile' | 'moyen' | 'difficile';
      continue;
    }

    const entryMatch = /^([a-zA-ZÀ-ÿ\s'-]{2,20})\s*[:=]\s*(.+)$/.exec(line);
    if (entryMatch) {
      const word = entryMatch[1].trim();
      const clue = entryMatch[2].trim();
      if (word && clue) {
        customEntries.push({word, clue});
      }
      continue;
    }

    if (/^(no[eë]l|hiver|gourmandise|famille)$/i.test(line)) {
      theme = line;
      continue;
    }

    if (/^[34]\s*[x×]\s*[34]$/i.test(line)) {
      gridSize = line.startsWith('4') ? 4 : 3;
      continue;
    }

    // Mots séparés par virgules ou un mot par ligne pour mots mêlés / memory / mot mystère
    if (line.includes(',')) {
      wordList.push(
        ...line
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      );
    } else if (!line.startsWith('*') && !line.startsWith('-')) {
      wordList.push(line);
    }
  }

  const digitsOnly = rawContent.replace(/[^0-9.]/g, '');
  const hasSudokuGrid = digitsOnly.length === 81;
  const lowerAll = rawContent.toLowerCase();

  const matchesKeyword = (kw: string) =>
    explicitType?.includes(kw) || (suffix === '_jeu' && lowerAll.includes(kw));

  if (suffix === '_sudoku' || hasSudokuGrid || matchesKeyword('sudoku')) {
    return {
      type: 'sudoku',
      title,
      difficulty,
      customSudokuString: hasSudokuGrid ? digitsOnly : undefined,
    };
  }

  if (suffix === '_memory' || matchesKeyword('memory')) {
    return {
      type: 'memory',
      title,
      theme,
      memoryItems: wordList.length >= 3 ? wordList : undefined,
    };
  }

  if (
    suffix === '_motsmeles' ||
    suffix === '_mots_meles' ||
    matchesKeyword('meles') ||
    matchesKeyword('mêlés') ||
    matchesKeyword('wordsearch')
  ) {
    return {
      type: 'wordsearch',
      title,
      theme,
      words: wordList.length >= 2 ? wordList : undefined,
    };
  }

  if (
    suffix === '_motmystere' ||
    suffix === '_mot_mystere' ||
    suffix === '_wordle' ||
    matchesKeyword('mystere') ||
    matchesKeyword('mystère') ||
    matchesKeyword('wordle')
  ) {
    const fallbackWord = targetWord || (wordList.length === 1 ? wordList[0] : undefined);
    return {
      type: 'wordle',
      title,
      targetWord: fallbackWord,
      hint,
    };
  }

  if (suffix === '_quiz' || matchesKeyword('quiz')) {
    return {
      type: 'quiz',
      title,
      quizQuestions: parseQuizLines(lines),
    };
  }

  if (
    suffix === '_puzzle' ||
    suffix === '_taquin' ||
    matchesKeyword('puzzle') ||
    matchesKeyword('taquin') ||
    matchesKeyword('sliding')
  ) {
    return {
      type: 'sliding',
      title,
      gridSize,
    };
  }

  if (
    suffix === '_enigme' ||
    suffix === '_devinette' ||
    matchesKeyword('enigme') ||
    matchesKeyword('énigme') ||
    matchesKeyword('riddle')
  ) {
    return {
      type: 'riddle',
      title,
      riddleQuestion,
      riddleAnswer,
      hint,
    };
  }

  return {
    type: 'crossword',
    title,
    theme,
    customEntries: customEntries.length > 0 ? customEntries : undefined,
  };
}

/**
 * Charge le contenu complet d'un sous-dossier de profil (arbre personnalisé + jours 01 à 24).
 * Conventions reconnues :
 * - arbre.png / arbre.jpg / arbre.jpeg / arbre.webp / arbre.heic -> décor prioritaire de l'arbre
 * - 01.jpg / 01.png / 01.webp / 01.heic (ou 1.jpg) -> photo du jour
 * - 01.mp4 / 01.mov / 01.m4v / 01.webm -> vidéo du jour
 * - 01.txt (ou 1.txt) -> texte / mot doux du jour
 * - 01_bon.txt (ou 1_bon.txt) -> bon cadeau / ticket privilège
 * - 01_sudoku.txt / 01_motsfleches.txt / 01_memory.txt / 01_motsmeles.txt /
 *   01_motmystere.txt / 01_quiz.txt / 01_puzzle.txt / 01_enigme.txt / 01_jeu.txt -> mini-jeu du jour
 */
export async function fetchDriveProfileContents(
  apiKey: string,
  profile: AdventProfile
): Promise<AdventProfile> {
  const query = `'${profile.id.replace(/'/g, "\\'")}' in parents and trashed = false`;
  const url = `${DRIVE_API_BASE}?q=${encodeURIComponent(
    query
  )}&fields=files(id,name,mimeType)&pageSize=200&key=${encodeURIComponent(apiKey)}`;

  const data = await fetchDriveJson<{files?: DriveFileEntry[]}>(url);
  const files = data.files ?? [];

  let customTreeUrl = profile.treeImageUrl;
  let treeImageIsHeic = false;
  let isCustomDriveTree = false;

  const daysMap: Record<number, DaySurprise> = {};
  for (let d = 1; d <= 24; d++) {
    daysMap[d] = {day: d, hasContent: false};
  }

  const textFetchTasks: Array<Promise<void>> = [];

  for (const file of files) {
    const lowerName = file.name.trim().toLowerCase();
    const mime = file.mimeType.toLowerCase();

    // Vérification du visuel d'arbre personnalisé prioritaire
    const treeMatch = /^arbre\.(png|jpe?g|webp|heic|heif)$/i.exec(lowerName);
    if (treeMatch) {
      const treeExt = treeMatch[1].toLowerCase();
      customTreeUrl = buildDriveMediaUrl(file.id, apiKey);
      treeImageIsHeic =
        treeExt === 'heic' ||
        treeExt === 'heif' ||
        mime === 'image/heic' ||
        mime === 'image/heif';
      isCustomDriveTree = true;
      continue;
    }

    // Convention de fichiers 01..24 (images dont HEIC iPhone, vidéos, textes, bons privilèges, mini-jeux)
    const match =
      /^0?([1-9]|1\d|2[0-4])(?:(_bon|_sudoku|_motsfleches|_mots_fleches|_mots|_memory|_motsmeles|_mots_meles|_motmystere|_mot_mystere|_wordle|_quiz|_puzzle|_taquin|_enigme|_devinette|_jeu))?\.(jpg|jpeg|png|webp|heic|heif|mp4|webm|mov|m4v|3gp|txt)$/i.exec(
        lowerName
      );
    if (!match) continue;

    const dayNum = parseInt(match[1], 10);
    const suffix = (match[2] ?? '').toLowerCase();
    const isVoucher = suffix === '_bon';
    const isMiniGame = Boolean(suffix) && !isVoucher;
    const ext = match[3].toLowerCase();

    if (dayNum < 1 || dayNum > 24) continue;

    if (ext === 'txt') {
      const mediaUrl = buildDriveMediaUrl(file.id, apiKey);
      textFetchTasks.push(
        fetch(mediaUrl, {cache: 'no-store'})
          .then(async (res) => {
            if (!res.ok) return;
            const content = (await res.text()).trim();
            if (isMiniGame) {
              daysMap[dayNum].miniGame = parseMiniGameFile(suffix, content);
              daysMap[dayNum].hasContent = true;
              return;
            }
            if (!content) return;
            if (isVoucher) {
              daysMap[dayNum].voucherText = content;
            } else {
              daysMap[dayNum].text = content;
            }
            daysMap[dayNum].hasContent = true;
          })
          .catch(() => {
            // Tolérance aux erreurs individuelles de lecture
          })
      );
    } else if (
      !isVoucher &&
      !isMiniGame &&
      (ext === 'mp4' ||
        ext === 'webm' ||
        ext === 'mov' ||
        ext === 'm4v' ||
        ext === '3gp' ||
        mime.startsWith('video/'))
    ) {
      daysMap[dayNum].videoUrl = buildDriveMediaUrl(file.id, apiKey);
      daysMap[dayNum].hasContent = true;
    } else if (!isVoucher && !isMiniGame) {
      daysMap[dayNum].imageUrl = buildDriveMediaUrl(file.id, apiKey);
      daysMap[dayNum].imageIsHeic =
        ext === 'heic' ||
        ext === 'heif' ||
        mime === 'image/heic' ||
        mime === 'image/heif';
      daysMap[dayNum].hasContent = true;
    }
  }

  await Promise.allSettled(textFetchTasks);

  return {
    ...profile,
    treeImageUrl: customTreeUrl,
    treeImageIsHeic,
    isCustomDriveTree,
    days: daysMap,
    loaded: true,
  };
}
