// Word Loom — all sound is made here with the Web Audio API, no audio
// files: short synthesized blips, so the game stays a folder of plain files.
let ctx = null;
let muted = false;

function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

// One short tone: frequency in Hz, length in seconds, kind of wave.
function blip(freq, seconds, kind = 'sine', gain = 0.08) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = kind;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + seconds);
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + seconds);
}

export const sfx = {
  // A tile joins the traced word: pitch climbs with the trace length.
  trace(step) {
    blip(420 + step * 45, 0.07, 'triangle', 0.06);
  },
  // A word scores: a little rising arpeggio.
  score() {
    blip(523, 0.09, 'sine', 0.09);
    setTimeout(() => blip(659, 0.09, 'sine', 0.09), 70);
    setTimeout(() => blip(784, 0.14, 'sine', 0.1), 140);
  },
  // A word is rejected: a low dull thud.
  reject() {
    blip(160, 0.16, 'sawtooth', 0.05);
  },
  // A level is cleared: a bright little fanfare.
  level() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.16, 'triangle', 0.09), i * 90));
  },
  // The clock is nearly out: a tick.
  tick() {
    blip(880, 0.05, 'square', 0.04);
  },
  // The round ends.
  over() {
    [392, 330, 262].forEach((f, i) => setTimeout(() => blip(f, 0.2, 'sine', 0.08), i * 130));
  },
};
