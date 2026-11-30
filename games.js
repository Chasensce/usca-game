let playerBalance = 500;

function switchTab(tabName, clickedBtn) {
  document.querySelectorAll(".game-tab").forEach(tab => (tab.style.display = "none"));
  document.querySelectorAll(".tab-btn").forEach(btn => btn.classList.remove("active"));

  document.getElementById(`tab-${tabName}`).style.display = "block";
  clickedBtn.classList.add("active");
}

function updateBalanceUI(amountChange = 0) {
  playerBalance += amountChange;
  if (playerBalance < 0) playerBalance = 0;

  document.getElementById("user-balance").textContent = `$${playerBalance.toFixed(2)}`;

  if (playerBalance <= 0) {
    stopBlackjackSession();
    document.getElementById("btn-deal").disabled = true;
    document.getElementById("btn-spin").disabled = true;
    alert("Game Over! Your account balance has reached $0.");
  }
}

const suits = ["♠", "♥", "♦", "♣"];
const values = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

let deck = [];
let playerHand = [];
let dealerHand = [];
const baseBet = 20;
let winStreak = 0;
let lossStreak = 0;
let timerInterval = null;
let secondsElapsed = 0;
let bjGameActive = false;

function startTimer() {
  if (timerInterval) return;
  timerInterval = setInterval(() => {
    secondsElapsed++;
    document.getElementById("bj-timer").textContent = `${secondsElapsed}s`;
  }, 1000);
}

function stopBlackjackSession() {
  clearInterval(timerInterval);
  timerInterval = null;
  secondsElapsed = 0;
  bjGameActive = false;
  winStreak = 0;
  lossStreak = 0;

  document.getElementById("bj-timer").textContent = "0s";
  document.getElementById("bj-streak").textContent = "0";
  document.getElementById("btn-hit").disabled = true;
  document.getElementById("btn-stand").disabled = true;
  document.getElementById("btn-deal").disabled = playerBalance < baseBet;
  document.getElementById("bj-status").textContent = "Session stopped. Streaks reset.";
}

function createDeck() {
  deck = [];
  for (const s of suits) {
    for (const v of values) {
      deck.push({ suit: s, value: v });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
}

function getHandScore(hand) {
  let score = 0;
  let aces = 0;
  for (const card of hand) {
    if (card.value === "A") {
      aces++;
      score += 11;
    } else if (["K", "Q", "J"].includes(card.value)) {
      score += 10;
    } else {
      score += parseInt(card.value, 10);
    }
  }
  while (score > 21 && aces > 0) {
    score -= 10;
    aces--;
  }
  return score;
}

function renderHands(hideDealerCard = true) {
  const pDiv = document.getElementById("player-cards");
  const dDiv = document.getElementById("dealer-cards");
  pDiv.innerHTML = "";
  dDiv.innerHTML = "";

  playerHand.forEach(c => {
    const isRed = c.suit === "♥" || c.suit === "♦";
    pDiv.innerHTML += `<div class="playing-card ${isRed ? "red" : ""}">${c.value}${c.suit}</div>`;
  });

  dealerHand.forEach((c, idx) => {
    if (idx === 1 && hideDealerCard) {
      dDiv.innerHTML += `<div class="playing-card" style="background:#002855;color:#FFB81C;">?</div>`;
    } else {
      const isRed = c.suit === "♥" || c.suit === "♦";
      dDiv.innerHTML += `<div class="playing-card ${isRed ? "red" : ""}">${c.value}${c.suit}</div>`;
    }
  });

  document.getElementById("player-score").textContent = getHandScore(playerHand);
  document.getElementById("dealer-score").textContent = hideDealerCard ? "?" : getHandScore(dealerHand);
}

function startBlackjackRound() {
  if (playerBalance < baseBet) {
    alert("Insufficient funds for the $20 base bet!");
    return;
  }

  createDeck();
  playerHand = [deck.pop(), deck.pop()];
  dealerHand = [deck.pop(), deck.pop()];
  bjGameActive = true;
  startTimer();

  document.getElementById("btn-deal").disabled = true;
  document.getElementById("btn-hit").disabled = false;
  document.getElementById("btn-stand").disabled = false;
  document.getElementById("bj-status").textContent = "Your turn: Hit or Stand?";
  renderHands(true);

  if (getHandScore(playerHand) === 21) {
    standBlackjack();
  }
}

function hitBlackjack() {
  if (!bjGameActive) return;
  playerHand.push(deck.pop());
  renderHands(true);

  if (getHandScore(playerHand) > 21) {
    resolveBlackjack("loss", "Bust! You went over 21.");
  }
}

function standBlackjack() {
  if (!bjGameActive) return;
  while (getHandScore(dealerHand) < 17) {
    dealerHand.push(deck.pop());
  }
  renderHands(false);

  const pScore = getHandScore(playerHand);
  const dScore = getHandScore(dealerHand);

  if (dScore > 21 || pScore > dScore) {
    resolveBlackjack("win", "You beat the dealer!");
  } else if (pScore < dScore) {
    resolveBlackjack("loss", "Dealer wins.");
  } else {
    bjGameActive = false;
    document.getElementById("btn-deal").disabled = false;
    document.getElementById("btn-hit").disabled = true;
    document.getElementById("btn-stand").disabled = true;
    document.getElementById("bj-status").textContent = "Push (Tie)! Streaks unchanged.";
  }
}

function resolveBlackjack(outcome, message) {
  bjGameActive = false;
  renderHands(false);

  document.getElementById("btn-deal").disabled = false;
  document.getElementById("btn-hit").disabled = true;
  document.getElementById("btn-stand").disabled = true;

  if (outcome === "win") {
    winStreak++;
    lossStreak = 0;
    const multiplier = Math.pow(2, winStreak - 1);
    const payout = baseBet * multiplier;
    updateBalanceUI(payout);
    document.getElementById("bj-streak").textContent = `${winStreak}W (${multiplier}x)`;
    document.getElementById 
  }
}