// Firefly Maze tuning: levels, light economy, colours and controls.
// One place for every number the rest of the game reads.

export const LEVELS = [
  {
    name: "Night Garden",
    cols: 15,
    rows: 11,
    wisps: 2,
    dewdrops: 6,
    bursts: 3,
    compasses: 3,
    drainPerSecond: 0.8,
    wispSpeed: 1.5,
  },
  {
    name: "Thorn Hollow",
    cols: 19,
    rows: 13,
    wisps: 3,
    dewdrops: 8,
    bursts: 2,
    compasses: 3,
    drainPerSecond: 0.9,
    wispSpeed: 1.8,
  },
  {
    name: "The Deep Dark",
    cols: 23,
    rows: 15,
    wisps: 4,
    dewdrops: 10,
    bursts: 2,
    compasses: 2,
    drainPerSecond: 1.0,
    wispSpeed: 2.1,
  },
];

export const LIGHT = {
  start: 100,
  max: 100,
  radiusCells: 5.5,
  dewdropRefill: 18,
  wispCost: 12,
  burstSeconds: 4,
  compassSeconds: 4,
  lightOutPenaltySeconds: 30,
};

export const MOTION = {
  playerCellsPerSecond: 6.5,
  wispPauseSeconds: 0.35,
  particleCount: 26,
};

export const COLOURS = {
  night: "#0b1026",
  deepNight: "#070a1a",
  hedge: "#1d4d33",
  hedgeLit: "#2e7d4f",
  hedgeEdge: "#57a773",
  path: "#17203f",
  pathLit: "#24315e",
  explored: "#16224a",
  firefly: "#ffd166",
  fireflyCore: "#fff3c4",
  dewdrop: "#8be9fd",
  wisp: "#b388ff",
  wispCore: "#e6dcff",
  gate: "#c77dff",
  gateCore: "#f3e8ff",
  text: "#eef2ff",
  mutedText: "#9aa7c7",
};

export const KEY_BINDINGS = {
  ArrowUp: "north",
  KeyW: "north",
  ArrowRight: "east",
  KeyD: "east",
  ArrowDown: "south",
  KeyS: "south",
  ArrowLeft: "west",
  KeyA: "west",
};

export const BEST_TIME_KEY = "firefly-maze-best-seconds";
