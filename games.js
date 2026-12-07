import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyClHh_spNisEgmNvnwZebUosKFGdHAWjKw",
  authDomain: "usca-game-login.firebaseapp.com",
  projectId: "usca-game-login",
  storageBucket: "usca-game-login.firebasestorage.app",
  messagingSenderId: "254785284337",
  appId: "1:254785284337:web:d43b21dfe2132142a32150",
  measurementId: "G-8QTNPZVH5Q"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
const db = getFirestore(app);

const LEADERBOARD_STORAGE_KEY = "arcadeLeaderboard";
const STARTING_BALANCE = 500;

const save = parseFloat(localStorage.getItem("uscaGameBalance"));
window.playerBalance = isNaN(save) ? STARTING_BALANCE : save;

window.saveBalance = async function(newBalance) {
  window.playerBalance = newBalance;
  localStorage.setItem("uscaGameBalance", window.playerBalance);

  const user = auth.currentUser;
  if (!user) return;

  await setDoc(doc(db, "UsersDatabase", user.uid), {
    email: user.email,
    balance: window.playerBalance,
    lastUpdated: new Date().toISOString()
  }, { merge: true });
};

// Logan's Google Sign-In implementation with profile widget rendering
function googlesignin() {
  console.log('Google sign-in button clicked');
  signInWithPopup(auth, googleProvider)
    .then((result) => {
      const user = result.user;
      console.log(user);
    }).catch((error) => {
      console.log(error);
      alert("Sign-in failed: " + error.message);
    });
}

window.googleSignOut = function() {
  signOut(auth).then(() => {
    localStorage.removeItem("uscaGameBalance");
    window.playerBalance = STARTING_BALANCE;
    updateBalanceUI(0);
    console.log('User signed out');
  }).catch((error) => {
    console.log('Sign out error', error);
  });
};

window.toggleProfileCard = function(event) {
  event.stopPropagation();
  const card = document.getElementById("googleProfileCard");
  if (card) {
    card.classList.toggle("active");
  }
};

window.addEventListener('click', () => {
  const card = document.getElementById("googleProfileCard");
  if (card) card.classList.remove("active");
});

// Firebase Auth State Observer for Navbar Profile Widget
onAuthStateChanged(auth, async (user) => {
  const authContainer = document.getElementById("auth-container");

  if (user) {
    const userData = doc(db, "UsersDatabase", user.uid);
    const getUser = await getDoc(userData);
    if (getUser.exists()) {
      window.playerBalance = getUser.data().balance ?? STARTING_BALANCE;
    } else {
      await setDoc(userData, {
        email: user.email,
        balance: window.playerBalance,
        lastUpdated: new Date().toISOString()
      }, { merge: true });
    }
    console.log(window.playerBalance);
    updateBalanceUI(0);
    if (window.playerBalance > STARTING_BALANCE) {
      recordHighScore(window.playerBalance);
    }

    if (!authContainer) return;
    const displayName = user.displayName || "USCA Student";
    const email = user.email || "";
    const initial = displayName.charAt(0).toUpperCase();

    authContainer.innerHTML = `
      <div class="profile-menu-container">
        <div class="profile-avatar-btn" onclick="toggleProfileCard(event)">
          ${initial}
        </div>
        <div id="googleProfileCard" class="google-account-card shadow" onclick="event.stopPropagation()">
          <div class="g-card-header">
            <div class="g-card-avatar">${initial}</div>
            <div class="g-card-info">
              <h6>${displayName}</h6>
              <p>${email}</p>
            </div>
          </div>
          <button class="g-card-action" onclick="googleSignOut()">Sign out</button>
        </div>
      </div>
    `;
  } else {
    if (authContainer) {
      authContainer.innerHTML = `
        <button id="btn-google-signin" class="btn btn-warning fw-bold px-3 py-1">Sign In with Google</button>
      `;
      const btn = document.getElementById('btn-google-signin');
      if (btn) btn.addEventListener('click', googlesignin);
    }
  }
});

function getCurrentPlayerName() {
  const currentUser = auth.currentUser;
  return currentUser ? (currentUser.displayName || currentUser.email || "Guest Player") : "Guest Player";
}

function recordHighScore(candidateScore, playerName = getCurrentPlayerName()) {
  const numericScore = Number(candidateScore);
  if (!Number.isFinite(numericScore) || numericScore <= STARTING_BALANCE) return [];

  const roundedScore = Math.round(numericScore);
  const existing = JSON.parse(localStorage.getItem(LEADERBOARD_STORAGE_KEY)) || [];
  const highestScoresMap = new Map();

  for (const entry of existing) {
    if (!entry || !entry.name) continue;
    const prevScore = Number(entry.score) || 0;
    const currentBest = highestScoresMap.get(entry.name);
    if (!currentBest || prevScore > currentBest.score) {
      highestScoresMap.set(entry.name, {
        name: entry.name,
        score: Math.round(prevScore),
        date: entry.date || new Date().toLocaleDateString()
      });
    }
  }

  const priorEntry = highestScoresMap.get(playerName);
  if (!priorEntry || roundedScore > priorEntry.score) {
    highestScoresMap.set(playerName, {
      name: playerName,
      score: roundedScore,
      date: new Date().toLocaleDateString()
    });
  }

  const topFiveScores = Array.from(highestScoresMap.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(topFiveScores));
  window.loadLeaderboard();
  return topFiveScores;
}

window.loadLeaderboard = function() {
  const tbody = document.getElementById("leaderboard-body");
  if (!tbody) return;

  const rawScores = JSON.parse(localStorage.getItem(LEADERBOARD_STORAGE_KEY)) || [];
  const highestScoresMap = new Map();

  for (const entry of rawScores) {
    if (!entry || !entry.name) continue;
    const numericScore = Number(entry.score) || 0;
    const currentBest = highestScoresMap.get(entry.name);
    if (!currentBest || numericScore > currentBest.score) {
      highestScoresMap.set(entry.name, {
        name: entry.name,
        score: Math.round(numericScore),
        date: entry.date || new Date().toLocaleDateString()
      });
    }
  }

  const topFiveScores = Array.from(highestScoresMap.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  tbody.innerHTML = "";

  if (topFiveScores.length === 0) {
    tbody.innerHTML = `<tr><td colspan="3" class="text-center text-muted">No high scores recorded yet. Play a game!</td></tr>`;
    return;
  }

  topFiveScores.forEach((entry, index) => {
    tbody.innerHTML += `
      <tr>
        <td>#${index + 1}</td>
        <td>${entry.name}</td>
        <td><strong>$${Number(entry.score).toLocaleString()}</strong></td>
      </tr>
    `;
  });
};

window.switchTab = function(tabName, clickedBtn) {
  document.querySelectorAll(".game-tab").forEach(tab => (tab.style.display = "none"));
  document.querySelectorAll(".tab-btn").forEach(btn => btn.classList.remove("active"));

  const targetTab = document.getElementById(`tab-${tabName}`);
  if (targetTab) targetTab.style.display = "block";
  if (clickedBtn) clickedBtn.classList.add("active");
};

function updateBalanceUI(amountChange = 0) {
  window.playerBalance += amountChange;
  if (window.playerBalance < 0) window.playerBalance = 0;

  localStorage.setItem("uscaGameBalance", window.playerBalance);

  if (amountChange !== 0 && typeof window.saveBalance === "function") {
    window.saveBalance(window.playerBalance);
  }

  if (amountChange > 0 && window.playerBalance > STARTING_BALANCE) {
    recordHighScore(window.playerBalance);
  }

  const userBalanceElem = document.getElementById("user-balance");
  if (userBalanceElem) userBalanceElem.textContent = `$${window.playerBalance.toFixed(2)}`;

  const dashBalanceElem = document.getElementById("dashboard-balance");
  if (dashBalanceElem) dashBalanceElem.textContent = `$${window.playerBalance.toFixed(2)}`;

  const cashValElem = document.getElementById("cashValue");
  if (cashValElem) cashValElem.textContent = window.playerBalance.toFixed(2);

  const spinBtn = document.getElementById("btn-spin");
  if (spinBtn) {
    spinBtn.disabled = window.playerBalance < 10;
  }

  if (window.playerBalance <= 0) {
    window.stopBlackjackSession();
    const dealBtn = document.getElementById("btn-deal");
    if (dealBtn) dealBtn.disabled = true;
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
    const timerElem = document.getElementById("bj-timer");
    if (timerElem) timerElem.textContent = `${secondsElapsed}s`;
  }, 1000);
}

window.stopBlackjackSession = function() {
  if (window.playerBalance > STARTING_BALANCE) {
    recordHighScore(window.playerBalance);
  }
  clearInterval(timerInterval);
  timerInterval = null;
  secondsElapsed = 0;
  bjGameActive = false;
  winStreak = 0;
  lossStreak = 0;

  const timerElem = document.getElementById("bj-timer");
  const streakElem = document.getElementById("bj-streak");
  const hitBtn = document.getElementById("btn-hit");
  const standBtn = document.getElementById("btn-stand");
  const dealBtn = document.getElementById("btn-deal");
  const statusElem = document.getElementById("bj-status");

  if (timerElem) timerElem.textContent = "0s";
  if (streakElem) streakElem.textContent = "0";
  if (hitBtn) hitBtn.disabled = true;
  if (standBtn) standBtn.disabled = true;
  if (dealBtn) dealBtn.disabled = window.playerBalance < baseBet;
  if (statusElem) statusElem.textContent = "Session ended. Score logged to database!";
};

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
  if (!pDiv || !dDiv) return;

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

  const pScore = document.getElementById("player-score");
  const dScore = document.getElementById("dealer-score");
  if (pScore) pScore.textContent = getHandScore(playerHand);
  if (dScore) dScore.textContent = hideDealerCard ? "?" : getHandScore(dealerHand);
}

window.startBlackjackRound = function() {
  if (window.playerBalance < baseBet) {
    alert("Insufficient funds for the $20 base bet!");
    return;
  }

  createDeck();
  playerHand = [deck.pop(), deck.pop()];
  dealerHand = [deck.pop(), deck.pop()];
  bjGameActive = true;
  startTimer();

  const dealBtn = document.getElementById("btn-deal");
  const hitBtn = document.getElementById("btn-hit");
  const standBtn = document.getElementById("btn-stand");
  const statusElem = document.getElementById("bj-status");

  if (dealBtn) dealBtn.disabled = true;
  if (hitBtn) hitBtn.disabled = false;
  if (standBtn) standBtn.disabled = false;
  if (statusElem) statusElem.textContent = "Your turn: Hit or Stand?";
  renderHands(true);

  if (getHandScore(playerHand) === 21) {
    window.standBlackjack();
  }
};

window.hitBlackjack = function() {
  if (!bjGameActive) return;
  playerHand.push(deck.pop());
  renderHands(true);

  if (getHandScore(playerHand) > 21) {
    resolveBlackjack("loss", "Bust! You went over 21.");
  }
};

window.standBlackjack = function() {
  if (!bjGameActive) return;
  while (getHandScore(dealerHand) < 17) {
    dealerHand.push(deck.pop());
  }
  renderHands(false);

  const pScore = getHandScore(playerHand);
  const dScore = getHandScore(dealerHand);
  const dealBtn = document.getElementById("btn-deal");
  const hitBtn = document.getElementById("btn-hit");
  const standBtn = document.getElementById("btn-stand");
  const statusElem = document.getElementById("bj-status");

  if (dScore > 21 || pScore > dScore) {
    resolveBlackjack("win", "You beat the dealer!");
  } else if (pScore < dScore) {
    resolveBlackjack("loss", "Dealer wins.");
  } else {
    bjGameActive = false;
    if (dealBtn) dealBtn.disabled = false;
    if (hitBtn) hitBtn.disabled = true;
    if (standBtn) standBtn.disabled = true;
    if (statusElem) statusElem.textContent = "Push (Tie)! Streaks unchanged.";
  }
};

function resolveBlackjack(outcome, message) {
  bjGameActive = false;
  renderHands(false);

  const dealBtn = document.getElementById("btn-deal");
  const hitBtn = document.getElementById("btn-hit");
  const standBtn = document.getElementById("btn-stand");
  const streakElem = document.getElementById("bj-streak");
  const statusElem = document.getElementById("bj-status");

  if (dealBtn) dealBtn.disabled = false;
  if (hitBtn) hitBtn.disabled = true;
  if (standBtn) standBtn.disabled = true;

  if (outcome === "win") {
    winStreak++;
    lossStreak = 0;
    const multiplier = Math.pow(2, winStreak - 1);
    const payout = baseBet * multiplier;
    updateBalanceUI(payout);
    if (streakElem) streakElem.textContent = `${winStreak}W (${multiplier}x)`;
    if (statusElem) statusElem.textContent = `${message} Win Streak ${winStreak} (${multiplier}x) -> +$${payout}!`;
  } else {
    lossStreak++;
    winStreak = 0;
    const multiplier = Math.pow(2, lossStreak - 1);
    const penalty = baseBet * multiplier;
    updateBalanceUI(-penalty);
    if (streakElem) streakElem.textContent = `${lossStreak}L (${multiplier}x)`;
    if (statusElem) statusElem.textContent = `${message} Loss Streak ${lossStreak} (${multiplier}x) -> -$${penalty}!`;
  }
}

const slotEntryFee = 10;
const slotSymbols = ["🍒", "🍋", "🔔", "💎", "7️⃣", "🐎"];

window.spinSlotMachine = function() {
  if (window.playerBalance < slotEntryFee) {
    alert("Not enough balance to spin ($10 entry fee)!");
    return;
  }

  const spinBtn = document.getElementById("btn-spin");
  if (spinBtn) spinBtn.disabled = true;

  updateBalanceUI(-slotEntryFee);
  const statusElem = document.getElementById("slot-status");
  if (statusElem) statusElem.textContent = "Spinning...";

  const reels = [
    document.getElementById("reel-1"),
    document.getElementById("reel-2"),
    document.getElementById("reel-3")
  ];

  reels.forEach(r => {
    if (r) r.classList.add("spinning");
  });

  setTimeout(() => {
    reels.forEach(r => {
      if (r) r.classList.remove("spinning");
    });

    const roll = Math.random();
    let payout = 1;
    if (roll > 0.98) {
      payout = Math.floor(Math.random() * 501) + 500;
    } else if (roll > 0.80) {
      payout = Math.floor(Math.random() * 450) + 50;
    } else {
      payout = Math.floor(Math.random() * 49) + 1;
    }

    if (payout >= 500) {
      reels.forEach(r => { if (r) r.textContent = "🐎"; });
    } else if (payout >= 50) {
      reels.forEach(r => { if (r) r.textContent = "💎"; });
    } else {
      reels.forEach(r => {
        if (r) r.textContent = slotSymbols[Math.floor(Math.random() * (slotSymbols.length - 1))];
      });
    }

    updateBalanceUI(payout);

    const net = payout - slotEntryFee;
    if (statusElem) {
      statusElem.textContent = `Machine paid $${payout}! (Net: ${net >= 0 ? "+" : ""}${net})`;
    }

    if (spinBtn && window.playerBalance >= slotEntryFee) {
      spinBtn.disabled = false;
    }
  }, 900);
};

const startLine = 190;
const dropLine = 625;
const gravity = 0.35;

const coinImages = [
  "img/pokerchips/Black Chip.png",
  "img/pokerchips/Blue Chip.png",
  "img/pokerchips/Green Chip.png",
  "img/pokerchips/Red Chip.png",
  "img/pokerchips/Casino coin.png"
];

const coinValues = {
  "img/pokerchips/Black Chip.png": 1,
  "img/pokerchips/Blue Chip.png": 5,
  "img/pokerchips/Green Chip.png": 10,
  "img/pokerchips/Red Chip.png": 15,
  "img/pokerchips/Casino coin.png": 1000
};

let gameStart = false;
let score = 0;
let coins = [];

let pusher = {
  x: 0,
  y: 0,
  width: 800,
  height: 130,
  speed: 1.5,
  direction: 1,
  isMovingForward: true
};

let dropper = {
  x: 0,
  y: 625,
  width: 800,
  height: 75
};

function drawGame(ctx, canvas) {
  if (!ctx || !canvas) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#05021a';
  ctx.fillRect(pusher.x, pusher.y, pusher.width, pusher.height);

  ctx.fillStyle = '#05021a';
  ctx.fillRect(dropper.x, dropper.y, dropper.width, dropper.height);

  ctx.strokeStyle = '#ff007f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-20, startLine);
  ctx.lineTo(900, startLine);
  ctx.stroke();

  ctx.strokeStyle = '#00f0ff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-20, dropLine);
  ctx.lineTo(900, dropLine);
  ctx.stroke();
}

function pusherAnimation() {
  pusher.y += pusher.speed * pusher.direction;

  if (pusher.y + pusher.height >= startLine) {
    pusher.y = startLine - pusher.height;
    pusher.direction = -1;
  }

  if (pusher.y <= 10) {
    pusher.y = 10;
    pusher.direction = 1;
  }
}

function addCoin(canvas) {
  if (!canvas) return;
  const ci = new Image();
  let src;

  if (Math.floor(Math.random() * 10000) === 0) {
    src = "img/pokerchips/Casino coin.png";
  } else {
    const randomCoin = Math.floor(Math.random() * (coinImages.length - 1));
    src = coinImages[randomCoin];
  }
  ci.src = src;

  const coin = {
    x: Math.random() * (canvas.width - 50),
    y: startLine - 25,
    width: 50,
    height: 50,
    image: ci,
    speedX: 0,
    speedY: 0,
    value: coinValues[src],
    pushed: false,
  };
  coins.push(coin);
}

function pushCoins(coin, pushAmount, visited = new Set()) {
  if (visited.has(coin)) return;
  visited.add(coin);

  coin.y += pushAmount;
  coin.pushed = true;

  for (const other of coins) {
    if (other === coin || visited.has(other)) continue;

    const overlapX =
      coin.x < other.x + other.width &&
      coin.x + coin.width > other.x;
    const overlapY =
      coin.y < other.y + other.height &&
      coin.y + coin.height > other.y;

    if (overlapX && overlapY) {
      pushCoins(other, pushAmount, visited);
    }
  }
}

function updateCoins() {
  for (let i = coins.length - 1; i >= 0; i--) {
    const coin = coins[i];

    coin.x += coin.speedX;
    coin.y += coin.speedY;
    coin.pushed = false;

    if (coin.x <= 0) {
      coin.x = 0;
      coin.speedX = 0;
    }
    if (coin.x + coin.width >= 800) {
      coin.x = 800 - coin.width;
      coin.speedX = 0;
    }
    if (coin.y >= dropLine) {
      score += coin.value;
      const scoreValElem = document.getElementById('scoreValue');
      if (scoreValElem) scoreValElem.textContent = score;
      updateBalanceUI(coin.value);

      coins.splice(i, 1);
    }
  }
}

function drawCoins(ctx) {
  if (!ctx) return;
  for (const coin of coins) {
    if (coin.image.complete && coin.image.naturalWidth > 0) {
      ctx.drawImage(coin.image, coin.x, coin.y, coin.width, coin.height);
    }
  }
}

function collisonDetection() {
  const pusherBottom = pusher.y + pusher.height;
  if (!gameStart || pusher.direction !== 1) return;
  for (const coin of coins) {
    if (
      coin.x < pusher.x + pusher.width &&
      coin.x + coin.width > pusher.x &&
      coin.y <= pusher.y + pusher.height &&
      coin.y + coin.height > pusher.y
    ) {
      const over = pusherBottom - coin.y;
      if (over > 0) {
        pushCoins(coin, over);
      }
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  updateBalanceUI(0);
  window.loadLeaderboard();

  const gE = document.getElementById('btn-google-signin');
  if (gE) {
    gE.addEventListener('click', googlesignin);
  }

  const canvas = document.getElementById('canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const coinBtn = document.getElementById("coinButton");

  if (coinBtn) {
    coinBtn.addEventListener('click', function () {
      if (window.playerBalance < 1) {
        alert("Not enough balance to add a coin!");
        return;
      }
      updateBalanceUI(-1);
      gameStart = true;
      addCoin(canvas);
    });
  }

  if (canvas) {
    for (let i = 0; i < 250; i++) {
      addCoin(canvas);
      const c = coins[coins.length - 1];
      if (c) {
        c.y = startLine + 25 + Math.random() * (dropLine - startLine - 75);
      }
    }
  }

  function gameLoop() {
    pusherAnimation();
    collisonDetection();
    updateCoins();
    drawGame(ctx, canvas);
    drawCoins(ctx);
    requestAnimationFrame(gameLoop);
  }

  gameLoop();
});