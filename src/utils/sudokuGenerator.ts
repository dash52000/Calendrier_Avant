import {SudokuDifficulty} from '../types/advent';

export interface GeneratedSudoku {
  puzzle: number[]; // 81 cells, 0 = empty
  solution: number[]; // 81 cells, 1..9
  difficulty: SudokuDifficulty;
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

function buildSolvedBoard(rng: () => number): number[] {
  const digits = shuffleWithRng([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
  const bandOrder = shuffleWithRng([0, 1, 2], rng);
  const stackOrder = shuffleWithRng([0, 1, 2], rng);

  const rowOrder: number[] = [];
  for (const band of bandOrder) {
    const rowsInBand = shuffleWithRng([0, 1, 2], rng);
    for (const r of rowsInBand) {
      rowOrder.push(band * 3 + r);
    }
  }

  const colOrder: number[] = [];
  for (const stack of stackOrder) {
    const colsInStack = shuffleWithRng([0, 1, 2], rng);
    for (const c of colsInStack) {
      colOrder.push(stack * 3 + c);
    }
  }

  const board = new Array<number>(81).fill(0);
  const transpose = rng() < 0.5;

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const br = rowOrder[r];
      const bc = colOrder[c];
      const patternVal = (br * 3 + Math.floor(br / 3) + bc) % 9;
      const val = digits[patternVal];
      const idx = transpose ? c * 9 + r : r * 9 + c;
      board[idx] = val;
    }
  }

  return board;
}

function getCandidates(board: number[], idx: number): number[] {
  const row = Math.floor(idx / 9);
  const col = idx % 9;
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  const used = new Array<boolean>(10).fill(false);

  for (let i = 0; i < 9; i++) {
    used[board[row * 9 + i]] = true;
    used[board[i * 9 + col]] = true;
    const br = boxRow + Math.floor(i / 3);
    const bc = boxCol + (i % 3);
    used[board[br * 9 + bc]] = true;
  }

  const candidates: number[] = [];
  for (let n = 1; n <= 9; n++) {
    if (!used[n]) candidates.push(n);
  }
  return candidates;
}

function countSolutions(board: number[], limit: number): number {
  let bestIdx = -1;
  let bestCandidates: number[] | null = null;

  for (let i = 0; i < 81; i++) {
    if (board[i] === 0) {
      const candidates = getCandidates(board, i);
      if (candidates.length === 0) return 0;
      if (!bestCandidates || candidates.length < bestCandidates.length) {
        bestIdx = i;
        bestCandidates = candidates;
        if (candidates.length === 1) break;
      }
    }
  }

  if (bestIdx === -1 || !bestCandidates) {
    return 1;
  }

  let total = 0;
  for (const num of bestCandidates) {
    board[bestIdx] = num;
    total += countSolutions(board, limit - total);
    board[bestIdx] = 0;
    if (total >= limit) return total;
  }
  return total;
}

function solveBoard(board: number[]): number[] | null {
  const copy = [...board];

  function backtrack(): boolean {
    let bestIdx = -1;
    let bestCandidates: number[] | null = null;

    for (let i = 0; i < 81; i++) {
      if (copy[i] === 0) {
        const candidates = getCandidates(copy, i);
        if (candidates.length === 0) return false;
        if (!bestCandidates || candidates.length < bestCandidates.length) {
          bestIdx = i;
          bestCandidates = candidates;
          if (candidates.length === 1) break;
        }
      }
    }

    if (bestIdx === -1 || !bestCandidates) return true;

    for (const num of bestCandidates) {
      copy[bestIdx] = num;
      if (backtrack()) return true;
      copy[bestIdx] = 0;
    }
    return false;
  }

  return backtrack() ? copy : null;
}

function isConsistentInitialGrid(board: number[]): boolean {
  for (let r = 0; r < 9; r++) {
    const seen = new Set<number>();
    for (let c = 0; c < 9; c++) {
      const val = board[r * 9 + c];
      if (val !== 0) {
        if (seen.has(val)) return false;
        seen.add(val);
      }
    }
  }
  for (let c = 0; c < 9; c++) {
    const seen = new Set<number>();
    for (let r = 0; r < 9; r++) {
      const val = board[r * 9 + c];
      if (val !== 0) {
        if (seen.has(val)) return false;
        seen.add(val);
      }
    }
  }
  for (let box = 0; box < 9; box++) {
    const br = Math.floor(box / 3) * 3;
    const bc = (box % 3) * 3;
    const seen = new Set<number>();
    for (let i = 0; i < 9; i++) {
      const val = board[(br + Math.floor(i / 3)) * 9 + (bc + (i % 3))];
      if (val !== 0) {
        if (seen.has(val)) return false;
        seen.add(val);
      }
    }
  }
  return true;
}

export function isCompleteValidSudoku(board: number[], givens: number[]): boolean {
  if (board.length !== 81) return false;
  for (let i = 0; i < 81; i++) {
    if (board[i] < 1 || board[i] > 9) return false;
    if (givens[i] !== 0 && board[i] !== givens[i]) return false;
  }
  return isConsistentInitialGrid(board);
}

export function generateSudoku(
  seedKey: string,
  difficulty: SudokuDifficulty = 'facile',
  customSudokuString?: string
): GeneratedSudoku {
  if (customSudokuString) {
    const cleaned = customSudokuString.replace(/[^0-9.]/g, '');
    if (cleaned.length === 81) {
      const parsed = cleaned.split('').map((ch) => (ch === '.' ? 0 : Number(ch)));
      if (isConsistentInitialGrid(parsed)) {
        const solved = solveBoard(parsed);
        if (solved) {
          return {
            puzzle: parsed,
            solution: solved,
            difficulty,
          };
        }
      }
    }
  }

  const rng = createRng(hashSeed(`${seedKey}:${difficulty}`));
  const solution = buildSolvedBoard(rng);
  const puzzle = [...solution];

  const targetRemovals =
    difficulty === 'facile' ? 35 : difficulty === 'moyen' ? 44 : 51;

  const positions = shuffleWithRng(
    Array.from({length: 81}, (_, i) => i),
    rng
  );

  let removed = 0;
  for (const idx of positions) {
    if (removed >= targetRemovals) break;
    const backup = puzzle[idx];
    puzzle[idx] = 0;

    if (countSolutions([...puzzle], 2) === 1) {
      removed++;
    } else {
      puzzle[idx] = backup;
    }
  }

  return {
    puzzle,
    solution,
    difficulty,
  };
}
