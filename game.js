(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // UI Elements
  const hud = document.getElementById('hud');
  const scoreVal = document.getElementById('scoreVal');
  const bestHudVal = document.getElementById('bestHudVal');
  const bestTitleVal = document.getElementById('bestTitleVal');
  const hullPips = document.getElementById('hullPips');
  const dashFill = document.getElementById('dashFill');
  const empFill = document.getElementById('empFill');
  const waveVal = document.getElementById('waveVal');
  const comboBadge = document.getElementById('comboBadge');
  const comboVal = document.getElementById('comboVal');
  const comboFill = document.getElementById('comboFill');
  const bossHud = document.getElementById('bossHud');
  const bossFill = document.getElementById('bossFill');
  const powerupStrip = document.getElementById('powerupStrip');
  const banner = document.getElementById('banner');
  const bannerSub = document.getElementById('bannerSub');
  const bannerTitle = document.getElementById('bannerTitle');

  const titleOverlay = document.getElementById('titleOverlay');
  const pauseOverlay = document.getElementById('pauseOverlay');
  const gameOverOverlay = document.getElementById('gameOverOverlay');
  const posterModal = document.getElementById('posterModal');

  const playBtn = document.getElementById('playBtn');
  const posterBtn = document.getElementById('posterBtn');
  const posterThumbCard = document.getElementById('posterThumbCard');
  const closePosterBtn = document.getElementById('closePosterBtn');
  const resumeBtn = document.getElementById('resumeBtn');
  const restartPauseBtn = document.getElementById('restartPauseBtn');
  const menuPauseBtn = document.getElementById('menuPauseBtn');
  const retryBtn = document.getElementById('retryBtn');
  const menuOverBtn = document.getElementById('menuOverBtn');
  const muteBtn = document.getElementById('muteBtn');
  const pauseBtn = document.getElementById('pauseBtn');
  const dashBtn = document.getElementById('dashBtn');
  const empBtn = document.getElementById('empBtn');

  const finalScoreVal = document.getElementById('finalScoreVal');
  const finalBestVal = document.getElementById('finalBestVal');
  const finalWaveVal = document.getElementById('finalWaveVal');
  const finalComboVal = document.getElementById('finalComboVal');
  const newRecordBadge = document.getElementById('newRecordBadge');

  const BEST_KEY = 'astral_blade_starstorm_best_v1';

  // Resize handling
  let W = 1280;
  let H = 720;
  let DPR = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  // Procedural Web Audio Engine
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastShot = 0;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      muteBtn.textContent = this.muted ? '🔇' : '🔊';
      return this.muted;
    }

    tone(type, freqStart, freqEnd, duration, volume = 0.08, delay = 0) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(30, freqStart), t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t + duration);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(volume, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    }

    noise(duration, volume = 0.08, cutoff = 1100) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, len, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const gain = this.ctx.createGain();
      const t = this.ctx.currentTime;
      gain.gain.setValueAtTime(volume, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(t);
    }

    shoot(spread = false) {
      const now = performance.now();
      if (now - this.lastShot < 55) return;
      this.lastShot = now;
      this.tone('triangle', spread ? 880 : 740, 210, 0.075, 0.045);
    }

    hit() {
      this.tone('square', 360, 140, 0.05, 0.035);
    }

    explode(big = false) {
      this.noise(big ? 0.45 : 0.2, big ? 0.14 : 0.075, big ? 750 : 1200);
      this.tone('sawtooth', big ? 170 : 210, 42, big ? 0.36 : 0.16, big ? 0.12 : 0.06);
    }

    dash() {
      this.tone('sawtooth', 240, 960, 0.18, 0.07);
      this.tone('sine', 960, 320, 0.22, 0.06, 0.06);
      this.noise(0.16, 0.06, 2200);
    }

    nova() {
      this.tone('sine', 520, 58, 0.55, 0.16);
      this.tone('triangle', 1200, 160, 0.42, 0.1);
      this.noise(0.45, 0.12, 1600);
    }

    pickup() {
      this.tone('sine', 520, 780, 0.09, 0.07);
      this.tone('sine', 780, 1180, 0.12, 0.07, 0.07);
    }

    gem(combo) {
      const pitch = Math.min(1300, 460 + combo * 55);
      this.tone('sine', pitch, pitch * 1.28, 0.07, 0.035);
    }

    damage() {
      this.noise(0.26, 0.12, 600);
      this.tone('sawtooth', 180, 55, 0.28, 0.12);
    }

    bossAlert() {
      this.tone('sawtooth', 190, 290, 0.28, 0.09, 0);
      this.tone('sawtooth', 190, 290, 0.28, 0.09, 0.34);
      this.tone('sawtooth', 220, 380, 0.42, 0.1, 0.68);
    }

    waveClear() {
      this.tone('triangle', 440, 440, 0.14, 0.07, 0);
      this.tone('triangle', 554, 554, 0.14, 0.07, 0.11);
      this.tone('triangle', 659, 659, 0.22, 0.08, 0.22);
      this.tone('sine', 880, 880, 0.32, 0.08, 0.33);
    }
  }

  const sfx = new SoundEngine();

  // Utility helpers
  const rand = (min, max) => min + Math.random() * (max - min);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const distSq = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;

  function loadBest() {
    try {
      return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;
    } catch {
      return 0;
    }
  }

  function saveBest(val) {
    try {
      localStorage.setItem(BEST_KEY, String(val));
    } catch {
      // ignore storage failure
    }
  }

  // Background Starfield & Nebulae
  const stars = [];
  const nebulae = [];

  function initBackdrop() {
    stars.length = 0;
    for (let i = 0; i < 160; i++) {
      const layer = i % 3;
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: layer === 0 ? rand(0.6, 1.2) : layer === 1 ? rand(1.1, 1.8) : rand(1.6, 2.5),
        speed: layer === 0 ? 22 : layer === 1 ? 58 : 118,
        alpha: rand(0.35, 0.95),
        hue: Math.random() < 0.25 ? '#9deeff' : Math.random() < 0.18 ? '#ffd88a' : '#eef5ff',
        twinkle: Math.random() * Math.PI * 2,
      });
    }

    nebulae.length = 0;
    const palette = [
      'rgba(50, 110, 255, 0.14)',
      'rgba(155, 70, 255, 0.12)',
      'rgba(32, 220, 240, 0.10)',
      'rgba(255, 165, 65, 0.09)',
    ];
    for (let i = 0; i < 7; i++) {
      nebulae.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: rand(190, 380),
        speed: rand(10, 24),
        color: palette[i % palette.length],
      });
    }
  }
  initBackdrop();

  // Game State
  let mode = 'title'; // 'title' | 'playing' | 'paused' | 'gameover'
  let bestScore = loadBest();
  bestTitleVal.textContent = bestScore.toLocaleString();
  bestHudVal.textContent = bestScore.toLocaleString();

  let score = 0;
  let wave = 1;
  let waveSpawnQueue = 0;
  let waveTimer = 0;
  let spawnTimer = 0;
  let combo = 1;
  let maxCombo = 1;
  let comboTimer = 0;
  let shakeMag = 0;
  let hitStop = 0;
  let flashAlpha = 0;
  let bannerTimer = 0;
  let time = 0;

  // Player
  const player = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    r: 17,
    hull: 5,
    maxHull: 5,
    shield: false,
    invuln: 0,
    fireCooldown: 0,
    dashCooldown: 0,
    dashMaxCooldown: 2.3,
    dashTimer: 0,
    dashDirX: 0,
    dashDirY: -1,
    empCharge: 45,
    spreadTimer: 0,
    rapidTimer: 0,
    magnetTimer: 0,
    tilt: 0,
    trail: [],
  };

  // Entities
  let bullets = [];
  let enemyBullets = [];
  let enemies = [];
  let particles = [];
  let shockwaves = [];
  let gems = [];
  let powerups = [];
  let floatTexts = [];
  let boss = null;

  // Input State
  const keys = new Set();
  const pointer = { active: false, x: W / 2, y: H * 0.78, down: false };

  function resetPlayer() {
    player.x = W / 2;
    player.y = H * 0.78;
    player.vx = 0;
    player.vy = 0;
    player.hull = player.maxHull;
    player.shield = false;
    player.invuln = 1.0;
    player.fireCooldown = 0;
    player.dashCooldown = 0;
    player.dashTimer = 0;
    player.dashDirX = 0;
    player.dashDirY = -1;
    player.empCharge = 50;
    player.spreadTimer = 0;
    player.rapidTimer = 0;
    player.magnetTimer = 0;
    player.tilt = 0;
    player.trail = [];
  }

  function showBanner(sub, title, duration = 2.1) {
    bannerSub.textContent = sub;
    bannerTitle.textContent = title;
    banner.classList.remove('hidden');
    banner.style.animation = 'none';
    void banner.offsetWidth;
    banner.style.animation = '';
    bannerTimer = duration;
  }

  function startSector(num) {
    wave = num;
    waveVal.textContent = String(wave);
    boss = null;
    bossHud.classList.add('hidden');
    spawnTimer = 0.6;
    if (wave % 3 === 0) {
      waveSpawnQueue = 0;
      showBanner('WARNING • APEX THREAT', 'SOLAR LEVIATHAN', 2.8);
      sfx.bossAlert();
      setTimeout(() => {
        if (mode === 'playing' && wave === num && !boss) spawnBoss(num);
      }, 1100);
    } else {
      waveSpawnQueue = 9 + wave * 4;
      showBanner(num === 1 ? 'MISSION START' : 'SECTOR CLEARED', `SECTOR ${wave}`, 2.1);
      if (num > 1) sfx.waveClear();
    }
  }

  function startGame() {
    sfx.unlock();
    mode = 'playing';
    score = 0;
    combo = 1;
    maxCombo = 1;
    comboTimer = 0;
    shakeMag = 0;
    hitStop = 0;
    flashAlpha = 0;
    bullets = [];
    enemyBullets = [];
    enemies = [];
    particles = [];
    shockwaves = [];
    gems = [];
    powerups = [];
    floatTexts = [];
    boss = null;
    resetPlayer();
    titleOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    posterModal.classList.add('hidden');
    hud.classList.remove('hidden');
    renderHull();
    updateHud();
    startSector(1);
  }

  function togglePause() {
    if (mode === 'playing') {
      mode = 'paused';
      pauseOverlay.classList.remove('hidden');
    } else if (mode === 'paused') {
      mode = 'playing';
      pauseOverlay.classList.add('hidden');
    }
  }

  function returnToMenu() {
    mode = 'title';
    boss = null;
    bossHud.classList.add('hidden');
    hud.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    gameOverOverlay.classList.add('hidden');
    banner.classList.add('hidden');
    titleOverlay.classList.remove('hidden');
    bestTitleVal.textContent = bestScore.toLocaleString();
  }

  function gameOver() {
    mode = 'gameover';
    bossHud.classList.add('hidden');
    const isNew = score > bestScore;
    if (isNew) {
      bestScore = score;
      saveBest(bestScore);
    }
    bestTitleVal.textContent = bestScore.toLocaleString();
    bestHudVal.textContent = bestScore.toLocaleString();
    finalScoreVal.textContent = score.toLocaleString();
    finalBestVal.textContent = bestScore.toLocaleString();
    finalWaveVal.textContent = String(wave);
    finalComboVal.textContent = `x${maxCombo}`;
    newRecordBadge.classList.toggle('hidden', !isNew);
    gameOverOverlay.classList.remove('hidden');
    sfx.explode(true);
    spawnExplosion(player.x, player.y, '#3bf0ff', 42, 340);
    spawnExplosion(player.x, player.y, '#ffcf56', 28, 260);
    spawnShockwave(player.x, player.y, 190, '#ffcf56');
  }

  // Controls
  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    keys.add(code);
    if (mode === 'playing') {
      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyX') triggerDash();
      if (code === 'KeyE' || code === 'KeyQ') triggerNova();
      if (code === 'KeyP' || code === 'Escape') togglePause();
    } else if (mode === 'paused') {
      if (code === 'KeyP' || code === 'Escape') togglePause();
    } else if (mode === 'gameover') {
      if (code === 'KeyR' || code === 'Enter' || code === 'Space') startGame();
    } else if (mode === 'title') {
      if (code === 'Escape' && !posterModal.classList.contains('hidden')) {
        posterModal.classList.add('hidden');
      }
    }
    if (code === 'KeyM') sfx.toggleMute();
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
  });

  canvas.addEventListener('pointerdown', (e) => {
    sfx.unlock();
    if (e.button === 2) {
      if (mode === 'playing') triggerDash();
      return;
    }
    pointer.active = true;
    pointer.down = true;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  });

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || pointer.down) {
      pointer.active = true;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    }
  });

  window.addEventListener('pointerup', () => {
    pointer.down = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Buttons
  playBtn.addEventListener('click', startGame);
  retryBtn.addEventListener('click', startGame);
  resumeBtn.addEventListener('click', togglePause);
  restartPauseBtn.addEventListener('click', startGame);
  menuPauseBtn.addEventListener('click', returnToMenu);
  menuOverBtn.addEventListener('click', returnToMenu);
  pauseBtn.addEventListener('click', togglePause);
  muteBtn.addEventListener('click', () => {
    sfx.unlock();
    sfx.toggleMute();
  });
  dashBtn.addEventListener('click', () => {
    sfx.unlock();
    if (mode === 'playing') triggerDash();
  });
  empBtn.addEventListener('click', () => {
    sfx.unlock();
    if (mode === 'playing') triggerNova();
  });
  posterBtn.addEventListener('click', () => posterModal.classList.remove('hidden'));
  posterThumbCard.addEventListener('click', () => posterModal.classList.remove('hidden'));
  closePosterBtn.addEventListener('click', () => posterModal.classList.add('hidden'));
  posterModal.addEventListener('click', (e) => {
    if (e.target === posterModal) posterModal.classList.add('hidden');
  });

  // Combat Actions
  function triggerDash() {
    if (player.dashCooldown > 0 || player.dashTimer > 0) return;
    let dx = 0;
    let dy = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
    if (dx === 0 && dy === 0) {
      if (Math.hypot(player.vx, player.vy) > 40) {
        dx = player.vx;
        dy = player.vy;
      } else {
        dy = -1;
      }
    }
    const len = Math.hypot(dx, dy) || 1;
    player.dashDirX = dx / len;
    player.dashDirY = dy / len;
    player.dashTimer = 0.24;
    player.dashCooldown = player.dashMaxCooldown;
    player.invuln = Math.max(player.invuln, 0.34);
    shakeMag = Math.max(shakeMag, 8);
    spawnShockwave(player.x, player.y, 92, '#ffcf56');
    spawnExplosion(player.x, player.y, '#ffcf56', 14, 180);
    sfx.dash();
  }

  function triggerNova() {
    if (player.empCharge < 100) return;
    player.empCharge = 0;
    flashAlpha = 0.42;
    shakeMag = Math.max(shakeMag, 18);
    hitStop = 0.05;
    spawnShockwave(player.x, player.y, Math.max(W, H) * 0.72, '#3bf0ff');
    spawnShockwave(player.x, player.y, Math.max(W, H) * 0.45, '#ffcf56');
    sfx.nova();
    addFloatText(player.x, player.y - 36, 'STARSTORM NOVA!', '#3bf0ff', 22);

    // Vaporize enemy bullets into gems!
    for (const b of enemyBullets) {
      spawnGem(b.x, b.y, 1);
      spawnExplosion(b.x, b.y, '#3bf0ff', 3, 90);
    }
    enemyBullets = [];

    // Damage all enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      damageEnemy(e, 90, true);
    }
    if (boss) {
      damageBoss(160);
    }
  }

  // Spawners
  function spawnEnemy() {
    const roll = Math.random();
    let type = 'shard';
    if (wave >= 2 && roll > 0.72) type = 'prism';
    else if (wave >= 1 && roll > 0.56) type = 'asteroid';
    if (wave >= 3 && roll > 0.86) type = 'viper';

    const x = rand(56, W - 56);
    if (type === 'shard') {
      enemies.push({
        type,
        x,
        y: -36,
        r: 18,
        hp: 16 + wave * 4,
        maxHp: 16 + wave * 4,
        speed: rand(120, 175) + wave * 8,
        phase: Math.random() * Math.PI * 2,
        amp: rand(42, 95),
        baseX: x,
        fireCd: rand(1.1, 2.2),
        score: 120,
        rot: 0,
      });
    } else if (type === 'asteroid') {
      const size = rand(22, 34);
      enemies.push({
        type,
        x,
        y: -48,
        r: size,
        hp: Math.floor(size * 1.4) + wave * 3,
        maxHp: Math.floor(size * 1.4) + wave * 3,
        vx: rand(-34, 34),
        vy: rand(68, 118) + wave * 4,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: rand(-1.9, 1.9),
        score: 150,
        verts: Array.from({ length: 8 }, (_, idx) => {
          const ang = (idx / 8) * Math.PI * 2;
          const rad = size * rand(0.76, 1.12);
          return { x: Math.cos(ang) * rad, y: Math.sin(ang) * rad };
        }),
      });
    } else if (type === 'prism') {
      enemies.push({
        type,
        x: rand(90, W - 90),
        y: -44,
        targetY: rand(95, Math.min(260, H * 0.34)),
        r: 22,
        hp: 44 + wave * 8,
        maxHp: 44 + wave * 8,
        fireCd: rand(1.0, 1.7),
        phase: Math.random() * Math.PI * 2,
        rot: 0,
        score: 260,
      });
    } else if (type === 'viper') {
      enemies.push({
        type,
        x: rand(70, W - 70),
        y: -40,
        r: 18,
        hp: 30 + wave * 6,
        maxHp: 30 + wave * 6,
        state: 'aim',
        stateTimer: 1.15,
        vx: 0,
        vy: 150,
        aimAngle: Math.PI / 2,
        score: 280,
      });
    }
  }

  function spawnBoss(sectorNum) {
    const tier = Math.floor(sectorNum / 3);
    const maxHp = 620 + tier * 380;
    boss = {
      x: W / 2,
      y: -110,
      targetY: Math.min(165, H * 0.24),
      r: 58,
      hp: maxHp,
      maxHp,
      phase: 0,
      rot: 0,
      fireCd: 1.2,
      patternIdx: 0,
      flash: 0,
      tier,
    };
    bossHud.classList.remove('hidden');
    bossFill.style.width = '100%';
  }

  function spawnGem(x, y, value = 1) {
    gems.push({
      x,
      y,
      vx: rand(-90, 90),
      vy: rand(-110, -20),
      value,
      life: 8.5,
      r: value > 1 ? 8 : 6,
    });
  }

  function maybeDropPowerup(x, y, force = false) {
    if (!force && Math.random() > 0.14) return;
    const pool = ['spread', 'rapid', 'shield', 'magnet'];
    if (player.hull < player.maxHull) pool.push('repair', 'repair');
    const kind = pool[Math.floor(Math.random() * pool.length)];
    powerups.push({
      x,
      y,
      vy: 78,
      kind,
      r: 15,
      phase: Math.random() * Math.PI * 2,
    });
  }

  function spawnExplosion(x, y, color, count = 16, speed = 220) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = rand(speed * 0.22, speed);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: rand(0.28, 0.72),
        maxLife: 0.72,
        r: rand(1.8, 4.6),
        color,
      });
    }
  }

  function spawnShockwave(x, y, maxR, color) {
    shockwaves.push({ x, y, r: 8, maxR, color, life: 1 });
  }

  function addFloatText(x, y, text, color = '#ffe58a', size = 15) {
    floatTexts.push({ x, y, text, color, size, life: 0.9, maxLife: 0.9 });
  }

  function firePlayerWeapon() {
    const spreadActive = player.spreadTimer > 0;
    const speed = 940;
    const y0 = player.y - 22;

    if (spreadActive) {
      const angles = [-0.26, -0.12, 0, 0.12, 0.26];
      angles.forEach((a, idx) => {
        bullets.push({
          x: player.x + (idx - 2) * 7,
          y: y0 + Math.abs(idx - 2) * 4,
          vx: Math.sin(a) * speed,
          vy: -Math.cos(a) * speed,
          dmg: idx === 2 ? 16 : 12,
          r: 4.5,
          color: idx === 2 ? '#ffcf56' : '#3bf0ff',
        });
      });
    } else {
      bullets.push(
        { x: player.x - 10, y: y0, vx: 0, vy: -speed, dmg: 12, r: 4, color: '#3bf0ff' },
        { x: player.x + 10, y: y0, vx: 0, vy: -speed, dmg: 12, r: 4, color: '#3bf0ff' }
      );
    }
    sfx.shoot(spreadActive);
  }

  function addScore(base, x, y) {
    const pts = Math.round(base * combo);
    score += pts;
    combo = Math.min(12, combo + 1);
    maxCombo = Math.max(maxCombo, combo);
    comboTimer = 3.2;
    player.empCharge = Math.min(100, player.empCharge + 4.5);
    player.dashCooldown = Math.max(0, player.dashCooldown - 0.14);
    if (score > bestScore) {
      bestScore = score;
      bestHudVal.textContent = bestScore.toLocaleString();
    }
    if (x !== undefined) addFloatText(x, y, `+${pts}`, combo >= 6 ? '#ffe27c' : '#8ef7ff', 14);
  }

  function damageEnemy(e, amount, fromNova = false) {
    e.hp -= amount;
    e.hitFlash = 0.09;
    if (e.hp > 0) {
      sfx.hit();
      return false;
    }
    const idx = enemies.indexOf(e);
    if (idx !== -1) enemies.splice(idx, 1);

    const col = e.type === 'asteroid' ? '#ffae5c' : e.type === 'prism' ? '#b37dff' : e.type === 'viper' ? '#ff4c6d' : '#3bf0ff';
    spawnExplosion(e.x, e.y, col, e.type === 'prism' ? 24 : 16, 230);
    spawnExplosion(e.x, e.y, '#ffea9e', 8, 170);
    spawnShockwave(e.x, e.y, e.r * 2.5, col);
    sfx.explode(e.type === 'prism' || e.type === 'viper');
    shakeMag = Math.max(shakeMag, e.type === 'prism' ? 7 : 4.5);
    if (!fromNova) addScore(e.score, e.x, e.y);
    else {
      score += Math.round(e.score * combo);
      if (score > bestScore) bestScore = score;
    }

    const gemCount = e.type === 'prism' || e.type === 'viper' ? 3 : 2;
    for (let g = 0; g < gemCount; g++) spawnGem(e.x, e.y, 1);
    maybeDropPowerup(e.x, e.y);
    return true;
  }

  function damageBoss(amount) {
    if (!boss) return;
    boss.hp -= amount;
    boss.flash = 0.08;
    if (boss.hp <= 0) {
      const bx = boss.x;
      const by = boss.y;
      boss = null;
      bossHud.classList.add('hidden');
      score += Math.round((1500 + wave * 450) * Math.max(1, combo * 0.5));
      if (score > bestScore) {
        bestScore = score;
        saveBest(bestScore);
      }
      flashAlpha = 0.55;
      shakeMag = 24;
      hitStop = 0.08;
      spawnExplosion(bx, by, '#ffcf56', 65, 390);
      spawnExplosion(bx, by, '#3bf0ff', 48, 340);
      spawnExplosion(bx, by, '#ff4c6d', 36, 290);
      spawnShockwave(bx, by, 320, '#ffcf56');
      spawnShockwave(bx, by, 210, '#3bf0ff');
      sfx.explode(true);
      sfx.nova();
      enemyBullets = [];
      for (let i = 0; i < 16; i++) spawnGem(bx + rand(-30, 30), by + rand(-30, 30), 2);
      maybeDropPowerup(bx - 28, by, true);
      maybeDropPowerup(bx + 28, by, true);
      addFloatText(bx, by, 'LEVIATHAN DEFEATED!', '#ffe27c', 26);
      waveTimer = 2.6;
    } else {
      bossFill.style.width = `${clamp((boss.hp / boss.maxHp) * 100, 0, 100)}%`;
    }
  }

  function hurtPlayer() {
    if (player.invuln > 0 || player.dashTimer > 0 || mode !== 'playing') return;
    if (player.shield) {
      player.shield = false;
      player.invuln = 1.05;
      shakeMag = 10;
      spawnShockwave(player.x, player.y, 110, '#3bf0ff');
      spawnExplosion(player.x, player.y, '#3bf0ff', 22, 220);
      addFloatText(player.x, player.y - 26, 'SHIELD BROKEN', '#3bf0ff', 16);
      sfx.damage();
      return;
    }
    player.hull -= 1;
    player.invuln = 1.35;
    combo = 1;
    comboTimer = 0;
    shakeMag = 15;
    flashAlpha = 0.28;
    hitStop = 0.05;
    spawnExplosion(player.x, player.y, '#ff4c6d', 24, 240);
    spawnShockwave(player.x, player.y, 95, '#ff4c6d');
    sfx.damage();
    renderHull();
    if (player.hull <= 0) {
      gameOver();
    }
  }

  function applyPowerup(kind) {
    sfx.pickup();
    if (kind === 'spread') {
      player.spreadTimer = Math.max(player.spreadTimer, 9.5);
      addFloatText(player.x, player.y - 28, 'PENTA SPREAD!', '#ffcf56', 17);
    } else if (kind === 'rapid') {
      player.rapidTimer = Math.max(player.rapidTimer, 9.5);
      addFloatText(player.x, player.y - 28, 'HYPER FIRE!', '#ff7b4a', 17);
    } else if (kind === 'shield') {
      player.shield = true;
      addFloatText(player.x, player.y - 28, 'AEGIS SHIELD!', '#3bf0ff', 17);
    } else if (kind === 'magnet') {
      player.magnetTimer = Math.max(player.magnetTimer, 10.5);
      addFloatText(player.x, player.y - 28, 'CORE MAGNET!', '#c483ff', 17);
    } else if (kind === 'repair') {
      player.hull = Math.min(player.maxHull, player.hull + 1);
      renderHull();
      addFloatText(player.x, player.y - 28, 'HULL REPAIRED', '#6effa6', 17);
    }
  }

  function renderHull() {
    hullPips.innerHTML = '';
    for (let i = 0; i < player.maxHull; i++) {
      const pip = document.createElement('div');
      pip.className = `hull-pip${i < player.hull ? ' active' : ''}`;
      hullPips.appendChild(pip);
    }
  }

  function updateHud() {
    scoreVal.textContent = score.toLocaleString();
    bestHudVal.textContent = bestScore.toLocaleString();

    const dashReadyPct = clamp((1 - player.dashCooldown / player.dashMaxCooldown) * 100, 0, 100);
    dashFill.style.width = `${dashReadyPct}%`;
    dashFill.classList.toggle('ready', dashReadyPct >= 99.9);
    dashBtn.classList.toggle('ready', dashReadyPct >= 99.9);
    dashBtn.classList.toggle('cooldown', dashReadyPct < 99.9);

    empFill.style.width = `${player.empCharge}%`;
    empFill.classList.toggle('ready', player.empCharge >= 100);
    empBtn.classList.toggle('ready', player.empCharge >= 100);
    empBtn.classList.toggle('cooldown', player.empCharge < 100);

    if (combo > 1 && comboTimer > 0) {
      comboBadge.classList.remove('hidden');
      comboVal.textContent = `x${combo}`;
      comboFill.style.width = `${clamp((comboTimer / 3.2) * 100, 0, 100)}%`;
    } else {
      comboBadge.classList.add('hidden');
    }

    const chips = [];
    if (player.shield) chips.push(`<span class="pu-chip" style="color:#3bf0ff">SHIELD</span>`);
    if (player.spreadTimer > 0) chips.push(`<span class="pu-chip" style="color:#ffcf56">SPREAD ${player.spreadTimer.toFixed(0)}s</span>`);
    if (player.rapidTimer > 0) chips.push(`<span class="pu-chip" style="color:#ff844d">RAPID ${player.rapidTimer.toFixed(0)}s</span>`);
    if (player.magnetTimer > 0) chips.push(`<span class="pu-chip" style="color:#c483ff">MAGNET ${player.magnetTimer.toFixed(0)}s</span>`);
    powerupStrip.innerHTML = chips.join('');
  }

  // Update Loop
  function updateBackdrop(dt, speedMult = 1) {
    for (const n of nebulae) {
      n.y += n.speed * dt * speedMult;
      if (n.y - n.r > H) {
        n.y = -n.r;
        n.x = Math.random() * W;
      }
    }
    for (const s of stars) {
      s.y += s.speed * dt * speedMult;
      s.twinkle += dt * 2.6;
      if (s.y > H + 4) {
        s.y = -4;
        s.x = Math.random() * W;
      }
    }
  }

  function update(dt) {
    time += dt;

    if (mode === 'paused') return;

    if (hitStop > 0) {
      hitStop -= dt;
      return;
    }

    const isDashing = mode === 'playing' && player.dashTimer > 0;
    updateBackdrop(dt, isDashing ? 2.6 : 1);

    shakeMag = Math.max(0, shakeMag - dt * 36);
    flashAlpha = Math.max(0, flashAlpha - dt * 1.4);

    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) banner.classList.add('hidden');
    }

    // Animated idle ship on Title screen
    if (mode === 'title') {
      player.x = W * 0.5 + Math.sin(time * 0.7) * Math.min(180, W * 0.16);
      player.y = H * 0.72 + Math.cos(time * 1.1) * 26;
      player.tilt = Math.cos(time * 0.7) * 0.25;
      player.trail.push({ x: player.x, y: player.y, dash: false, life: 0.35 });
      if (player.trail.length > 18) player.trail.shift();
      for (const tr of player.trail) tr.life -= dt;
      particles = particles.filter((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        return p.life > 0;
      });
      return;
    }

    if (mode !== 'playing') {
      particles = particles.filter((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        return p.life > 0;
      });
      shockwaves = shockwaves.filter((sw) => {
        sw.r += (sw.maxR - sw.r) * dt * 8;
        sw.life -= dt * 2.1;
        return sw.life > 0;
      });
      return;
    }

    // Combo decay
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 1;
    }

    // Player timers
    player.invuln = Math.max(0, player.invuln - dt);
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.spreadTimer = Math.max(0, player.spreadTimer - dt);
    player.rapidTimer = Math.max(0, player.rapidTimer - dt);
    player.magnetTimer = Math.max(0, player.magnetTimer - dt);
    player.empCharge = Math.min(100, player.empCharge + dt * 1.8);

    // Player movement
    if (player.dashTimer > 0) {
      player.dashTimer -= dt;
      const dashSpeed = 1040;
      player.vx = player.dashDirX * dashSpeed;
      player.vy = player.dashDirY * dashSpeed;
      player.x = clamp(player.x + player.vx * dt, 26, W - 26);
      player.y = clamp(player.y + player.vy * dt, 34, H - 34);

      // Slice enemies & bullets during Solar Dash!
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (distSq(player.x, player.y, e.x, e.y) < (player.r + e.r + 24) ** 2) {
          damageEnemy(e, 95);
        }
      }
      if (boss && distSq(player.x, player.y, boss.x, boss.y) < (player.r + boss.r + 18) ** 2) {
        damageBoss(22 * dt * 18);
      }
      for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const b = enemyBullets[i];
        if (distSq(player.x, player.y, b.x, b.y) < 42 ** 2) {
          spawnGem(b.x, b.y, 1);
          enemyBullets.splice(i, 1);
        }
      }
    } else {
      let ix = 0;
      let iy = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) iy -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) iy += 1;

      const moveSpeed = 460;
      if (ix !== 0 || iy !== 0) {
        pointer.active = false;
        const len = Math.hypot(ix, iy);
        player.vx += ((ix / len) * moveSpeed - player.vx) * Math.min(1, dt * 15);
        player.vy += ((iy / len) * moveSpeed - player.vy) * Math.min(1, dt * 15);
      } else if (pointer.active) {
        const dx = pointer.x - player.x;
        const dy = pointer.y - player.y;
        player.vx = dx * 10;
        player.vy = dy * 10;
        const spd = Math.hypot(player.vx, player.vy);
        if (spd > moveSpeed * 1.25) {
          player.vx = (player.vx / spd) * moveSpeed * 1.25;
          player.vy = (player.vy / spd) * moveSpeed * 1.25;
        }
      } else {
        player.vx *= Math.pow(0.002, dt);
        player.vy *= Math.pow(0.002, dt);
      }
      player.x = clamp(player.x + player.vx * dt, 26, W - 26);
      player.y = clamp(player.y + player.vy * dt, 34, H - 34);
    }

    player.tilt = clamp(player.vx / 480, -1, 1) * 0.36;
    player.trail.push({ x: player.x, y: player.y, dash: player.dashTimer > 0, life: player.dashTimer > 0 ? 0.36 : 0.24 });
    if (player.trail.length > 22) player.trail.shift();
    for (const tr of player.trail) tr.life -= dt;

    // Auto-fire (always active in mission + feels snappy)
    player.fireCooldown -= dt;
    if (player.fireCooldown <= 0) {
      firePlayerWeapon();
      player.fireCooldown = player.rapidTimer > 0 ? 0.085 : 0.14;
    }

    // Wave spawning
    if (waveSpawnQueue > 0) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnEnemy();
        waveSpawnQueue -= 1;
        spawnTimer = Math.max(0.32, 0.92 - wave * 0.055) + rand(-0.08, 0.12);
      }
    } else if (!boss && enemies.length === 0) {
      if (waveTimer > 0) {
        waveTimer -= dt;
        if (waveTimer <= 0) startSector(wave + 1);
      } else {
        waveTimer = 1.4;
      }
    }

    // Update Player Bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -30 || b.x < -30 || b.x > W + 30) {
        bullets.splice(i, 1);
        continue;
      }

      let hit = false;
      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        if (distSq(b.x, b.y, e.x, e.y) < (b.r + e.r) ** 2) {
          spawnExplosion(b.x, b.y, b.color, 4, 110);
          damageEnemy(e, b.dmg);
          hit = true;
          break;
        }
      }
      if (!hit && boss && distSq(b.x, b.y, boss.x, boss.y) < (b.r + boss.r) ** 2) {
        spawnExplosion(b.x, b.y, '#ffcf56', 4, 120);
        damageBoss(b.dmg);
        hit = true;
      }
      if (hit) bullets.splice(i, 1);
    }

    // Update Enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.hitFlash > 0) e.hitFlash -= dt;

      if (e.type === 'shard') {
        e.phase += dt * 3.1;
        e.y += e.speed * dt;
        e.x = e.baseX + Math.sin(e.phase) * e.amp;
        e.fireCd -= dt;
        if (e.fireCd <= 0 && e.y > 40 && e.y < H * 0.6) {
          const ang = Math.atan2(player.y - e.y, player.x - e.x);
          enemyBullets.push({ x: e.x, y: e.y + 10, vx: Math.cos(ang) * 260, vy: Math.sin(ang) * 260, r: 5.5, color: '#ff5d8f' });
          e.fireCd = rand(1.9, 3.0);
        }
      } else if (e.type === 'asteroid') {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        e.rot += e.rotSpeed * dt;
      } else if (e.type === 'prism') {
        e.phase += dt * 1.4;
        e.rot += dt * 1.2;
        if (e.y < e.targetY) e.y += 110 * dt;
        else e.x += Math.sin(e.phase) * 65 * dt;
        e.fireCd -= dt;
        if (e.fireCd <= 0 && e.y > 50) {
          const count = 8;
          for (let k = 0; k < count; k++) {
            const ang = (k / count) * Math.PI * 2 + e.rot;
            enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * 195, vy: Math.sin(ang) * 195, r: 5.5, color: '#c483ff' });
          }
          e.fireCd = 2.15;
        }
      } else if (e.type === 'viper') {
        if (e.state === 'aim') {
          e.y = Math.min(130, e.y + 140 * dt);
          e.aimAngle = Math.atan2(player.y - e.y, player.x - e.x);
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            e.state = 'charge';
            e.vx = Math.cos(e.aimAngle) * 560;
            e.vy = Math.sin(e.aimAngle) * 560;
          }
        } else {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
        }
      }

      if (e.y > H + 70 || e.x < -80 || e.x > W + 80) {
        enemies.splice(i, 1);
        continue;
      }

      if (distSq(player.x, player.y, e.x, e.y) < (player.r + e.r - 4) ** 2) {
        hurtPlayer();
        damageEnemy(e, 40);
      }
    }

    // Update Boss
    if (boss) {
      if (boss.flash > 0) boss.flash -= dt;
      boss.phase += dt * 0.9;
      boss.rot += dt * 0.7;
      if (boss.y < boss.targetY) boss.y += 90 * dt;
      else {
        boss.x = W / 2 + Math.sin(boss.phase) * Math.min(260, W * 0.28);
        boss.y = boss.targetY + Math.cos(boss.phase * 2) * 24;
      }
      boss.fireCd -= dt;
      if (boss.fireCd <= 0 && boss.y >= boss.targetY - 10) {
        boss.patternIdx = (boss.patternIdx + 1) % 3;
        if (boss.patternIdx === 0) {
          // Radial burst
          const n = 14;
          for (let k = 0; k < n; k++) {
            const ang = (k / n) * Math.PI * 2 + boss.rot;
            enemyBullets.push({ x: boss.x, y: boss.y, vx: Math.cos(ang) * 225, vy: Math.sin(ang) * 225, r: 6.5, color: '#ff9d42' });
          }
          boss.fireCd = 1.15;
        } else if (boss.patternIdx === 1) {
          // Targeted fan
          const base = Math.atan2(player.y - boss.y, player.x - boss.x);
          for (let k = -3; k <= 3; k++) {
            const ang = base + k * 0.16;
            enemyBullets.push({ x: boss.x, y: boss.y + 18, vx: Math.cos(ang) * 290, vy: Math.sin(ang) * 290, r: 6, color: '#ff4c6d' });
          }
          boss.fireCd = 0.95;
        } else {
          // Twin spiral
          for (let s = -1; s <= 1; s += 2) {
            const ang = Math.PI / 2 + Math.sin(time * 2.5) * 0.65 * s;
            enemyBullets.push({ x: boss.x + s * 38, y: boss.y + 16, vx: Math.cos(ang) * 265, vy: Math.sin(ang) * 265, r: 6.5, color: '#ffe070' });
          }
          boss.fireCd = 0.45;
        }
      }
      if (distSq(player.x, player.y, boss.x, boss.y) < (player.r + boss.r - 6) ** 2) {
        hurtPlayer();
      }
    }

    // Update Enemy Bullets
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const b = enemyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -25 || b.x > W + 25 || b.y < -25 || b.y > H + 25) {
        enemyBullets.splice(i, 1);
        continue;
      }
      if (distSq(player.x, player.y, b.x, b.y) < (player.r - 2 + b.r) ** 2) {
        enemyBullets.splice(i, 1);
        hurtPlayer();
      }
    }

    // Update Gems
    const pullRadius = player.magnetTimer > 0 ? 520 : 145;
    for (let i = gems.length - 1; i >= 0; i--) {
      const g = gems[i];
      g.life -= dt;
      const d = Math.hypot(player.x - g.x, player.y - g.y);
      if (d < pullRadius) {
        const pull = player.magnetTimer > 0 ? 640 : 420;
        g.vx = ((player.x - g.x) / (d || 1)) * pull;
        g.vy = ((player.y - g.y) / (d || 1)) * pull;
      } else {
        g.vx *= Math.pow(0.25, dt);
        g.vy += 90 * dt;
      }
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      if (d < 28) {
        score += 25 * g.value * combo;
        if (score > bestScore) bestScore = score;
        player.empCharge = Math.min(100, player.empCharge + 1.4 * g.value);
        sfx.gem(combo);
        gems.splice(i, 1);
        continue;
      }
      if (g.life <= 0 || g.y > H + 30) gems.splice(i, 1);
    }

    // Update Power-ups
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      p.y += p.vy * dt;
      p.phase += dt * 4;
      if (distSq(player.x, player.y, p.x, p.y) < (player.r + p.r + 12) ** 2) {
        applyPowerup(p.kind);
        spawnShockwave(p.x, p.y, 70, '#ffcf56');
        powerups.splice(i, 1);
        continue;
      }
      if (p.y > H + 40) powerups.splice(i, 1);
    }

    // Particles, Shockwaves, Float Texts
    particles = particles.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.18, dt);
      p.vy *= Math.pow(0.18, dt);
      p.life -= dt;
      return p.life > 0;
    });

    shockwaves = shockwaves.filter((sw) => {
      sw.r += (sw.maxR - sw.r) * dt * 8.5;
      sw.life -= dt * 2.2;
      return sw.life > 0;
    });

    floatTexts = floatTexts.filter((ft) => {
      ft.y -= 48 * dt;
      ft.life -= dt;
      return ft.life > 0;
    });

    updateHud();
  }

  // Rendering
  function drawBackdrop() {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#040819');
    grad.addColorStop(0.55, '#070f28');
    grad.addColorStop(1, '#09071a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Distant Ringed Planet
    ctx.save();
    const px = W * 0.8;
    const py = H * 0.24;
    const pr = Math.min(W, H) * 0.11;
    const planetGrad = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, pr * 0.1, px, py, pr);
    planetGrad.addColorStop(0, '#3e5aa8');
    planetGrad.addColorStop(0.65, '#19224a');
    planetGrad.addColorStop(1, '#070b1c');
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fillStyle = planetGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 204, 128, 0.28)';
    ctx.lineWidth = pr * 0.11;
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.9, pr * 0.34, -0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Soft Nebulae
    for (const n of nebulae) {
      const g = ctx.createRadialGradient(n.x, n.y, 10, n.x, n.y, n.r);
      g.addColorStop(0, n.color);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }

    // Parallax Stars
    for (const s of stars) {
      const alpha = s.alpha * (0.72 + Math.sin(s.twinkle) * 0.28);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.hue;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer() {
    // Ribbon trail
    for (let i = 0; i < player.trail.length - 1; i++) {
      const t = player.trail[i];
      const next = player.trail[i + 1];
      const ratio = i / player.trail.length;
      ctx.strokeStyle = t.dash
        ? `rgba(255, 207, 86, ${ratio * 0.85})`
        : `rgba(59, 240, 255, ${ratio * 0.45})`;
      ctx.lineWidth = t.dash ? ratio * 22 : ratio * 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(t.x, t.y + 10);
      ctx.lineTo(next.x, next.y + 10);
      ctx.stroke();
    }

    if (player.invuln > 0 && Math.floor(time * 22) % 2 === 0 && player.dashTimer <= 0) {
      ctx.globalAlpha = 0.45;
    }

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.tilt);

    // Thruster flame
    const flameLen = (player.dashTimer > 0 ? 44 : 20) + Math.sin(time * 48) * 5;
    const fg = ctx.createLinearGradient(0, 12, 0, 12 + flameLen);
    fg.addColorStop(0, '#ffffff');
    fg.addColorStop(0.35, player.dashTimer > 0 ? '#ffcf56' : '#3bf0ff');
    fg.addColorStop(1, 'transparent');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-7, 13);
    ctx.lineTo(0, 13 + flameLen);
    ctx.lineTo(7, 13);
    ctx.closePath();
    ctx.fill();

    // Solar blade aura while dashing
    if (player.dashTimer > 0) {
      ctx.strokeStyle = '#ffdf78';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#ffaa28';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(36, 16);
      ctx.lineTo(0, 8);
      ctx.lineTo(-36, 16);
      ctx.closePath();
      ctx.stroke();
    }

    // Swept wings
    ctx.shadowColor = player.dashTimer > 0 ? '#ffcf56' : '#3bf0ff';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#dfefff';
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(9, -4);
    ctx.lineTo(26, 14);
    ctx.lineTo(14, 15);
    ctx.lineTo(6, 10);
    ctx.lineTo(-6, 10);
    ctx.lineTo(-14, 15);
    ctx.lineTo(-26, 14);
    ctx.lineTo(-9, -4);
    ctx.closePath();
    ctx.fill();

    // Wing energy trims
    ctx.fillStyle = '#ffcf56';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(24, 13);
    ctx.lineTo(15, 13);
    ctx.lineTo(8, 5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-24, 13);
    ctx.lineTo(-15, 13);
    ctx.lineTo(-8, 5);
    ctx.closePath();
    ctx.fill();

    // Cockpit canopy
    ctx.fillStyle = '#18baff';
    ctx.beginPath();
    ctx.ellipse(0, -5, 4.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-1.2, -8, 1.4, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.globalAlpha = 1;

    // Aegis Shield ring
    if (player.shield) {
      ctx.save();
      ctx.strokeStyle = 'rgba(59, 240, 255, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#3bf0ff';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      const sr = 29 + Math.sin(time * 6) * 2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + time * 1.1;
        const x = player.x + Math.cos(a) * sr;
        const y = player.y + Math.sin(a) * sr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawEnemies() {
    for (const e of enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);

      if (e.type === 'shard') {
        ctx.shadowColor = '#3bf0ff';
        ctx.shadowBlur = 14;
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#26c9ff';
        ctx.beginPath();
        ctx.moveTo(0, 20);
        ctx.lineTo(15, -4);
        ctx.lineTo(0, -18);
        ctx.lineTo(-15, -4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#c8f6ff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (e.type === 'asteroid') {
        ctx.rotate(e.rot);
        ctx.fillStyle = e.hitFlash > 0 ? '#ffe5bd' : '#3a344c';
        ctx.strokeStyle = '#ff9f4e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        e.verts.forEach((v, idx) => {
          if (idx === 0) ctx.moveTo(v.x, v.y);
          else ctx.lineTo(v.x, v.y);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (e.type === 'prism') {
        ctx.rotate(e.rot);
        ctx.shadowColor = '#b37dff';
        ctx.shadowBlur = 18;
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#7b3fe4';
        ctx.strokeStyle = '#e0c6ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const x = Math.cos(a) * e.r;
          const y = Math.sin(a) * e.r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffcf56';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'viper') {
        if (e.state === 'aim') {
          ctx.save();
          ctx.strokeStyle = 'rgba(255, 76, 109, 0.55)';
          ctx.setLineDash([7, 7]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(e.aimAngle) * 650, Math.sin(e.aimAngle) * 650);
          ctx.stroke();
          ctx.restore();
        }
        ctx.rotate((e.state === 'aim' ? e.aimAngle : Math.atan2(e.vy, e.vx)) - Math.PI / 2);
        ctx.shadowColor = '#ff4c6d';
        ctx.shadowBlur = 16;
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : '#ff3d63';
        ctx.beginPath();
        ctx.moveTo(0, 22);
        ctx.lineTo(16, -12);
        ctx.lineTo(0, -4);
        ctx.lineTo(-16, -12);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawBoss() {
    if (!boss) return;
    ctx.save();
    ctx.translate(boss.x, boss.y);

    // Outer rotating ring
    ctx.save();
    ctx.rotate(boss.rot);
    ctx.strokeStyle = 'rgba(255, 207, 86, 0.72)';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ff8e2b';
    ctx.shadowBlur = 22;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const x = Math.cos(a) * (boss.r + 12);
      const y = Math.sin(a) * (boss.r + 12);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();

    // Orbiting wing cannons
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      ctx.fillStyle = '#ff5a6d';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (boss.r + 12), Math.sin(a) * (boss.r + 12), 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Main hull
    ctx.fillStyle = boss.flash > 0 ? '#fff5dc' : '#23143c';
    ctx.strokeStyle = '#ff6b7e';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#ff4c6d';
    ctx.shadowBlur = 26;
    ctx.beginPath();
    ctx.arc(0, 0, boss.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing solar core
    const cg = ctx.createRadialGradient(0, 0, 4, 0, 0, boss.r * 0.52);
    cg.addColorStop(0, '#ffffff');
    cg.addColorStop(0.45, '#ffcf56');
    cg.addColorStop(1, 'rgba(255, 76, 109, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, boss.r * 0.52, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawItemsAndProjectiles() {
    // Player bullets
    ctx.save();
    ctx.shadowBlur = 12;
    for (const b of bullets) {
      ctx.shadowColor = b.color;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.roundRect(b.x - 2.6, b.y - 10, 5.2, 20, 3);
      ctx.fill();
    }
    ctx.restore();

    // Enemy bullets
    ctx.save();
    ctx.shadowBlur = 10;
    for (const b of enemyBullets) {
      ctx.shadowColor = b.color;
      ctx.fillStyle = '#fff3f6';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.restore();

    // Gems
    for (const g of gems) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(time * 4);
      ctx.fillStyle = g.value > 1 ? '#ffcf56' : '#3bf0ff';
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(0, -g.r);
      ctx.lineTo(g.r * 0.75, 0);
      ctx.lineTo(0, g.r);
      ctx.lineTo(-g.r * 0.75, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Powerups
    const meta = {
      spread: { color: '#ffcf56', label: 'S' },
      rapid: { color: '#ff7b4a', label: 'R' },
      shield: { color: '#3bf0ff', label: 'A' },
      magnet: { color: '#c483ff', label: 'M' },
      repair: { color: '#6effa6', label: '+' },
    };
    for (const p of powerups) {
      const m = meta[p.kind];
      ctx.save();
      ctx.translate(p.x, p.y);
      const pulse = 1 + Math.sin(p.phase) * 0.1;
      ctx.scale(pulse, pulse);
      ctx.shadowColor = m.color;
      ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(10, 18, 42, 0.9)';
      ctx.strokeStyle = m.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = m.color;
      ctx.font = 'bold 14px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.label, 0, 1);
      ctx.restore();
    }
  }

  function drawEffects() {
    for (const sw of shockwaves) {
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = Math.max(0, sw.life);
      ctx.lineWidth = 4 * sw.life + 1;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of particles) {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const ft of floatTexts) {
      ctx.save();
      ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.font = `800 ${ft.size}px Orbitron, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = ft.color;
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 6;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    if (flashAlpha > 0) {
      ctx.fillStyle = `rgba(180, 238, 255, ${flashAlpha})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function render() {
    ctx.save();
    if (shakeMag > 0.2) {
      ctx.translate(rand(-shakeMag, shakeMag), rand(-shakeMag, shakeMag));
    }
    drawBackdrop();
    drawItemsAndProjectiles();
    drawEnemies();
    drawBoss();
    if (mode !== 'gameover') drawPlayer();
    drawEffects();
    ctx.restore();
  }

  // Main Loop
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.033, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  resetPlayer();
  renderHull();
  requestAnimationFrame(loop);
})();
