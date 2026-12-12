// Boot and overlay screens. The game itself lives in game.js;
// this file wires the page, buttons and keyboard to it.

import { attachInput, CONTROL_LINES } from "./input.js";
import { FireflyMazeGame, formatClock } from "./game.js";
import { SoundBank } from "./audio.js";
import { freshRunSeed } from "./random.js";

const canvas = document.getElementById("board");
const minimap = document.getElementById("minimap");
const overlay = document.getElementById("overlay");
const toast = document.getElementById("toast");
const sound = new SoundBank();

const hud = {
  level: document.getElementById("hud-level"),
  time: document.getElementById("hud-time"),
  steps: document.getElementById("hud-steps"),
  dewdrops: document.getElementById("hud-dewdrops"),
  lightFill: document.getElementById("light-fill"),
  lightText: document.getElementById("hud-light"),
  bursts: document.getElementById("hud-bursts"),
  compasses: document.getElementById("hud-compasses"),
  explored: document.getElementById("hud-explored"),
};

function controlsHtml() {
  const rows = CONTROL_LINES
    .map(([action, keys]) => `<div class="control-row"><span>${action}</span><strong>${keys}</strong></div>`)
    .join("");
  return `<div class="controls">${rows}</div>`;
}

function showOverlay(html) {
  if (!html) {
    overlay.hidden = true;
    overlay.innerHTML = "";
    return;
  }
  overlay.hidden = false;
  overlay.innerHTML = html;
  const button = overlay.querySelector("[data-action]");
  if (button) button.addEventListener("click", () => handleAction(button.dataset.action));
}

let game;
function handleAction(action) {
  sound.ensureContext();
  if (action === "start") game.startRun(freshRunSeed());
  if (action === "next") game.nextLevel();
  if (action === "again") game.startRun(freshRunSeed());
}

function titleHtml(best) {
  const bestLine = best ? `<p class="best">Best dawn run: ${formatClock(best)}</p>` : "";
  return `
    <div class="panel">
      <p class="eyebrow">A maze you can only see by your own light</p>
      <h1>Firefly Maze</h1>
      <p class="premise">Cross three dark gardens to the violet gate.
      Dewdrops refill your light, shadow wisps steal it, and every
      wrong turn costs time — the only score that matters.</p>
      ${controlsHtml()}
      ${bestLine}
      <button type="button" data-action="start">Begin the night</button>
    </div>`;
}

function overlayFor(event) {
  if (!event) {
    showOverlay(null);
    return;
  }
  if (event.kind === "clear") {
    showOverlay(`
      <div class="panel">
        <p class="eyebrow">${event.levelName} crossed</p>
        <h2>Gate found!</h2>
        <p class="premise">Time ${formatClock(event.seconds)} · ${event.steps} steps ·
        ${event.dewdrops} dewdrops gathered. The next garden is darker.</p>
        <button type="button" data-action="next">Into the next night</button>
      </div>`);
  }
  if (event.kind === "won") {
    showOverlay(`
      <div class="panel">
        <p class="eyebrow">All three gardens crossed</p>
        <h2>Dawn, little light.</h2>
        <p class="premise">Total time ${formatClock(event.totalSeconds)} ·
        ${event.totalSteps} steps · best run ${formatClock(event.best)}.</p>
        <button type="button" data-action="again">Play another night</button>
      </div>`);
  }
}

game = new FireflyMazeGame({
  canvas,
  minimap,
  hud: { ...hud, toast },
  sound,
  onOverlay: overlayFor,
});

let best = null;
try {
  const stored = Number(window.localStorage.getItem("firefly-maze-best-seconds"));
  if (stored > 0) best = stored;
} catch {
  best = null;
}
showOverlay(titleHtml(best));

attachInput(canvas, {
  onMove: (direction) => game.move(direction),
  onBurst: () => game.useBurst(),
  onCompass: () => game.useCompass(),
  onRestart: () => game.restartLevel(),
  onMute: () => {
    const muted = sound.toggleMute();
    game.showToast(muted ? "Sound off." : "Sound on.");
  },
  onConfirm: () => {
    if (game.state === "title" || game.state === "won") handleAction("start");
    if (game.state === "level-clear") handleAction("next");
  },
  onCanvasPoint: (x, y) => game.clickPoint(x, y),
});

document.getElementById("btn-burst").addEventListener("click", () => game.useBurst());
document.getElementById("btn-compass").addEventListener("click", () => game.useCompass());
document.getElementById("btn-restart").addEventListener("click", () => game.restartLevel());

game.run();
window.fireflyMaze = game;
