const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Load images
const heroImg = new Image();
heroImg.src = "images/hero.png";
const groundImg = new Image();
groundImg.src = "images/new_ground.png";

// Chest images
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
const bombImg = new Image();
bombImg.src = "images/bomb.png";
const explosionImg = new Image();
explosionImg.src = "images/explosion.png";
const emptyChestImg = new Image();
emptyChestImg.src = "images/empty_chest.png";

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
let heroSpeed = 1; // Base speed

let chests = [];
let plannedChests = [];

// Spawn control
const chestsPerRound = 3;

// Physics
const gravity = 0.3;

function getImageForName(name) {
  if (name === "bronze") return bronzeChestImg;
  if (name === "silver") return silverChestImg;
  if (name === "gold") return goldChestImg;
  if (name === "diamond") return diamondChestImg;
  if (name === "glowing") return glowingChestImg;
  if (name === "x2") return multiplier2xImg;
  if (name === "x10") return multiplier10xImg;
  if (name === "x15") return multiplier15xImg;
  if (name === "x40") return multiplier40xImg;
  if (name === "x100") return multiplier100xImg;
  if (name === "bomb") return bombImg;
  return emptyChestImg;
}

function prepareChestsForUI(outcome) {
  // clone and normalize the outcome chests
  const raw = outcome.chests.map((c) => ({
    name: c.name,
    type:
      c.type ||
      (c.name && c.name.startsWith("x")
        ? "multiplier"
        : c.name === "bomb"
        ? "bomb"
        : c.value > 0
        ? "additive"
        : "empty"),
    value: Number(c.value || 0),
    img: getImageForName(c.name),
  }));

  // Order: additives -> multipliers -> empties -> bombs
  const additives = raw.filter((c) => c.type === "additive");
  const multipliers = raw.filter((c) => c.type === "multiplier");
  const empties = raw.filter((c) => c.type === "empty");
  const bombs = raw.filter((c) => c.type === "bomb");

  // Optional: shuffle within groups to keep visual randomness
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }
  shuffle(additives);
  shuffle(multipliers);
  shuffle(empties);
  shuffle(bombs);

  const ordered = [...additives, ...multipliers, ...empties, ...bombs];

  // Spread across visible area (guaranteed to be on-screen)
  const planned = ordered.map((chest, i) => {
    const x = hero.x + 300 + i * 150 + Math.random() * 40;
    return {
      x,
      y: -50,
      vx: Math.random() * 0.5 + 0.5, // Forward drift
      vy: 0,
      width: 50,
      height: 50,
      name: chest.name,
      type: chest.type,
      value: chest.value,
      img: chest.img,
      spawned: false,
      landed: false,
    };
  });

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
  console.log(
    "Predetermined outcome for round - Final payout:",
    currentOutcome.payout,
    "Outcome:",
    currentOutcome
  );
  finalPayout = currentOutcome.payout;
  runningDisplayPayout = 0;
  plannedChests = prepareChestsForUI(currentOutcome);
  // after you get currentOutcome in startGame():
  console.log("Outcome (raw):", currentOutcome);
  console.log(
    "PlannedChests (x positions):",
    plannedChests.map((c) => c.x)
  );
  console.log(
    "PlannedChests (names/types/values):",
    plannedChests.map((c) => ({ name: c.name, type: c.type, value: c.value }))
  );
  console.log(
    "Bomb positions:",
    plannedChests.filter((c) => c.name === "bomb").map((c) => c.x)
  );
  groundX = 0;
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

  // Update camera to follow hero, keeping him visible from left to center
  cameraX = Math.max(0, hero.x - canvas.width / 2);

  // Scroll ground
  groundX -= groundSpeed * deltaFactor;
  if (groundX <= -canvas.width) groundX = 0;

  // Timer
  roundTimer += delta;
  if (roundTimer >= roundDuration) {
    gameState = "ended";
    runningDisplayPayout = finalPayout / bet; // Sync multiplier
    console.log(
      "Round ended - Final payout:",
      finalPayout,
      "Outcome:",
      currentOutcome
    );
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
        chest.vx = 0; // Stop horizontal movement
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
  for (let i = chests.length - 1; i >= 0; i--) {
    const chest = chests[i];
    if (chest.landed && collides(hero, chest)) {
      // Debug print full chest object (helps catch wrong types/values)
      console.log(
        "Collision ->",
        JSON.stringify({
          name: chest.name,
          type: chest.type,
          value: chest.value,
        })
      );

      const before = Number(runningDisplayPayout);
      let after = before;

      if (chest.type === "additive") {
        after = before + Number(chest.value);
      } else if (chest.type === "multiplier") {
        // ensure value is numeric and > 0
        const v = Number(chest.value) || 1;
        after = before * v;
      } else if (chest.type === "bomb") {
        after = before / 2;
      } else {
        // empty chest -> no change
        after = before;
      }

      // apply
      runningDisplayPayout = after;

      console.log(
        "Collected",
        chest.name,
        "type",
        chest.type,
        "value",
        chest.value,
        "before",
        before,
        "after",
        runningDisplayPayout,
        "payout",
        runningDisplayPayout * bet
      );

      chests.splice(i, 1); // safe because we iterate backwards
    }
  }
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
      let x = groundX + i * (drawWidth - 1) - cameraX; // Overlap by 1 pixel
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
    ctx.fillRect(
      -cameraX,
      canvas.height - groundHeight,
      canvas.width,
      groundHeight
    );
  }

  // Hero
  if (heroImg.complete)
    ctx.drawImage(heroImg, hero.x - cameraX, hero.y, hero.width, hero.height);
  else {
    ctx.fillStyle = "blue";
    ctx.fillRect(hero.x - cameraX, hero.y, hero.width, hero.height);
  }

  // Chests
  chests.forEach((chest) => {
    if (chest.img && chest.img.complete)
      ctx.drawImage(
        chest.img,
        chest.x - cameraX,
        chest.y,
        chest.width,
        chest.height
      );
    else {
      ctx.fillStyle = "red";
      ctx.fillRect(chest.x - cameraX, chest.y, chest.width, chest.height);
    }
  });

  // Payout
  ctx.fillStyle = "white";
  ctx.font = "24px Arial";
  ctx.fillText(
    "Current Payout: $" + (runningDisplayPayout * bet).toFixed(2),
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
  cameraX = 0;
  document.getElementById("menu").style.display = "block";
  document.getElementById("restartButton").style.display = "none";
}

// Event listeners
document.getElementById("startButton").addEventListener("click", startGame);
document.getElementById("restartButton").addEventListener("click", restartGame);
