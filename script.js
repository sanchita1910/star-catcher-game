const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");

const scoreEl = document.querySelector("#score");
const bestEl = document.querySelector("#best");
const livesEl = document.querySelector("#lives");
const overlay = document.querySelector("#overlay");
const startButton = document.querySelector("#startButton");
const pauseButton = document.querySelector("#pauseButton");
const leftButton = document.querySelector("#leftButton");
const rightButton = document.querySelector("#rightButton");

const width = canvas.width;
const height = canvas.height;
const bestKey = "star-catcher-best";

const state = {
  running: false,
  paused: false,
  score: 0,
  lives: 3,
  best: Number(localStorage.getItem(bestKey) || 0),
  spawnTimer: 0,
  lastTime: 0,
  moveLeft: false,
  moveRight: false,
  stars: [],
  sparks: [],
  player: {
    x: width / 2,
    y: height - 54,
    w: 78,
    h: 24,
    speed: 420
  }
};

bestEl.textContent = state.best;

function resetGame() {
  state.running = true;
  state.paused = false;
  state.score = 0;
  state.lives = 3;
  state.spawnTimer = 0;
  state.lastTime = performance.now();
  state.stars = [];
  state.sparks = [];
  state.player.x = width / 2;
  overlay.classList.add("hidden");
  pauseButton.textContent = "Pause";
  updateHud();
  requestAnimationFrame(loop);
}

function updateHud() {
  scoreEl.textContent = state.score;
  bestEl.textContent = state.best;
  livesEl.textContent = state.lives;
}

function spawnDrop() {
  const isAsteroid = Math.random() < Math.min(0.2 + state.score / 240, 0.42);
  const radius = isAsteroid ? 18 + Math.random() * 10 : 13 + Math.random() * 8;

  state.stars.push({
    x: radius + Math.random() * (width - radius * 2),
    y: -radius,
    r: radius,
    speed: 120 + Math.random() * 115 + state.score * 1.4,
    spin: Math.random() * Math.PI,
    type: isAsteroid ? "asteroid" : "star"
  });
}

function loop(now) {
  if (!state.running) return;

  const delta = Math.min((now - state.lastTime) / 1000, 0.033);
  state.lastTime = now;

  if (!state.paused) {
    update(delta);
  }

  draw();
  requestAnimationFrame(loop);
}

function update(delta) {
  const player = state.player;
  const direction = Number(state.moveRight) - Number(state.moveLeft);
  player.x += direction * player.speed * delta;
  player.x = Math.max(player.w / 2, Math.min(width - player.w / 2, player.x));

  state.spawnTimer -= delta;
  if (state.spawnTimer <= 0) {
    spawnDrop();
    state.spawnTimer = Math.max(0.28, 0.82 - state.score / 210);
  }

  for (const drop of state.stars) {
    drop.y += drop.speed * delta;
    drop.spin += delta * 4;

    if (hitsPlayer(drop)) {
      if (drop.type === "asteroid") {
        state.lives -= 1;
        burst(drop.x, drop.y, "#ff5a6d");
        if (state.lives <= 0) {
          endGame();
        }
      } else {
        state.score += 1;
        state.best = Math.max(state.best, state.score);
        localStorage.setItem(bestKey, String(state.best));
        burst(drop.x, drop.y, "#ffd05a");
      }
      drop.caught = true;
      updateHud();
    }
  }

  state.stars = state.stars.filter((drop) => !drop.caught && drop.y < height + 50);

  for (const spark of state.sparks) {
    spark.life -= delta;
    spark.x += spark.vx * delta;
    spark.y += spark.vy * delta;
  }
  state.sparks = state.sparks.filter((spark) => spark.life > 0);
}

function hitsPlayer(drop) {
  const player = state.player;
  const closestX = Math.max(player.x - player.w / 2, Math.min(drop.x, player.x + player.w / 2));
  const closestY = Math.max(player.y - player.h / 2, Math.min(drop.y, player.y + player.h / 2));
  const dx = drop.x - closestX;
  const dy = drop.y - closestY;
  return dx * dx + dy * dy < drop.r * drop.r;
}

function burst(x, y, color) {
  for (let i = 0; i < 12; i += 1) {
    const angle = (Math.PI * 2 * i) / 12;
    state.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * (80 + Math.random() * 90),
      vy: Math.sin(angle) * (80 + Math.random() * 90),
      life: 0.34,
      color
    });
  }
}

function endGame() {
  state.running = false;
  overlay.classList.remove("hidden");
  overlay.querySelector("h1").textContent = "Game Over";
  overlay.querySelector("p").textContent = `You caught ${state.score} stars. Try again and beat your best score.`;
  startButton.textContent = "Play Again";
}

function draw() {
  drawSpace();
  for (const drop of state.stars) {
    if (drop.type === "asteroid") {
      drawAsteroid(drop);
    } else {
      drawStar(drop);
    }
  }
  drawPlayer();
  drawSparks();

  if (state.paused) {
    ctx.fillStyle = "rgba(15, 16, 23, 0.58)";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#fffaf0";
    ctx.font = "800 52px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("Paused", width / 2, height / 2);
  }
}

function drawSpace() {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#111629");
  sky.addColorStop(0.55, "#16131f");
  sky.addColorStop(1, "#241826");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(255, 250, 240, 0.72)";
  for (let i = 0; i < 55; i += 1) {
    const x = (i * 97) % width;
    const y = (i * 53) % height;
    const r = 1 + ((i * 7) % 3) * 0.45;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer() {
  const player = state.player;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.fillStyle = "#3bd6c6";
  ctx.strokeStyle = "#fffaf0";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-player.w / 2, -player.h / 2, player.w, player.h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#141218";
  ctx.fillRect(-18, -5, 36, 10);
  ctx.restore();
}

function drawStar(drop) {
  ctx.save();
  ctx.translate(drop.x, drop.y);
  ctx.rotate(drop.spin);
  ctx.fillStyle = "#ffd05a";
  ctx.strokeStyle = "#fff4ba";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? drop.r : drop.r * 0.45;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawAsteroid(drop) {
  ctx.save();
  ctx.translate(drop.x, drop.y);
  ctx.rotate(drop.spin * 0.45);
  ctx.fillStyle = "#ff5a6d";
  ctx.strokeStyle = "#ffd5da";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 9; i += 1) {
    const angle = (i * Math.PI * 2) / 9;
    const bump = 0.74 + (((i * 17) % 5) / 10);
    ctx.lineTo(Math.cos(angle) * drop.r * bump, Math.sin(angle) * drop.r * bump);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSparks() {
  for (const spark of state.sparks) {
    ctx.globalAlpha = Math.max(spark.life / 0.34, 0);
    ctx.fillStyle = spark.color;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function setButtonHeld(button, key, value) {
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    state[key] = value;
  });
  button.addEventListener("pointerup", () => {
    state[key] = false;
  });
  button.addEventListener("pointerleave", () => {
    state[key] = false;
  });
}

startButton.addEventListener("click", resetGame);

pauseButton.addEventListener("click", () => {
  if (!state.running) return;
  state.paused = !state.paused;
  pauseButton.textContent = state.paused ? "Resume" : "Pause";
});

setButtonHeld(leftButton, "moveLeft", true);
setButtonHeld(rightButton, "moveRight", true);

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") state.moveLeft = true;
  if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") state.moveRight = true;
  if (event.key === " " && state.running) {
    state.paused = !state.paused;
    pauseButton.textContent = state.paused ? "Resume" : "Pause";
  }
});

window.addEventListener("keyup", (event) => {
  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") state.moveLeft = false;
  if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") state.moveRight = false;
});

draw();
