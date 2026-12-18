// Tiny WebAudio synth: card snap, stamp thump, ship chime. No audio files.
let ctx = null;
function tone(freq, dur, type = 'sine', gain = 0.07, slide = 0, delay = 0) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + dur);
  } catch { /* sound is decoration */ }
}
export const sfx = {
  play: () => tone(540, 0.09, 'triangle', 0.07, 780),
  back: () => tone(420, 0.09, 'triangle', 0.06, 300),
  denied: () => tone(180, 0.16, 'square', 0.04, 140),
  ship: () => { tone(660, 0.14, 'triangle', 0.08); tone(880, 0.18, 'triangle', 0.08, 0, 0.09); tone(1174, 0.24, 'triangle', 0.07, 0, 0.18); },
  rivalShip: () => { tone(440, 0.14, 'triangle', 0.06); tone(587, 0.2, 'triangle', 0.06, 0, 0.1); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.08, 0, i * 0.13)),
  loss: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'sine', 0.08, 0, i * 0.16)),
};
