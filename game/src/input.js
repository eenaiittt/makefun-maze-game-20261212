// Keyboard and mouse input, translated into game intents.
// Held movement keys repeat through the browser's key repeat, and a
// click asks the game to walk the shortest lit path to that cell.

import { KEY_BINDINGS } from "./config.js";

export function attachInput(canvas, handlers) {
  function onKeyDown(event) {
    const direction = KEY_BINDINGS[event.code];
    if (direction) {
      event.preventDefault();
      handlers.onMove(direction);
      return;
    }
    if (event.code === "Space") {
      event.preventDefault();
      handlers.onBurst();
    } else if (event.code === "KeyC") {
      handlers.onCompass();
    } else if (event.code === "KeyR") {
      handlers.onRestart();
    } else if (event.code === "KeyM") {
      handlers.onMute();
    } else if (event.code === "Enter") {
      handlers.onConfirm();
    }
  }

  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    handlers.onCanvasPoint(
      (event.clientX - rect.left) * scaleX,
      (event.clientY - rect.top) * scaleY,
    );
  }

  window.addEventListener("keydown", onKeyDown);
  canvas.addEventListener("click", onClick);
  return function detachInput() {
    window.removeEventListener("keydown", onKeyDown);
    canvas.removeEventListener("click", onClick);
  };
}

export const CONTROL_LINES = [
  ["Move", "WASD or arrow keys"],
  ["Walk there", "Click a lit corridor"],
  ["Light burst", "Space — clears the dark"],
  ["Compass", "C — points at the gate"],
  ["Restart night", "R"],
  ["Mute", "M"],
];
