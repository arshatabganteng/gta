(async () => {
  // LOAD THREE.JS DENGAN SERVER CADANGAN
  function loadThree() {
    return new Promise((resolve, reject) => {
      const urls = [
        "https://cdn.jsdelivr.net/npm/three@0.152.2/build/three.min.js",
        "https://unpkg.com/three@0.152.2/build/three.min.js"
      ];

      let index = 0;

      function next() {
        if (window.THREE) return resolve();

        if (index >= urls.length) {
          reject(new Error("Three.js gagal dimuat"));
          return;
        }

        const script = document.createElement("script");
        script.src = urls[index++];
        script.onload = () => resolve();
        script.onerror = next;
        document.head.appendChild(script);
      }

      next();
    });
  }

  try {
    await loadThree();
  } catch (error) {
    document.getElementById("message").innerHTML =
      "<h1>GAGAL MEMUAT GAME</h1><p>Periksa koneksi internet lalu muat ulang halaman.</p>";
    return;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8bd5ff);
  scene.fog = new THREE.Fog(0x8bd5ff, 35, 115);

  const camera = new THREE.PerspectiveCamera(
    62, innerWidth / innerHeight, 0.1, 180
  );

  camera.position.set(0, 5.7, 10.5);
  camera.lookAt(0, 1, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;

  document.getElementById("game").appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x53627a, 2));

  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(-5, 12, 7);
  sun.castShadow = true;
  scene.add(sun);

  const material = (color) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.8 });

  // LINGKUNGAN
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 180),
    material(0x455b48)
  );

  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.12, -55);
  scene.add(ground);

  const lanes = [-2, 0, 2];
  const trackBits = [];

  for (let lane = -1; lane <= 1; lane++) {
    const x = lane * 2;

    for (const side of [-0.58, 0.58]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.18, 150),
        material(0x9ba8b6)
      );

      rail.position.set(x + side, 0.05, -55);
      scene.add(rail);
    }

    for (let z = 12; z > -140; z -= 2.2) {
      const sleeper = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.16, 0.38),
        material(0x574337)
      );

      sleeper.position.set(x, -0.01, z);
      scene.add(sleeper);
      trackBits.push(sleeper);
    }
  }

  // GEDUNG
  for (let i = 0; i < 34; i++) {
    const z = -i * 4.2 - 5;

    for (const side of [-1, 1]) {
      const x = side * (5.5 + Math.random() * 2);
      const h = 3 + Math.random() * 7;
      const w = 1.4 + Math.random() * 2;

      const building = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, 2.4),
        material([0x9bb2c8, 0x6c8799, 0xb8a58b, 0x718b75][i % 4])
      );

      building.position.set(x, h / 2, z);
      scene.add(building);
    }
  }

  // KARAKTER
  const player = new THREE.Group();
  scene.add(player);

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.95, 0.42),
    material(0x1678d2)
  );

  torso.position.y = 1.25;
  player.add(torso);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.31, 18, 14),
    material(0xf0b98b)
  );

  head.position.y = 2;
  player.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 10),
    material(0x202c40)
  );

  hair.position.y = 2.13;
  player.add(hair);

  const legs = [];

  for (const x of [-0.22, 0.22]) {
    const leg = new THREE.Group();
    leg.position.set(x, 0.83, 0);
    player.add(leg);
    legs.push(leg);

    const shin = new THREE.Mesh(
      new THREE.BoxGeometry(0.23, 0.7, 0.25),
      material(0x202c40)
    );

    shin.position.y = -0.25;
    leg.add(shin);

    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.16, 0.42),
      material(0xffffff)
    );

    shoe.position.set(0, -0.58, -0.08);
    leg.add(shoe);
  }

  for (const x of [-0.48, 0.48]) {
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.72, 0.22),
      material(0xf0b98b)
    );

    arm.position.set(x, 1.28, 0);
    player.add(arm);
  }

  player.position.set(0, 0, 5);

  // GAME VARIABLES
  const objects = [];

  let lane = 1;
  let score = 0;
  let coinCount = 0;
  let speed = 19;
  let running = false;
  let jumpY = 0;
  let jumpV = 0;
  let slideT = 0;
  let spawnTimer = 0;

  const scoreEl = document.getElementById("score");
  const coinsEl = document.getElementById("coins");
  const message = document.getElementById("message");
  const startBtn = document.getElementById("startBtn");

  const clock = new THREE.Clock();

  // RINTANGAN
  function makeObstacle(index, z, type) {
    const group = new THREE.Group();
    const x = lanes[index];

    if (type === "train") {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 2.7, 5.2),
        material(0x176b9a)
      );

      box.position.y = 1.35;
      group.add(box);

    } else if (type === "barrier") {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.85, 0.55),
        material(0xf08a27)
      );

      box.position.y = 0.43;
      group.add(box);

    } else {
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 0.22, 0.25),
        material(0xe94747)
      );

      beam.position.y = 1.15;
      group.add(beam);

      for (const sx of [-0.68, 0.68]) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 1.35, 0.18),
          material(0x333b4b)
        );

        post.position.set(sx, 0.65, 0);
        group.add(post);
      }
    }

    group.position.set(x, 0, z);
    scene.add(group);

    objects.push({
      mesh: group,
      type,
      hit: false
    });
  }

  // KOIN
  function makeCoin(index, z, y = 1.25) {
    const coin = new THREE.Mesh(
      new THREE.TorusGeometry(0.27, 0.09, 10, 20),
      new THREE.MeshStandardMaterial({
        color: 0xffcf28,
        metalness: 0.65,
        roughness: 0.25
      })
    );

    coin.position.set(lanes[index], y, z);
    coin.rotation.y = Math.PI / 2;

    scene.add(coin);

    objects.push({
      mesh: coin,
      type: "coin",
      hit: false
    });
  }

  // RESET GAME
  function reset() {
    for (const object of objects) {
      scene.remove(object.mesh);
    }

    objects.length = 0;

    lane = 1;
    score = 0;
    coinCount = 0;
    speed = 19;
    spawnTimer = 0.6;
    jumpY = 0;
    jumpV = 0;
    slideT = 0;

    player.position.set(0, 0, 5);
    player.scale.set(1, 1, 1);

    scoreEl.textContent = 0;
    coinsEl.textContent = 0;
  }

  function startGame() {
    reset();
    running = true;
    message.classList.add("hidden");
    clock.getDelta();
  }

  function gameOver() {
    running = false;

    message.innerHTML = `
      <h1>GAME OVER</h1>
      <p>Skor: ${Math.floor(score)}</p>
      <p>Koin: ${coinCount}</p>
      <button id="againBtn">MAIN LAGI</button>
    `;

    message.classList.remove("hidden");

    document.getElementById("againBtn").onclick = startGame;
  }

  // KONTROL
  function move(dir) {
    if (!running) return;
    lane = Math.max(0, Math.min(2, lane + dir));
  }

  function jump() {
    if (running && jumpY <= 0.02 && slideT <= 0) {
      jumpV = 8.2;
    }
  }

  function slide() {
    if (running && jumpY < 0.2) {
      slideT = 0.7;
    }
  }

  function action(key) {
    if (key === "left") move(-1);
    if (key === "right") move(1);
    if (key === "jump") jump();
    if (key === "slide") slide();
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a") action("left");
    if (e.key === "ArrowRight" || e.key === "d") action("right");
    if (e.key === "ArrowUp" || e.key === "w" || e.key === " ") action("jump");
    if (e.key === "ArrowDown" || e.key === "s") action("slide");
  });

  [
    ["leftBtn", "left"],
    ["rightBtn", "right"],
    ["jumpBtn", "jump"],
    ["slideBtn", "slide"]
  ].forEach(([id, key]) => {
    document.getElementById(id).addEventListener("pointerdown", (e) => {
      e.preventDefault();
      action(key);
    });
  });

  // SWIPE HP
  let startX = 0;
  let startY = 0;

  renderer.domElement.addEventListener("touchstart", (e) => {
    startX = e.changedTouches[0].clientX;
    startY = e.changedTouches[0].clientY;
  }, { passive: true });

  renderer.domElement.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      action(dx > 0 ? "right" : "left");
    } else {
      action(dy < 0 ? "jump" : "slide");
    }
  }, { passive: true });

  startBtn.onclick = startGame;

  // SPAWN RINTANGAN DAN KOIN
  function spawnPattern() {
    const l = Math.floor(Math.random() * 3);
    const types = ["train", "barrier", "gate"];

    makeObstacle(
      l,
      -90,
      types[Math.floor(Math.random() * types.length)]
    );

    if (Math.random() < 0.75) {
      const cl = Math.floor(Math.random() * 3);

      for (let i = 0; i < 5; i++) {
        makeCoin(cl, -80 - i * 2.4);
      }
    }
  }

  // GAME LOOP
  function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.04);

    if (running) {
      score += dt * speed * 0.55;
      speed = Math.min(31, 19 + score / 500);

      scoreEl.textContent = Math.floor(score);

      spawnTimer -= dt;

      if (spawnTimer <= 0) {
        spawnPattern();
        spawnTimer = Math.max(0.85, 1.55 - (speed - 19) * 0.035);
      }

      const targetX = lanes[lane];

      player.position.x +=
        (targetX - player.position.x) * Math.min(1, dt * 13);

      // LOMPAT
      if (jumpY > 0 || jumpV > 0) {
        jumpV -= 22 * dt;
        jumpY = Math.max(0, jumpY + jumpV * dt);

        if (jumpY === 0) jumpV = 0;
      }

      // SLIDING
      if (slideT > 0) slideT -= dt;

      player.position.y = jumpY;
      player.scale.y = slideT > 0 ? 0.55 : 1;

      if (slideT > 0) {
        player.position.y -= 0.22;
      }

      // ANIMASI LARI
      const run = Math.sin(performance.now() * 0.018);

      legs[0].rotation.x = run * 0.65;
      legs[1].rotation.x = -run * 0.65;

      // UPDATE OBJEK
      for (let i = objects.length - 1; i >= 0; i--) {
        const o = objects[i];

        o.mesh.position.z += speed * dt;

        if (o.type === "coin") {
          o.mesh.rotation.z += dt * 4;
        }

        // AMBIL KOIN
        if (
          o.type === "coin" &&
          !o.hit &&
          Math.abs(o.mesh.position.z - player.position.z) < 1 &&
          Math.abs(o.mesh.position.x - player.position.x) < 0.8
        ) {
          o.hit = true;
          coinCount++;
          coinsEl.textContent = coinCount;

          scene.remove(o.mesh);
          objects.splice(i, 1);
          continue;
        }

        // TABRAKAN
        if (
          o.type !== "coin" &&
          !o.hit &&
          o.mesh.position.z > 3.8 &&
          o.mesh.position.z < 6.2 &&
          Math.abs(o.mesh.position.x - player.position.x) < 1.05
        ) {
          const safe =
            (o.type === "barrier" && jumpY > 0.85) ||
            (o.type === "gate" && slideT > 0);

          if (!safe) {
            o.hit = true;
            gameOver();
            break;
          }
        }

        if (o.mesh.position.z > 14) {
          scene.remove(o.mesh);
          objects.splice(i, 1);
        }
      }

      // REL BERGERAK
      for (const s of trackBits) {
        s.position.z += speed * dt;

        if (s.position.z > 14) {
          s.position.z -= 154;
        }
      }

      camera.position.x +=
        (player.position.x * 0.18 - camera.position.x) * dt * 2;

      camera.lookAt(player.position.x * 0.12, 1.1, -3);
    }

    renderer.render(scene, camera);
  }

  animate();

  window.addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

})();
