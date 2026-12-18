// Tiny WebAudio synth: card snap, fuse chime, flare whoosh. No audio files.
let ctx = null;
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  } catch { /* sound is decoration */ }
}
export const sfx = {
  play: () => tone(520, 0.09, 'triangle', 0.07, 760),
  ward: () => tone(240, 0.14, 'sine', 0.07, 180),
  fuse: () => { tone(880, 0.12, 'sine', 0.06); setTimeout(() => tone(1320, 0.16, 'sine', 0.05), 70); },
  flare: () => tone(160, 0.45, 'sawtooth', 0.06, 900),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.08), i * 130)),
  loss: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.08), i * 160)),
};
