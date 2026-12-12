// Synthesised sound: every effect is a few WebAudio oscillators,
// so the game ships no audio files and loads nothing over a network.

const MUTE_KEY = "firefly-maze-muted";

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    try {
      this.muted = window.localStorage.getItem(MUTE_KEY) === "1";
    } catch {
      this.muted = false;
    }
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      this.context = new AudioCtor();
    }
    if (this.context.state === "suspended") {
      this.context.resume();
    }
    return this.context;
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      window.localStorage.setItem(MUTE_KEY, this.muted ? "1" : "0");
    } catch {
      // Private browsing can refuse storage; the toggle still works.
    }
    return this.muted;
  }

  tone({ from, to, seconds, type = "sine", gain = 0.08, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + seconds);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain, start + 0.015);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(envelope).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  step() {
    this.tone({ from: 520, to: 430, seconds: 0.07, type: "triangle", gain: 0.025 });
  }

  blocked() {
    this.tone({ from: 160, to: 110, seconds: 0.1, type: "square", gain: 0.03 });
  }

  pickup() {
    this.tone({ from: 880, to: 1320, seconds: 0.16, gain: 0.07 });
    this.tone({ from: 1320, to: 1760, seconds: 0.2, gain: 0.05, delay: 0.07 });
  }

  hurt() {
    this.tone({ from: 300, to: 90, seconds: 0.28, type: "sawtooth", gain: 0.06 });
  }

  burst() {
    this.tone({ from: 440, to: 1560, seconds: 0.45, type: "triangle", gain: 0.08 });
  }

  compass() {
    this.tone({ from: 1046, to: 1046, seconds: 0.14, gain: 0.06 });
    this.tone({ from: 1568, to: 1568, seconds: 0.22, gain: 0.06, delay: 0.12 });
  }

  gateFound() {
    [523, 659, 784, 1046].forEach((note, i) => {
      this.tone({ from: note, to: note, seconds: 0.3, type: "triangle", gain: 0.08, delay: i * 0.11 });
    });
  }

  lightOut() {
    this.tone({ from: 660, to: 110, seconds: 0.7, type: "triangle", gain: 0.08 });
  }
}
