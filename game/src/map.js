// The fog-of-war minimap: corridors appear as the firefly explores,
// the gate shows only once seen, and the firefly is a warm dot.

import { COLOURS } from "./config.js";
import { WALL, cellXY } from "./maze.js";

export function drawMinimap(ctx, game) {
  const { maze, explored, player } = game;
  const width = ctx.canvas.width;
  const height = ctx.canvas.height;
  ctx.fillStyle = COLOURS.deepNight;
  ctx.fillRect(0, 0, width, height);
  const cell = Math.max(4, Math.floor(Math.min(width / maze.cols, height / maze.rows)));
  const originX = Math.floor((width - cell * maze.cols) / 2);
  const originY = Math.floor((height - cell * maze.rows) / 2);

  for (const index of explored) {
    const { x, y } = cellXY(maze, index);
    ctx.fillStyle = COLOURS.pathLit;
    ctx.fillRect(originX + x * cell, originY + y * cell, cell, cell);
  }

  ctx.strokeStyle = COLOURS.hedgeEdge;
  ctx.lineWidth = Math.max(1, cell / 5);
  ctx.beginPath();
  for (const index of explored) {
    const { x, y } = cellXY(maze, index);
    const left = originX + x * cell;
    const top = originY + y * cell;
    const walls = maze.walls[index];
    if (walls & WALL.north) { ctx.moveTo(left, top); ctx.lineTo(left + cell, top); }
    if (walls & WALL.south) { ctx.moveTo(left, top + cell); ctx.lineTo(left + cell, top + cell); }
    if (walls & WALL.west) { ctx.moveTo(left, top); ctx.lineTo(left, top + cell); }
    if (walls & WALL.east) { ctx.moveTo(left + cell, top); ctx.lineTo(left + cell, top + cell); }
  }
  ctx.stroke();

  if (explored.has(maze.exit)) {
    const gate = cellXY(maze, maze.exit);
    ctx.fillStyle = COLOURS.gate;
    ctx.beginPath();
    ctx.arc(
      originX + (gate.x + 0.5) * cell,
      originY + (gate.y + 0.5) * cell,
      Math.max(3, cell * 0.34),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  const glow = ctx.createRadialGradient(
    originX + (player.x + 0.5) * cell,
    originY + (player.y + 0.5) * cell,
    0,
    originX + (player.x + 0.5) * cell,
    originY + (player.y + 0.5) * cell,
    cell * 1.6,
  );
  glow.addColorStop(0, "rgba(255, 209, 102, 0.95)");
  glow.addColorStop(1, "rgba(255, 209, 102, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(
    originX + (player.x + 0.5) * cell,
    originY + (player.y + 0.5) * cell,
    cell * 1.6,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.fillStyle = COLOURS.fireflyCore;
  ctx.beginPath();
  ctx.arc(
    originX + (player.x + 0.5) * cell,
    originY + (player.y + 0.5) * cell,
    Math.max(2.5, cell * 0.26),
    0,
    Math.PI * 2,
  );
  ctx.fill();
}

export function exploredShare(game) {
  return game.explored.size / (game.maze.cols * game.maze.rows);
}
