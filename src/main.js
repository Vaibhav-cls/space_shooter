// 3D Space Shooter using Three.js

/* Globals */
let scene, camera, renderer;
let worldWidth = window.innerWidth;
let worldHeight = window.innerHeight;
let lastTime = 0;

// Game state
const state = {
  score: 0,
  lives: 3,
  isGameOver: false,
  isStarted: false,
  level: 1,
  totalScore: 0,
  badges: [],
  achievements: {
    levelsCompleted: 0,
    enemiesDestroyed: 0,
    powerupsCollected: 0,
    gamesPlayed: 0
  }
};

// Level configuration
const LEVEL_CONFIG = {
  1: { enemiesPerWave: 3, enemySpeed: 8, spawnRate: 1.2, enemyShootChance: 0.3 },
  2: { enemiesPerWave: 4, enemySpeed: 9, spawnRate: 1.0, enemyShootChance: 0.4 },
  3: { enemiesPerWave: 5, enemySpeed: 10, spawnRate: 0.9, enemyShootChance: 0.5 },
  4: { enemiesPerWave: 6, enemySpeed: 11, spawnRate: 0.8, enemyShootChance: 0.6 },
  5: { enemiesPerWave: 7, enemySpeed: 12, spawnRate: 0.7, enemyShootChance: 0.7 },
  6: { enemiesPerWave: 8, enemySpeed: 13, spawnRate: 0.6, enemyShootChance: 0.8 },
  7: { enemiesPerWave: 9, enemySpeed: 14, spawnRate: 0.5, enemyShootChance: 0.9 },
  8: { enemiesPerWave: 10, enemySpeed: 15, spawnRate: 0.4, enemyShootChance: 1.0 },
  9: { enemiesPerWave: 12, enemySpeed: 16, spawnRate: 0.3, enemyShootChance: 1.0 },
  10: { enemiesPerWave: 15, enemySpeed: 18, spawnRate: 0.2, enemyShootChance: 1.0 }
};

// Badge definitions
const BADGES = {
  'first_kill': { name: 'First Blood', description: 'Destroy your first enemy', icon: '🩸', requirement: { enemiesDestroyed: 1 } },
  'level_5': { name: 'Space Cadet', description: 'Complete 5 levels', icon: '🎖️', requirement: { levelsCompleted: 5 } },
  'level_10': { name: 'Space Commander', description: 'Complete 10 levels', icon: '⭐', requirement: { levelsCompleted: 10 } },
  'level_20': { name: 'Space Admiral', description: 'Complete 20 levels', icon: '👑', requirement: { levelsCompleted: 20 } },
  'score_1000': { name: 'Score Hunter', description: 'Reach 1000 total score', icon: '🎯', requirement: { totalScore: 1000 } },
  'score_5000': { name: 'Score Master', description: 'Reach 5000 total score', icon: '🏆', requirement: { totalScore: 5000 } },
  'powerup_collector': { name: 'Power Collector', description: 'Collect 50 power-ups', icon: '💎', requirement: { powerupsCollected: 50 } },
  'survivor': { name: 'Survivor', description: 'Play 10 games', icon: '🛡️', requirement: { gamesPlayed: 10 } }
};

// Level progression
let currentLevelConfig = LEVEL_CONFIG[1];
let enemiesDestroyedThisLevel = 0;
let enemiesRequiredForNextLevel = 0;

// Entities
let player;
const bullets = [];
const enemies = [];
const enemyBullets = [];
const powerupItems = [];
// Explosion particles array
const explosionParticles = [];

// Controls
const keys = new Set();
let shootCooldown = 0;

// 3D Constants
const PLAYER_SPEED = 15; // units/s
const BULLET_SPEED = 25;
const ENEMY_SPEED = 8;
const SHOOT_INTERVAL = 0.18; // seconds
const SPAWN_INTERVAL_START = 1.2; // seconds
let spawnInterval = SPAWN_INTERVAL_START;
let spawnTimer = 0;
const ENEMY_SHOOT_INTERVAL = 1.6; // seconds (per shooter)
const ENEMY_BULLET_SPEED = 12;
const POWERUP_SPAWN_INTERVAL = 8; // seconds
let powerupTimer = 4; // initial delay
const POWERUP_DURATION = 6; // seconds

// 3D World bounds
const WORLD_BOUNDS = {
  x: 30,
  y: 20,
  z: 50
};

// Camera shake
let shakeTime = 0;
let shakeIntensity = 0;

// UI elements - will be set after DOM loads
let scoreEl, livesEl, overlayEl, finalScoreEl, powerupsEl, startScreenEl, startButtonEl, levelEl, badgesEl, startLevelEl;

// Power-up state
const powers = {
  rapid: 0, // seconds remaining
  shield: 0, // seconds remaining
};

// Wait for DOM to load before initializing
document.addEventListener('DOMContentLoaded', () => {
  console.log('DOM loaded, initializing game...'); // Debug log
  
  // Get UI elements
  scoreEl = document.getElementById('score');
  livesEl = document.getElementById('lives');
  overlayEl = document.getElementById('overlay');
  finalScoreEl = document.getElementById('finalScore');
  powerupsEl = document.getElementById('powerups');
  startScreenEl = document.getElementById('startScreen');
  startButtonEl = document.getElementById('startButton');
  levelEl = document.getElementById('level');
  badgesEl = document.getElementById('badges');
  startLevelEl = document.getElementById('startLevel');

  console.log('UI elements found:', { 
    startScreenEl: !!startScreenEl, 
    startButtonEl: !!startButtonEl,
    startScreenElElement: startScreenEl,
    startButtonElElement: startButtonEl
  }); // Debug log

  // Load saved progress
  loadGameProgress();

  // Make startGame globally accessible for onclick
  window.startGame = startGame;

  init();
  animate(0);
});

function init() {
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x000011, 20, 100);

  // Perspective camera for 3D
  const aspect = worldWidth / worldHeight;
  camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 200);
  camera.position.set(0, 0, 15);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(worldWidth, worldHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);

  // Lighting setup
  const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
  scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(10, 10, 5);
  directionalLight.castShadow = true;
  directionalLight.shadow.mapSize.width = 2048;
  directionalLight.shadow.mapSize.height = 2048;
  scene.add(directionalLight);

  // 3D Asteroid field background
  createAsteroidField();

  // Player ship
  player = createPlayerShip();
  player.position.set(0, -8, 0);
  scene.add(player);

  // Events
  window.addEventListener('resize', onResize);
  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (state.isGameOver && e.code === 'Enter') {
      restart();
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  
  // Start button event
  console.log('Adding start button event listener...'); // Debug log
  if (startButtonEl) {
    startButtonEl.addEventListener('click', startGame);
    console.log('Start button event listener added!'); // Debug log
    
    // Test if button is clickable
    startButtonEl.addEventListener('mousedown', () => console.log('Button mousedown detected!'));
    startButtonEl.addEventListener('mouseup', () => console.log('Button mouseup detected!'));
  } else {
    console.error('Start button element not found!');
  }
}

function onResize() {
  worldWidth = window.innerWidth;
  worldHeight = window.innerHeight;
  camera.aspect = worldWidth / worldHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(worldWidth, worldHeight);
}

function createAsteroidField() {
  const asteroidCount = 50;
  const asteroids = new THREE.Group();
  
  for (let i = 0; i < asteroidCount; i++) {
    const size = 0.5 + Math.random() * 2;
    const geometry = new THREE.DodecahedronGeometry(size);
    const material = new THREE.MeshLambertMaterial({ 
      color: 0x666666,
      transparent: true,
      opacity: 0.7
    });
    const asteroid = new THREE.Mesh(geometry, material);
    
    asteroid.position.set(
      (Math.random() - 0.5) * WORLD_BOUNDS.x * 2,
      (Math.random() - 0.5) * WORLD_BOUNDS.y * 2,
      -20 - Math.random() * 80
    );
    
    asteroid.rotation.set(
      Math.random() * Math.PI,
      Math.random() * Math.PI,
      Math.random() * Math.PI
    );
    
    asteroid.userData = { 
      rotationSpeed: {
        x: (Math.random() - 0.5) * 0.02,
        y: (Math.random() - 0.5) * 0.02,
        z: (Math.random() - 0.5) * 0.02
      }
    };
    
    asteroids.add(asteroid);
  }
  
  asteroids.name = 'asteroids';
  scene.add(asteroids);
}

function createPlayerShip() {
  const group = new THREE.Group();
  
  // Main body (cone)
  const bodyGeometry = new THREE.ConeGeometry(0.8, 3, 8);
  const bodyMaterial = new THREE.MeshPhongMaterial({ 
    color: 0x00d1ff,
    shininess: 100
  });
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  body.position.z = 0.5;
  body.castShadow = true;
  group.add(body);
  
  // Wings
  const wingGeometry = new THREE.BoxGeometry(2, 0.3, 1);
  const wingMaterial = new THREE.MeshPhongMaterial({ 
    color: 0x0088cc,
    shininess: 80
  });
  const leftWing = new THREE.Mesh(wingGeometry, wingMaterial);
  leftWing.position.set(-1.2, 0, 0);
  leftWing.castShadow = true;
  group.add(leftWing);
  
  const rightWing = new THREE.Mesh(wingGeometry, wingMaterial);
  rightWing.position.set(1.2, 0, 0);
  rightWing.castShadow = true;
  group.add(rightWing);
  
  // Engine glow
  const engineGeometry = new THREE.SphereGeometry(0.3, 8, 8);
  const engineMaterial = new THREE.MeshBasicMaterial({ 
    color: 0xff7b00,
    transparent: true,
    opacity: 0.8
  });
  const engine = new THREE.Mesh(engineGeometry, engineMaterial);
  engine.position.set(0, 0, -1.5);
  group.add(engine);
  
  group.userData = { type: 'player', radius: 1.5 };
  return group;
}

function createBullet(x, y, z) {
  const geometry = new THREE.SphereGeometry(0.1, 6, 6);
  const material = new THREE.MeshBasicMaterial({ 
    color: 0xffff66,
    emissive: 0xffff00,
    emissiveIntensity: 0.5
  });
  const bullet = new THREE.Mesh(geometry, material);
  bullet.position.set(x, y, z);
  bullet.userData = { type: 'bullet', radius: 0.1 };
  scene.add(bullet);
  bullets.push(bullet);
  
  // Add particle trail
  createParticleTrail(bullet.position, 0xffff66);
}

function createEnemy() {
  const group = new THREE.Group();
  const size = 0.8 + Math.random() * 0.6;
  
  // Main body (octahedron for angular look)
  const bodyGeometry = new THREE.OctahedronGeometry(size);
  const bodyMaterial = new THREE.MeshPhongMaterial({ 
    color: 0xff3366,
    shininess: 50
  });
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
  body.castShadow = true;
  group.add(body);
  
  // Spikes for menacing look
  const spikeGeometry = new THREE.ConeGeometry(0.1, 0.5, 4);
  const spikeMaterial = new THREE.MeshPhongMaterial({ color: 0xcc2244 });
  
  for (let i = 0; i < 6; i++) {
    const spike = new THREE.Mesh(spikeGeometry, spikeMaterial);
    const angle = (i / 6) * Math.PI * 2;
    spike.position.set(
      Math.cos(angle) * (size + 0.3),
      Math.sin(angle) * (size + 0.3),
      0
    );
    spike.rotation.z = angle;
    group.add(spike);
  }
  
  const x = (Math.random() - 0.5) * WORLD_BOUNDS.x;
  const y = WORLD_BOUNDS.y + 5;
  const z = 0; // Fixed Z position for collision detection
  
  group.position.set(x, y, z);
  
  // some enemies are shooters
  const isShooter = Math.random() < currentLevelConfig.enemyShootChance;
  group.userData = {
    type: 'enemy',
    radius: size * 1.2,
    speed: currentLevelConfig.enemySpeed * (0.8 + Math.random() * 0.4),
    isShooter,
    shootCooldown: isShooter ? (0.5 + Math.random() * ENEMY_SHOOT_INTERVAL) : Infinity,
  };
  
  scene.add(group);
  enemies.push(group);
}

function createEnemyBullet(x, y, z, targetX, targetY, targetZ) {
  const geometry = new THREE.SphereGeometry(0.08, 6, 6);
  const material = new THREE.MeshBasicMaterial({ 
    color: 0xffaa00,
    emissive: 0xff6600,
    emissiveIntensity: 0.3
  });
  const bullet = new THREE.Mesh(geometry, material);
  bullet.position.set(x, y, z);
  
  // normalized velocity toward target
  const dx = targetX - x;
  const dy = targetY - y;
  const dz = targetZ - z;
  const len = Math.max(0.0001, Math.sqrt(dx * dx + dy * dy + dz * dz));
  
  bullet.userData = { 
    type: 'enemyBullet', 
    radius: 0.08, 
    vx: (dx / len) * ENEMY_BULLET_SPEED, 
    vy: (dy / len) * ENEMY_BULLET_SPEED,
    vz: (dz / len) * ENEMY_BULLET_SPEED
  };
  
  scene.add(bullet);
  enemyBullets.push(bullet);
  
  // Add particle trail
  createParticleTrail(bullet.position, 0xffaa00);
}

function createPowerup() {
  const kinds = ['rapid', 'shield'];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  
  const group = new THREE.Group();
  
  // Main crystal shape
  const geometry = new THREE.OctahedronGeometry(0.4);
  const color = kind === 'rapid' ? 0x66ff99 : 0x66a3ff;
  const material = new THREE.MeshPhongMaterial({ 
    color,
    transparent: true,
    opacity: 0.8,
    emissive: color,
    emissiveIntensity: 0.2
  });
  const crystal = new THREE.Mesh(geometry, material);
  group.add(crystal);
  
  // Glowing ring around it
  const ringGeometry = new THREE.TorusGeometry(0.6, 0.05, 8, 16);
  const ringMaterial = new THREE.MeshBasicMaterial({ 
    color,
    transparent: true,
    opacity: 0.6
  });
  const ring = new THREE.Mesh(ringGeometry, ringMaterial);
  group.add(ring);
  
  const x = (Math.random() - 0.5) * WORLD_BOUNDS.x;
  const y = WORLD_BOUNDS.y + 5;
  const z = 0; // Fixed Z position for collision detection
  
  group.position.set(x, y, z);
  group.userData = { type: 'powerup', radius: 0.6, kind, speed: 3 };
  
  scene.add(group);
  powerupItems.push(group);
}

function createParticleTrail(position, color) {
  const particleCount = 5;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = position.x + (Math.random() - 0.5) * 0.2;
    positions[i * 3 + 1] = position.y + (Math.random() - 0.5) * 0.2;
    positions[i * 3 + 2] = position.z + (Math.random() - 0.5) * 0.2;
    
    const r = (color >> 16) / 255;
    const g = ((color >> 8) & 255) / 255;
    const b = (color & 255) / 255;
    
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  
  const material = new THREE.PointsMaterial({
    size: 0.05,
    vertexColors: true,
    transparent: true,
    opacity: 0.8
  });
  
  const particleSystem = new THREE.Points(geometry, material);
  particleSystem.userData = { 
    type: 'trail', 
    life: 0.3,
    velocity: { x: 0, y: 0, z: 0 }
  };
  
  scene.add(particleSystem);
  explosionParticles.push(particleSystem);
}

function update(delta) {
  if (state.isGameOver || !state.isStarted) return;

  // Controls - 2D movement (X/Y only for collision detection)
  const horizontal = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) + (keys.has('ArrowLeft') || keys.has('KeyA') ? -1 : 0);
  const vertical = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) + (keys.has('ArrowDown') || keys.has('KeyS') ? -1 : 0);
  
  const moveX = horizontal * PLAYER_SPEED * delta;
  const moveY = vertical * PLAYER_SPEED * delta;
  
  player.position.x = clamp(player.position.x + moveX, -WORLD_BOUNDS.x, WORLD_BOUNDS.x);
  player.position.y = clamp(player.position.y + moveY, -WORLD_BOUNDS.y, WORLD_BOUNDS.y);
  player.position.z = 0; // Keep player at Z = 0 for collision detection

  // Shooting
  shootCooldown -= delta;
  const shootInterval = powers.rapid > 0 ? SHOOT_INTERVAL * 0.45 : SHOOT_INTERVAL;
  if ((keys.has('Space') || keys.has('KeyJ')) && shootCooldown <= 0) {
    createBullet(player.position.x, player.position.y + 1, 0); // Fixed Z = 0
    shootCooldown = shootInterval;
  }

  // Update bullets
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.position.y += BULLET_SPEED * delta;
    if (b.position.y > WORLD_BOUNDS.y + 10) {
      scene.remove(b);
      bullets.splice(i, 1);
    }
  }

  // Spawn enemies
  spawnTimer -= delta;
  if (spawnTimer <= 0) {
    createEnemy();
    spawnInterval = Math.max(0.1, currentLevelConfig.spawnRate);
    spawnTimer = spawnInterval;
  }

  // Update enemies
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    e.position.y -= e.userData.speed * delta;
    e.position.x += Math.sin((performance.now() + i * 200) * 0.002) * 2 * delta;
    e.rotation.y += delta * 0.5;
    
    if (e.position.y < -WORLD_BOUNDS.y - 5) {
      loseLife();
      scene.remove(e);
      enemies.splice(i, 1);
      continue;
    }

    // Enemy shooters fire toward player
    if (e.userData.isShooter) {
      e.userData.shootCooldown -= delta;
      if (e.userData.shootCooldown <= 0) {
        createEnemyBullet(
          e.position.x, e.position.y - 0.5, 0, // Fixed Z = 0
          player.position.x, player.position.y, 0 // Fixed Z = 0
        );
        e.userData.shootCooldown = ENEMY_SHOOT_INTERVAL * (0.75 + Math.random() * 0.5);
      }
    }
  }

  // Update enemy bullets
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const eb = enemyBullets[i];
    eb.position.x += eb.userData.vx * delta;
    eb.position.y += eb.userData.vy * delta;
    eb.position.z += eb.userData.vz * delta;
    
    if (
      Math.abs(eb.position.x) > WORLD_BOUNDS.x + 5 ||
      Math.abs(eb.position.y) > WORLD_BOUNDS.y + 5 ||
      Math.abs(eb.position.z) > WORLD_BOUNDS.z + 5
    ) {
      scene.remove(eb);
      enemyBullets.splice(i, 1);
    }
  }

  // Collisions: bullets vs enemies
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    for (let j = bullets.length - 1; j >= 0; j--) {
      const b = bullets[j];
      if (sphereIntersect(e.position, e.userData.radius, b.position, b.userData.radius)) {
        spawnExplosion(e.position.x, e.position.y, e.position.z);
        scene.remove(e);
        enemies.splice(i, 1);
        scene.remove(b);
        bullets.splice(j, 1);
        
        // Track achievements and level progression
        enemiesDestroyedThisLevel++;
        state.achievements.enemiesDestroyed++;
        addScore(100);
        
        // Check for level up
        if (enemiesDestroyedThisLevel >= enemiesRequiredForNextLevel) {
          levelUp();
        }
        
        checkBadges();
        break;
      }
    }
  }

  // Collisions: player vs enemies
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (sphereIntersect(e.position, e.userData.radius, player.position, player.userData.radius)) {
      if (powers.shield <= 0) {
        spawnExplosion(player.position.x, player.position.y, player.position.z, 0x00d1ff);
        shake(0.15, 8);
        loseLife();
      } else {
        shake(0.1, 6);
      }
      scene.remove(e);
      enemies.splice(i, 1);
    }
  }

  // Collisions: player vs enemy bullets
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const eb = enemyBullets[i];
    if (sphereIntersect(eb.position, eb.userData.radius, player.position, player.userData.radius)) {
      if (powers.shield <= 0) {
        shake(0.12, 7);
        loseLife();
      } else {
        shake(0.08, 5);
      }
      scene.remove(eb);
      enemyBullets.splice(i, 1);
    }
  }

  // Power-up spawn/update
  powerupTimer -= delta;
  if (powerupTimer <= 0) {
    createPowerup();
    powerupTimer = POWERUP_SPAWN_INTERVAL;
  }
  
  for (let i = powerupItems.length - 1; i >= 0; i--) {
    const p = powerupItems[i];
    p.position.y -= p.userData.speed * delta;
    p.rotation.y += delta * 2;
    p.rotation.x += delta * 1.5;
    
    if (p.position.y < -WORLD_BOUNDS.y - 5) {
      scene.remove(p);
      powerupItems.splice(i, 1);
      continue;
    }
    
    if (sphereIntersect(p.position, p.userData.radius, player.position, player.userData.radius)) {
      applyPower(p.userData.kind);
      scene.remove(p);
      powerupItems.splice(i, 1);
      shake(0.08, 5);
      
      // Track achievement
      state.achievements.powerupsCollected++;
      checkBadges();
    }
  }

  // Update power timers and HUD
  if (powers.rapid > 0) powers.rapid = Math.max(0, powers.rapid - delta);
  if (powers.shield > 0) powers.shield = Math.max(0, powers.shield - delta);
  renderPowerChips();

  // Update particle trails
  updateParticles(delta);

  // Update explosion particles
  for (let i = explosionParticles.length - 1; i >= 0; i--) {
    const p = explosionParticles[i];
    p.position.x += p.userData.vx * delta;
    p.position.y += p.userData.vy * delta;
    p.position.z += p.userData.vz * delta;
    p.userData.life -= delta;
    p.material.opacity = Math.max(0, p.userData.life * 1.5);
    if (p.userData.life <= 0) {
      scene.remove(p);
      explosionParticles.splice(i, 1);
    }
  }

  // Animate asteroids
  const asteroids = scene.getObjectByName('asteroids');
  if (asteroids) {
    asteroids.children.forEach(asteroid => {
      asteroid.rotation.x += asteroid.userData.rotationSpeed.x;
      asteroid.rotation.y += asteroid.userData.rotationSpeed.y;
      asteroid.rotation.z += asteroid.userData.rotationSpeed.z;
    });
  }
}

function animate(t) {
  const time = t / 1000;
  const delta = Math.min(0.033, time - lastTime);
  lastTime = time;

  update(delta);
  applyShake(delta);
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

function addScore(points) {
  state.score += points;
  state.totalScore += points;
  scoreEl.textContent = `Score: ${state.score}`;
  saveGameProgress();
}

function loseLife() {
  if (state.isGameOver) return;
  state.lives -= 1;
  livesEl.textContent = `Lives: ${state.lives}`;
  if (state.lives <= 0) {
    gameOver();
  }
}

function gameOver() {
  state.isGameOver = true;
  finalScoreEl.textContent = String(state.score);
  overlayEl.classList.remove('hidden');
}

function loadGameProgress() {
  const saved = localStorage.getItem('spaceShooterProgress');
  if (saved) {
    const progress = JSON.parse(saved);
    state.level = progress.level || 1;
    state.totalScore = progress.totalScore || 0;
    state.badges = progress.badges || [];
    state.achievements = progress.achievements || {
      levelsCompleted: 0,
      enemiesDestroyed: 0,
      powerupsCollected: 0,
      gamesPlayed: 0
    };
    
    currentLevelConfig = LEVEL_CONFIG[state.level] || LEVEL_CONFIG[1];
    enemiesRequiredForNextLevel = currentLevelConfig.enemiesPerWave;
    
    updateUI();
    console.log('Game progress loaded:', progress);
  } else {
    // First time player
    currentLevelConfig = LEVEL_CONFIG[1];
    enemiesRequiredForNextLevel = currentLevelConfig.enemiesPerWave;
  }
}

function saveGameProgress() {
  const progress = {
    level: state.level,
    totalScore: state.totalScore,
    badges: state.badges,
    achievements: state.achievements,
    lastSaved: Date.now()
  };
  localStorage.setItem('spaceShooterProgress', JSON.stringify(progress));
}

function updateUI() {
  if (levelEl) levelEl.textContent = `Level: ${state.level}`;
  if (startLevelEl) startLevelEl.textContent = state.level;
  if (scoreEl) scoreEl.textContent = `Score: ${state.score}`;
  if (livesEl) livesEl.textContent = `Lives: ${state.lives}`;
  updateBadgesDisplay();
}

function updateBadgesDisplay() {
  if (!badgesEl) return;
  
  const badgeHTML = state.badges.map(badgeId => {
    const badge = BADGES[badgeId];
    return `<span class="badge" title="${badge.description}">${badge.icon}</span>`;
  }).join('');
  
  badgesEl.innerHTML = badgeHTML || '<span class="no-badges">No badges yet</span>';
}

function checkBadges() {
  const newBadges = [];
  
  for (const [badgeId, badge] of Object.entries(BADGES)) {
    if (state.badges.includes(badgeId)) continue; // Already earned
    
    const requirement = badge.requirement;
    let earned = true;
    
    for (const [key, value] of Object.entries(requirement)) {
      if (state.achievements[key] < value) {
        earned = false;
        break;
      }
    }
    
    if (earned) {
      newBadges.push(badgeId);
      state.badges.push(badgeId);
      showBadgeNotification(badge);
    }
  }
  
  if (newBadges.length > 0) {
    saveGameProgress();
    updateBadgesDisplay();
  }
}

function showBadgeNotification(badge) {
  // Create notification element
  const notification = document.createElement('div');
  notification.className = 'badge-notification';
  notification.innerHTML = `
    <div class="badge-popup">
      <div class="badge-icon">${badge.icon}</div>
      <div class="badge-name">${badge.name}</div>
      <div class="badge-desc">${badge.description}</div>
    </div>
  `;
  
  document.body.appendChild(notification);
  
  // Animate in
  setTimeout(() => notification.classList.add('show'), 100);
  
  // Remove after 3 seconds
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => document.body.removeChild(notification), 300);
  }, 3000);
}

function levelUp() {
  state.level++;
  state.achievements.levelsCompleted++;
  enemiesDestroyedThisLevel = 0;
  
  if (LEVEL_CONFIG[state.level]) {
    currentLevelConfig = LEVEL_CONFIG[state.level];
    enemiesRequiredForNextLevel = currentLevelConfig.enemiesPerWave;
  } else {
    // Max level reached, increase difficulty
    currentLevelConfig = {
      enemiesPerWave: currentLevelConfig.enemiesPerWave + 2,
      enemySpeed: currentLevelConfig.enemySpeed + 1,
      spawnRate: Math.max(0.1, currentLevelConfig.spawnRate - 0.1),
      enemyShootChance: Math.min(1.0, currentLevelConfig.enemyShootChance + 0.1)
    };
    enemiesRequiredForNextLevel = currentLevelConfig.enemiesPerWave;
  }
  
  updateUI();
  saveGameProgress();
  checkBadges();
  
  // Show level up notification
  showLevelUpNotification();
}

function showLevelUpNotification() {
  const notification = document.createElement('div');
  notification.className = 'level-notification';
  notification.innerHTML = `
    <div class="level-popup">
      <div class="level-text">LEVEL UP!</div>
      <div class="level-number">Level ${state.level}</div>
    </div>
  `;
  
  document.body.appendChild(notification);
  
  setTimeout(() => notification.classList.add('show'), 100);
  
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => document.body.removeChild(notification), 300);
  }, 2000);
}

function startGame() {
  console.log('Start button clicked!'); // Debug log
  console.log('startScreenEl:', startScreenEl); // Debug log
  console.log('state:', state); // Debug log
  
  if (startScreenEl) {
    state.isStarted = true;
    state.achievements.gamesPlayed++;
    enemiesDestroyedThisLevel = 0;
    enemiesRequiredForNextLevel = currentLevelConfig.enemiesPerWave;
    
    console.log('Before hiding - classes:', startScreenEl.className); // Debug log
    startScreenEl.classList.add('hidden');
    startScreenEl.style.display = 'none'; // Force hide
    console.log('After hiding - classes:', startScreenEl.className); // Debug log
    console.log('Computed style display:', window.getComputedStyle(startScreenEl).display); // Debug log
    console.log('Game started!'); // Debug log
    
    updateUI();
    saveGameProgress();
  } else {
    console.error('startScreenEl is null!'); // Debug log
  }
}


function restart() {
  // cleanup entities
  for (const b of bullets) scene.remove(b);
  for (const e of enemies) scene.remove(e);
  for (const eb of enemyBullets) scene.remove(eb);
  for (const p of powerupItems) scene.remove(p);
  for (const ep of explosionParticles) scene.remove(ep);
  
  bullets.length = 0;
  enemies.length = 0;
  enemyBullets.length = 0;
  powerupItems.length = 0;
  explosionParticles.length = 0;

  state.score = 0;
  state.lives = 3;
  state.isGameOver = false;
  state.isStarted = true;
  scoreEl.textContent = 'Score: 0';
  livesEl.textContent = 'Lives: 3';
  overlayEl.classList.add('hidden');

  player.position.set(0, -8, 0);
  spawnInterval = SPAWN_INTERVAL_START;
  spawnTimer = 0;
  shootCooldown = 0;
  powerupTimer = 4;
  powers.rapid = 0;
  powers.shield = 0;
}

function updateParticles(delta) {
  for (let i = explosionParticles.length - 1; i >= 0; i--) {
    const p = explosionParticles[i];
    if (p.userData && p.userData.type === 'trail') {
      p.userData.life -= delta;
      p.material.opacity = Math.max(0, p.userData.life * 3);
      
      if (p.userData.life <= 0) {
        scene.remove(p);
        explosionParticles.splice(i, 1);
      }
    }
  }
}

function spawnExplosion(x, y, z, color = 0xffe066) {
  const count = 15;
  for (let i = 0; i < count; i++) {
    const geometry = new THREE.SphereGeometry(0.1, 4, 4);
    const material = new THREE.MeshBasicMaterial({ 
      color, 
      transparent: true, 
      opacity: 0.9 
    });
    const piece = new THREE.Mesh(geometry, material);
    piece.position.set(x, y, z);
    
    const angle = (i / count) * Math.PI * 2;
    const speed = 8 + Math.random() * 12;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed;
    const vz = (Math.random() - 0.5) * speed;
    
    piece.userData = { 
      type: 'fx', 
      vx, vy, vz, 
      life: 0.6 
    };
    scene.add(piece);
    explosionParticles.push(piece);
  }
}

function sphereIntersect(p1, r1, p2, r2) {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  const dz = p1.z - p2.z;
  const rr = r1 + r2;
  return dx * dx + dy * dy + dz * dz <= rr * rr;
}

function applyPower(kind) {
  if (kind === 'rapid') powers.rapid = Math.max(powers.rapid, POWERUP_DURATION);
  if (kind === 'shield') powers.shield = Math.max(powers.shield, POWERUP_DURATION);
}

function renderPowerChips() {
  if (!powerupsEl) return;
  const chips = [];
  if (powers.rapid > 0) chips.push(`<span class="chip">Rapid ${(powers.rapid).toFixed(0)}s</span>`);
  if (powers.shield > 0) chips.push(`<span class="chip">Shield ${(powers.shield).toFixed(0)}s</span>`);
  powerupsEl.innerHTML = chips.join('');
}

function shake(duration, intensity) {
  shakeTime = Math.max(shakeTime, duration);
  shakeIntensity = Math.max(shakeIntensity, intensity);
}

function applyShake(delta) {
  if (shakeTime > 0) {
    shakeTime -= delta;
    const i = shakeIntensity * (shakeTime);
    camera.position.x = (Math.random() - 0.5) * i;
    camera.position.y = (Math.random() - 0.5) * i;
    if (shakeTime <= 0) {
      camera.position.x = 0;
      camera.position.y = 0;
    }
  }
}



function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}


