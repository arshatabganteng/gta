import * as THREE from 'three';
import * as CANNON from 'cannon-es';

// --- 1. INISIALISASI SCENE, KAMERA, RENDERER & FISIKA ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.FogExp2(0x87ceeb, 0.004);

const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 500);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.domElement.id = 'game-canvas';
document.body.appendChild(renderer.domElement);

const world = new CANNON.World({
    gravity: new CANNON.Vec3(0, -18, 0)
});

// Pencahayaan Matahari
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xfff5e4, 1.2);
dirLight.position.set(60, 100, 40);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.camera.near = 10;
dirLight.shadow.camera.far = 250;
const d = 80;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
scene.add(dirLight);

// --- 2. MEMBANGUN KOTA (JALAN, GEDUNG, TROTOAR) ---
const buildings = [];
function createCity() {
    // Tanah / Aspal Utama
    const groundGeo = new THREE.PlaneGeometry(400, 400);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x2c3035 });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    const groundBody = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Plane()
    });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    world.addBody(groundBody);

    // Grid Blok Kota & Gedung
    const blockSpacing = 45;
    for (let x = -135; x <= 135; x += blockSpacing) {
        for (let z = -135; z <= 135; z += blockSpacing) {
            if (Math.abs(x) < 25 && Math.abs(z) < 25) continue; // Area spawn kosong

            // Trotoar
            const sideGeo = new THREE.BoxGeometry(28, 0.4, 28);
            const sideMat = new THREE.MeshStandardMaterial({ color: 0x7f8c8d });
            const sideMesh = new THREE.Mesh(sideGeo, sideMat);
            sideMesh.position.set(x, 0.2, z);
            sideMesh.receiveShadow = true;
            scene.add(sideMesh);

            // Gedung Acak
            const height = 12 + Math.random() * 35;
            const bGeo = new THREE.BoxGeometry(22, height, 22);
            const bColor = new THREE.Color().setHSL(0.6, 0.1, 0.25 + Math.random() * 0.25);
            const bMat = new THREE.MeshStandardMaterial({ color: bColor });
            const bMesh = new THREE.Mesh(bGeo, bMat);
            bMesh.position.set(x, height / 2 + 0.4, z);
            bMesh.castShadow = true;
            bMesh.receiveShadow = true;
            scene.add(bMesh);

            // Fisika Gedung
            const bBody = new CANNON.Body({
                type: CANNON.Body.STATIC,
                shape: new CANNON.Box(new CANNON.Vec3(11, height / 2, 11)),
                position: new CANNON.Vec3(x, height / 2 + 0.4, z)
            });
            world.addBody(bBody);
            buildings.push({ x, z, w: 22, d: 22 });
        }
    }
}
createCity();

// --- 3. PEMAIN (CHARACTER CONTROLLER) ---
const playerGroup = new THREE.Group();
const bodyMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 1.4, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x2980b9 }) // Baju biru
);
bodyMesh.position.y = 0.9;
bodyMesh.castShadow = true;

const headMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.45, 0.45),
    new THREE.MeshStandardMaterial({ color: 0xf1c27d })
);
headMesh.position.y = 1.85;
headMesh.castShadow = true;
playerGroup.add(bodyMesh, headMesh);
scene.add(playerGroup);

const playerBody = new CANNON.Body({
    mass: 70,
    fixedRotation: true,
    shape: new CANNON.Cylinder(0.45, 0.45, 1.8, 12),
    position: new CANNON.Vec3(0, 3, 0)
});
world.addBody(playerBody);

// --- 4. MOBIL SPORT (VEHICLE PHYSICS) ---
const carGroup = new THREE.Group();
const chassisMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.8, 4.4),
    new THREE.MeshStandardMaterial({ color: 0xe74c3c, metalness: 0.4, roughness: 0.3 }) // Mobil merah
);
chassisMesh.position.y = 0.6;
chassisMesh.castShadow = true;

const cabinMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.65, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x111111 })
);
cabinMesh.position.set(0, 1.25, -0.2);
carGroup.add(chassisMesh, cabinMesh);
scene.add(carGroup);

const carBody = new CANNON.Body({
    mass: 1200,
    shape: new CANNON.Box(new CANNON.Vec3(1.05, 0.5, 2.2)),
    position: new CANNON.Vec3(6, 2, -5),
    linearDamping: 0.3,
    angularDamping: 0.6
});
world.addBody(carBody);

// --- 5. NPC PEJALAN KAKI (LIVING CITY AI) ---
const npcs = [];
function spawnNPCs(count) {
    for (let i = 0; i < count; i++) {
        const npcMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.7, 1.7, 0.5),
            new THREE.MeshStandardMaterial({ color: Math.random() * 0xffffff })
        );
        npcMesh.castShadow = true;
        const rx = (Math.random() - 0.5) * 180;
        const rz = (Math.random() - 0.5) * 180;
        npcMesh.position.set(rx, 0.85, rz);
        scene.add(npcMesh);

        npcs.push({
            mesh: npcMesh,
            angle: Math.random() * Math.PI * 2,
            speed: 2.5,
            panic: false,
            alive: true
        });
    }
}
spawnNPCs(25);

// --- 6. SISTEM KONTROL, SENJATA & WANTED LEVEL ---
const keys = {};
let isDriving = false;
let wantedLevel = 0;
let wantedTimer = 0;
let cash = 12450;
let ammo = 12;
let camYaw = 0;
let camPitch = 0.25;
const bullets = [];

window.addEventListener('keydown', (e) => {
    keys[e.code] = true;

    // Masuk / Keluar Mobil [F]
    if (e.code === 'KeyF') {
        const distToCar = playerBody.position.distanceTo(carBody.position);
        if (!isDriving && distToCar < 4.5) {
            isDriving = true;
            playerGroup.visible = false;
            world.removeBody(playerBody);
        } else if (isDriving) {
            isDriving = false;
            playerGroup.visible = true;
            const exitOffset = new CANNON.Vec3(-2.5, 0.5, 0);
            carBody.quaternion.vmult(exitOffset, exitOffset);
            playerBody.position.copy(carBody.position).vadd(exitOffset);
            playerBody.velocity.set(0, 0, 0);
            world.addBody(playerBody);
        }
    }

    // Lompat saat jalan kaki
    if (e.code === 'Space' && !isDriving && Math.abs(playerBody.velocity.y) < 0.2) {
        playerBody.velocity.y = 8;
    }
});

window.addEventListener('keyup', (e) => keys[e.code] = false);

// Kontrol Kamera Mouse (Pointer Lock)
renderer.domElement.addEventListener('click', () => {
    if (document.pointerLockElement !== renderer.domElement) {
        renderer.domElement.requestPointerLock();
    } else if (!isDriving) {
        shootBullet();
    }
});

window.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === renderer.domElement) {
        camYaw -= e.movementX * 0.003;
        camPitch = Math.max(0.05, Math.min(1.1, camPitch + e.movementY * 0.003));
    }
});

// Fungsi Menembak
function shootBullet() {
    if (ammo <= 0) ammo = 12; // Auto reload cepat
    ammo--;
    document.getElementById('weapon-info').innerText = `PISTOL | ${ammo} / 99`;

    const bulletMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.12),
        new THREE.MeshBasicMaterial({ color: 0xffff00 })
    );
    bulletMesh.position.copy(playerGroup.position).add(new THREE.Vector3(0, 1.4, 0));

    const dir = new THREE.Vector3(-Math.sin(camYaw), -camPitch + 0.15, -Math.cos(camYaw)).normalize();
    scene.add(bulletMesh);
    bullets.push({ mesh: bulletMesh, dir, life: 60 });

    // Buat NPC di sekitar panik
    npcs.forEach(npc => {
        if (npc.alive && npc.mesh.position.distanceTo(playerGroup.position) < 35) {
            npc.panic = true;
            npc.speed = 7;
        }
    });
}

function addWantedStar() {
    if (wantedLevel < 5) {
        wantedLevel++;
        updateHUD();
    }
    wantedTimer = 600; // Reset durasi pencarian polisi
}

function updateHUD() {
    for (let i = 1; i <= 5; i++) {
        const starEl = document.getElementById(`star-${i}`);
        starEl.classList.toggle('active', i <= wantedLevel);
    }
    document.getElementById('cash').innerText = `$${cash.toLocaleString()}`;
}

// --- 7. MINIMAP RADAR 2D ---
const minimapCanvas = document.getElementById('minimap');
const ctx = minimapCanvas.getContext('2d');

function drawMinimap(targetPos, targetYaw) {
    ctx.clearRect(0, 0, minimapCanvas.width, minimapCanvas.height);
    ctx.save();
    ctx.translate(minimapCanvas.width / 2, minimapCanvas.height / 2);
    ctx.rotate(targetYaw);

    const scale = 1.2;
    // Gambar gedung di radar
    ctx.fillStyle = '#3a424d';
    buildings.forEach(b => {
        const rx = (b.x - targetPos.x) * scale;
        const rz = (b.z - targetPos.z) * scale;
        ctx.fillRect(rx - (b.w * scale) / 2, rz - (b.d * scale) / 2, b.w * scale, b.d * scale);
    });

    // Gambar ikon mobil di radar
    ctx.fillStyle = '#e74c3c';
    const cx = (carBody.position.x - targetPos.x) * scale;
    const cz = (carBody.position.z - targetPos.z) * scale;
    ctx.fillRect(cx - 4, cz - 4, 8, 8);

    ctx.restore();

    // Titik pemain di tengah minimap
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(minimapCanvas.width / 2, minimapCanvas.height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
}

// --- 8. GAME LOOP UTAMA ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.1);
    world.step(1 / 60, dt, 3);

    const promptMsg = document.getElementById('prompt-msg');

