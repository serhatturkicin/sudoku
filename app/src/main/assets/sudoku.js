export const LEVELS = [
  { name: "Easy", clues: 40, icon: "☀" },
  { name: "Medium", clues: 35, icon: "◈" },
  { name: "Hard", clues: 30, icon: "◆" },
  { name: "Expert", clues: 27, icon: "✦" },
  { name: "Master", clues: 25, icon: "♟" },
  { name: "Grand Master", clues: 24, icon: "♛" }
];

const SIZE = 9;
const FULL = (1 << SIZE) - 1;
const boxStart = (index) => Math.floor(index / 27) * 27 + Math.floor((index % 9) / 3) * 3;

function candidates(grid, index) {
  const row = Math.floor(index / SIZE);
  const column = index % SIZE;
  let used = 0;

  for (let i = 0; i < SIZE; i++) {
    const rowValue = grid[row * SIZE + i];
    const columnValue = grid[i * SIZE + column];
    const boxValue = grid[boxStart(index) + Math.floor(i / 3) * SIZE + i % 3];
    if (rowValue) used |= 1 << (rowValue - 1);
    if (columnValue) used |= 1 << (columnValue - 1);
    if (boxValue) used |= 1 << (boxValue - 1);
  }

  return FULL & ~used;
}

function shuffled(values) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

function fillGrid(grid) {
  let bestIndex = -1;
  let bestMask = 0;
  let bestCount = SIZE + 1;

  for (let i = 0; i < grid.length; i++) {
    if (grid[i]) continue;
    const mask = candidates(grid, i);
    const count = countBits(mask);
    if (!count) return false;
    if (count < bestCount) {
      bestIndex = i;
      bestMask = mask;
      bestCount = count;
      if (count === 1) break;
    }
  }
  if (bestIndex < 0) return true;

  const values = [];
  for (let digit = 1; digit <= SIZE; digit++) {
    if (bestMask & (1 << (digit - 1))) values.push(digit);
  }
  for (const digit of shuffled(values)) {
    grid[bestIndex] = digit;
    if (fillGrid(grid)) return true;
  }
  grid[bestIndex] = 0;
  return false;
}

function countBits(mask) {
  let count = 0;
  while (mask) {
    mask &= mask - 1;
    count++;
  }
  return count;
}

export function countSolutions(grid, limit = 2) {
  if (grid.length !== SIZE * SIZE || !isConsistent(grid)) return 0;

  let bestIndex = -1;
  let bestMask = 0;
  let bestCount = SIZE + 1;

  for (let i = 0; i < grid.length; i++) {
    if (grid[i]) continue;
    const mask = candidates(grid, i);
    const count = countBits(mask);
    if (!count) return 0;
    if (count < bestCount) {
      bestIndex = i;
      bestMask = mask;
      bestCount = count;
      if (count === 1) break;
    }
  }
  if (bestIndex < 0) return 1;

  let solutions = 0;
  for (let digit = 1; digit <= SIZE; digit++) {
    if (!(bestMask & (1 << (digit - 1)))) continue;
    grid[bestIndex] = digit;
    solutions += countSolutions(grid, limit - solutions);
    if (solutions >= limit) break;
  }
  grid[bestIndex] = 0;
  return solutions;
}

function isConsistent(grid) {
  for (let unit = 0; unit < SIZE; unit++) {
    let rowMask = 0;
    let columnMask = 0;
    let boxMask = 0;
    const boxRow = Math.floor(unit / 3) * 3;
    const boxColumn = (unit % 3) * 3;
    for (let offset = 0; offset < SIZE; offset++) {
      const rowValue = grid[unit * SIZE + offset];
      const columnValue = grid[offset * SIZE + unit];
      const boxValue = grid[(boxRow + Math.floor(offset / 3)) * SIZE + boxColumn + offset % 3];
      if (rowValue && (rowMask & (1 << (rowValue - 1)))) return false;
      if (columnValue && (columnMask & (1 << (columnValue - 1)))) return false;
      if (boxValue && (boxMask & (1 << (boxValue - 1)))) return false;
      rowMask |= rowValue ? 1 << (rowValue - 1) : 0;
      columnMask |= columnValue ? 1 << (columnValue - 1) : 0;
      boxMask |= boxValue ? 1 << (boxValue - 1) : 0;
    }
  }
  return true;
}

export function generatePuzzle(level) {
  if (!LEVELS.includes(level)) throw new TypeError("Choose a supported Sudoku level.");

  for (let attempt = 0; attempt < 8; attempt++) {
    const solution = Array(SIZE * SIZE).fill(0);
    if (!fillGrid(solution)) throw new Error("Could not generate a Sudoku solution.");
    const puzzle = [...solution];
    const cells = shuffled(Array.from({ length: puzzle.length }, (_, i) => i));
    let remaining = puzzle.length;

    for (const index of cells) {
      if (remaining <= level.clues) break;
      const saved = puzzle[index];
      puzzle[index] = 0;
      if (countSolutions(puzzle) === 1) remaining--;
      else puzzle[index] = saved;
    }

    if (remaining <= level.clues) return { puzzle, solution };
  }

  throw new Error(`Could not create a unique ${level.name} puzzle. Please try again.`);
}
