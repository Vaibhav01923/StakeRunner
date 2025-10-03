// --- Additive chests (value, probability) ---
const additiveChests = [
  { name: "bronze", type: "additive", value: 1, prob: 0.15 },
  { name: "silver", type: "additive", value: 3, prob: 0.04 },
  { name: "gold", type: "additive", value: 10, prob: 0.007 },
  { name: "diamond", type: "additive", value: 25, prob: 0.0025 },
  { name: "glowing", type: "additive", value: 100, prob: 0.0001 },
];
const probNothing = 0.8; // chance of nothing

// --- Multiplier chests ---
const multiplierChests = [
  { name: "x2", type: "multiplier", value: 2, prob: 0.8 },
  { name: "x10", type: "multiplier", value: 10, prob: 0.164 },
  { name: "x15", type: "multiplier", value: 15, prob: 0.03 },
  { name: "x40", type: "multiplier", value: 40, prob: 0.005 },
  { name: "x100", type: "multiplier", value: 100, prob: 0.001 },
];
const probMultiplierTrigger = 0.5; // 50%

// --- Bomb mechanics ---
const bombProbs = [0.9, 0.7, 0.5]; // thresholds for 1, 2, 3 bombs

// --- Helper: pick chest from weighted table ---
function pickFromTable(table) {
  const rand = Math.random();
  let cumulative = 0;
  for (const chest of table) {
    cumulative += chest.prob;
    if (rand < cumulative) return chest;
  }
  return null;
}

// --- Generate one round outcome ---
function generateOutcome(bet = 1, chestsPerRound = 3) {
  let totalAdditive = 0;
  let chestResults = [];

  // --- Roll additive chests ---
  for (let i = 0; i < chestsPerRound; i++) {
    const roll = Math.random();
    let cumulative = 0;
    let hit = false;
    for (const chest of additiveChests) {
      cumulative += chest.prob;
      if (roll < cumulative) {
        totalAdditive += chest.value;
        chestResults.push(chest);
        hit = true;
        break;
      }
    }
    if (!hit && roll > 1 - probNothing) {
      chestResults.push({ name: "empty", value: 0, type: "empty" });
    }
  }

  // --- Roll multiplier ---
  if (totalAdditive > 0 && Math.random() < probMultiplierTrigger) {
    const picked = pickFromTable(multiplierChests);
    if (picked) {
      totalAdditive *= picked.value;
      chestResults.push(picked);
    }
  }

  // --- Roll bombs ---
  let bombs = 0;
  const randBomb = Math.random();
  if (randBomb < bombProbs[2]) bombs = 3;
  else if (randBomb < bombProbs[1]) bombs = 2;
  else if (randBomb < bombProbs[0]) bombs = 1;

  if (bombs > 0) {
    totalAdditive /= 2 ** bombs;
    for (let i = 0; i < bombs; i++) {
      chestResults.push({ name: "bomb", value: 0, type: "bomb" });
    }
  }

  const payout = totalAdditive * bet;
  return { payout, chests: chestResults, totalAdditive };
}

// --- RTP Simulation ---
function simulateRTP(
  numRounds = 100000,
  bet = 1,
  chestsPerRound = 3,
  printSamples = 5
) {
  let totalReturn = 0;
  let maxWin = 0;
  const sampleRounds = [];

  for (let i = 0; i < numRounds; i++) {
    const outcome = generateOutcome(bet, chestsPerRound);
    totalReturn += outcome.payout;

    if (outcome.payout > maxWin) maxWin = outcome.payout;

    if (sampleRounds.length < printSamples) {
      sampleRounds.push(outcome);
    }
  }

  const avgReturn = totalReturn / numRounds;
  const rtp = avgReturn / bet;

  console.log(`Sample rounds (first ${printSamples}):`, sampleRounds);
  console.log(
    `Simulated ${numRounds} rounds -> RTP: ${(rtp * 100).toFixed(
      2
    )}% | Max Win: ${maxWin.toFixed(2)}x`
  );

  return {
    simulatedRounds: numRounds,
    avgReturn,
    rtp,
    maxWin,
  };
}

// --- Example ---
const results = simulateRTP(10000, 1, 3, 5);
console.log("Overall results:", results);
