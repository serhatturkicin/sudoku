import { LEVELS, generatePuzzle } from "./sudoku.js";

const MAX_LIVES = 3;
const MAX_HINTS = 3;
const SCORE_STORAGE_KEY = "sudoku_total_score";

const DIFFICULTY_SCORING = {
  Easy: { base: 1000, parSeconds: 300 },
  Medium: { base: 1500, parSeconds: 450 },
  Hard: { base: 2200, parSeconds: 600 },
  Expert: { base: 3000, parSeconds: 750 },
  Master: { base: 4000, parSeconds: 900 },
  "Grand Master": { base: 5500, parSeconds: 1200 }
};

const homeScreen = document.querySelector("#home-screen");
const gameScreen = document.querySelector("#game-screen");
const levelsElement = document.querySelector("#levels");
const boardElement = document.querySelector("#board");
const confettiLayer = document.querySelector("#confetti");
const numberPad = document.querySelector("#number-pad");
const levelTitle = document.querySelector("#game-level");
const livesElement = document.querySelector("#lives");
const timerElement = document.querySelector("#timer");
const totalScoreElement = document.querySelector("#total-score");
const messageElement = document.querySelector("#message");
const gameOverOverlay = document.querySelector("#game-over-overlay");
const winOverlay = document.querySelector("#win-overlay");
const earnedScoreElement = document.querySelector("#earned-score");
const winDifficultyElement = document.querySelector("#win-difficulty");
const winTimeElement = document.querySelector("#win-time");
const winBaseElement = document.querySelector("#win-base");
const winBonusElement = document.querySelector("#win-bonus");
const retryButton = document.querySelector("#retry-button");
const overlayLevelsButton = document.querySelector("#overlay-levels-button");
const winNextButton = document.querySelector("#win-next-button");
const winLevelsButton = document.querySelector("#win-levels-button");
const backButton = document.querySelector("#back-button");
const newGameButton = document.querySelector("#new-game");
const notesButton = document.querySelector("#notes");
const eraseButton = document.querySelector("#erase");
const hintButton = document.querySelector("#hint");

let game = null;
let cellButtons = [];
let selected = -1;
let notesMode = false;
let startedAt = 0;
let elapsedBeforePause = 0;
let timerHandle = null;
let winOverlayHandle = null;
let totalScore = loadTotalScore();

function loadTotalScore() {
  try {
    const raw = window.localStorage.getItem(SCORE_STORAGE_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

function saveTotalScore(score) {
  totalScore = score;
  totalScoreElement.textContent = totalScore.toLocaleString();
  try {
    window.localStorage.setItem(SCORE_STORAGE_KEY, String(totalScore));
  } catch {
    // Ignore storage errors if WebView storage is restricted
  }
}

function renderLevels() {
  levelsElement.replaceChildren(...LEVELS.map((level) => {
    const button = document.createElement("button");
    button.className = "level-card";
    button.type = "button";
    button.innerHTML = `<span class="level-icon" aria-hidden="true">${level.icon}</span>
      <span><span class="level-name">${level.name}</span><span class="level-clues">${level.clues} starting numbers</span></span>
      <span class="level-arrow" aria-hidden="true">›</span>`;
    button.addEventListener("click", () => startGame(level));
    return button;
  }));
}

function createBoardCells() {
  const fragment = document.createDocumentFragment();
  cellButtons = [];
  for (let i = 0; i < 81; i++) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "cell";
    cell.setAttribute("role", "gridcell");
    cell.addEventListener("click", () => {
      if (!game || game.isOver) return;
      selected = i;
      if (!game.isWon) messageElement.textContent = "";
      renderBoard();
    });
    cellButtons.push(cell);
    fragment.append(cell);
  }
  boardElement.replaceChildren(fragment);
}

function clearCelebration() {
  if (winOverlayHandle !== null) {
    window.clearTimeout(winOverlayHandle);
    winOverlayHandle = null;
  }
  confettiLayer.replaceChildren();
}

function startGame(level) {
  clearCelebration();
  const generated = generatePuzzle(level);
  game = {
    level,
    puzzle: generated.puzzle,
    solution: generated.solution,
    values: [...generated.puzzle],
    notes: Array.from({ length: 81 }, () => new Set()),
    lives: MAX_LIVES,
    hintsLeft: MAX_HINTS,
    isOver: false,
    isWon: false
  };
  selected = -1;
  notesMode = false;
  elapsedBeforePause = 0;
  startedAt = Date.now();
  levelTitle.textContent = level.name;
  messageElement.textContent = "";
  messageElement.className = "message";
  gameOverOverlay.hidden = true;
  winOverlay.hidden = true;
  notesButton.setAttribute("aria-pressed", "false");
  homeScreen.hidden = true;
  gameScreen.hidden = false;
  backButton.hidden = false;
  newGameButton.hidden = false;
  createBoardCells();
  renderBoard();
  renderLives();
  renderTools();
  renderNumberPad();
  stopTimer();
  timerHandle = window.setInterval(updateTimer, 1000);
  updateTimer();
}

function renderBoard() {
  const selectedValue = selected >= 0 ? game.values[selected] : 0;
  for (let i = 0; i < 81; i++) {
    const cell = cellButtons[i];
    const value = game.values[i];
    const row = Math.floor(i / 9);
    const column = i % 9;

    cell.setAttribute("aria-label", `Row ${row + 1}, column ${column + 1}${value ? `, ${value}` : ", empty"}${game.puzzle[i] ? ", given" : ""}`);
    cell.classList.toggle(
      "related",
      selected >= 0 && (selected === i || Math.floor(selected / 9) === row || selected % 9 === column || boxStart(selected) === boxStart(i))
    );
    cell.classList.toggle("same-number", Boolean(selectedValue && value === selectedValue));
    cell.classList.toggle("selected", selected === i);
    cell.classList.toggle("given", Boolean(game.puzzle[i]));
    cell.classList.toggle("error", Boolean(value && value !== game.solution[i]));

    if (value) {
      cell.classList.remove("notes-cell");
      cell.textContent = String(value);
    } else if (game.notes[i].size) {
      cell.classList.add("notes-cell");
      const spans = [];
      for (let digit = 1; digit <= 9; digit++) {
        const note = document.createElement("span");
        note.textContent = game.notes[i].has(digit) ? String(digit) : "\u00a0";
        spans.push(note);
      }
      cell.replaceChildren(...spans);
    } else {
      cell.classList.remove("notes-cell");
      cell.textContent = "";
    }
  }
}

function boxStart(index) {
  return Math.floor(index / 27) * 27 + Math.floor((index % 9) / 3) * 3;
}

function isDigitCompleted(digit) {
  let count = 0;
  for (let i = 0; i < 81; i++) {
    if (game.values[i] === digit && game.values[i] === game.solution[i]) {
      count++;
    }
  }
  return count === 9;
}

function renderNumberPad() {
  const fragment = document.createDocumentFragment();
  const disabled = !game || game.isOver || game.isWon;
  for (let digit = 1; digit <= 9; digit++) {
    if (game && isDigitCompleted(digit)) continue;
    const button = document.createElement("button");
    button.className = "number-button";
    button.type = "button";
    button.textContent = String(digit);
    button.disabled = disabled;
    button.setAttribute("aria-label", `Enter ${digit}`);
    button.addEventListener("click", () => enterDigit(digit));
    fragment.append(button);
  }
  numberPad.replaceChildren(fragment);
}

function renderLives() {
  const hearts = [];
  for (let i = 0; i < MAX_LIVES; i++) {
    const heart = document.createElement("span");
    const alive = i < game.lives;
    heart.className = alive ? "life-heart" : "life-heart lost";
    heart.textContent = alive ? "♥" : "♡";
    heart.setAttribute("aria-hidden", "true");
    hearts.push(heart);
  }
  livesElement.replaceChildren(...hearts);
  livesElement.setAttribute("aria-label", `${game.lives} of ${MAX_LIVES} lives remaining`);
}

function renderTools() {
  const ended = !game || game.isOver || game.isWon;
  eraseButton.disabled = ended;
  notesButton.disabled = ended;
  hintButton.disabled = ended || game.hintsLeft <= 0;
  hintButton.innerHTML = `<span>✦</span>Hint (${game ? game.hintsLeft : MAX_HINTS})`;
  hintButton.setAttribute("aria-label", `Use hint, ${game ? game.hintsLeft : MAX_HINTS} remaining`);
}

function isRowComplete(row) {
  const start = row * 9;
  for (let c = 0; c < 9; c++) {
    const idx = start + c;
    if (game.values[idx] !== game.solution[idx]) return false;
  }
  return true;
}

function isColComplete(col) {
  for (let r = 0; r < 9; r++) {
    const idx = r * 9 + col;
    if (game.values[idx] !== game.solution[idx]) return false;
  }
  return true;
}

function isBoxComplete(boxRow, boxCol) {
  const start = boxRow * 27 + boxCol * 3;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = start + r * 9 + c;
      if (game.values[idx] !== game.solution[idx]) return false;
    }
  }
  return true;
}

function getCompletedUnitsSnapshot() {
  return {
    rows: Array.from({ length: 9 }, (_, r) => isRowComplete(r)),
    cols: Array.from({ length: 9 }, (_, c) => isColComplete(c)),
    boxes: Array.from({ length: 9 }, (_, b) => isBoxComplete(Math.floor(b / 3), b % 3))
  };
}

function triggerUnitCompletionAnimations(before) {
  const after = getCompletedUnitsSnapshot();
  const animatedCells = new Map();

  const markCell = (idx, order) => {
    const existing = animatedCells.get(idx);
    if (existing === undefined || order < existing) {
      animatedCells.set(idx, order);
    }
  };

  for (let r = 0; r < 9; r++) {
    if (!before.rows[r] && after.rows[r]) {
      for (let c = 0; c < 9; c++) markCell(r * 9 + c, c);
    }
  }
  for (let c = 0; c < 9; c++) {
    if (!before.cols[c] && after.cols[c]) {
      for (let r = 0; r < 9; r++) markCell(r * 9 + c, r);
    }
  }
  for (let b = 0; b < 9; b++) {
    if (!before.boxes[b] && after.boxes[b]) {
      const boxRow = Math.floor(b / 3);
      const boxCol = b % 3;
      const start = boxRow * 27 + boxCol * 3;
      let order = 0;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          markCell(start + r * 9 + c, order++);
        }
      }
    }
  }

  for (const [idx, order] of animatedCells) {
    const cell = cellButtons[idx];
    cell.classList.remove("unit-complete");
    void cell.offsetWidth;
    cell.style.animationDelay = `${order * 28}ms`;
    cell.classList.add("unit-complete");
    cell.addEventListener("animationend", () => {
      cell.classList.remove("unit-complete");
      cell.style.animationDelay = "";
    }, { once: true });
  }
}

function triggerMistakeShake(index) {
  const cell = cellButtons[index];
  cell.classList.remove("mistake-shake");
  void cell.offsetWidth;
  cell.classList.add("mistake-shake");
  cell.addEventListener("animationend", () => {
    cell.classList.remove("mistake-shake");
  }, { once: true });
}

function enterDigit(digit) {
  if (!game || game.isOver || game.isWon) return;
  if (selected < 0) {
    showMessage("Select an empty square first.");
    return;
  }
  if (game.puzzle[selected]) {
    showMessage("That number is part of the original puzzle.");
    return;
  }
  if (notesMode) {
    if (game.values[selected] === game.solution[selected]) {
      showMessage("That square is already solved.");
      return;
    }
    if (game.values[selected]) game.values[selected] = 0;
    if (game.notes[selected].has(digit)) game.notes[selected].delete(digit);
    else game.notes[selected].add(digit);
    messageElement.textContent = "";
    renderBoard();
    renderNumberPad();
    return;
  }

  if (game.values[selected] === game.solution[selected]) {
    showMessage("That square is already solved.");
    return;
  }
  if (game.values[selected] === digit) {
    return;
  }

  const beforeUnits = getCompletedUnitsSnapshot();
  game.values[selected] = digit;
  game.notes[selected].clear();

  if (digit !== game.solution[selected]) {
    game.lives = Math.max(0, game.lives - 1);
    renderBoard();
    renderLives();
    triggerMistakeShake(selected);
    if (game.lives === 0) {
      triggerGameOver();
    } else {
      showMessage(`Incorrect number. ${game.lives} ${game.lives === 1 ? "life" : "lives"} left.`);
    }
    return;
  }

  messageElement.textContent = "";
  renderBoard();
  renderNumberPad();
  triggerUnitCompletionAnimations(beforeUnits);

  if (game.values.every((value, i) => value === game.solution[i])) {
    finishGame();
  }
}

function eraseSelected() {
  if (!game || game.isOver || game.isWon || selected < 0 || game.puzzle[selected]) return;
  if (game.values[selected] === game.solution[selected]) {
    showMessage("That square is already solved.");
    return;
  }
  game.values[selected] = 0;
  game.notes[selected].clear();
  messageElement.textContent = "";
  renderBoard();
  renderNumberPad();
}

function giveHint() {
  if (!game || game.isOver || game.isWon) return;
  if (game.hintsLeft <= 0) {
    showMessage("No hints remaining.");
    return;
  }
  if (selected < 0) {
    showMessage("Select an empty square to get a hint.");
    return;
  }
  if (game.puzzle[selected] || game.values[selected] === game.solution[selected]) {
    showMessage("Choose an empty or incorrect square for a hint.");
    return;
  }

  const beforeUnits = getCompletedUnitsSnapshot();
  game.values[selected] = game.solution[selected];
  game.notes[selected].clear();
  game.hintsLeft -= 1;

  renderBoard();
  renderTools();
  renderNumberPad();
  triggerUnitCompletionAnimations(beforeUnits);

  if (game.values.every((value, i) => value === game.solution[i])) {
    finishGame();
  } else {
    messageElement.textContent = `Hint used (${game.hintsLeft} left).`;
    messageElement.className = "message success";
  }
}

function showMessage(text) {
  messageElement.textContent = text;
  messageElement.className = "message";
}

function getElapsedSeconds() {
  return elapsedBeforePause + Math.floor((Date.now() - startedAt) / 1000);
}

function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function calculateScore(level, elapsedSeconds) {
  const config = DIFFICULTY_SCORING[level.name] || { base: 1000, parSeconds: 300 };
  const basePoints = config.base;
  const speedRatio = Math.max(0, (config.parSeconds - elapsedSeconds) / config.parSeconds);
  const speedBonus = Math.round(basePoints * speedRatio);
  return {
    basePoints,
    speedBonus,
    totalEarned: basePoints + speedBonus
  };
}

function launchCelebration() {
  for (let i = 0; i < 81; i++) {
    const cell = cellButtons[i];
    const row = Math.floor(i / 9);
    const col = i % 9;
    cell.classList.remove("unit-complete", "puzzle-won");
    void cell.offsetWidth;
    cell.style.animationDelay = `${(row + col) * 30}ms`;
    cell.classList.add("puzzle-won");
    cell.addEventListener("animationend", () => {
      cell.classList.remove("puzzle-won");
      cell.style.animationDelay = "";
    }, { once: true });
  }

  const colors = ["#2f7554", "#4fa97c", "#e7b94c", "#e46c5c", "#7bc496", "#235d41"];
  const pieces = [];
  for (let i = 0; i < 36; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    piece.style.left = `${4 + (i * 92) / 36}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty("--delay", `${(i % 9) * 55}ms`);
    piece.style.setProperty("--dur", `${1450 + (i % 5) * 220}ms`);
    piece.style.setProperty("--drift", `${((i % 2 === 0 ? 1 : -1) * (18 + (i % 7) * 9))}px`);
    piece.style.setProperty("--rot", `${(i % 2 === 0 ? 1 : -1) * (280 + i * 18)}deg`);
    pieces.push(piece);
  }
  confettiLayer.replaceChildren(...pieces);
}

function animateEarnedScore(target) {
  const start = performance.now();
  const duration = 650;
  function step(now) {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(target * eased);
    earnedScoreElement.textContent = `+${current.toLocaleString()} pts`;
    if (progress < 1) window.requestAnimationFrame(step);
  }
  window.requestAnimationFrame(step);
}

function triggerGameOver() {
  game.isOver = true;
  stopTimer();
  renderTools();
  renderNumberPad();
  showMessage("Game over — 3 wrong choices.");
  gameOverOverlay.hidden = false;
}

function finishGame() {
  game.isWon = true;
  stopTimer();
  renderTools();
  renderNumberPad();

  const elapsedSeconds = getElapsedSeconds();
  const { basePoints, speedBonus, totalEarned } = calculateScore(game.level, elapsedSeconds);
  saveTotalScore(totalScore + totalEarned);

  showMessage(`Puzzle complete — +${totalEarned.toLocaleString()} pts!`);
  messageElement.className = "message success";

  launchCelebration();

  winDifficultyElement.textContent = game.level.name;
  winTimeElement.textContent = formatDuration(elapsedSeconds);
  winBaseElement.textContent = basePoints.toLocaleString();
  winBonusElement.textContent = `+${speedBonus.toLocaleString()}`;
  earnedScoreElement.textContent = "+0 pts";

  winOverlayHandle = window.setTimeout(() => {
    if (!game || !game.isWon) return;
    winOverlay.hidden = false;
    animateEarnedScore(totalEarned);
  }, 550);
}

function updateTimer() {
  timerElement.textContent = formatDuration(getElapsedSeconds());
}

function stopTimer() {
  if (timerHandle !== null) window.clearInterval(timerHandle);
  timerHandle = null;
}

function returnHome() {
  clearCelebration();
  stopTimer();
  game = null;
  gameOverOverlay.hidden = true;
  winOverlay.hidden = true;
  homeScreen.hidden = false;
  gameScreen.hidden = true;
  backButton.hidden = true;
  newGameButton.hidden = true;
}

notesButton.addEventListener("click", () => {
  if (!game || game.isOver || game.isWon) return;
  notesMode = !notesMode;
  notesButton.setAttribute("aria-pressed", String(notesMode));
});
eraseButton.addEventListener("click", eraseSelected);
hintButton.addEventListener("click", giveHint);
backButton.addEventListener("click", returnHome);
newGameButton.addEventListener("click", () => startGame(game.level));
retryButton.addEventListener("click", () => startGame(game.level));
overlayLevelsButton.addEventListener("click", returnHome);
winNextButton.addEventListener("click", () => startGame(game.level));
winLevelsButton.addEventListener("click", returnHome);

window.addEventListener("keydown", (event) => {
  if (!game || game.isOver || game.isWon) return;
  if (/^[1-9]$/.test(event.key)) enterDigit(Number(event.key));
  else if (event.key === "Backspace" || event.key === "Delete") eraseSelected();
  else if (event.key.startsWith("Arrow") && selected >= 0) {
    const offset = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (offset === undefined) return;
    const next = selected + offset;
    if (next >= 0 && next < 81 && !(offset === 1 && selected % 9 === 8) && !(offset === -1 && selected % 9 === 0)) {
      selected = next;
      renderBoard();
    }
  }
});

totalScoreElement.textContent = totalScore.toLocaleString();
renderLevels();
