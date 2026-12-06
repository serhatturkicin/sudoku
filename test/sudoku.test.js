import test from "node:test";
import assert from "node:assert/strict";
import { countSolutions, generatePuzzle, LEVELS } from "../app/src/main/assets/sudoku.js";

test("each difficulty generates a puzzle matching its clue target and one solution", () => {
  for (const level of LEVELS) {
    const { puzzle, solution } = generatePuzzle(level);
    assert.equal(puzzle.length, 81);
    assert.equal(solution.length, 81);
    assert.equal(puzzle.filter(Boolean).length, level.clues);
    assert.equal(countSolutions([...puzzle]), 1);
    for (let i = 0; i < puzzle.length; i++) {
      if (puzzle[i]) assert.equal(puzzle[i], solution[i]);
    }
  }
});

test("solution counting distinguishes a solved grid from a conflicting grid", () => {
  const { solution } = generatePuzzle(LEVELS[0]);
  assert.equal(countSolutions([...solution]), 1);

  const conflict = [...solution];
  conflict[0] = conflict[1];
  assert.equal(countSolutions(conflict), 0);
});

test("puzzle generation rejects unsupported levels", () => {
  assert.throws(() => generatePuzzle({ name: "Impossible", clues: 0 }), TypeError);
});
