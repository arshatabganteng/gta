
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreText = document.getElementById("score");
const coinsText = document.getElementById("coins");

canvas.width = 500;
canvas.height = 800;

let playerLane = 1;
let jump = 0;
let jumpVelocity = 0;

let score = 0;
let coins = 0;
let speed = 5;
let objects = [];

let running = false;
let spawnTimer = 0;

function laneX(lane, y) {
  const roadCenter = canvas.width / 2;
  const roadWidth = 100 + y * 0.45;

  return roadCenter + (lane - 1) * roadWidth * 0.55;
}

function drawRoad() {
  ctx.fillStyle = "#20823a";
  ctx.fillRect(0, 0, 500, 800);

  ctx.fillStyle = "#555";
  ctx.beginPath();
  ctx.moveTo(180, 0);
  ctx.lineTo(320, 0);
  ctx.lineTo(500, 800);
  ctx.lineTo(0, 800);
  ctx.closePath();
  ctx.fill();

  // Lane lines
  for (let i = 1; i <= 2; i++) {
    ctx.strokeStyle = "white";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(250 + (i - 1.5) * 45, 0);
    ctx.lineTo(250 + (i - 1.5) * 250, 800);
    ctx.stroke();
  }

  // Road perspective lines
  for (let i = 0; i < 15; i++) {
    let y = (i * 100 + score * 5) % 800;

    ctx.strokeStyle = "#666";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(500, y);
    ctx.stroke();
  }
}

function drawPlayer() {
  const x = laneX(playerLane, 700);
  const y = 650 - jump;

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(x, 720, 35, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = "#00aaff";
  ctx.fillRect(x - 22, y + 30, 44, 65);

  // Head
  ctx.fillStyle = "#ffcc99";
  ctx.beginPath();
  ctx.arc(x, y + 15, 22, 0, Math.PI * 2);
  ctx.fill();

  // Hair
  ctx.fillStyle = "#222";
  ctx.fillRect(x - 20, y - 5, 40, 12);

  // Legs
  ctx.fillStyle = "#222";
  ctx.fillRect(x - 18, y + 95, 15, 35);
  ctx.fillRect(x + 3, y + 95, 15, 35);

  // Shoes
  ctx.fillStyle = "white";
  ctx.fillRect(x - 20, y + 125, 20, 10);
  ctx.fillRect(x + 2, y + 125, 20, 10);
}

function spawnObject() {
  const lane = Math.floor(Math.random() * 3);
  const isCoin = Math.random() > 0.5;

  objects.push({
    lane: lane,
    y: -50,
    type: isCoin ? "coin" : "obstacle"
  });
}

function drawObjects() {
  for (let i = objects.length - 1; i >= 0; i--) {
    let obj = objects[i];

    obj.y += speed;

    const x = laneX(obj.lane, obj.y);
    const size = 20 + obj.y * 0.05;

    if (obj.type === "coin") {
      ctx.fillStyle = "#ffd700";
      ctx.beginPath();
      ctx.arc(x, obj.y, size, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 4;
      ctx.stroke();
    } else {
      ctx.fillStyle = "#ff3333";
      ctx.fillRect(x - size, obj.y, size * 2, size * 2);

      ctx.fillStyle = "#fff";
      ctx.fillRect(x - size / 2, obj.y + size / 3, size, 5);
    }

    // Collision
    if (obj.y > 630 && obj.y < 740 &&
        obj.lane === playerLane) {

      if (obj.type === "coin") {
        coins++;
        coinsText.textContent = coins;
        objects.splice(i, 1);
        continue;
      }

      if (jump < 40) {
        gameOver();
        return;
      }
    }

    if (obj.y > 850) {
      objects.splice(i, 1);
    }
  }
}

function update() {
  if (!running) return;

  score++;
  speed = 5 + score / 2000;

  scoreText.textContent = score;

  if (jump > 0) {
    jump += jumpVelocity;
    jumpVelocity -= 0.7;

    if (jump <= 0) {
      jump = 0;
      jumpVelocity = 0;
    }
  }

  spawnTimer++;

  if (spawnTimer > 50) {
    spawnObject();
    spawnTimer = 0;
  }

  drawRoad();
  drawObjects();
  drawPlayer();

  requestAnimationFrame(update);
}

function moveLeft() {
  playerLane = Math.max(0, playerLane - 1);
}

function moveRight() {
  playerLane = Math.min(2, playerLane + 1);
}

function doJump() {
  if (jump === 0) {
    jump = 1;
    jumpVelocity = 15;
  }
}

function gameOver() {
  running = false;

  document.getElementById("game-over").classList.remove("hidden");
  document.getElementById("final-score").textContent = score;
}

function startGame() {
  score = 0;
  coins = 0;
  speed = 5;
  playerLane = 1;
  jump = 0;
  jumpVelocity = 0;
  objects = [];
  spawnTimer = 0;

  scoreText.textContent = 0;
  coinsText.textContent = 0;

  document.getElementById("start-screen").classList.add("hidden");
  document.getElementById("game-over").classList.add("hidden");

  running = true;
  update();
}

document.getElementById("start-btn").onclick = startGame;
document.getElementById("restart-btn").onclick = startGame;

document.getElementById("left").onclick = moveLeft;
document.getElementById("right").onclick = moveRight;
document.getElementById("jump").onclick = doJump;

document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a") moveLeft();
  if (e.key === "ArrowRight" || e.key === "d") moveRight();
  if (e.key === "ArrowUp" || e.key === " ") doJump();
});

drawRoad();
drawPlayer();
