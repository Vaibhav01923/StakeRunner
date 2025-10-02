// --- Images loaded in game.js ---

// --- Additive chests (value, probability) ---
const additiveChests = [
  {
    name: "bronze",
    img: null,
    type: "additive",
    value: 0.33,
    prob: 0.2,
  },
  {
    name: "silver",
    img: null,
    type: "additive",
    value: 1.0,
    prob: 0.1,
  },
  { name: "gold", img: null, type: "additive", value: 1.5, prob: 0.05 },
  {
    name: "diamond",
    img: null,
    type: "additive",
    value: 2.0,
    prob: 0.02,
  },
  {
    name: "glowing",
    img: null,
    type: "additive",
    value: 10.0,
    prob: 0.005,
  },
];
const probNothing = 0.625;

// --- Multiplier chests ---
const multiplierChests = [
  { name: "x2", img: null, type: "multiplier", value: 2, prob: 0.8 },
  {
    name: "x5",
    img: null,
    type: "multiplier",
    value: 5,
    prob: 0.164,
  },
  {
    name: "x10",
    img: null,
    type: "multiplier",
    value: 10,
    prob: 0.03,
  },
  { name: "x20", img: null, type: "multiplier", value: 20, prob: 0.005 },
  { name: "x50", img: null, type: "multiplier", value: 50, prob: 0.001 },
];
const probMultiplierTrigger = 0.015;

// --- Bomb ---
const bombChest = { name: "bomb", img: null, type: "bomb", value: 0.5 };
const probBombTrigger = 0.1;

// --- Empty ---
const emptyChest = {
  name: "empty",
  img: null,
  type: "empty",
  value: 0,
};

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
      chestResults.push(emptyChest);
    }
  }

  // --- Roll multiplier ---
  let multiplier = 1;
  if (totalAdditive > 0 && Math.random() < probMultiplierTrigger) {
    const picked = pickFromTable(multiplierChests);
    if (picked) {
      multiplier = picked.value;
      totalAdditive *= multiplier;
      chestResults.push({ type: "multiplier", value: picked.value });
    }
  }

  // --- Roll bomb ---
  let bombHit = false;
  if (totalAdditive > 0 && Math.random() < probBombTrigger) {
    totalAdditive /= 2;
    bombHit = true;
    chestResults.push({ type: "bomb", value: 0.5 });
  }

  const payout = totalAdditive * bet;
  return { payout, chests: chestResults, totalAdditive, multiplier, bombHit };
}

// --- RTP Simulation ---
function simulateRTP(
  numRounds = 1000000,
  bet = 1,
  chestsPerRound = 3,
  printSamples = 5
) {
  let totalReturn = 0;
  const sampleRounds = [];

  for (let i = 0; i < numRounds; i++) {
    const outcome = generateOutcome(bet, chestsPerRound);
    totalReturn += outcome.payout;
    if (sampleRounds.length < printSamples) sampleRounds.push(outcome);
  }

  const avgReturn = totalReturn / numRounds;
  const rtp = avgReturn / bet;
  const stdev = Math.sqrt(
    sampleRounds.reduce(
      (acc, r) => acc + Math.pow(r.payout - avgReturn, 2),
      0
    ) / numRounds
  );
  const maxWin = Math.max(...sampleRounds.map((r) => r.payout));

  console.log(`Sample rounds (first ${printSamples}):`, sampleRounds);
  console.log(
    `Simulated ${numRounds} rounds -> RTP: ${(rtp * 100).toFixed(2)}%`
  );

  return { simulatedRounds: numRounds, avgReturn, rtp, stdev, maxWin };
}

// --- Example ---
const results = simulateRTP(1000000, 1, 3, 5);
console.log("Overall results:", results);
