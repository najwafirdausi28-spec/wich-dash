(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const overlay = document.getElementById('overlay');
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');

  // Elemen fisika
  const velEl = document.getElementById('velocity');
  const epEl = document.getElementById('ep');
  const ekEl = document.getElementById('ek');
  const gEl = document.getElementById('gravity');

  let W = 900, H = 480;
  canvas.width = W;
  canvas.height = H;

  const groundY = H - 48;
  const g = 9.8; // gravitasi bumi (m/s^2)
  gEl.textContent = g.toFixed(1);

  const player = {
    x: 130,
    y: groundY - 60,
    w: 60,
    h: 60,
    vy: 0,
    jumpPower: -13,
    gravity: 0.6,
    grounded: true,
    doubleJump: false,
    color: '#b26aff',
    mass: 1.5
  };

  const obstacles = [];
  let score = 0;
  let best = parseInt(localStorage.getItem('witchdash_best') || '0', 10);
  bestEl.textContent = `Best: ${best}`;
  let gameRunning = false, gameOver = false;
  let spawnTimer = 0, spawnInterval = 80, speed = 4;

  // 🔹 Muat gambar
  const witchImg = new Image();
  witchImg.src = "penyihir.png";

  const starImg = new Image();
  starImg.src = "bintang.png";

  // 🔹 Tambahan awan
  const awanImg = new Image();
  awanImg.src = "cloud.png"; // pastikan nama file sama persis

  // 🔹 Elemen tambahan visual
  const starsBg = Array.from({ length: 60 }, () => ({
    x: Math.random() * W,
    y: Math.random() * (H - 100),
    r: Math.random() * 2 + 1,
    alpha: Math.random(),
    speed: Math.random() * 0.02 + 0.01
  }));

  const clouds = Array.from({ length: 3 }, () => ({
    x: Math.random() * W,
    y: 40 + Math.random() * 120,
    w: 150 + Math.random() * 80,
    h: 60 + Math.random() * 20,
    speed: 0.3 + Math.random() * 0.2
  }));

  // Input
  window.addEventListener('keydown', e => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      jump();
      e.preventDefault();
    }
  });
  canvas.addEventListener('pointerdown', jump);

  function jump() {
    if (player.grounded) {
      player.vy = player.jumpPower;
      player.grounded = false;
      player.doubleJump = true;
    } else if (player.doubleJump) {
      player.vy = player.jumpPower * 0.8;
      player.doubleJump = false;
    }
  }

  function startGame() {
    score = 0;
    obstacles.length = 0;
    player.y = groundY - player.h;
    player.vy = 0;
    player.grounded = true;
    gameOver = false;
    overlay.classList.add('hidden');
    gameRunning = true;
    loop();
  }

  function endGame() {
    gameRunning = false;
    gameOver = true;
    overlay.classList.remove('hidden');
    overlay.querySelector('#overlay-title').textContent = 'Game Over';
    overlay.querySelector('#overlay-msg').textContent = `Score: ${score}`;
    startBtn.classList.add('hidden');
    restartBtn.classList.remove('hidden');
    if (score > best) {
      best = score;
      localStorage.setItem('witchdash_best', best);
      bestEl.textContent = `Best: ${best}`;
    }
  }

  startBtn.onclick = startGame;
  restartBtn.onclick = startGame;

  // 🔹 Fisika
  function updatePhysics() {
    player.vy += player.gravity;
    player.y += player.vy;

    if (player.y + player.h >= groundY) {
      player.y = groundY - player.h;
      player.vy = 0;
      player.grounded = true;
      player.doubleJump = false;
    }

    const velocity_m = player.vy * 0.5;
    const height_m = (groundY - player.y) * 0.05;
    const Ep = player.mass * g * height_m;
    const Ek = 0.5 * player.mass * velocity_m ** 2;

    velEl.textContent = velocity_m.toFixed(2);
    epEl.textContent = Ep.toFixed(2);
    ekEl.textContent = Ek.toFixed(2);
  }

  function updateObstacles() {
    spawnTimer++;
    if (spawnTimer > spawnInterval) {
      spawnTimer = 0;
      const h = Math.random() < 0.5 ? 40 : 80;
      obstacles.push({
        x: W + 20,
        y: groundY - h,
        w: 40,
        h,
        passed: false
      });
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const ob = obstacles[i];
      ob.x -= speed;
      if (!ob.passed && ob.x + ob.w < player.x) {
        score++;
        scoreEl.textContent = `Score: ${score}`;
        ob.passed = true;
      }
      if (ob.x + ob.w < 0) obstacles.splice(i, 1);
      if (rectsIntersect(player, ob)) endGame();
    }
  }

  function rectsIntersect(a, b) {
    return !(a.x + a.w < b.x || a.x > b.x + b.w || a.y + a.h < b.y || a.y > b.y + b.h);
  }

  // 🔹 Latar belakang dinamis (ubah awan jadi gambar)
  function drawBackground() {
    // Langit gradasi
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#1a0033');
    grad.addColorStop(1, '#0b001a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Bintang
    starsBg.forEach(star => {
      star.alpha += star.speed * (Math.random() > 0.5 ? 1 : -1);
      if (star.alpha < 0.2) star.alpha = 0.2;
      if (star.alpha > 1) star.alpha = 1;
      ctx.globalAlpha = star.alpha;
      ctx.fillStyle = '#fff7b0';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.globalAlpha = 1;

    // 🔹 Gambar awan pakai file gambar
    clouds.forEach(c => {
      c.x -= c.speed;
      if (c.x + c.w < 0) c.x = W + Math.random() * 200;
      ctx.drawImage(awanImg, c.x, c.y, c.w, c.h);
    });
  }

  function draw() {
    drawBackground();

    ctx.fillStyle = '#0e0b14';
    ctx.fillRect(0, groundY, W, H - groundY);

    ctx.drawImage(witchImg, player.x, player.y, player.w, player.h);

    for (const ob of obstacles) {
      ctx.drawImage(starImg, ob.x, ob.y, ob.w, ob.h);
    }
  }

  function loop() {
    if (!gameRunning) return;
    updatePhysics();
    updateObstacles();
    draw();
    requestAnimationFrame(loop);
  }

  overlay.classList.remove('hidden');
})();
