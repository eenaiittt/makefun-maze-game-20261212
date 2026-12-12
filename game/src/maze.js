// Maze generation and pathfinding.
// A recursive backtracker carves a perfect maze: exactly one route
// between any two cells, so every generated night is solvable and
// wrong turns are real dead ends rather than loops.

import { mulberry32, shuffle } from "./random.js";

export const WALL = { north: 1, east: 2, south: 4, west: 8 };

export const DIRECTIONS = [
  { name: "north", dx: 0, dy: -1, wall: WALL.north, opposite: WALL.south },
  { name: "east", dx: 1, dy: 0, wall: WALL.east, opposite: WALL.west },
  { name: "south", dx: 0, dy: 1, wall: WALL.south, opposite: WALL.north },
  { name: "west", dx: -1, dy: 0, wall: WALL.west, opposite: WALL.east },
];

export function cellIndex(maze, x, y) {
  return y * maze.cols + x;
}

export function cellXY(maze, index) {
  return { x: index % maze.cols, y: Math.floor(index / maze.cols) };
}

export function openNeighbours(maze, index) {
  const { x, y } = cellXY(maze, index);
  const walls = maze.walls[index];
  const result = [];
  for (const dir of DIRECTIONS) {
    if (walls & dir.wall) continue;
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) continue;
    result.push({ index: cellIndex(maze, nx, ny), x: nx, y: ny, dir });
  }
  return result;
}

function carvePassages(cols, rows, rng) {
  const walls = new Array(cols * rows).fill(15);
  const visited = new Array(cols * rows).fill(false);
  const stack = [0];
  visited[0] = true;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const cx = current % cols;
    const cy = Math.floor(current / cols);
    const options = [];
    for (const dir of DIRECTIONS) {
      const nx = cx + dir.dx;
      const ny = cy + dir.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const next = ny * cols + nx;
      if (!visited[next]) options.push({ dir, next });
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const chosen = shuffle(rng, options)[0];
    walls[current] &= ~chosen.dir.wall;
    walls[chosen.next] &= ~chosen.dir.opposite;
    visited[chosen.next] = true;
    stack.push(chosen.next);
  }
  return walls;
}

export function breadthFirst(maze, fromIndex) {
  const distance = new Array(maze.cols * maze.rows).fill(-1);
  const parent = new Array(maze.cols * maze.rows).fill(-1);
  const queue = [fromIndex];
  distance[fromIndex] = 0;
  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head];
    for (const next of openNeighbours(maze, current)) {
      if (distance[next.index] !== -1) continue;
      distance[next.index] = distance[current] + 1;
      parent[next.index] = current;
      queue.push(next.index);
    }
  }
  return { distance, parent };
}

export function shortestPath(maze, fromIndex, toIndex) {
  const { distance, parent } = breadthFirst(maze, fromIndex);
  if (distance[toIndex] < 0) return [];
  const path = [];
  let cursor = toIndex;
  while (cursor !== -1) {
    path.push(cursor);
    if (cursor === fromIndex) break;
    cursor = parent[cursor];
  }
  return path.reverse();
}

export function generateMaze(cols, rows, seed) {
  const rng = mulberry32(seed);
  const maze = { cols, rows, seed, walls: carvePassages(cols, rows, rng) };
  maze.start = 0;
  const { distance } = breadthFirst(maze, maze.start);
  let exit = maze.start;
  for (let i = 0; i < distance.length; i += 1) {
    if (distance[i] > distance[exit]) exit = i;
  }
  maze.exit = exit;
  maze.distanceFromStart = distance;
  maze.solution = shortestPath(maze, maze.start, maze.exit);
  maze.deadEnds = [];
  for (let i = 0; i < maze.walls.length; i += 1) {
    if (i === maze.start || i === maze.exit) continue;
    if (openNeighbours(maze, i).length === 1) maze.deadEnds.push(i);
  }
  return maze;
}

export function placeNightItems(maze, level, seed) {
  const rng = mulberry32((seed ^ 0x51ab3) >>> 0);
  const taken = new Set([maze.start, maze.exit]);
  const dewdrops = [];
  // Two drops sit on the solution road, a third and two thirds along,
  // so a careful run can always afford its light.
  for (const fraction of [1 / 3, 2 / 3]) {
    const at = maze.solution[Math.floor(maze.solution.length * fraction)];
    if (at !== undefined && !taken.has(at)) {
      dewdrops.push(at);
      taken.add(at);
    }
  }
  const hidingPlaces = shuffle(rng, maze.deadEnds);
  for (const cell of hidingPlaces) {
    if (dewdrops.length >= level.dewdrops) break;
    if (taken.has(cell)) continue;
    dewdrops.push(cell);
    taken.add(cell);
  }
  const farCells = [];
  for (let i = 0; i < maze.walls.length; i += 1) {
    if (!taken.has(i) && maze.distanceFromStart[i] >= 8) farCells.push(i);
  }
  const wispStarts = shuffle(rng, farCells).slice(0, level.wisps);
  return { dewdrops, wispStarts };
}
