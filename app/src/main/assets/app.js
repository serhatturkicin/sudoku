import { LEVELS, countSolutions, generatePuzzle } from "./sudoku.js";

const homeScreen = document.querySelector("#home-screen");
const gameScreen = document.querySelector("#game-screen");
const levelsElement = document.querySelector("#levels");
const boardElement = document.querySelector("#board");
const numberPad = document.querySelector("#number-pad");
const levelTitle = document.querySelector("#game-level");
const timerElement = document.querySelector("#timer");
const messageElement = document.querySelector("#message");
const backButton = document.querySelector("#back-button");
const newGameButton = document.querySelector("#new-game");
const notesButton = document.querySelector("#notes");
const eraseButton = document.querySelector("#erase");
const hintButton = document.querySelector("#hint");

let game = null;
let selected = -1;
let notesMode = false;
let startedAt = 0;
let elapsedBeforePause = 0;
let timerHandle = null;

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

function startGame(level) {
  const generated = generatePuzzle(level);
  game = {
    level,
    puzzle: generated.puzzle,
    solution: generated.solution,
    values: [...generated.puzzle],
    notes: Array.from({ length: 81 }, () => new Set())
  };
  selected = -1;
  notesMode = false;
  elapsedBeforePause = 0;
  startedAt = Date.now();
  levelTitle.textContent = level.name;
  messageElement.textContent = "";
  messageElement.className = "message";
  notesButton.setAttribute("aria-pressed", "false");
  homeScreen.hidden = true;
  gameScreen.hidden = false;
  backButton.hidden = false;
  newGameButton.hidden = false;
  renderBoard();
  renderNumberPad();
  stopTimer();
  timerHandle = window.setInterval(updateTimer, 1000);
  updateTimer();
}

function renderBoard() {
  const fragment = document.createDocumentFragment();
  for (let i = 0; i < 81; i++) {
    const value = game.values[i];
    const cell = document.createElement("button");
    const row = Math.floor(i / 9);
    const column = i % 9;
    const selectedValue = selected >= 0 ? game.values[selected] : 0;
    cell.type = "button";
    cell.className = "cell";
    cell.setAttribute("role", "gridcell");
    cell.setAttribute("aria-label", `Row ${row + 1}, column ${column + 1}${value ? `, ${value}` : ", empty"}${game.puzzle[i] ? ", given" : ""}`);
    if (selected >= 0 && (selected === i || Math.floor(selected / 9) === row || selected % 9 === column || boxStart(selected) === boxStart(i))) {
      cell.classList.add("related");
    }
    if (selectedValue && value === selectedValue) cell.classList.add("same-number");
    if (selected === i) cell.classList.add("selected");
    if (game.puzzle[i]) cell.classList.add("given");
    if (value && value !== game.solution[i]) cell.classList.add("error");

    if (value) {
      cell.textContent = String(value);
    } else if (game.notes[i].size) {
      cell.classList.add("notes-cell");
      for (let digit = 1; digit <= 9; digit++) {
        const note = document.createElement("span");
        note.textContent = game.notes[i].has(digit) ? String(digit) : "\u00a0";
        cell.append(note);
      }
    }
    cell.addEventListener("click", () => {
      selected = i;
      messageElement.textContent = "";
      renderBoard();
    });
    fragment.append(cell);
  }
  boardElement.replaceChildren(fragment);
}

function boxStart(index) {
  return Math.floor(index / 27) * 27 + Math.floor((index % 9) / 3) * 3;
}

function renderNumberPad() {
  const fragment = document.createDocumentFragment();
  for (let digit = 1; digit <= 9; digit++) {
    const button = document.createElement("button");
    button.className = "number-button";
    button.type = "button";
    button.textContent = String(digit);
    button.setAttribute("aria-label", `Enter ${digit}`);
    button.addEventListener("click", () => enterDigit(digit));
    fragment.append(button);
  }
  numberPad.replaceChildren(fragment);
}

function enterDigit(digit) {
  if (!game || selected < 0) {
    showMessage("Select an empty square first.");
    return;
  }
  if (game.puzzle[selected]) {
    showMessage("That number is part of the original puzzle.");
    return;
  }
  if (notesMode) {
    if (game.values[selected]) game.values[selected] = 0;
    if (game.notes[selected].has(digit)) game.notes[selected].delete(digit);
    else game.notes[selected].add(digit);
  } else {
    game.values[selected] = digit;
    game.notes[selected].clear();
  }
  messageElement.textContent = "";
  renderBoard();
  if (!notesMode && game.values.every((value, i) => value === game.solution[i])) {
    finishGame();
  }
}

function eraseSelected() {
  if (selected < 0 || game.puzzle[selected]) return;
  game.values[selected] = 0;
  game.notes[selected].clear();
  messageElement.textContent = "";
  renderBoard();
}

function giveHint() {
  if (selected < 0) {
    showMessage("Select an empty square to get a hint.");
    return;
  }
  if (game.puzzle[selected]) {
    showMessage("Choose an empty square for a hint.");
    return;
  }
  game.values[selected] = game.solution[selected];
  game.notes[selected].clear();
  renderBoard();
  messageElement.textContent = "A little nudge in the right direction.";
  messageElement.className = "message success";
  if (game.values.every((value, i) => value === game.solution[i])) finishGame();
}

function showMessage(text) {
  messageElement.textContent = text;
  messageElement.className = "message";
}

function finishGame() {
  stopTimer();
  showMessage(`Puzzle complete — beautifully done!`);
  messageElement.className = "message success";
}

function updateTimer() {
  const totalSeconds = elapsedBeforePause + Math.floor((Date.now() - startedAt) / 1000);
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  timerElement.textContent = `${minutes}:${seconds}`;
}

function stopTimer() {
  if (timerHandle !== null) window.clearInterval(timerHandle);
  timerHandle = null;
}

function returnHome() {
  stopTimer();
  game = null;
  homeScreen.hidden = false;
  gameScreen.hidden = true;
  backButton.hidden = true;
  newGameButton.hidden = true;
}

notesButton.addEventListener("click", () => {
  notesMode = !notesMode;
  notesButton.setAttribute("aria-pressed", String(notesMode));
});
eraseButton.addEventListener("click", eraseSelected);
hintButton.addEventListener("click", giveHint);
backButton.addEventListener("click", returnHome);
newGameButton.addEventListener("click", () => startGame(game.level));

window.addEventListener("keydown", (event) => {
  if (!game) return;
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

renderLevels();
