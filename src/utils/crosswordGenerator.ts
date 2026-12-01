import {CrosswordCustomEntry} from '../types/advent';

export type WordDirection = 'H' | 'V';

export interface PlacedCrosswordWord {
  id: string;
  word: string;
  clue: string;
  shortLabel: string;
  direction: WordDirection;
  row: number; // first letter row in final normalized grid
  col: number; // first letter col in final normalized grid
  clueRow: number; // clue cell row in final normalized grid
  clueCol: number; // clue cell col in final normalized grid
}

export interface CrosswordCell {
  row: number;
  col: number;
  kind: 'empty' | 'clue' | 'letter';
  solutionChar?: string;
  clueWordId?: string;
  clueDirection?: WordDirection;
  clueShortLabel?: string;
  clueFullText?: string;
  wordIds?: string[]; // horizontal/vertical words passing through this letter cell
}

export interface GeneratedCrossword {
  rows: number;
  cols: number;
  themeLabel: string;
  grid: CrosswordCell[][];
  words: PlacedCrosswordWord[];
}

interface WordEntry {
  word: string;
  clue: string;
}

const THEMED_BANKS: Record<string, {label: string; entries: WordEntry[]}> = {
  noel: {
    label: 'Magie de Noël',
    entries: [
      {word: 'SAPIN', clue: 'Arbre décoré de boules et de guirlandes'},
      {word: 'NOEL', clue: 'Fête célébrée le 25 décembre'},
      {word: 'ETOILE', clue: 'Brille tout en haut du sapin'},
      {word: 'LUTIN', clue: 'Petit assistant malicieux du Père Noël'},
      {word: 'RENNE', clue: 'Animal qui tire le traîneau dans le ciel'},
      {word: 'HOTTE', clue: 'Grand sac rempli de cadeaux'},
      {word: 'CADEAU', clue: 'Paquet enrubanné déposé au pied du sapin'},
      {word: 'BOUGIE', clue: 'Éclaire la table d’une douce flamme'},
      {word: 'CLOCHE', clue: 'Tinte joyeusement la nuit du réveillon'},
      {word: 'CHALET', clue: 'Maison chaleureuse en bois à la montagne'},
      {word: 'HOUX', clue: 'Plante piquante aux petites baies rouges'},
      {word: 'NEIGE', clue: 'Tombe en flocons blancs et silencieux'},
      {word: 'BUCHE', clue: 'Gâteau roulé traditionnel du réveillon'},
      {word: 'BOULE', clue: 'Décoration ronde suspendue aux branches'},
      {word: 'GUI', clue: 'Plante sous laquelle on s’embrasse'},
      {word: 'TRAINEAU', clue: 'Véhicule volant du Père Noël'},
      {word: 'CRÈCHE', clue: 'Scène miniature de la Nativité'},
      {word: 'ANGE', clue: 'Messager ailé des contes de Noël'},
    ],
  },
  hiver: {
    label: 'Douceur d’hiver',
    entries: [
      {word: 'FLOCON', clue: 'Cristal de glace tombé du ciel'},
      {word: 'GIVRE', clue: 'Fine couche glacée sur les vitres'},
      {word: 'LUGE', clue: 'Glisse vite sur les pentes enneigées'},
      {word: 'SKI', clue: 'Sport de glisse sur les pistes blanches'},
      {word: 'CHALET', clue: 'Refuge douillet en montagne'},
      {word: 'FEU', clue: 'Crépite chaleureusement dans la cheminée'},
      {word: 'LAINE', clue: 'Matière toute douce des gros pulls'},
      {word: 'BONNET', clue: 'Couvre les oreilles contre le froid'},
      {word: 'GANT', clue: 'Protège les doigts dans la neige'},
      {word: 'ECHARPE', clue: 'S’enroule autour du cou en hiver'},
      {word: 'PLAID', clue: 'Couverture légère pour le canapé'},
      {word: 'GLACE', clue: 'Eau figée sur l’étang gelé'},
      {word: 'VENT', clue: 'Souffle frais des journées d’hiver'},
      {word: 'NUIT', clue: 'Arrive tôt au mois de décembre'},
      {word: 'BOIS', clue: 'Bûches prêtes pour la cheminée'},
      {word: 'THÉ', clue: 'Boisson chaude infusée aux épices'},
    ],
  },
  gourmandise: {
    label: 'Gourmandises de fête',
    entries: [
      {word: 'CACAO', clue: 'Base du bon chocolat chaud fumant'},
      {word: 'SABLE', clue: 'Petit biscuit croquant découpé en étoile'},
      {word: 'MIEL', clue: 'Douceur dorée ajoutée au pain d’épices'},
      {word: 'SUCRE', clue: 'Poudre douce pour les pâtisseries'},
      {word: 'EPICE', clue: 'Parfume les biscuits d’hiver'},
      {word: 'CANNELLE', clue: 'Écorce parfumée star de décembre'},
      {word: 'BRIOCHE', clue: 'Douceur dorée du petit-déjeuner festif'},
      {word: 'TRUFFE', clue: 'Bouchée fondante roulée dans le cacao'},
      {word: 'ORANGE', clue: 'Agrume parfumé souvent piqué de girofle'},
      {word: 'NOIX', clue: 'Fruit à coque croquant de saison'},
      {word: 'BUCHE', clue: 'Dessert incontournable du 24 au soir'},
      {word: 'CREPE', clue: 'Gourmandise dorée servie au goûter'},
      {word: 'TARTE', clue: 'Pâtisserie aux pommes caramélisées'},
      {word: 'LAIT', clue: 'Verre posé le soir pour le Père Noël'},
      {word: 'GALETTE', clue: 'Promet la fève au début de janvier'},
      {word: 'FOUR', clue: 'Cuit les sablés jusqu’à ce qu’ils dorent'},
    ],
  },
  famille: {
    label: 'En famille',
    entries: [
      {word: 'RIRES', clue: 'Éclatent autour des jeux de société'},
      {word: 'CONTE', clue: 'Belle histoire lue sous le plaid'},
      {word: 'VOEU', clue: 'Souhait écrit sur une jolie carte'},
      {word: 'JOIE', clue: 'Bonheur partagé au matin du 25'},
      {word: 'REPAS', clue: 'Grand moment de fête autour de la table'},
      {word: 'SOIR', clue: 'Moment magique où les lumières s’allument'},
      {word: 'AMOUR', clue: 'Le plus beau des cadeaux à partager'},
      {word: 'MUSIQUE', clue: 'Chansons douces en fond dans le salon'},
      {word: 'CARTE', clue: 'Petit mot envoyé à ceux qu’on aime'},
      {word: 'JEU', clue: 'Partie disputée ensemble après le dîner'},
      {word: 'PHOTO', clue: 'Garde un précieux souvenir de la soirée'},
      {word: 'FOYER', clue: 'Chaleur de la maison réunie'},
      {word: 'MAISON', clue: 'Lieu décoré pour accueillir tout le monde'},
      {word: 'CHANT', clue: 'Mélodie fredonnée près du sapin'},
      {word: 'DOUX', clue: 'Comme un pull moelleux ou un câlin'},
      {word: 'MATIN', clue: 'Moment où l’on ouvre la case du jour'},
    ],
  },
};

export function normalizeFrenchWord(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase();
}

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

function buildShortClueLabel(clue: string): string {
  const clean = clue.trim().replace(/[«»"']/g, '');
  if (clean.length <= 16) return clean;
  const words = clean.split(/\s+/);
  let acc = '';
  for (const w of words) {
    const next = acc ? `${acc} ${w}` : w;
    if (next.length > 16) break;
    acc = next;
  }
  return acc ? `${acc}…` : `${clean.slice(0, 14)}…`;
}

interface InternalPlacement {
  word: string;
  clue: string;
  direction: WordDirection;
  row: number;
  col: number;
  clueRow: number;
  clueCol: number;
}

function keyOf(r: number, c: number): string {
  return `${r},${c}`;
}

function tryBuildLayout(
  candidates: WordEntry[],
  rng: () => number,
  maxSpan: number
): {placements: InternalPlacement[]; intersections: number; area: number} {
  const letterGrid = new Map<string, string>();
  const clueCells = new Set<string>();
  const placements: InternalPlacement[] = [];
  const usedWords = new Set<string>();
  let totalIntersections = 0;

  const updateBoundsWith = (
    p: InternalPlacement
  ): {minR: number; maxR: number; minC: number; maxC: number} => {
    let minR = Math.min(p.row, p.clueRow);
    let maxR = p.direction === 'V' ? p.row + p.word.length - 1 : p.row;
    let minC = Math.min(p.col, p.clueCol);
    let maxC = p.direction === 'H' ? p.col + p.word.length - 1 : p.col;
    for (const existing of placements) {
      minR = Math.min(minR, existing.row, existing.clueRow);
      maxR = Math.max(
        maxR,
        existing.direction === 'V'
          ? existing.row + existing.word.length - 1
          : existing.row
      );
      minC = Math.min(minC, existing.col, existing.clueCol);
      maxC = Math.max(
        maxC,
        existing.direction === 'H'
          ? existing.col + existing.word.length - 1
          : existing.col
      );
    }
    return {minR, maxR, minC, maxC};
  };

  const canPlace = (
    word: string,
    direction: WordDirection,
    row: number,
    col: number
  ): {ok: boolean; intersections: number; clueRow: number; clueCol: number} => {
    const dr = direction === 'V' ? 1 : 0;
    const dc = direction === 'H' ? 1 : 0;
    const clueRow = row - dr;
    const clueCol = col - dc;
    const clueKey = keyOf(clueRow, clueCol);

    // La case indice ne doit contenir ni lettre ni autre indice
    if (letterGrid.has(clueKey) || clueCells.has(clueKey)) {
      return {ok: false, intersections: 0, clueRow, clueCol};
    }

    // La case après la fin du mot ne doit pas contenir de lettre
    const afterKey = keyOf(row + dr * word.length, col + dc * word.length);
    if (letterGrid.has(afterKey)) {
      return {ok: false, intersections: 0, clueRow, clueCol};
    }

    let intersections = 0;

    for (let i = 0; i < word.length; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      const k = keyOf(r, c);
      const ch = word[i];

      if (clueCells.has(k)) {
        return {ok: false, intersections: 0, clueRow, clueCol};
      }

      const existingChar = letterGrid.get(k);
      if (existingChar !== undefined) {
        if (existingChar !== ch) {
          return {ok: false, intersections: 0, clueRow, clueCol};
        }
        intersections++;
      } else {
        // Vérifier qu'aucun mot parallèle adjacent ne touche cette nouvelle lettre
        const side1 = keyOf(r + (direction === 'H' ? 1 : 0), c + (direction === 'V' ? 1 : 0));
        const side2 = keyOf(r - (direction === 'H' ? 1 : 0), c - (direction === 'V' ? 1 : 0));
        if (letterGrid.has(side1) || letterGrid.has(side2)) {
          return {ok: false, intersections: 0, clueRow, clueCol};
        }
      }
    }

    // Éviter que deux mots colinéaires ou identiques démarrent exactement pareil
    for (const p of placements) {
      if (p.direction === direction && p.row === row && p.col === col) {
        return {ok: false, intersections: 0, clueRow, clueCol};
      }
    }

    const bounds = updateBoundsWith({
      word,
      clue: '',
      direction,
      row,
      col,
      clueRow,
      clueCol,
    });
    if (bounds.maxR - bounds.minR + 1 > maxSpan || bounds.maxC - bounds.minC + 1 > maxSpan) {
      return {ok: false, intersections: 0, clueRow, clueCol};
    }

    return {ok: true, intersections, clueRow, clueCol};
  };

  const commitPlacement = (p: InternalPlacement, intersections: number) => {
    const dr = p.direction === 'V' ? 1 : 0;
    const dc = p.direction === 'H' ? 1 : 0;
    clueCells.add(keyOf(p.clueRow, p.clueCol));
    for (let i = 0; i < p.word.length; i++) {
      letterGrid.set(keyOf(p.row + dr * i, p.col + dc * i), p.word[i]);
    }
    placements.push(p);
    usedWords.add(p.word);
    totalIntersections += intersections;
  };

  if (candidates.length === 0) {
    return {placements: [], intersections: 0, area: 0};
  }

  // Premier mot placé horizontalement au centre
  const starter = candidates[0];
  commitPlacement(
    {
      word: starter.word,
      clue: starter.clue,
      direction: 'H',
      row: 0,
      col: 0,
      clueRow: 0,
      clueCol: -1,
    },
    0
  );

  // Plusieurs passes pour maximiser les croisements
  for (let pass = 0; pass < 3; pass++) {
    for (const candidate of candidates) {
      if (usedWords.has(candidate.word)) continue;
      if (placements.length >= 9) break;

      const possibleSpots: Array<{
        p: InternalPlacement;
        intersections: number;
        score: number;
      }> = [];

      for (const [cellKey, gridChar] of letterGrid.entries()) {
        const [rStr, cStr] = cellKey.split(',');
        const gr = Number(rStr);
        const gc = Number(cStr);

        for (let i = 0; i < candidate.word.length; i++) {
          if (candidate.word[i] !== gridChar) continue;

          for (const dir of ['V', 'H'] as const) {
            const startR = dir === 'V' ? gr - i : gr;
            const startC = dir === 'H' ? gc - i : gc;
            const check = canPlace(candidate.word, dir, startR, startC);
            if (check.ok && check.intersections > 0) {
              const p: InternalPlacement = {
                word: candidate.word,
                clue: candidate.clue,
                direction: dir,
                row: startR,
                col: startC,
                clueRow: check.clueRow,
                clueCol: check.clueCol,
              };
              const b = updateBoundsWith(p);
              const area = (b.maxR - b.minR + 1) * (b.maxC - b.minC + 1);
              const score = check.intersections * 50 - area + rng() * 4;
              possibleSpots.push({p, intersections: check.intersections, score});
            }
          }
        }
      }

      if (possibleSpots.length > 0) {
        possibleSpots.sort((a, b) => b.score - a.score);
        commitPlacement(possibleSpots[0].p, possibleSpots[0].intersections);
      }
    }
  }

  let minR = 0;
  let maxR = 0;
  let minC = 0;
  let maxC = 0;
  for (const p of placements) {
    minR = Math.min(minR, p.row, p.clueRow);
    maxR = Math.max(maxR, p.direction === 'V' ? p.row + p.word.length - 1 : p.row);
    minC = Math.min(minC, p.col, p.clueCol);
    maxC = Math.max(maxC, p.direction === 'H' ? p.col + p.word.length - 1 : p.col);
  }

  return {
    placements,
    intersections: totalIntersections,
    area: (maxR - minR + 1) * (maxC - minC + 1),
  };
}

function resolveThemeKey(rawTheme?: string): string {
  if (!rawTheme) return 'noel';
  const norm = normalizeFrenchWord(rawTheme).toLowerCase();
  if (norm.includes('hiver') || norm.includes('neige') || norm.includes('montagne')) {
    return 'hiver';
  }
  if (norm.includes('gourmand') || norm.includes('cuisine') || norm.includes('gateau')) {
    return 'gourmandise';
  }
  if (norm.includes('famille') || norm.includes('maison') || norm.includes('amour')) {
    return 'famille';
  }
  return 'noel';
}

export function generateCrossword(
  seedKey: string,
  theme?: string,
  customEntries?: CrosswordCustomEntry[]
): GeneratedCrossword {
  const themeKey = resolveThemeKey(theme);
  const bank = THEMED_BANKS[themeKey] ?? THEMED_BANKS.noel;

  const normalizedCustom: WordEntry[] = (customEntries ?? [])
    .map((entry) => ({
      word: normalizeFrenchWord(entry.word),
      clue: entry.clue.trim(),
    }))
    .filter((e) => e.word.length >= 2 && e.word.length <= 8 && e.clue.length > 0);

  const customWordSet = new Set(normalizedCustom.map((e) => e.word));
  const fallbackPool = bank.entries
    .map((e) => ({
      word: normalizeFrenchWord(e.word),
      clue: e.clue,
    }))
    .filter((e) => !customWordSet.has(e.word) && e.word.length >= 2 && e.word.length <= 8);

  const baseRng = createRng(hashSeed(`${seedKey}:${themeKey}`));
  let best: {placements: InternalPlacement[]; intersections: number; area: number} | null =
    null;
  let bestScore = -Infinity;

  for (let attempt = 0; attempt < 28; attempt++) {
    const attemptRng = createRng(hashSeed(`${seedKey}:${themeKey}:try${attempt}`));
    const shuffledCustom = shuffleWithRng(normalizedCustom, attemptRng);
    const shuffledFallback = shuffleWithRng(fallbackPool, attemptRng);
    const combined =
      shuffledCustom.length >= 5
        ? [...shuffledCustom, ...shuffledFallback.slice(0, 4)]
        : [...shuffledCustom, ...shuffledFallback];

    // Favoriser des mots de longueur moyenne (4..7) en tête sur certains essais
    if (attempt % 2 === 0 && normalizedCustom.length === 0) {
      combined.sort((a, b) => b.word.length - a.word.length + (attemptRng() - 0.5) * 3);
    }

    const result = tryBuildLayout(combined, attemptRng, 9);
    const customPlacedCount = result.placements.filter((p) =>
      customWordSet.has(p.word)
    ).length;

    const score =
      customPlacedCount * 240 +
      result.placements.length * 100 +
      result.intersections * 30 -
      result.area * 1.5;

    if (score > bestScore) {
      bestScore = score;
      best = result;
    }
  }

  // Fallback garanti au cas où aucun croisement n'aurait dépassé 1 mot
  if (!best || best.placements.length === 0) {
    const fallbackEntries = shuffleWithRng(fallbackPool, baseRng);
    best = tryBuildLayout(fallbackEntries, baseRng, 9);
  }

  const placements = best.placements;
  let minR = Infinity;
  let maxR = -Infinity;
  let minC = Infinity;
  let maxC = -Infinity;

  for (const p of placements) {
    minR = Math.min(minR, p.row, p.clueRow);
    maxR = Math.max(maxR, p.direction === 'V' ? p.row + p.word.length - 1 : p.row);
    minC = Math.min(minC, p.col, p.clueCol);
    maxC = Math.max(maxC, p.direction === 'H' ? p.col + p.word.length - 1 : p.col);
  }

  const rows = Math.max(1, maxR - minR + 1);
  const cols = Math.max(1, maxC - minC + 1);

  const grid: CrosswordCell[][] = Array.from({length: rows}, (_, r) =>
    Array.from({length: cols}, (_, c) => ({
      row: r,
      col: c,
      kind: 'empty' as const,
    }))
  );

  const words: PlacedCrosswordWord[] = placements.map((p, index) => {
    const id = `w-${index + 1}`;
    const normRow = p.row - minR;
    const normCol = p.col - minC;
    const normClueRow = p.clueRow - minR;
    const normClueCol = p.clueCol - minC;
    const shortLabel = buildShortClueLabel(p.clue);

    grid[normClueRow][normClueCol] = {
      row: normClueRow,
      col: normClueCol,
      kind: 'clue',
      clueWordId: id,
      clueDirection: p.direction,
      clueShortLabel: shortLabel,
      clueFullText: p.clue,
    };

    const dr = p.direction === 'V' ? 1 : 0;
    const dc = p.direction === 'H' ? 1 : 0;
    for (let i = 0; i < p.word.length; i++) {
      const r = normRow + dr * i;
      const c = normCol + dc * i;
      const existing = grid[r][c];
      grid[r][c] = {
        row: r,
        col: c,
        kind: 'letter',
        solutionChar: p.word[i],
        wordIds: [...(existing.wordIds ?? []), id],
      };
    }

    return {
      id,
      word: p.word,
      clue: p.clue,
      shortLabel,
      direction: p.direction,
      row: normRow,
      col: normCol,
      clueRow: normClueRow,
      clueCol: normClueCol,
    };
  });

  return {
    rows,
    cols,
    themeLabel:
      normalizedCustom.length > 0 ? 'Mots fléchés personnalisés' : bank.label,
    grid,
    words,
  };
}
