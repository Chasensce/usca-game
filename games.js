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

  const userBalanceElem = document.getElementById("user-balance");
  if (userBalanceElem) userBalanceElem.textContent = `$${playerBalance.toFixed(2)}`;

  const cashValElem = document.getElementById("cashValue");
  if (cashValElem) cashValElem.textContent = playerBalance.toFixed(2);

  const spinBtn = document.getElementById("btn-spin");
  if (spinBtn) {
    spinBtn.disabled = playerBalance < 10;
  }

  if (playerBalance <= 0) {
    stopBlackjackSession();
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

function stopBlackjackSession() {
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
  if (dealBtn) dealBtn.disabled = playerBalance < baseBet;
  if (statusElem) statusElem.textContent = "Session stopped. Streaks reset.";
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
}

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
    const deduction = baseBet * multiplier;
    updateBalanceUI(-deduction);
    if (streakElem) streakElem.textContent = `${lossStreak}L (${multiplier}x)`;
    if (statusElem) statusElem.textContent = `${message} Loss Streak ${lossStreak} (${multiplier}x) -> -$${deduction}!`;
  }
}

const slotEntryFee = 10;
const slotSymbols = ["🍒", "🍋", "🔔", "💎", "7️⃣", "🐎"];

function spinSlotMachine() {
  if (playerBalance < slotEntryFee) {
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

    if (spinBtn && playerBalance >= slotEntryFee) {
      spinBtn.disabled = false;
    }
  }, 900);
}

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

    ctx.fillStyle = 'black';
    ctx.fillRect(pusher.x, pusher.y, pusher.width, pusher.height);

    ctx.fillStyle = 'black';
    ctx.fillRect(dropper.x, dropper.y, dropper.width, dropper.height);

    ctx.strokeStyle = 'gray';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-20, startLine);
    ctx.lineTo(900, startLine);
    ctx.stroke();

    ctx.strokeStyle = 'gray';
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
        y: startLine,
        width: 50,
        height: 50,
        image: ci,
        speedX: 0,
        speedY: 0,
        value: coinValues[src],
        pushed: false,
        fromButton: false,
        pushRemain: 0
    };
    coins.push(coin);
}

function updateCoins() {
    for (let i = coins.length - 1; i >= 0; i--) {
        const coin = coins[i];
        const previousY = coin.y;

        if (coin.pushed) {
            const step = pusher.speed;
            coin.speedY = 0.5;

            if (coin.pushRemain > 0) {
                coin.pushRemain -= step;
                if (coin.pushRemain <= 0 && coin.y + coin.height < dropLine) {
                    coin.pushed = false;
                }
            }
        } else {
            coin.speedY += gravity;
        }

        coin.x += coin.speedX;
        coin.y += coin.speedY;
        if (coin.fromButton && coin.y > startLine) {
            coin.y = startLine;
            coin.speedY = 0;
        }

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
            continue;
        }
        if (!coin.pushed && coin.y + coin.height >= dropLine) {
            coin.y = dropLine - coin.height;
            coin.speedY = 0;
            coin.fromButton = false;
        }

        if (!coin.pushed) {
            for (let j = 0; j < coins.length; j++) {
                if (i !== j) {
                    const coinA = coins[j];
                    const hOverlap =
                        coin.x < coinA.x + coinA.width &&
                        coin.x + coin.width > coinA.x;

                    const landedOnCoin =
                        previousY + coin.height <= coinA.y + 5 &&
                        coin.y + coin.height >= coinA.y;

                    if (hOverlap && landedOnCoin && coin.speedY > 0) {
                        if (coinA.y - coin.height >= startLine) {
                            coin.y = coinA.y - coin.height;
                        }
                        coin.speedY = 0;
                    }
                }
            }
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

function pushCoins(newCoin) {
    const pushDist = Math.max(15, startLine - (pusher.y + pusher.height));
    for (const coin of coins) {
        if (coin === newCoin) {
            continue;
        }
        const hOverlap2 =
            newCoin.x < coin.x + coin.width &&
            newCoin.x + newCoin.width > coin.x;

        const coinUnder =
            coin.y >= newCoin.y;

        if (hOverlap2 && coinUnder) {
            coin.speedY = 1;
            coin.pushed = true;
            coin.pushRemain = pushDist;
        }
    }
}

window.addEventListener('DOMContentLoaded', () => {
    const coinBtn = document.getElementById("coinButton");
    if (coinBtn) {
        coinBtn.addEventListener('click', function () {
            if (playerBalance < 1) {
                alert("Not enough balance to add a coin!");
                return;
            }
            updateBalanceUI(-1);
            gameStart = true;
            const canvas = document.getElementById('canvas');
            addCoin(canvas);
            const newCoin = coins[coins.length - 1];
            if (newCoin) {
                newCoin.y = startLine;
                newCoin.fromButton = true;
            }
        });
    }

    const canvas = document.getElementById('canvas');
    if (canvas) {
        for (let i = 0; i < 250; i++) {
            addCoin(canvas);
            const c = coins[coins.length - 1];
            if (c) {
                c.y = startLine + 50 + Math.random() * (dropLine - startLine - 100);
            }
        }
    }
    gameLoop();
});

function collisonDetection() {
    if (!gameStart) return;
    for (const coin of coins) {
        if (
            (pusher.direction === 1 || pusher.y + pusher.height >= startLine) &&
            coin.x < pusher.x + pusher.width &&
            coin.x + coin.width > pusher.x &&
            coin.y <= pusher.y + pusher.height &&
            coin.y + coin.height > pusher.y
        ) {
            if (coin.fromButton) {
                pushCoins(coin);
                coin.fromButton = false;
            }
            const targetY = pusher.y + pusher.height;
            const blocked = coins.some(other =>
                other !== coin &&
                coin.x < other.x + other.width &&
                coin.x + coin.width > other.x &&
                targetY + coin.height > other.y &&
                coin.y < other.y
            );

            if (blocked) {
                pushCoins(coin);
                coin.pushRemain = Math.max(15, startLine - targetY);
            } else {
                coin.y = targetY;
                coin.speedY = pusher.speed;
            }
        }
    }
}

function gameLoop() {
    const canvas = document.getElementById('canvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        pusherAnimation();
        collisonDetection();
        updateCoins();
        drawGame(ctx, canvas);
        drawCoins(ctx);
    }
    requestAnimationFrame(gameLoop);
}