// Canvas rendering: hedges, corridors, the pool of light, fog of
// war, dewdrops, shadow wisps, the violet gate and its beam.

import { COLOURS, LIGHT } from "./config.js";
import { WALL, cellXY } from "./maze.js";

export function boardGeometry(canvas, maze) {
  const cell = Math.floor(Math.min(canvas.width / maze.cols, canvas.height / maze.rows));
  return {
    cell,
    originX: Math.floor((canvas.width - cell * maze.cols) / 2),
    originY: Math.floor((canvas.height - cell * maze.rows) / 2),
  };
}

function cellCentre(geometry, x, y) {
  return {
    px: geometry.originX + (x + 0.5) * geometry.cell,
    py: geometry.originY + (y + 0.5) * geometry.cell,
  };
}

function drawCorridors(ctx, game, geometry) {
  const { maze, explored } = game;
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const index = y * maze.cols + x;
      const seen = explored.has(index);
      ctx.fillStyle = seen ? COLOURS.explored : COLOURS.night;
      ctx.fillRect(
        geometry.originX + x * geometry.cell,
        geometry.originY + y * geometry.cell,
        geometry.cell,
        geometry.cell,
      );
    }
  }
}

function drawHedges(ctx, game, geometry) {
  const { maze } = game;
  const thick = Math.max(5, geometry.cell * 0.24);
  ctx.strokeStyle = COLOURS.hedge;
  ctx.lineWidth = thick;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const walls = maze.walls[y * maze.cols + x];
      const left = geometry.originX + x * geometry.cell;
      const top = geometry.originY + y * geometry.cell;
      if (walls & WALL.north) { ctx.moveTo(left, top); ctx.lineTo(left + geometry.cell, top); }
      if (walls & WALL.west) { ctx.moveTo(left, top); ctx.lineTo(left, top + geometry.cell); }
      if (x === maze.cols - 1 && (walls & WALL.east)) {
        ctx.moveTo(left + geometry.cell, top);
        ctx.lineTo(left + geometry.cell, top + geometry.cell);
      }
      if (y === maze.rows - 1 && (walls & WALL.south)) {
        ctx.moveTo(left, top + geometry.cell);
        ctx.lineTo(left + geometry.cell, top + geometry.cell);
      }
    }
  }
  ctx.stroke();
}

function drawDewdrops(ctx, game, geometry, time) {
  for (const index of game.dewdrops) {
    const { x, y } = cellXY(game.maze, index);
    const { px, py } = cellCentre(geometry, x, y);
    const bob = Math.sin(time * 2.4 + index) * geometry.cell * 0.06;
    const radius = geometry.cell * 0.17;
    const glow = ctx.createRadialGradient(px, py + bob, 0, px, py + bob, radius * 3);
    glow.addColorStop(0, "rgba(139, 233, 253, 0.85)");
    glow.addColorStop(1, "rgba(139, 233, 253, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py + bob, radius * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.dewdrop;
    ctx.beginPath();
    ctx.arc(px, py + bob, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGate(ctx, game, geometry, time) {
  const gate = cellXY(game.maze, game.maze.exit);
  const { px, py } = cellCentre(geometry, gate.x, gate.y);
  const pulse = 0.75 + Math.sin(time * 3) * 0.25;
  const beam = ctx.createLinearGradient(px, py - geometry.cell * 3.2, px, py);
  beam.addColorStop(0, "rgba(199, 125, 255, 0)");
  beam.addColorStop(1, `rgba(199, 125, 255, ${0.5 * pulse})`);
  ctx.fillStyle = beam;
  ctx.fillRect(px - geometry.cell * 0.16, py - geometry.cell * 3.2, geometry.cell * 0.32, geometry.cell * 3.2);
  ctx.strokeStyle = COLOURS.gate;
  ctx.lineWidth = Math.max(3, geometry.cell * 0.12);
  ctx.beginPath();
  ctx.arc(px, py, geometry.cell * 0.34 * pulse + geometry.cell * 0.08, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLOURS.gateCore;
  ctx.beginPath();
  ctx.arc(px, py, geometry.cell * 0.14, 0, Math.PI * 2);
  ctx.fill();
}

function drawWisps(ctx, game, geometry, time) {
  for (const wisp of game.wisps) {
    const { px, py } = cellCentre(geometry, wisp.x, wisp.y);
    const sway = Math.sin(time * 2 + wisp.seed) * geometry.cell * 0.08;
    const radius = geometry.cell * 0.3;
    const glow = ctx.createRadialGradient(px + sway, py, 0, px + sway, py, radius * 2.4);
    glow.addColorStop(0, "rgba(179, 136, 255, 0.75)");
    glow.addColorStop(1, "rgba(179, 136, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px + sway, py, radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.wisp;
    ctx.beginPath();
    ctx.arc(px + sway, py, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.deepNight;
    ctx.beginPath();
    ctx.arc(px + sway - radius * 0.35, py - radius * 0.15, radius * 0.16, 0, Math.PI * 2);
    ctx.arc(px + sway + radius * 0.35, py - radius * 0.15, radius * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFirefly(ctx, game, geometry, time) {
  const { px, py } = cellCentre(geometry, game.player.x, game.player.y);
  const flicker = 0.9 + Math.sin(time * 7) * 0.1;
  const radius = geometry.cell * 0.26;
  ctx.fillStyle = "rgba(238, 242, 255, 0.55)";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(
      px + side * radius * 0.9,
      py - radius * 0.7,
      radius * 0.85,
      radius * 0.4,
      side * -0.6,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  const glow = ctx.createRadialGradient(px, py, 0, px, py, radius * 4 * flicker);
  glow.addColorStop(0, "rgba(255, 209, 102, 0.95)");
  glow.addColorStop(1, "rgba(255, 209, 102, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(px, py, radius * 4 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.firefly;
  ctx.beginPath();
  ctx.arc(px, py, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.fireflyCore;
  ctx.beginPath();
  ctx.arc(px, py, radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

function drawDarkness(ctx, game, geometry) {
  const { canvas } = ctx;
  const revealAll = game.state === "title" || game.now < game.player.burstUntil;
  const { px, py } = cellCentre(geometry, game.player.x, game.player.y);
  const radius = geometry.cell * LIGHT.radiusCells * (0.45 + 0.55 * (game.player.light / LIGHT.max));
  const dark = ctx.createRadialGradient(px, py, radius * 0.35, px, py, radius);
  dark.addColorStop(0, "rgba(4, 6, 18, 0)");
  dark.addColorStop(0.72, "rgba(4, 6, 18, 0.3)");
  dark.addColorStop(1, "rgba(4, 6, 18, 0.88)");
  ctx.fillStyle = revealAll ? "rgba(4, 6, 18, 0.18)" : dark;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (!revealAll) {
    // Explored corridors stay faintly readable through the fog.
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    for (const index of game.explored) {
      const { x, y } = cellXY(game.maze, index);
      ctx.fillStyle = "rgba(0, 0, 0, 0.52)";
      ctx.fillRect(
        geometry.originX + x * geometry.cell,
        geometry.originY + y * geometry.cell,
        geometry.cell,
        geometry.cell,
      );
    }
    ctx.restore();
  }
}

function drawExploredHedges(ctx, game, geometry) {
  // Remembered hedges stay readable through the fog, fainter than lit ones.
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = COLOURS.hedgeEdge;
  ctx.lineWidth = Math.max(3, geometry.cell * 0.13);
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const index of game.explored) {
    const { x, y } = cellXY(game.maze, index);
    const walls = game.maze.walls[index];
    const left = geometry.originX + x * geometry.cell;
    const top = geometry.originY + y * geometry.cell;
    if (walls & WALL.north) { ctx.moveTo(left, top); ctx.lineTo(left + geometry.cell, top); }
    if (walls & WALL.south) { ctx.moveTo(left, top + geometry.cell); ctx.lineTo(left + geometry.cell, top + geometry.cell); }
    if (walls & WALL.west) { ctx.moveTo(left, top); ctx.lineTo(left, top + geometry.cell); }
    if (walls & WALL.east) { ctx.moveTo(left + geometry.cell, top); ctx.lineTo(left + geometry.cell, top + geometry.cell); }
  }
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, game, geometry) {
  for (const particle of game.particles) {
    const { px, py } = cellCentre(geometry, particle.x, particle.y);
    ctx.fillStyle = particle.colour;
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1.5, geometry.cell * 0.07), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCompass(ctx, game, geometry) {
  if (game.now >= game.player.compassUntil) return;
  const gate = cellXY(game.maze, game.maze.exit);
  const from = cellCentre(geometry, game.player.x, game.player.y);
  const angle = Math.atan2(gate.y - game.player.y, gate.x - game.player.x);
  const length = geometry.cell * 1.7;
  const tipX = from.px + Math.cos(angle) * length;
  const tipY = from.py + Math.sin(angle) * length;
  ctx.strokeStyle = COLOURS.gate;
  ctx.fillStyle = COLOURS.gate;
  ctx.lineWidth = Math.max(3, geometry.cell * 0.1);
  ctx.beginPath();
  ctx.moveTo(from.px, from.py);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX - Math.cos(angle - 0.45) * geometry.cell * 0.42, tipY - Math.sin(angle - 0.45) * geometry.cell * 0.42);
  ctx.lineTo(tipX - Math.cos(angle + 0.45) * geometry.cell * 0.42, tipY - Math.sin(angle + 0.45) * geometry.cell * 0.42);
  ctx.closePath();
  ctx.fill();
}

export function drawScene(ctx, game, time) {
  const geometry = boardGeometry(ctx.canvas, game.maze);
  ctx.fillStyle = COLOURS.deepNight;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  drawCorridors(ctx, game, geometry);
  drawGate(ctx, game, geometry, time);
  drawDewdrops(ctx, game, geometry, time);
  drawHedges(ctx, game, geometry);
  drawWisps(ctx, game, geometry, time);
  drawDarkness(ctx, game, geometry);
  drawExploredHedges(ctx, game, geometry);
  drawParticles(ctx, game, geometry);
  drawFirefly(ctx, game, geometry, time);
  drawCompass(ctx, game, geometry);
  return geometry;
}
