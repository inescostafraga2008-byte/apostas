"use strict";
const drawSecretNumber = () => Math.floor(Math.random() * 10) + 1;

const STARTING_CREDITS = 100;
const WIN_POINTS = 100;
const HINT_DISCOUNT = 0.10;
const NOTE_VALUES = [20, 50, 100];

const form = document.querySelector("#gameForm");
const nameInput = document.querySelector("#playerName");
const guessInput = document.querySelector("#guess");
const betInput = document.querySelector("#betAmount");
const hintsInput = document.querySelector("#useHints");
const guessButton = document.querySelector("#guessButton");
const balanceOutput = document.querySelector("#balance");
const scoreOutput = document.querySelector("#score");
const attemptsOutput = document.querySelector("#attempts");
const bestScoreOutput = document.querySelector("#bestScore");
const message = document.querySelector("#message");
const hintMessage = document.querySelector("#hintMessage");
const walletMessage = document.querySelector("#walletMessage");
const historyBody = document.querySelector("#historyBody");
const historyCount = document.querySelector("#historyCount");
const cheque = document.querySelector("#cheque");
const winnerName = document.querySelector("#winnerName");
const finalBalance = document.querySelector("#finalBalance");
const finalAttempts = document.querySelector("#finalAttempts");
const finalScore = document.querySelector("#finalScore");
const newGameButton = document.querySelector("#newGameButton");
const resetRecordButton = document.querySelector("#resetRecordButton");

let secretNumber = drawSecretNumber();
let balance = STARTING_CREDITS;
let attempts = 0;
let score = 0;
let finished = false;
let history = [];

function getBestScore() {
  try {
    const value = Number(localStorage.getItem("numeroSecretoBest") || 0);
    return Number.isFinite(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}

function updateDisplay() {
  balanceOutput.textContent = String(balance);
  scoreOutput.textContent = String(score);
  attemptsOutput.textContent = String(attempts);
  bestScoreOutput.textContent = String(getBestScore());
  historyCount.textContent = `${history.length} ${history.length === 1 ? "registo" : "registos"}`;
}

function setMessage(text, state = "") {
  message.textContent = text;
  document.body.classList.remove("wrong", "correct");
  if (state) document.body.classList.add(state);
}

function validateInputs() {
  const playerName = nameInput.value.trim();
  const rawGuess = guessInput.value.trim();
  const rawBet = betInput.value.trim();

  if (!playerName) {
    setMessage("Validação: introduz o nome do jogador.");
    nameInput.focus();
    return null;
  }
  if (rawGuess === "") {
    setMessage("Validação: introduz um número de 1 a 10.");
    guessInput.focus();
    return null;
  }

  const guess = Number(rawGuess);
  if (!Number.isInteger(guess) || guess < 1 || guess > 10) {
    setMessage("Validação: o número tem de ser um inteiro entre 1 e 10.");
    guessInput.focus();
    return null;
  }

  if (rawBet === "") {
    setMessage("Validação: introduz o valor da aposta.");
    betInput.focus();
    return null;
  }

  const bet = Number(rawBet);
  if (!Number.isInteger(bet) || bet <= 0) {
    setMessage("Validação: a aposta tem de ser um número inteiro positivo.");
    betInput.focus();
    return null;
  }
  if (balance <= 0) {
    setMessage("Não tens créditos disponíveis. Carrega créditos antes de apostar.");
    return null;
  }
  if (bet > balance) {
    setMessage(`A aposta (${bet}) não pode ser superior ao saldo (${balance}).`);
    betInput.focus();
    return null;
  }

  return { playerName, guess, bet };
}

function renderHistory() {
  historyBody.replaceChildren();

  if (history.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.className = "empty";
    cell.textContent = "As tuas apostas vão aparecer aqui.";
    row.appendChild(cell);
    historyBody.appendChild(row);
    return;
  }

  history.forEach((entry) => {
    const row = document.createElement("tr");
    [entry.number, entry.guess, entry.bet, entry.result, entry.balance].forEach((value, index) => {
      const cell = document.createElement("td");
      cell.textContent = String(value);
      if (index === 3) cell.className = entry.correct ? "good" : "bad";
      row.appendChild(cell);
    });
    historyBody.appendChild(row);
  });
}

function showHint(guess) {
  if (!hintsInput.checked) {
    hintMessage.textContent = "Modo sem pistas: tenta descobrir por ti.";
  } else if (guess < secretNumber) {
    hintMessage.textContent = "Pista: o número secreto é MAIOR do que a tua tentativa.";
  } else if (guess > secretNumber) {
    hintMessage.textContent = "Pista: o número secreto é MENOR do que a tua tentativa.";
  } else {
    hintMessage.textContent = "Encontraste o número secreto!";
  }
}

function addHistory(guess, bet, correct, delta) {
  history.push({
    number: attempts,
    guess,
    bet,
    result: correct ? `Acertou (+${delta})` : `Falhou (-${bet})`,
    balance,
    correct
  });
  renderHistory();
}

function finishGame(playerName) {
  finished = true;
  nameInput.disabled = true;
  guessInput.disabled = true;
  betInput.disabled = true;
  hintsInput.disabled = true;
  guessButton.disabled = true;

  winnerName.textContent = playerName;
  finalBalance.textContent = String(balance);
  finalAttempts.textContent = String(attempts);
  finalScore.textContent = String(score);
  cheque.classList.remove("hidden");

  try {
    if (score > getBestScore()) localStorage.setItem("numeroSecretoBest", String(score));
  } catch {
    // O jogo continua funcional se o navegador não permitir armazenamento local.
  }
  updateDisplay();
  document.body.classList.remove("wrong");
  document.body.classList.add("correct");
  setMessage("Fim de jogo! Acertaste no número secreto.", "correct");
}

function handleGuess(event) {
  event.preventDefault();
  if (finished) return;

  const data = validateInputs();
  if (!data) return;

  const { playerName, guess, bet } = data;
  attempts += 1;

  if (guess === secretNumber) {
    // O ganho corresponde à aposta; com pistas aplica-se um desconto de 10%.
    const gain = hintsInput.checked ? Math.round(bet * (1 - HINT_DISCOUNT) * 100) / 100 : bet;
    balance = Math.round((balance + gain) * 100) / 100;
    score += Math.round(gain);
    addHistory(guess, bet, true, gain);
    showHint(guess);
    updateDisplay();
    finishGame(playerName);
  } else {
    balance -= bet;
    score = Math.max(0, score);
    addHistory(guess, bet, false, 0);
    showHint(guess);
    updateDisplay();
    setMessage(`Falhaste! Foram descontados ${bet} créditos.`, "wrong");

    if (balance <= 0) {
      guessButton.disabled = true;
      setMessage("Ficaste sem créditos. Carrega uma nota para continuar ou inicia uma nova partida.", "wrong");
    } else {
      guessInput.select();
    }
  }
}

function recharge(amount) {
  if (!NOTE_VALUES.includes(amount)) return;
  balance += amount;
  updateDisplay();
  walletMessage.textContent = `Carregaste ${amount} créditos. Saldo atual: ${balance}.`;
  if (!finished && balance > 0) guessButton.disabled = false;
}

function startNewGame() {
  secretNumber = drawSecretNumber();
  attempts = 0;
  score = 0;
  finished = false;
  history = [];

  form.reset();
  nameInput.disabled = false;
  guessInput.disabled = false;
  betInput.disabled = false;
  hintsInput.disabled = false;
  guessButton.disabled = false;
  cheque.classList.add("hidden");
  hintMessage.textContent = "";
  walletMessage.textContent = "O saldo de créditos mantém-se entre partidas.";
  setMessage("Partida nova! Introduz os teus dados e tenta adivinhar.");
  renderHistory();
  updateDisplay();
  guessInput.focus();
}

document.querySelectorAll(".note-button").forEach((button) => {
  button.addEventListener("click", () => recharge(Number(button.dataset.amount)));
});

form.addEventListener("submit", handleGuess);
newGameButton.addEventListener("click", startNewGame);

resetRecordButton.addEventListener("click", () => {
  try {
    localStorage.removeItem("numeroSecretoBest");
  } catch {
    // Ignora bloqueio de armazenamento.
  }
  updateDisplay();
  walletMessage.textContent = "Recorde local apagado.";
});


// Estado inicial
renderHistory();
updateDisplay();
