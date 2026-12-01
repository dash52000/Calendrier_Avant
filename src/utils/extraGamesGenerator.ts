import {QuizQuestion} from '../types/advent';
import {normalizeFrenchWord} from './crosswordGenerator';

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  let a = seed || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ============================================================================
// 1. MEMORY DE NOËL
// ============================================================================
export interface MemoryPairDef {
  id: string;
  label: string;
  iconKey: string;
}

const DEFAULT_MEMORY_THEMES: Record<string, MemoryPairDef[]> = {
  noel: [
    {id: 'sapin', label: 'Sapin', iconKey: 'tree'},
    {id: 'etoile', label: 'Étoile', iconKey: 'star'},
    {id: 'cadeau', label: 'Cadeau', iconKey: 'gift'},
    {id: 'flocon', label: 'Flocon', iconKey: 'snow'},
    {id: 'cloche', label: 'Cloche', iconKey: 'bell'},
    {id: 'bougie', label: 'Bougie', iconKey: 'flame'},
    {id: 'coeur', label: 'Cœur', iconKey: 'heart'},
    {id: 'musique', label: 'Chant', iconKey: 'music'},
  ],
  gourmandise: [
    {id: 'cacao', label: 'Cacao', iconKey: 'coffee'},
    {id: 'biscuit', label: 'Sablé', iconKey: 'cookie'},
    {id: 'bonbon', label: 'Sucre', iconKey: 'candy'},
    {id: 'pomme', label: 'Pomme', iconKey: 'apple'},
    {id: 'etoile', label: 'Étoile', iconKey: 'star'},
    {id: 'cadeau', label: 'Panier', iconKey: 'gift'},
    {id: 'flamme', label: 'Four', iconKey: 'flame'},
    {id: 'coeur', label: 'Délice', iconKey: 'heart'},
  ],
};

const ICON_CYCLE = ['tree', 'star', 'gift', 'snow', 'bell', 'flame', 'heart', 'music'];

export interface MemoryCardItem {
  cardId: string;
  pairId: string;
  label: string;
  iconKey: string;
}

export function generateMemoryDeck(
  seedKey: string,
  theme?: string,
  customItems?: string[]
): MemoryCardItem[] {
  const rng = createRng(hashSeed(`memory:${seedKey}:${theme ?? ''}`));
  let pairs: MemoryPairDef[];

  const cleanCustom = (customItems ?? [])
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 8);

  if (cleanCustom.length >= 3) {
    pairs = cleanCustom.map((label, idx) => ({
      id: `custom-${idx}`,
      label: label.slice(0, 18),
      iconKey: ICON_CYCLE[idx % ICON_CYCLE.length],
    }));
  } else {
    const tKey = theme?.toLowerCase().includes('gourmand') ? 'gourmandise' : 'noel';
    pairs = DEFAULT_MEMORY_THEMES[tKey] ?? DEFAULT_MEMORY_THEMES.noel;
  }

  const deck: MemoryCardItem[] = [];
  for (const p of pairs) {
    deck.push({cardId: `${p.id}-a`, pairId: p.id, label: p.label, iconKey: p.iconKey});
    deck.push({cardId: `${p.id}-b`, pairId: p.id, label: p.label, iconKey: p.iconKey});
  }
  return shuffleWithRng(deck, rng);
}

// ============================================================================
// 2. MOTS MÊLÉS
// ============================================================================
export interface WordSearchPuzzle {
  size: number;
  grid: string[][];
  words: string[];
}

const WORDSEARCH_BANKS: Record<string, string[]> = {
  noel: ['SAPIN', 'ETOILE', 'LUTIN', 'RENNE', 'CADEAU', 'NEIGE', 'BOUGIE', 'HOTTE'],
  hiver: ['FLOCON', 'GIVRE', 'CHALET', 'BONNET', 'LUGE', 'PLAID', 'GLACE', 'SKI'],
  gourmandise: ['CACAO', 'SABLE', 'MIEL', 'TRUFFE', 'BRIOCHE', 'ORANGE', 'BUCHE', 'NOIX'],
  famille: ['RIRES', 'CONTE', 'AMOUR', 'MAISON', 'PHOTO', 'REPAS', 'JOIE', 'VOEU'],
};

export function generateWordSearch(
  seedKey: string,
  theme?: string,
  customWords?: string[]
): WordSearchPuzzle {
  const size = 8;
  const rng = createRng(hashSeed(`wordsearch:${seedKey}:${theme ?? ''}`));

  const normalizedCustom = (customWords ?? [])
    .map((w) => normalizeFrenchWord(w))
    .filter((w) => w.length >= 2 && w.length <= size);

  let pool: string[];
  if (normalizedCustom.length >= 2) {
    pool = Array.from(new Set(normalizedCustom)).slice(0, 8);
  } else {
    const tNorm = (theme ?? '').toLowerCase();
    const key = tNorm.includes('hiver')
      ? 'hiver'
      : tNorm.includes('gourmand')
        ? 'gourmandise'
        : tNorm.includes('famille')
          ? 'famille'
          : 'noel';
    pool = shuffleWithRng(WORDSEARCH_BANKS[key], rng).slice(0, 6);
  }

  const grid: string[][] = Array.from({length: size}, () =>
    Array.from({length: size}, () => '')
  );

  const directions = [
    {dr: 0, dc: 1},
    {dr: 1, dc: 0},
    {dr: 1, dc: 1},
    {dr: -1, dc: 1},
  ];

  const placedWords: string[] = [];

  for (const word of [...pool].sort((a, b) => b.length - a.length)) {
    let placed = false;
    const dirs = shuffleWithRng(directions, rng);

    for (let attempt = 0; attempt < 60 && !placed; attempt++) {
      const dir = dirs[attempt % dirs.length];
      const startR = Math.floor(rng() * size);
      const startC = Math.floor(rng() * size);
      const endR = startR + dir.dr * (word.length - 1);
      const endC = startC + dir.dc * (word.length - 1);

      if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;

      let ok = true;
      for (let i = 0; i < word.length; i++) {
        const ch = grid[startR + dir.dr * i][startC + dir.dc * i];
        if (ch !== '' && ch !== word[i]) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;

      for (let i = 0; i < word.length; i++) {
        grid[startR + dir.dr * i][startC + dir.dc * i] = word[i];
      }
      placedWords.push(word);
      placed = true;
    }
  }

  const alphabet = 'ABCDEEFGHIIJLMNOPRRSTUV';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!grid[r][c]) {
        grid[r][c] = alphabet[Math.floor(rng() * alphabet.length)];
      }
    }
  }

  return {
    size,
    grid,
    words: placedWords,
  };
}

// ============================================================================
// 3. MOT MYSTÈRE (WORDLE)
// ============================================================================
const WORDLE_BANK: Array<{word: string; hint: string}> = [
  {word: 'SAPIN', hint: 'On le décore de guirlandes et d’une étoile.'},
  {word: 'LUTIN', hint: 'Petit compagnon malicieux qui fabrique les jouets.'},
  {word: 'RENNE', hint: 'Fidèle compagnon qui tire le traîneau.'},
  {word: 'NEIGE', hint: 'Couvre les toits d’un manteau tout blanc.'},
  {word: 'HOTTE', hint: 'Contient tous les paquets du Père Noël.'},
  {word: 'GIVRE', hint: 'Dessine des arabesques glacées sur les carreaux.'},
  {word: 'PLAID', hint: 'Indispensable sur le canapé pour se réchauffer.'},
  {word: 'CACAO', hint: 'Rend le lait bien chaud et chocolaté.'},
  {word: 'SABLE', hint: 'Petit biscuit doré de Noël à croquer.'},
  {word: 'BUCHE', hint: 'Dessert roulé qui clôture le repas du 24.'},
  {word: 'BOUGIE', hint: 'Sa douce flamme éclaire le dîner d’hiver.'},
  {word: 'FLOCON', hint: 'Unique cristal blanc qui tombe du ciel.'},
  {word: 'CHALET', hint: 'Maison en bois au pied des pistes enneigées.'},
  {word: 'CADEAU', hint: 'Attend patiemment au pied du sapin.'},
];

export function resolveWordleConfig(
  seedKey: string,
  customWord?: string,
  customHint?: string
): {word: string; hint: string} {
  const clean = normalizeFrenchWord(customWord ?? '');
  if (clean.length >= 4 && clean.length <= 8) {
    return {
      word: clean,
      hint: customHint?.trim() || `Mot de ${clean.length} lettres sur le thème de l'Avent.`,
    };
  }
  const rng = createRng(hashSeed(`wordle:${seedKey}`));
  const pick = WORDLE_BANK[Math.floor(rng() * WORDLE_BANK.length)];
  return {
    word: pick.word,
    hint: customHint?.trim() || pick.hint,
  };
}

// ============================================================================
// 4. QUIZ DE LA FAMILLE
// ============================================================================
const DEFAULT_QUIZ_BANK: QuizQuestion[] = [
  {
    question: 'Quel fruit pique-t-on traditionnellement de clous de girofle à Noël ?',
    options: ['Une pomme', 'Une orange', 'Une poire'],
    correctIndex: 1,
  },
  {
    question: 'Comment s’appelle le renne célèbre au nez rouge lumineux ?',
    options: ['Rudolphe', 'Comète', 'Tonnerre'],
    correctIndex: 0,
  },
  {
    question: 'Quelle plante accroche-t-on pour s’embrasser dessous au Nouvel An ?',
    options: ['Le sapin', 'Le gui', 'Le laurier'],
    correctIndex: 1,
  },
  {
    question: 'Quelle épice est la star des pains d’épices et biscuits de décembre ?',
    options: ['La cannelle', 'Le basilic', 'Le poivre vert'],
    correctIndex: 0,
  },
];

export function resolveQuizQuestions(
  seedKey: string,
  customQuestions?: QuizQuestion[]
): QuizQuestion[] {
  const validCustom = (customQuestions ?? []).filter(
    (q) => q.question.trim() && q.options.length >= 2
  );
  if (validCustom.length > 0) return validCustom;
  const rng = createRng(hashSeed(`quiz:${seedKey}`));
  return shuffleWithRng(DEFAULT_QUIZ_BANK, rng).slice(0, 3);
}

// ============================================================================
// 5. PUZZLE PHOTO (TAQUIN)
// ============================================================================
function countInversions(tiles: number[]): number {
  let inv = 0;
  for (let i = 0; i < tiles.length; i++) {
    for (let j = i + 1; j < tiles.length; j++) {
      if (tiles[i] !== 0 && tiles[j] !== 0 && tiles[i] > tiles[j]) {
        inv++;
      }
    }
  }
  return inv;
}

export function isSlidingSolved(tiles: number[]): boolean {
  for (let i = 0; i < tiles.length - 1; i++) {
    if (tiles[i] !== i + 1) return false;
  }
  return tiles[tiles.length - 1] === 0;
}

export function generateSlidingPuzzle(seedKey: string, gridSize: 3 | 4 = 3): number[] {
  const total = gridSize * gridSize;
  const rng = createRng(hashSeed(`sliding:${seedKey}:${gridSize}`));

  // Partir de l'état résolu [1, 2, ..., total-1, 0] et effectuer des mouvements valides aléatoires
  const board = Array.from({length: total}, (_, i) => (i === total - 1 ? 0 : i + 1));
  let emptyIdx = total - 1;
  let prevEmpty = -1;
  const steps = gridSize === 3 ? 45 : 75;

  for (let s = 0; s < steps; s++) {
    const r = Math.floor(emptyIdx / gridSize);
    const c = emptyIdx % gridSize;
    const neighbors: number[] = [];
    if (r > 0) neighbors.push((r - 1) * gridSize + c);
    if (r < gridSize - 1) neighbors.push((r + 1) * gridSize + c);
    if (c > 0) neighbors.push(r * gridSize + (c - 1));
    if (c < gridSize - 1) neighbors.push(r * gridSize + (c + 1));

    const filtered = neighbors.filter((n) => n !== prevEmpty);
    const pick = filtered[Math.floor(rng() * filtered.length)] ?? neighbors[0];
    board[emptyIdx] = board[pick];
    board[pick] = 0;
    prevEmpty = emptyIdx;
    emptyIdx = pick;
  }

  // Au cas rarissime où la boucle retomberait sur résolu, échanger deux tuiles puis deux autres
  if (isSlidingSolved(board) && countInversions(board) === 0) {
    [board[0], board[1]] = [board[1], board[0]];
    [board[2], board[3]] = [board[3], board[2]];
  }

  return board;
}

// ============================================================================
// 6. ÉNIGME / CHARADE
// ============================================================================
const DEFAULT_RIDDLES = [
  {
    question:
      'Je tombe du ciel sans me faire mal, je suis toute blanche et je fonds au soleil. Qui suis-je ?',
    answer: 'NEIGE',
    hint: 'On en fait des bonshommes en hiver.',
  },
  {
    question:
      'On me décore de boules et de lumières, je reste vert tout l’hiver. Qui suis-je ?',
    answer: 'SAPIN',
    hint: 'Les cadeaux attendent à mes pieds.',
  },
  {
    question:
      'Mon premier est une note de musique, mon second est une partie du visage, mon tout éclaire le sapin la nuit. Qui suis-je ? (La-lanterne? Non : Bou-gie -> Boue + Ji? Essayons simple : Je brûle doucement sur la table de fête.)',
    answer: 'BOUGIE',
    hint: 'On souffle sur sa petite flamme.',
  },
];

export function resolveRiddleConfig(
  seedKey: string,
  customQuestion?: string,
  customAnswer?: string,
  customHint?: string
): {question: string; answer: string; hint: string} {
  if (customQuestion?.trim() && customAnswer?.trim()) {
    return {
      question: customQuestion.trim(),
      answer: customAnswer.trim(),
      hint: customHint?.trim() || '',
    };
  }
  const rng = createRng(hashSeed(`riddle:${seedKey}`));
  const pick = DEFAULT_RIDDLES[Math.floor(rng() * DEFAULT_RIDDLES.length)];
  return {
    question: customQuestion?.trim() || pick.question,
    answer: customAnswer?.trim() || pick.answer,
    hint: customHint?.trim() || pick.hint,
  };
}
