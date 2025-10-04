const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Load images
const heroImg = new Image();
heroImg.src = "images/hero.png";
const groundImg = new Image();
groundImg.src = "images/new_ground.png";

const bronzeChestImg = new Image();
bronzeChestImg.src = "images/bronze_chest.png";
const silverChestImg = new Image();
silverChestImg.src = "images/silver_chest.png";
const goldChestImg = new Image();
goldChestImg.src = "images/gold_chest.png";
const diamondChestImg = new Image();
diamondChestImg.src = "images/diamond_chest.png";
const glowingChestImg = new Image();
glowingChestImg.src = "images/glowing_chest.png";
const emptyChestImg = new Image();
emptyChestImg.src = "images/empty_chest.png";
const bombImg = new Image();
bombImg.src = "images/bomb.png";

const multiplier2xImg = new Image();
multiplier2xImg.src = "images/2x.png";
const multiplier10xImg = new Image();
multiplier10xImg.src = "images/10x.png";
const multiplier15xImg = new Image();
multiplier15xImg.src = "images/15x.png";
const multiplier40xImg = new Image();
multiplier40xImg.src = "images/40x.png";
const multiplier100xImg = new Image();
multiplier100xImg.src = "images/100x.png";

// Game variables
let gameState = "menu"; // 'menu', 'playing', 'ended'
let roundTimer = 0;
const roundDuration = 15000; // 15 seconds in ms
let groundX = 0;
const groundSpeed = 1;
const groundHeight = 100;
let bet = 10;
let currentOutcome = null;
let finalPayout = 0;
let runningDisplayPayout = 0;
let lastFramePayout = 0;
let multiplierDisplayTime = 0;
let lastTime = performance.now();
let cameraX = 0; // Camera follows hero
let lastSpawnTime = 0;
const spawnInterval = 1500; // 1.5 seconds between spawns
const startDelay = 1000; // 1 second delay before hero moves
const spawnStartDelay = startDelay + 3000; // Start spawning 3 seconds after hero starts moving

const hero = {
  x: 100,
  y: canvas.height - groundHeight - 150,
  width: 100,
  height: 150,
};
const heroSpeed = 1;

// Paytable with fixed probabilities for ~97% RTP
const paytable = [
  {
    name: "bronze",
    img: bronzeChestImg,
    type: "additive",
    value: 1.5,
    prob: 0.2,
  },
  {
    name: "silver",
    img: silverChestImg,
    type: "additive",
    value: 2,
    prob: 0.1,
  },
  { name: "gold", img: goldChestImg, type: "additive", value: 5, prob: 0.02 },
  {
    name: "x2",
    img: multiplier2xImg,
    type: "multiplier",
    value: 2,
    prob: 0.8,
  },
  {
    name: "x10",
    img: multiplier10xImg,
    type: "multiplier",
    value: 10,
    prob: 0.164,
  },
  {
    name: "x15",
    img: multiplier15xImg,
    type: "multiplier",
    value: 15,
    prob: 0.03,
  },
  {
    name: "x40",
    img: multiplier40xImg,
    type: "multiplier",
    value: 40,
    prob: 0.005,
  },
  {
    name: "x100",
    img: multiplier100xImg,
    type: "multiplier",
    value: 100,
    prob: 0.001,
  },
  { name: "bomb", img: bombImg, type: "bomb", value: 0.5, prob: 0.1 },
  { name: "empty", img: emptyChestImg, type: "empty", value: 0, prob: 0.52 },
];

// Alias for compatibility
const chestTypes = paytable;

let chests = [];
let plannedChests = [];

// Spawn control
const chestsPerRound = 3;

// Physics
const gravity = 0.3;

// Generate predetermined outcome
function generateOutcome(bet) {
  let additives = [];
  let multipliers = [];
  let bombs = 0;

  for (let i = 0; i < chestsPerRound; i++) {
    let chest = pickRandomChest();
    if (chest.type === "additive") additives.push(chest.value);
    else if (chest.type === "multiplier") multipliers.push(chest.value);
    else if (chest.type === "bomb") bombs++;
  }

  // base win = sum of additive
  let base = additives.reduce((a, b) => a + b, 0);

  // multiplier win
  let multi = multipliers.reduce((a, b) => a * b, 1);

  // bomb halves final win
  let payout = base * multi * Math.pow(0.5, bombs);

  return { payout: payout * bet, additives, multipliers, bombs };
}

// Generate chests for the round based on outcome
function generateChestsForRound(outcome) {
  let planned = [];
  let allTypes = [];

  // Add outcome chests
  outcome.additives.forEach((v) => {
    let chest = chestTypes.find((c) => c.type === "additive" && c.value === v);
    if (chest) allTypes.push(chest);
  });
  outcome.multipliers.forEach((v) => {
    let chest = chestTypes.find(
      (c) => c.type === "multiplier" && c.value === v
    );
    if (chest) allTypes.push(chest);
  });
  for (let i = 0; i < outcome.bombs; i++)
    allTypes.push(chestTypes.find((c) => c.type === "bomb"));

  // Fill with empties
  while (allTypes.length < chestsPerRound)
    allTypes.push(chestTypes.find((c) => c.type === "empty"));

  // Shuffle
  allTypes.sort(() => Math.random() - 0.5);

  // Position
  for (let i = 0; i < allTypes.length; i++) {
    let type = allTypes[i];
    let x = hero.x + 300 + i * 150 + Math.random() * 100;
    planned.push({
      x,
      y: -50,
      vx: Math.random() * 0.5 + 0.5,
      vy: 0,
      width: 50,
      height: 50,
      type,
      spawned: false,
    });
  }
  return planned;
}

// Start game
function startGame() {
  bet = parseFloat(document.getElementById("betInput")?.value) || 10;
  gameState = "playing";
  document.getElementById("menu").style.display = "none";
  roundTimer = 0;
  lastFramePayout = 0;
  multiplierDisplayTime = 0;
  hero.x = 0;
  chests = [];
  currentOutcome = generateOutcome(bet);
  finalPayout = currentOutcome.payout;
  runningDisplayPayout = 0;
  console.log("Predetermined payout:", finalPayout);
  plannedChests = generateChestsForRound(currentOutcome);
  groundX = 0;
  cameraX = 0;
  lastTime = performance.now();
  lastSpawnTime = 0;
}

// Main game loop
function gameLoop(currentTime) {
  const delta = currentTime - lastTime;
  lastTime = currentTime;

  if (gameState === "playing") update(delta);

  draw();
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);

// Update game state
function update(delta) {
  const deltaFactor = delta / 16.67; // 60FPS base

  // Move hero with exponentially increasing speed after delay
  let currentSpeed = 0;
  if (roundTimer >= startDelay) {
    let t = (roundTimer - startDelay) / (roundDuration - startDelay); // 0 to 1 after delay
    let speedMultiplier = 1 + t * 12; // From 1x to 13x speed
    currentSpeed = heroSpeed * speedMultiplier;
  }
  hero.x += currentSpeed * deltaFactor;

  // Camera stays at start
  // cameraX = 0;

  // Scroll ground
  groundX -= groundSpeed * deltaFactor;
  if (groundX <= -canvas.width) groundX = 0;

  // Timer
  roundTimer += delta;
  if (roundTimer >= roundDuration) {
    gameState = "ended";
    runningDisplayPayout = finalPayout / bet; // Sync multiplier
    document.getElementById("restartButton").style.display = "block";
  }

  // Update chests
  chests.forEach((chest) => {
    if (!chest.landed) {
      chest.vy += gravity * deltaFactor;
      chest.x += chest.vx * deltaFactor;
      chest.y += chest.vy * deltaFactor;
      if (chest.y + chest.height >= canvas.height - groundHeight) {
        chest.landed = true;
        chest.y = canvas.height - groundHeight - chest.height;
        chest.vx = 0;
        chest.vy = 0;
      }
    }
  });
  chests = chests.filter((c) => c.y < canvas.height);

  // Spawn planned chests with staggered timing after hero has been running
  if (
    plannedChests.length > 0 &&
    roundTimer >= spawnStartDelay &&
    roundTimer - lastSpawnTime >= spawnInterval
  ) {
    let pChest = plannedChests.shift();
    pChest.x = hero.x + 400 + Math.random() * 200; // Spawn ahead of hero
    chests.push({ ...pChest, landed: false });
    lastSpawnTime = roundTimer;
  }

  // Collision
  chests.forEach((chest, index) => {
    if (chest.landed && collides(hero, chest)) {
      // Collect chest and apply its effect to running display
      if (chest.type.type === "additive") {
        runningDisplayPayout += chest.type.value;
      } else if (chest.type.type === "multiplier") {
        runningDisplayPayout *= chest.type.value;
      } else if (chest.type.type === "bomb") {
        runningDisplayPayout /= 2;
      }
      // Ensure it doesn't exceed final
      if (runningDisplayPayout > finalPayout)
        runningDisplayPayout = finalPayout;
      chests.splice(index, 1);
    }
  });
}

// Pick chest based on weighted probability
function pickRandomChest() {
  const rand = Math.random();
  let cumulative = 0;
  for (const type of chestTypes) {
    cumulative += type.prob;
    if (rand < cumulative) return type;
  }
  return chestTypes[0];
}

// Collision detection
function collides(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

// Draw everything
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Menu
  if (gameState === "menu") {
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "white";
    ctx.font = "40px Arial";
    ctx.textAlign = "center";
    ctx.fillText("SelfRunner Game", canvas.width / 2, canvas.height / 2 - 50);
    ctx.font = "20px Arial";
    ctx.fillText(
      "Click Play to start",
      canvas.width / 2,
      canvas.height / 2 + 50
    );
    ctx.textAlign = "left";
    return;
  }

  // Sky
  ctx.fillStyle = "#87CEEB";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Ground
  if (groundImg.complete) {
    let imgWidth = groundImg.naturalWidth || groundImg.width;
    let imgHeight = groundImg.naturalHeight || groundImg.height;
    let scale = groundHeight / imgHeight;
    let drawWidth = imgWidth * scale;
    let numStrips = 100; // Endless ground coverage
    for (let i = -10; i < numStrips; i++) {
      // Start from negative to cover left side
      let x = groundX + i * (drawWidth - 1); // Overlap by 1 pixel
      ctx.drawImage(
        groundImg,
        x,
        canvas.height - groundHeight,
        drawWidth,
        groundHeight
      );
    }
  } else {
    ctx.fillStyle = "green";
    ctx.fillRect(0, canvas.height - groundHeight, canvas.width, groundHeight);
  }

  // Hero
  if (heroImg.complete)
    ctx.drawImage(heroImg, hero.x, hero.y, hero.width, hero.height);
  else {
    ctx.fillStyle = "blue";
    ctx.fillRect(hero.x, hero.y, hero.width, hero.height);
  }

  // Chests
  chests.forEach((chest) => {
    if (chest.type.img.complete)
      ctx.drawImage(
        chest.type.img,
        chest.x,
        chest.y,
        chest.width,
        chest.height
      );
    else {
      ctx.fillStyle = "red";
      ctx.fillRect(chest.x, chest.y, chest.width, chest.height);
    }
  });

  // Payout
  ctx.fillStyle = "white";
  ctx.font = "24px Arial";
  ctx.fillText(
    "Current Multiplier: " + runningDisplayPayout.toFixed(2) + "x",
    10,
    30
  );

  // End screen
  if (gameState === "ended") {
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "white";
    ctx.font = "40px Arial";
    ctx.textAlign = "center";
    ctx.fillText(
      "Final Amount: " + finalPayout.toFixed(2),
      canvas.width / 2,
      canvas.height / 2 - 50
    );
    ctx.font = "20px Arial";
    ctx.fillText(
      "Click Play Again to restart",
      canvas.width / 2,
      canvas.height / 2 + 50
    );
    ctx.textAlign = "left";
  }
}

// Restart game
function restartGame() {
  gameState = "menu";
  roundTimer = 0;
  hero.x = 0;
  bet = 10;
  currentOutcome = null;
  finalPayout = 0;
  runningDisplayPayout = 0;
  lastFramePayout = 0;
  multiplierDisplayTime = 0;
  chests = [];
  plannedChests = [];
  groundX = 0;
  document.getElementById("menu").style.display = "block";
  document.getElementById("restartButton").style.display = "none";
}

// RTP Simulation
function simulateRTP(numSimulations = 1000) {
  let totalReturn = 0;
  for (let i = 0; i < numSimulations; i++) {
    let payout = simulateOneRound();
    totalReturn += payout;
  }
  let averageReturn = totalReturn / numSimulations;
  let rtp = (averageReturn / bet) * 100;
  console.log(
    `Simulated ${numSimulations} rounds. Average return: ${averageReturn.toFixed(
      2
    )}, RTP: ${rtp.toFixed(2)}%`
  );
}

function simulateOneRound() {
  let roundTimer = 0;
  const roundDuration = 5000; // ms
  let heroX = 100;
  const heroSpeed = 4;
  let chests = [];
  let totalPayout = 0;
  const spawnRatePerSecond = 1.5;
  const spawnChancePerFrame = spawnRatePerSecond / 60;
  const maxChests = 10;

  while (roundTimer < roundDuration) {
    const delta = 16.67; // ms per frame
    roundTimer += delta;
    heroX += heroSpeed * (delta / 16.67);

    // Spawn
    if (chests.length < maxChests && Math.random() < spawnChancePerFrame) {
      const x = heroX + 300 + Math.random() * 200;
      const type = pickRandomChest();
      chests.push({ x, y: -50, landed: false, type });
    }

    // Update chests
    chests.forEach((chest) => {
      if (!chest.landed) {
        chest.y += 6 * (delta / 16.67);
        if (chest.y + 50 >= 400 - 50) {
          chest.landed = true;
          chest.y = 400 - 50 - 50;
        }
      }
    });
    chests = chests.filter((c) => c.y < 400);

    // Collision
    let frameAdditives = [];
    let frameMultipliers = [];
    let frameBombs = 0;
    let toRemove = [];

    chests.forEach((chest, index) => {
      if (
        chest.landed &&
        heroX < chest.x + 50 &&
        heroX + 100 > chest.x &&
        250 < chest.y + 50 &&
        250 + 150 > chest.y
      ) {
        toRemove.push(index);
        if (chest.type.type === "additive" && chest.type.value > 0)
          frameAdditives.push(chest.type.value);
        else if (chest.type.type === "multiplier")
          frameMultipliers.push(chest.type.value);
        else if (chest.type.type === "bomb") frameBombs++;
      }
    });

    toRemove.sort((a, b) => b - a).forEach((i) => chests.splice(i, 1));

    // Calculate payout
    let framePayout = 0;
    frameAdditives.forEach((add) => {
      let temp = add;
      frameMultipliers.forEach((m) => (temp *= m));
      for (let i = 0; i < frameBombs; i++) temp /= 2;
      framePayout += temp;
    });

    totalPayout += framePayout;
  }

  return totalPayout;
}

// Event listeners
document.getElementById("startButton").addEventListener("click", startGame);
document.getElementById("restartButton").addEventListener("click", restartGame);
