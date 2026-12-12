// Game state machine: title, playing, level clear and the final
// dawn. Owns the timer, the shadow wisps, pickups and the HUD.

import { BEST_TIME_KEY, LEVELS, LIGHT, MOTION } from "./config.js";
import { generateMaze, openNeighbours, placeNightItems, shortestPath, cellXY } from "./maze.js";
import { Firefly } from "./player.js";
import { mulberry32, pick, seedForNight } from "./random.js";
import { drawScene, boardGeometry } from "./render.js";
import { drawMinimap, exploredShare } from "./map.js";

export function formatClock(totalSeconds) {
  const whole = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(whole / 60);
  const seconds = whole % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export class FireflyMazeGame {
  constructor({ canvas, minimap, hud, sound, onOverlay }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.minimapCtx = minimap.getContext("2d");
    this.hud = hud;
    this.sound = sound;
    this.onOverlay = onOverlay;
    this.state = "title";
    this.levelIndex = 0;
    this.runSeed = 20261212;
    this.totalSeconds = 0;
    this.totalSteps = 0;
    this.now = 0;
    this.lastFrame = 0;
    this.particles = [];
    this.toastUntil = 0;
    this.prepareLevel(0, this.runSeed);
  }

  prepareLevel(levelIndex, runSeed) {
    this.levelIndex = levelIndex;
    this.level = LEVELS[levelIndex];
    const seed = seedForNight(runSeed, levelIndex);
    this.maze = generateMaze(this.level.cols, this.level.rows, seed);
    const placed = placeNightItems(this.maze, this.level, seed);
    this.dewdrops = new Set(placed.dewdrops);
    this.dewdropsTaken = 0;
    this.player = new Firefly(this.maze, this.level);
    this.explored = new Set();
    this.levelSeconds = 0;
    this.penaltySeconds = 0;
    this.wispRng = mulberry32((seed ^ 0x77c1) >>> 0);
    this.wisps = placed.wispStarts.map((index, i) => {
      const { x, y } = cellXY(this.maze, index);
      return {
        cellX: x, cellY: y, x, y, targetX: x, targetY: y,
        pause: i * 0.4, seed: i * 1.7 + 1, lastCell: -1,
      };
    });
    this.markExplored();
  }

  startRun(seed) {
    this.runSeed = seed;
    this.totalSeconds = 0;
    this.totalSteps = 0;
    this.prepareLevel(0, seed);
    this.state = "playing";
    this.onOverlay(null);
  }

  restartLevel() {
    if (this.state !== "playing") return;
    this.prepareLevel(this.levelIndex, this.runSeed);
    this.showToast(`${this.level.name} — try again, little light.`);
  }

  markExplored() {
    const radius = 2.4;
    const cx = Math.round(this.player.x);
    const cy = Math.round(this.player.y);
    for (let y = Math.max(0, cy - 3); y <= Math.min(this.maze.rows - 1, cy + 3); y += 1) {
      for (let x = Math.max(0, cx - 3); x <= Math.min(this.maze.cols - 1, cx + 3); x += 1) {
        if (Math.hypot(x - this.player.x, y - this.player.y) <= radius) {
          this.explored.add(y * this.maze.cols + x);
        }
      }
    }
  }

  move(direction) {
    if (this.state !== "playing") return;
    if (this.player.tryStep(this.maze, direction)) {
      this.sound.step();
    } else if (!this.player.moving) {
      this.sound.blocked();
    }
  }

  clickPoint(px, py) {
    if (this.state !== "playing") return;
    const geometry = boardGeometry(this.canvas, this.maze);
    const cellX = Math.floor((px - geometry.originX) / geometry.cell);
    const cellY = Math.floor((py - geometry.originY) / geometry.cell);
    if (cellX < 0 || cellY < 0 || cellX >= this.maze.cols || cellY >= this.maze.rows) return;
    const target = cellY * this.maze.cols + cellX;
    if (!this.explored.has(target)) {
      this.showToast("Too dark to walk there — explore closer first.");
      return;
    }
    const path = shortestPath(this.maze, this.player.indexIn(this.maze), target);
    if (path.length > 1) this.player.followPath(this.maze, path);
  }

  useBurst() {
    if (this.state !== "playing") return;
    if (this.player.useBurst(this.now)) {
      this.sound.burst();
      this.burstParticles(this.player.x, this.player.y, "#ffd166");
      this.showToast("Light burst — the whole garden, briefly.");
    } else {
      this.showToast("No light bursts left this night.");
    }
  }

  useCompass() {
    if (this.state !== "playing") return;
    if (this.player.useCompass(this.now)) {
      this.sound.compass();
      this.showToast("The compass leans toward the violet gate.");
    } else {
      this.showToast("No compass charges left this night.");
    }
  }

  showToast(message) {
    this.toastMessage = message;
    this.toastUntil = this.now + 3.2;
    if (this.hud.toast) {
      this.hud.toast.textContent = message;
      this.hud.toast.hidden = false;
    }
  }

  burstParticles(x, y, colour) {
    for (let i = 0; i < MOTION.particleCount; i += 1) {
      const angle = (i / MOTION.particleCount) * Math.PI * 2;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * (0.8 + (i % 5) * 0.22),
        vy: Math.sin(angle) * (0.8 + (i % 3) * 0.25),
        life: 1,
        colour,
      });
    }
  }

  onPlayerArrive(index) {
    this.markExplored();
    if (this.dewdrops.has(index)) {
      this.dewdrops.delete(index);
      this.dewdropsTaken += 1;
      this.player.refill(LIGHT.dewdropRefill);
      this.sound.pickup();
      const { x, y } = cellXY(this.maze, index);
      this.burstParticles(x, y, "#8be9fd");
      this.showToast(`Dewdrop gathered — light +${LIGHT.dewdropRefill}.`);
    }
    if (index === this.maze.exit && this.state === "playing") {
      this.finishLevel();
    }
  }

  finishLevel() {
    this.totalSeconds += this.levelSeconds + this.penaltySeconds;
    this.totalSteps += this.player.steps;
    const gate = cellXY(this.maze, this.maze.exit);
    this.burstParticles(gate.x, gate.y, "#c77dff");
    if (this.levelIndex >= LEVELS.length - 1) {
      this.state = "won";
      this.sound.gateFound();
      let best = null;
      try {
        const previous = Number(window.localStorage.getItem(BEST_TIME_KEY));
        best = previous > 0 ? Math.min(previous, this.totalSeconds) : this.totalSeconds;
        window.localStorage.setItem(BEST_TIME_KEY, String(best));
      } catch {
        best = this.totalSeconds;
      }
      this.onOverlay({ kind: "won", totalSeconds: this.totalSeconds, totalSteps: this.totalSteps, best });
    } else {
      this.state = "level-clear";
      this.sound.gateFound();
      this.onOverlay({
        kind: "clear",
        levelName: this.level.name,
        seconds: this.levelSeconds + this.penaltySeconds,
        steps: this.player.steps,
        dewdrops: this.dewdropsTaken,
      });
    }
  }

  nextLevel() {
    this.prepareLevel(this.levelIndex + 1, this.runSeed);
    this.state = "playing";
    this.onOverlay(null);
    this.showToast(`${this.level.name} — deeper dark, faster drain.`);
  }

  lightOut() {
    this.penaltySeconds += LIGHT.lightOutPenaltySeconds;
    this.player.respawnAtStart(this.maze);
    this.sound.lightOut();
    this.markExplored();
    this.showToast(`Your light went out — back to the entrance, +${LIGHT.lightOutPenaltySeconds}s.`);
  }

  updateWisps(dt) {
    for (const wisp of this.wisps) {
      if (wisp.x === wisp.targetX && wisp.y === wisp.targetY) {
        wisp.pause -= dt;
        if (wisp.pause > 0) continue;
        const here = wisp.cellY * this.maze.cols + wisp.cellX;
        const options = openNeighbours(this.maze, here);
        const forward = options.filter((option) => option.index !== wisp.lastCell);
        const chosen = pick(this.wispRng, forward.length > 0 ? forward : options);
        if (!chosen) continue;
        wisp.lastCell = here;
        wisp.targetX = chosen.x;
        wisp.targetY = chosen.y;
        wisp.pause = MOTION.wispPauseSeconds;
      }
      const dx = wisp.targetX - wisp.x;
      const dy = wisp.targetY - wisp.y;
      const remaining = Math.hypot(dx, dy);
      const step = this.level.wispSpeed * dt;
      if (remaining <= step) {
        wisp.x = wisp.targetX;
        wisp.y = wisp.targetY;
        wisp.cellX = wisp.targetX;
        wisp.cellY = wisp.targetY;
      } else {
        wisp.x += (dx / remaining) * step;
        wisp.y += (dy / remaining) * step;
      }
      const touching = Math.hypot(wisp.x - this.player.x, wisp.y - this.player.y) < 0.55;
      if (touching && this.now > (wisp.cooldownUntil || 0)) {
        wisp.cooldownUntil = this.now + 2.5;
        this.player.light = Math.max(0, this.player.light - LIGHT.wispCost);
        this.sound.hurt();
        this.burstParticles(this.player.x, this.player.y, "#b388ff");
        this.showToast(`A shadow wisp brushed you — light -${LIGHT.wispCost}.`);
        wisp.targetX = wisp.cellX;
        wisp.targetY = wisp.cellY;
        wisp.x = wisp.cellX;
        wisp.y = wisp.cellY;
      }
    }
  }

  update(dt) {
    this.now += dt;
    for (const particle of this.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.life -= dt * 1.4;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
    if (this.hud.toast && this.now > this.toastUntil) this.hud.toast.hidden = true;
    if (this.state !== "playing") return;
    this.levelSeconds += dt;
    this.player.update(dt, this.maze, (index) => this.onPlayerArrive(index));
    this.markExplored();
    this.updateWisps(dt);
    if (this.state === "playing" && this.player.drainLight(dt, this.level) <= 0) {
      this.lightOut();
    }
  }

  refreshHud() {
    const settled = this.state === "won" || this.state === "level-clear";
    const shownSeconds = settled
      ? this.totalSeconds
      : this.totalSeconds + this.levelSeconds + this.penaltySeconds;
    this.hud.level.textContent = `Night ${this.levelIndex + 1} · ${this.level.name}`;
    this.hud.time.textContent = formatClock(shownSeconds);
    this.hud.steps.textContent = String(settled ? this.totalSteps : this.totalSteps + this.player.steps);
    this.hud.dewdrops.textContent = `${this.dewdropsTaken} / ${this.level.dewdrops}`;
    this.hud.lightText.textContent = `${Math.ceil(this.player.light)}`;
    this.hud.lightFill.style.width = `${Math.max(0, Math.min(100, this.player.light))}%`;
    this.hud.lightFill.classList.toggle("low", this.player.light < 28);
    this.hud.bursts.textContent = "✦".repeat(this.player.burstsLeft) || "—";
    this.hud.compasses.textContent = "➤".repeat(this.player.compassesLeft) || "—";
    this.hud.explored.textContent = `${Math.round(exploredShare(this) * 100)}%`;
  }

  frame(timestamp) {
    const dt = Math.min(0.05, this.lastFrame ? (timestamp - this.lastFrame) / 1000 : 0.016);
    this.lastFrame = timestamp;
    this.update(dt);
    drawScene(this.ctx, this, this.now);
    drawMinimap(this.minimapCtx, this);
    this.refreshHud();
    window.requestAnimationFrame((next) => this.frame(next));
  }

  run() {
    window.requestAnimationFrame((timestamp) => this.frame(timestamp));
  }
}
