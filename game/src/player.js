// The firefly: glide movement between cells, the light it carries,
// and its two tools. Position is in cell units so rendering and
// collision share one coordinate system.

import { LIGHT, MOTION } from "./config.js";
import { DIRECTIONS, cellIndex, cellXY } from "./maze.js";

export class Firefly {
  constructor(maze, level) {
    const start = cellXY(maze, maze.start);
    this.cellX = start.x;
    this.cellY = start.y;
    this.x = start.x;
    this.y = start.y;
    this.targetX = start.x;
    this.targetY = start.y;
    this.path = [];
    this.light = LIGHT.start;
    this.burstsLeft = level.bursts;
    this.compassesLeft = level.compasses;
    this.burstUntil = 0;
    this.compassUntil = 0;
    this.steps = 0;
    this.facing = "east";
  }

  get cellIndex() {
    return this.cellY * 1000 + this.cellX;
  }

  indexIn(maze) {
    return cellIndex(maze, this.cellX, this.cellY);
  }

  get moving() {
    return this.x !== this.targetX || this.y !== this.targetY;
  }

  tryStep(maze, directionName) {
    const dir = DIRECTIONS.find((d) => d.name === directionName);
    if (!dir || this.moving) return false;
    if (maze.walls[this.indexIn(maze)] & dir.wall) return false;
    this.path = [];
    this.facing = directionName;
    this.targetX = this.cellX + dir.dx;
    this.targetY = this.cellY + dir.dy;
    return true;
  }

  followPath(maze, path) {
    // path includes the current cell first; walk the rest in order.
    this.path = path.slice(1);
    this.advancePath(maze);
  }

  advancePath(maze) {
    if (this.moving || this.path.length === 0) return;
    const next = cellXY(maze, this.path.shift());
    this.facing = next.x > this.cellX ? "east"
      : next.x < this.cellX ? "west"
        : next.y > this.cellY ? "south" : "north";
    this.targetX = next.x;
    this.targetY = next.y;
  }

  update(dt, maze, onArrive) {
    if (!this.moving) {
      this.advancePath(maze);
      return;
    }
    const distance = MOTION.playerCellsPerSecond * dt;
    const dx = this.targetX - this.x;
    const dy = this.targetY - this.y;
    const remaining = Math.hypot(dx, dy);
    if (remaining <= distance) {
      this.x = this.targetX;
      this.y = this.targetY;
      this.cellX = this.targetX;
      this.cellY = this.targetY;
      this.steps += 1;
      onArrive(this.indexIn(maze));
      this.advancePath(maze);
    } else {
      this.x += (dx / remaining) * distance;
      this.y += (dy / remaining) * distance;
    }
  }

  drainLight(dt, level) {
    this.light = Math.max(0, this.light - level.drainPerSecond * dt);
    return this.light;
  }

  refill(amount) {
    this.light = Math.min(LIGHT.max, this.light + amount);
  }

  useBurst(nowSeconds) {
    if (this.burstsLeft <= 0) return false;
    this.burstsLeft -= 1;
    this.burstUntil = nowSeconds + LIGHT.burstSeconds;
    return true;
  }

  useCompass(nowSeconds) {
    if (this.compassesLeft <= 0) return false;
    this.compassesLeft -= 1;
    this.compassUntil = nowSeconds + LIGHT.compassSeconds;
    return true;
  }

  respawnAtStart(maze) {
    const start = cellXY(maze, maze.start);
    this.cellX = start.x;
    this.cellY = start.y;
    this.x = start.x;
    this.y = start.y;
    this.targetX = start.x;
    this.targetY = start.y;
    this.path = [];
    this.light = LIGHT.start;
  }
}
