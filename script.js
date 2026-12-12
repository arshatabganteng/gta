
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = 900;
const H = 400;
const FLOOR = 335;
const TOTAL = 6000;

let state = "menu";
let attempt = 1;
let best = Number(localStorage.getItem("gd_best") || 0);
let camera = 0;
let speed = 6;
let gravity = 0.75;
let musicOn = true;
let audio;

const player = {
    x: 120,
    y: FLOOR - 35,
    size: 35,
    vy: 0,
    grounded: true,
    rotation: 0
};

document.getElementById("best").textContent = best + "%";

const objects = [
    // Spikes
    ...[500, 700, 900, 1250, 1300, 1700, 2100, 2150, 2400,
       2800, 3000, 3400, 3450, 3800, 4200, 4250, 4600,
       5000, 5200, 5250, 5500].map(x => ({
        x, type: "spike", w: 35, h: 35
    })),

    // Blocks
    {x:1100,type:"block",w:70,h:70},
    {x:1500,type:"block",w:70,h:70},
    {x:2600,type:"block",w:70,h:70},
    {x:3600,type:"block",w:70,h:70},
    {x:4400,type:"block",w:70,h:70},

    // Jump Pads
    {x:1900,type:"pad",w:40,h:15},
    {x:3200,type:"pad",w:40,h:15},

    // Jump Orbs
    {x:2300,type:"orb",w:30,h:30},
    {x:4000,type:"orb",w:30,h:30},

    // Gravity Portal
    {x:4700,type:"portal",w:60,h:100},

    // Pit
    {x:5700,type:"pit",w:120,h:0}
];

function sound(freq = 500, duration = 0.08) {
    if (!musicOn) return;

    try {
        audio = audio || new AudioContext();

        const osc = audio.createOscillator();
        const gain = audio.createGain();

        osc.frequency.value = freq;
        osc.type = "square";

        gain.gain.value = 0.05;
        gain.gain.exponentialRampToValueAtTime(
            0.001, audio.currentTime + duration
        );

        osc.connect(gain);
        gain.connect(audio.destination);

        osc.start();
        osc.stop(audio.currentTime + duration);
    } catch {}
}

function reset() {
    camera = 0;
    speed = 6;
    gravity = 0.75;

    player.y = FLOOR - player.size;
    player.vy = 0;
    player.grounded = true;
    player.rotation = 0;

    objects.forEach(o => {
        o.used = false;
    });
}

function start() {
    reset();
    attempt++;
    state = "playing";

    document.getElementById("attempt").textContent =
        "ATTEMPT " + attempt;
}

function die() {
    if (state !== "playing") return;

    state = "dead";
    sound(100, 0.3);

    const percent = Math.floor(camera / TOTAL * 100);

    best = Math.max(best, percent);

    localStorage.setItem("gd_best", best);

    document.getElementById("best").textContent = best + "%";

    setTimeout(() => {
        if (state === "dead") start();
    }, 700);
}

function jump() {
    if (state === "menu") {
        start();
        return;
    }

    if (state !== "playing") return;

    if (player.grounded) {
        player.vy = -13;
        player.grounded = false;
        sound(600);
        return;
    }

    // Orb activation
    for (const o of objects) {
        if (o.type !== "orb" || o.used) continue;

        const sx = o.x - camera;
        const sy = FLOOR - 100;

        if (
            Math.abs(player.x + 17 - sx) < 65 &&
            Math.abs(player.y + 17 - sy) < 65
        ) {
            o.used = true;
            player.vy = -14;
            sound(900);
            break;
        }
    }
}

document.addEventListener("keydown", e => {
    if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();

        if (!e.repeat) jump();
    }
});

canvas.addEventListener("pointerdown", jump);

document.getElementById("play").onclick = start;

document.getElementById("music").onclick = () => {
    musicOn = !musicOn;

    document.getElementById("music").textContent =
        musicOn ? "♫ MUSIC ON" : "♫ MUSIC OFF";
};

function drawBackground() {
    ctx.fillStyle = "#101030";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#252550";

    for (let x = 0; x < W; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x - camera * 0.2 % 50, 0);
        ctx.lineTo(x - camera * 0.2 % 50, H);
        ctx.stroke();
    }

    ctx.fillStyle = "#00ffff";
    ctx.fillRect(0, FLOOR, W, 5);

    ctx.fillStyle = "#151540";
    ctx.fillRect(0, FLOOR + 5, W, H - FLOOR);
}

function drawPlayer() {
    ctx.save();

    ctx.translate(
        player.x + player.size / 2,
        player.y + player.size / 2
    );

    ctx.rotate(player.rotation);

    ctx.shadowColor = "#00ffff";
    ctx.shadowBlur = 20;

    ctx.fillStyle = "#00ffff";
    ctx.fillRect(-17, -17, 34, 34);

    ctx.strokeStyle = "white";
    ctx.lineWidth = 3;
    ctx.strokeRect(-17, -17, 34, 34);

    ctx.restore();
}

function drawObjects() {
    for (const o of objects) {
        const x = o.x - camera;

        if (x < -100 || x > W + 100) continue;

        ctx.shadowBlur = 12;

        if (o.type === "spike") {
            ctx.fillStyle = "#ff0055";
            ctx.shadowColor = "#ff0055";

            ctx.beginPath();
            ctx.moveTo(x, FLOOR);
            ctx.lineTo(x + 17, FLOOR - 35);
            ctx.lineTo(x + 35, FLOOR);
            ctx.fill();
        }

        if (o.type === "block") {
            ctx.fillStyle = "#a000ff";
            ctx.shadowColor = "#a000ff";
            ctx.fillRect(x, FLOOR - o.h, o.w, o.h);

            ctx.strokeStyle = "white";
            ctx.strokeRect(x, FLOOR - o.h, o.w, o.h);
        }

        if (o.type === "pad") {
            ctx.fillStyle = "#ffff00";
            ctx.shadowColor = "#ffff00";
            ctx.fillRect(x, FLOOR - 15, o.w, 15);
        }

        if (o.type === "orb") {
            ctx.fillStyle = o.used ? "#777" : "#ffff00";
            ctx.shadowColor = "#ffff00";

            ctx.beginPath();
            ctx.arc(x + 15, FLOOR - 100, 15, 0, Math.PI * 2);
            ctx.fill();
        }

        if (o.type === "portal") {
            ctx.strokeStyle = "#00ff88";
            ctx.shadowColor = "#00ff88";
            ctx.lineWidth = 6;
            ctx.strokeRect(x, FLOOR - 100, 60, 100);
        }

        if (o.type === "pit") {
            ctx.fillStyle = "#000";
            ctx.fillRect(x, FLOOR, o.w, 65);
        }

        ctx.shadowBlur = 0;
    }
}

function update() {
    if (state !== "playing") return;

    camera += speed;

    player.vy += gravity;
    player.y += player.vy;

    if (player.y + player.size >= FLOOR && gravity > 0) {
        player.y = FLOOR - player.size;
        player.vy = 0;
        player.grounded = true;
    }

    if (player.y <= 0 && gravity < 0) {
        player.y = 0;
        player.vy = 0;
        player.grounded = true;
    }

    if (!player.grounded) {
        player.rotation += 0.12;
    } else {
        player.rotation = Math.round(player.rotation / (Math.PI / 2)) *
            Math.PI / 2;
    }

    for (const o of objects) {
        const x = o.x - camera;

        if (x < player.x - 50 || x > player.x + 100) continue;

        const px = player.x;
        const py = player.y;
        const s = player.size;

        if (o.type === "spike") {
            if (
                px + s - 5 > x + 5 &&
                px + 5 < x + 30 &&
                py + s > FLOOR - 30
            ) die();
        }

        if (o.type === "block") {
            if (
                px + s > x &&
                px < x + o.w &&
                py + s > FLOOR - o.h
            ) die();
        }

        if (o.type === "pad" && !o.used && px + s > x &&
            px < x + o.w && player.grounded) {
            player.vy = -18;
            player.grounded = false;
            o.used = true;
            sound(800);
        }

        if (o.type === "portal" && !o.used && px + s > x &&
            px < x + o.w) {
            gravity *= -1;
            o.used = true;
            player.vy = gravity > 0 ? 8 : -8;
            player.grounded = false;
            sound(700);
        }

        if (o.type === "pit" && px + s > x &&
            px < x + o.w && py + s >= FLOOR) {
            die();
        }
    }

    const percent = Math.min(100, Math.floor(camera / TOTAL * 100));

    document.getElementById("progress").style.width =
        percent + "%";

    if (camera >= TOTAL) {
        state = "win";
        document.getElementById("progress").style.width = "100%";
        sound(1000, 0.3);
    }
}

function draw() {
    drawBackground();
    drawObjects();
    drawPlayer();

    if (state === "menu") {
        ctx.fillStyle = "white";
        ctx.font = "bold 30px Arial";
        ctx.fillText("READY?", 390, 180);
    }

    if (state === "dead") {
        ctx.fillStyle = "#ff0055";
        ctx.font = "bold 35px Arial";
        ctx.fillText("CRASH!", 380, 180);
    }

    if (state === "win") {
        ctx.fillStyle = "#ffff00";
        ctx.font = "bold 35px Arial";
        ctx.fillText("LEVEL COMPLETE!", 300, 180);
    }
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

loop();
