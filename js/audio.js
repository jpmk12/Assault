// Tiny synthesized sound effects, so there are no audio files to download.
let ac = null;
let enabled = true;
let lastPop = 0, lastTick = 0;

export function setSound(on) { enabled = on; }

// Browsers only allow sound after a touch, so this is called from the first tap.
export function unlockAudio() {
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch { ac = null; }
}

function tone(freq, dur, type = 'triangle', vol = 0.12, slide = 0, delay = 0) {
  if (!enabled || !ac || ac.state !== 'running') return;
  const t = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.linearRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  pop() {
    const now = performance.now();
    if (now - lastPop < 45) return;
    lastPop = now;
    tone(480 + Math.random() * 260, 0.07, 'triangle', 0.07, -180);
  },
  gate() { tone(660, 0.1); tone(880, 0.16, 'triangle', 0.12, 0, 0.09); },
  bad() { tone(240, 0.22, 'sawtooth', 0.08, -90); },
  power() { tone(523, 0.09); tone(659, 0.09, 'triangle', 0.12, 0, 0.08); tone(1047, 0.2, 'triangle', 0.12, 0, 0.16); },
  crate() { tone(150, 0.18, 'square', 0.1, -60); },
  hurt() { tone(130, 0.32, 'square', 0.12, -60); },
  boss() { tone(98, 0.5, 'sawtooth', 0.12, -30); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, 0, i * 0.12)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.28, 'triangle', 0.12, 0, i * 0.18)); },
  // a gate number going up: the pitch climbs as the gate grows
  tick(n) {
    const now = performance.now();
    if (now - lastTick < 55) return;
    lastTick = now;
    tone(520 + Math.min(n, 40) * 22, 0.06, 'square', 0.05);
  },
  boom() { tone(110, 0.35, 'sawtooth', 0.14, -70); tone(60, 0.4, 'square', 0.1, -20); },
  tap() { tone(700, 0.05, 'triangle', 0.08); },
};
