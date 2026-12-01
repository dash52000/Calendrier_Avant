import {
  CrosswordCustomEntry,
  DayMiniGame,
  MiniGameType,
  QuizQuestion,
  SudokuDifficulty,
} from '../types/advent';

export interface SampleGameTemplate {
  type: MiniGameType;
  fileName: string;
  label: string;
  description: string;
  sampleContent: string;
}

export const SAMPLE_GAME_TEMPLATES: Record<MiniGameType, SampleGameTemplate> = {
  sudoku: {
    type: 'sudoku',
    fileName: '05_sudoku.txt',
    label: 'Sudoku de Noël',
    description: 'Une grille de 9×9 générée automatiquement selon la difficulté choisie.',
    sampleContent: `titre: Sudoku de Noël
niveau: facile
# Astuce : vous pouvez aussi laisser le fichier complètement vide,
# l'application génère automatiquement la grille du jour !`,
  },
  crossword: {
    type: 'crossword',
    fileName: '05_motsfleches.txt',
    label: 'Mots fléchés de l’Avent',
    description: 'Grille avec vos propres mots et définitions ou un thème automatique.',
    sampleContent: `titre: Mots fléchés de l'Avent
# Vous pouvez indiquer des mots et leurs indices :
SAPIN : Arbre décoré de guirlandes et boules
NEIGE : Manteau blanc tombé du ciel
CADEAU : Paquet enrubanné au pied du sapin
BOUGIE : Flamme douce qui éclaire le réveillon
# Ou simplement écrire :
# theme: noel`,
  },
  memory: {
    type: 'memory',
    fileName: '05_memory.txt',
    label: 'Memory de Noël',
    description: 'Jeu de paires d’images festives à retourner.',
    sampleContent: `titre: Memory de Noël
# Vos cartes préférées (3 à 8 éléments) :
paires: Sapin, Étoile, Cadeau, Flocon, Cloche, Bougie, Chant, Cacao
# Ou simplement :
# theme: noel`,
  },
  wordsearch: {
    type: 'wordsearch',
    fileName: '05_motsmeles.txt',
    label: 'Mots mêlés d’hiver',
    description: 'Grille de lettres contenant des mots cachés à surligner.',
    sampleContent: `titre: Mots mêlés de fête
# Vos mots cachés (2 à 8 mots, max 8 lettres) :
mots: SAPIN, RENNE, CADEAU, NEIGE, LUTIN, HOTTE
# Ou simplement :
# theme: hiver`,
  },
  wordle: {
    type: 'wordle',
    fileName: '05_motmystere.txt',
    label: 'Mot mystère (Wordle)',
    description: 'Trouver le mot secret en 6 essais avec indices de couleur.',
    sampleContent: `titre: Le Mot Mystère
mot: FLOCON
indice: Cristal blanc et silencieux qui tombe du ciel en hiver.`,
  },
  quiz: {
    type: 'quiz',
    fileName: '05_quiz.txt',
    label: 'Quiz de Noël',
    description: 'Questions à choix multiples festives ou familiales.',
    sampleContent: `titre: Le Quiz de Noël
Q: Quel fruit pique-t-on traditionnellement de clous de girofle ?
* Une orange
- Une pomme
- Une poire

Q: Quel renne a le nez rouge lumineux ?
* Rudolphe
- Comète
- Tonnerre`,
  },
  sliding: {
    type: 'sliding',
    fileName: '05_puzzle.txt',
    label: 'Puzzle photo (Taquin)',
    description: 'Découpe la photo du jour (05.jpg) en pièces à faire glisser.',
    sampleContent: `titre: Puzzle photo du jour
taille: 3
# Astuce : Déposez une photo "05.jpg" dans le dossier pour qu'elle
# soit découpée en puzzle ! "taille: 3" fait 3×3 (8 pièces) et "4" fait 4×4.`,
  },
  riddle: {
    type: 'riddle',
    fileName: '05_enigme.txt',
    label: 'Énigme & Devinette',
    description: 'Une charade ou question mystère avec validation du mot réponse.',
    sampleContent: `titre: L'Énigme du Lutin
question: Je tombe du ciel sans me faire mal, je suis toute blanche et je fonds au soleil. Qui suis-je ?
reponse: NEIGE
indice: On en fait des bonshommes en hiver.`,
  },
};

// ============================================================================
// PRESETS RICHES POUR GÉNÉRATION AUTOMATIQUE
// ============================================================================

const CROSSWORD_PRESETS: Array<{title: string; theme: string; entries: CrosswordCustomEntry[]}> = [
  {
    title: 'Mots fléchés de Noël',
    theme: 'noel',
    entries: [
      {word: 'SAPIN', clue: 'Arbre décoré de boules et guirlandes'},
      {word: 'NEIGE', clue: 'Tombe en flocons blancs et silencieux'},
      {word: 'CADEAU', clue: 'Paquet déposé au pied de l’arbre'},
      {word: 'BOUGIE', clue: 'Flamme douce sur la table de fête'},
      {word: 'LUTIN', clue: 'Petit fabriquant de jouets malicieux'},
    ],
  },
  {
    title: 'Mots fléchés Gourmands',
    theme: 'gourmandise',
    entries: [
      {word: 'CACAO', clue: 'Parfume le bon chocolat chaud fumant'},
      {word: 'SABLE', clue: 'Petit biscuit croquant découpé en étoile'},
      {word: 'MIEL', clue: 'Douceur dorée dans le pain d’épices'},
      {word: 'CANNELLE', clue: 'Écorce parfumée star de décembre'},
      {word: 'BUCHE', clue: 'Dessert roulé du réveillon'},
    ],
  },
  {
    title: 'Mots fléchés au Chalet',
    theme: 'hiver',
    entries: [
      {word: 'CHALET', clue: 'Maison chaleureuse en bois à la montagne'},
      {word: 'FEU', clue: 'Crépite dans la cheminée du salon'},
      {word: 'PLAID', clue: 'Couverture douillette pour le canapé'},
      {word: 'LUGE', clue: 'Glisse sur les pentes enneigées'},
      {word: 'GIVRE', clue: 'Dessine des étoiles de glace sur les vitres'},
    ],
  },
  {
    title: 'Mots fléchés en Famille',
    theme: 'famille',
    entries: [
      {word: 'AMOUR', clue: 'Le plus beau cadeau de la maisonnée'},
      {word: 'CONTE', clue: 'Histoire lue au coin du feu'},
      {word: 'PHOTO', clue: 'Garde les souvenirs précieux des fêtes'},
      {word: 'RIRES', clue: 'Résonnent autour de la table du réveillon'},
      {word: 'VOEU', clue: 'Souhait formulé pour la nouvelle année'},
    ],
  },
];

const QUIZ_PRESETS: Array<{title: string; questions: QuizQuestion[]}> = [
  {
    title: 'Quiz de Noël',
    questions: [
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
      {
        question: 'Quelle plante accroche-t-on pour s’embrasser dessous au Nouvel An ?',
        options: ['Le gui', 'Le sapin', 'Le laurier'],
        correctIndex: 0,
      },
    ],
  },
  {
    title: 'Quiz des Gourmandises de Fête',
    questions: [
      {
        question: 'De quel gâteau roulé se régale-t-on traditionnellement le 24 au soir ?',
        options: ['La bûche de Noël', 'La galette des rois', 'Le fraisier'],
        correctIndex: 0,
      },
      {
        question: 'Quelle épice dorée parfume le pain d’épices et le vin chaud ?',
        options: ['La cannelle', 'Le poivre noir', 'Le romarin'],
        correctIndex: 0,
      },
      {
        question: 'Que dépose-t-on souvent au pied du sapin pour la venue du Père Noël ?',
        options: ['Un verre de lait et un biscuit', 'Une soupe à l’oignon', 'Un café glacé'],
        correctIndex: 0,
      },
    ],
  },
  {
    title: 'Quiz Nature & Magie d’Hiver',
    questions: [
      {
        question: 'Combien de branches possède généralement un cristal de flocon de neige ?',
        options: ['6 branches', '4 branches', '8 branches'],
        correctIndex: 0,
      },
      {
        question: 'Quel animal dort bien au chaud tout l’hiver en hibernant ?',
        options: ['La marmotte', 'Le renard polaire', 'Le rouge-gorge'],
        correctIndex: 0,
      },
      {
        question: 'À quelle date commence officiellement l’hiver astronomique en décembre ?',
        options: ['Le 21 décembre (solstice)', 'Le 1er décembre', 'Le 25 décembre'],
        correctIndex: 0,
      },
    ],
  },
];

const MEMORY_PRESETS: Array<{title: string; theme: string; items: string[]}> = [
  {
    title: 'Memory de Noël',
    theme: 'noel',
    items: ['Sapin', 'Étoile', 'Cadeau', 'Flocon', 'Cloche', 'Bougie', 'Cœur', 'Chant'],
  },
  {
    title: 'Memory des Gourmandises',
    theme: 'gourmandise',
    items: ['Cacao', 'Sablé', 'Pain d’épices', 'Pomme', 'Sucre d’orge', 'Truffe'],
  },
  {
    title: 'Memory des Merveilles d’Hiver',
    theme: 'hiver',
    items: ['Chalet', 'Bonhomme de neige', 'Feu de bois', 'Luge', 'Bonnet', 'Plaid'],
  },
];

const WORDSEARCH_PRESETS: Array<{title: string; theme: string; words: string[]}> = [
  {
    title: 'Mots mêlés de Noël',
    theme: 'noel',
    words: ['SAPIN', 'ETOILE', 'LUTIN', 'RENNE', 'CADEAU', 'NEIGE'],
  },
  {
    title: 'Mots mêlés d’hiver',
    theme: 'hiver',
    words: ['FLOCON', 'GIVRE', 'CHALET', 'BONNET', 'LUGE', 'PLAID'],
  },
  {
    title: 'Mots mêlés Gourmands',
    theme: 'gourmandise',
    words: ['CACAO', 'SABLE', 'MIEL', 'TRUFFE', 'BUCHE', 'ORANGE'],
  },
];

const WORDLE_PRESETS: Array<{word: string; hint: string}> = [
  {word: 'SAPIN', hint: 'Arbre roi de la maison, couronné d’une étoile.'},
  {word: 'LUTIN', hint: 'Petit fabriquant de jouets espiègle.'},
  {word: 'RENNE', hint: 'Tire le traîneau du Père Noël dans la nuit.'},
  {word: 'NEIGE', hint: 'Couvre le paysage d’un grand manteau blanc.'},
  {word: 'HOTTE', hint: 'Contient les cadeaux sur le dos du Père Noël.'},
  {word: 'GIVRE', hint: 'Dessine des cristaux de glace sur les carreaux.'},
  {word: 'PLAID', hint: 'Couverture toute douce sur le canapé.'},
  {word: 'CACAO', hint: 'Parfume le lait bien chaud d’hiver.'},
  {word: 'SABLE', hint: 'Petit biscuit croustillant à la cannelle.'},
  {word: 'BUCHE', hint: 'Gâteau roulé traditionnel du 24 au soir.'},
  {word: 'BOUGIE', hint: 'Petite flamme chaleureuse sur la table.'},
  {word: 'FLOCON', hint: 'Chacun d’entre eux est unique dans le ciel.'},
  {word: 'CHALET', hint: 'Maison douillette en bois au pied des pistes.'},
  {word: 'ETOILE', hint: 'Brille au sommet du sapin illuminé.'},
];

const RIDDLE_PRESETS: Array<{question: string; answer: string; hint: string}> = [
  {
    question: 'Je tombe du ciel sans me faire mal, je suis toute blanche et je fonds au soleil. Qui suis-je ?',
    answer: 'NEIGE',
    hint: 'On en fait des bonshommes en hiver.',
  },
  {
    question: 'On me décore de boules et de guirlandes, je reste vert tout l’hiver. Qui suis-je ?',
    answer: 'SAPIN',
    hint: 'Les cadeaux attendent patiemment à mes pieds.',
  },
  {
    question: 'J’ai un nez en carotte, deux cailloux pour les yeux et un balai à la main. Qui suis-je ?',
    answer: 'BONHOMME DE NEIGE',
    hint: 'Les enfants m’assemblent dans le jardin après une averse.',
  },
  {
    question: 'J’ai une grande barbe blanche, un costume rouge et je glisse dans la cheminée. Qui suis-je ?',
    answer: 'PERE NOEL',
    hint: 'Mon rire fait "Ho ho ho !"',
  },
  {
    question: 'Je brûle doucement sur la table de fête et ma petite flamme éclaire la nuit. Qui suis-je ?',
    answer: 'BOUGIE',
    hint: 'On souffle dessus pour l’éteindre.',
  },
  {
    question: 'Je réchauffe les mains dans un bol fumant avec un peu de cannelle et du lait. Qui suis-je ?',
    answer: 'CHOCOLAT CHAUD',
    hint: 'Boisson préférée des goûters d’hiver.',
  },
];

export function getRandomElement<T>(array: T[], seedOffset = 0): T {
  const idx = Math.floor(Math.random() * array.length);
  return array[(idx + seedOffset) % array.length];
}

/**
 * Génère automatiquement une configuration complète pour un type de mini-jeu donné.
 */
export function generateAutoMiniGame(
  type: MiniGameType,
  day: number,
  profileName?: string,
  variantIndex = 0
): DayMiniGame {
  const pName = profileName ? ` pour ${profileName}` : '';

  switch (type) {
    case 'sudoku': {
      const diffs: SudokuDifficulty[] = ['facile', 'facile', 'moyen', 'moyen', 'difficile'];
      const difficulty = diffs[day % diffs.length];
      return {
        type: 'sudoku',
        title: `Sudoku de l’Avent${pName}`,
        difficulty,
      };
    }
    case 'crossword': {
      const preset = CROSSWORD_PRESETS[(day + variantIndex) % CROSSWORD_PRESETS.length];
      return {
        type: 'crossword',
        title: `${preset.title}${pName}`,
        theme: preset.theme,
        customEntries: preset.entries,
      };
    }
    case 'quiz': {
      const preset = QUIZ_PRESETS[(day + variantIndex) % QUIZ_PRESETS.length];
      return {
        type: 'quiz',
        title: `${preset.title}${pName}`,
        quizQuestions: preset.questions,
      };
    }
    case 'memory': {
      const preset = MEMORY_PRESETS[(day + variantIndex) % MEMORY_PRESETS.length];
      return {
        type: 'memory',
        title: `${preset.title}${pName}`,
        theme: preset.theme,
        memoryItems: preset.items,
      };
    }
    case 'wordsearch': {
      const preset = WORDSEARCH_PRESETS[(day + variantIndex) % WORDSEARCH_PRESETS.length];
      return {
        type: 'wordsearch',
        title: `${preset.title}${pName}`,
        theme: preset.theme,
        words: preset.words,
      };
    }
    case 'wordle': {
      const preset = WORDLE_PRESETS[(day + variantIndex) % WORDLE_PRESETS.length];
      return {
        type: 'wordle',
        title: `Mot mystère du ${day} décembre`,
        targetWord: preset.word,
        hint: preset.hint,
      };
    }
    case 'sliding': {
      const size: 3 | 4 = day > 18 ? 4 : 3;
      return {
        type: 'sliding',
        title: `Puzzle taquin du ${day} décembre`,
        gridSize: size,
      };
    }
    case 'riddle': {
      const preset = RIDDLE_PRESETS[(day + variantIndex) % RIDDLE_PRESETS.length];
      return {
        type: 'riddle',
        title: `Énigme de Noël du jour ${day}`,
        riddleQuestion: preset.question,
        riddleAnswer: preset.answer,
        hint: preset.hint,
      };
    }
  }
}

/**
 * Cycle recommandé des 8 mini-jeux pour répartir harmonieusement les défis sur 24 jours.
 */
const GAME_CYCLE: MiniGameType[] = [
  'riddle',      // J1: Énigme d'accueil
  'wordsearch',  // J2: Mots mêlés
  'quiz',        // J3: Quiz festif
  'memory',      // J4: Memory
  'sudoku',      // J5: Sudoku
  'crossword',   // J6: Mots fléchés
  'wordle',      // J7: Mot mystère
  'sliding',     // J8: Puzzle
];

/**
 * Génère des mini-jeux variés pour toutes les cases vides d'un calendrier.
 */
export function autoFillCalendarEmptyDays(
  profileName: string,
  existingDays: Record<number, {hasContent: boolean; miniGame?: DayMiniGame}>,
  existingCustomGames: Record<number, DayMiniGame> = {}
): Record<number, DayMiniGame> {
  const result: Record<number, DayMiniGame> = {};

  for (let day = 1; day <= 24; day++) {
    const hasDriveGame = Boolean(existingDays[day]?.miniGame);
    const hasSiteGame = Boolean(existingCustomGames[day]);

    if (!hasDriveGame && !hasSiteGame) {
      const gameType = GAME_CYCLE[(day - 1) % GAME_CYCLE.length];
      result[day] = generateAutoMiniGame(gameType, day, profileName, day);
    }
  }

  return result;
}
