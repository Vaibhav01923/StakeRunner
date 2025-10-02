const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Load images
const heroImg = new Image();
heroImg.src = "images/hero.png";
const groundImg = new Image();
groundImg.src = "images/ground.jpeg";

// Chest images
const bronzeChestImg = new Image();
bronzeChestImg.src = "images/BronzeChest.png";
const silverChestImg = new Image();
silverChestImg.src = "images/Silver Chest.png";
const goldChestImg = new Image();
goldChestImg.src = "images/GOld CHest.png";
const diamondChestImg = new Image();
diamondChestImg.src = "images/Diamond Chest.png";
const glowingChestImg = new Image();
glowingChestImg.src = "images/glowing_chest.png";
const multiplier2Img = new Image();
multiplier2Img.src = "images/multiplier_2.png";
const multiplier5Img = new Image();
multiplier5Img.src = "images/multiplier_5.png";
const multiplier10Img = new Image();
multiplier10Img.src = "images/multiplier_10.png";
const multiplier20Img = new Image();
multiplier20Img.src = "images/multiplier_20.png";
const multiplier50Img = new Image();
multiplier50Img.src = "images/multiplier_50.png";
const bombImg = new Image();
bombImg.src = "images/bomb.png";
const emptyChestImg = new Image();
emptyChestImg.src = "images/empty_chest.png";

// Game variables
let gameState = "menu"; // 'menu', 'playing', 'ended'
let roundTimer = 0;
const roundDuration = 5000; // 5 seconds in ms
let groundX = 0;
const groundSpeed = 2;
const groundHeight = 50;
let bet = 10;
let currentOutcome = null;
let finalPayout = 0;
let runningDisplayPayout = 0;
let lastFramePayout = 0;
let multiplierDisplayTime = 0;
let lastTime = performance.now();

const hero = {
  x: 100,
  y: canvas.height - groundHeight - 150,
  width: 100,
  height: 150,
};
let heroSpeed = 1; // Start slow

let chests = [];
let plannedChests = [];

// Spawn control
const chestsPerRound = 3;

// Prepare chests for UI based on outcome
function prepareChestsForUI(outcome) {
  let chests = outcome.chests.slice();
  chests.sort(() => Math.random() - 0.5); // Randomize order
  let planned = [];
  for (let i = 0; i < chests.length; i++) {
    let chest = chests[i];
    // Assign correct image based on name
    if (chest.name === "bronze") chest.img = bronzeChestImg;
    else if (chest.name === "silver") chest.img = silverChestImg;
    else if (chest.name === "gold") chest.img = goldChestImg;
    else if (chest.name === "diamond") chest.img = diamondChestImg;
    else if (chest.name === "glowing") chest.img = glowingChestImg;
    else if (chest.name === "x2") chest.img = multiplier2Img;
    else if (chest.name === "x5") chest.img = multiplier5Img;
    else if (chest.name === "x10") chest.img = multiplier10Img;
    else if (chest.name === "x20") chest.img = multiplier20Img;
    else if (chest.name === "x50") chest.img = multiplier50Img;
    else if (chest.name === "bomb") chest.img = bombImg;
    else if (chest.name === "empty") chest.img = emptyChestImg;
    let x = 200 + i * 150 + Math.random() * 100;
    planned.push({
      x,
      y: -50,
      width: 50,
      height: 50,
      type: chest,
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
  hero.x = 50;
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
  groundX = 0;
  lastTime = performance.now();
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

  // Move hero with increasing speed
  let currentSpeed = heroSpeed * Math.pow(1.1, roundTimer / 50); // Faster exponential increase
  hero.x += currentSpeed * deltaFactor;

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
      chest.y += 10 * deltaFactor; // Faster fall
      if (chest.y + chest.height >= canvas.height - groundHeight) {
        chest.landed = true;
        chest.y = canvas.height - groundHeight - chest.height;
      }
    }
  });
  chests = chests.filter((c) => c.y < canvas.height);

  // Spawn planned chests
  plannedChests.forEach((pChest, index) => {
    if (!pChest.spawned && hero.x > pChest.x - 500) {
      chests.push({ ...pChest, landed: false });
      pChest.spawned = true;
    }
  });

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
      if (runningDisplayPayout > finalPayout / bet)
        runningDisplayPayout = finalPayout / bet;
      chests.splice(index, 1);
    }
  });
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
    for (let i = 0; i < 2; i++) {
      ctx.drawImage(
        groundImg,
        groundX + i * canvas.width,
        canvas.height - groundHeight,
        canvas.width,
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
    if (chest.type.img && chest.type.img.complete)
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
  hero.x = 100;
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

// Event listeners
document.getElementById("startButton").addEventListener("click", startGame);
document.getElementById("restartButton").addEventListener("click", restartGame);
