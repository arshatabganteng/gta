
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

canvas.width = 900;
canvas.height = 400;

const player = {
    x: 100,
    y: 300,
    size: 35,
    velocity: 0,
    gravity: 0.8,
    jumpPower: -15,
    grounded: true,
    rotation: 0
};

let obstacles = [];
let score = 0;
let speed = 6;
let gameRunning = true;
let frame = 0;

function jump() {
    if (gameRunning && player.grounded) {
        player.velocity = player.jumpPower;
        player.grounded = false;
    }
}

document.addEventListener("keydown", e => {
    if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        jump();
    }
});

canvas.addEventListener("mousedown", jump);
canvas.addEventListener("touchstart", e => {
    e.preventDefault();
    jump();
}, { passive: false });

function createObstacle() {
    const size = 35;

    obstacles.push({
        x: canvas.width,
        y: 335,
        size: size
    });
}

function drawPlayer() {
    ctx.save();

    ctx.translate(
        player.x + player.size / 2,
        player.y + player.size / 2
    );

    ctx.rotate(player.rotation);

    ctx.fillStyle = "#00ffff";
    ctx.shadowColor = "#00ffff";
    ctx.shadowBlur = 20;

    ctx.fillRect(
        -player.size / 2,
        -player.size / 2,
        player.size,
        player.size
    );

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.strokeRect(
        -player.size / 2,
        -player.size / 2,
        player.size,
        player.size
    );

    ctx.restore();
}

function drawObstacles() {
    obstacles.forEach(obstacle => {
        ctx.fillStyle = "#ff0055";
        ctx.shadowColor = "#ff0055";
        ctx.shadowBlur = 15;

        ctx.beginPath();
        ctx.moveTo(obstacle.x, obstacle.y);
        ctx.lineTo(
            obstacle.x + obstacle.size / 2,
            obstacle.y - obstacle.size
        );
        ctx.lineTo(
            obstacle.x + obstacle.size,
            obstacle.y
        );
        ctx.closePath();
        ctx.fill();

        ctx.shadowBlur = 0;
    });
}

function drawBackground() {
    ctx.fillStyle = "#101030";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#252550";
    ctx.lineWidth = 1;

    for (let x = 0; x < canvas.width; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = 0; y < canvas.height; y += 50) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    ctx.fillStyle = "#00ffff";
    ctx.fillRect(0, 335, canvas.width, 5);
}

function collision(player, obstacle) {
    return (
        player.x + player.size - 5 > obstacle.x + 5 &&
        player.x + 5 < obstacle.x + obstacle.size - 5 &&
        player.y + player.size - 5 > obstacle.y - obstacle.size + 5 &&
        player.y + 5 < obstacle.y
    );
}

function update() {
    if (!gameRunning) return;

    frame++;

    player.velocity += player.gravity;
    player.y += player.velocity;

    if (player.y + player.size >= 335) {
        player.y = 335 - player.size;
        player.velocity = 0;
        player.grounded = true;
    }

    if (!player.grounded) {
        player.rotation += 0.12;
    } else {
        player.rotation = 0;
    }

    if (frame % 90 === 0) {
        createObstacle();
    }

    obstacles.forEach(obstacle => {
        obstacle.x -= speed;

        if (collision(player, obstacle)) {
            gameOver();
        }
    });

    obstacles = obstacles.filter(
        obstacle => obstacle.x + obstacle.size > 0
    );

    score++;
    document.getElementById("score").textContent = score;

    speed += 0.001;
}

function draw() {
    drawBackground();
    drawPlayer();
    drawObstacles();
}

function gameLoop() {
    update();
    draw();

    if (gameRunning) {
        requestAnimationFrame(gameLoop);
    }
}

function gameOver() {
    gameRunning = false;
    document.getElementById("gameOver").style.display = "block";
}

function restartGame() {
    player.y = 300;
    player.velocity = 0;
    player.grounded = true;
    player.rotation = 0;

    obstacles = [];
    score = 0;
    speed = 6;
    frame = 0;
    gameRunning = true;

    document.getElementById("gameOver").style.display = "none";

    gameLoop();
}

gameLoop();
