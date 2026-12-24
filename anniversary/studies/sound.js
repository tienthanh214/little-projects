import { $, book } from './book.js';
const music = new Audio();
music.loop = true;
music.preload = 'none';
music.src = '../version-b/reverie.m4a';
let ctx,
  gain,
  enabled = false,
  chirp = 0;
function note(hz, delay, level, length, end = hz) {
  if (!ctx || !enabled) return;
  const t = ctx.currentTime + delay,
    osc = ctx.createOscillator(),
    vol = ctx.createGain();
  osc.frequency.setValueAtTime(hz, t);
  osc.frequency.exponentialRampToValueAtTime(end, t + length * 0.7);
  vol.gain.setValueAtTime(0, t);
  vol.gain.linearRampToValueAtTime(level, t + Math.min(0.045, length * 0.23));
  vol.gain.exponentialRampToValueAtTime(0.00001, t + length);
  osc.connect(vol).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length);
}
export function bell(tone = 1) {
  [659.25, 987.77, 1318.51].forEach((n, i) => note(n * tone, i * 0.115, 0.033 / (1 + i), 2.2));
}
function start() {
  ctx = new AudioContext();
  gain = ctx.createGain();
  gain.gain.value = 0;
  ctx.createMediaElementSource(music).connect(gain).connect(ctx.destination);
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate),
    data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() - 0.5) * 0.043;
  const breeze = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 690;
  breeze.buffer = buffer;
  breeze.loop = true;
  breeze.connect(filter).connect(ctx.destination);
  breeze.start();
}
$('sound').onclick = async () => {
  enabled = !enabled;
  try {
    if (enabled) {
      if (!ctx) start();
      await Promise.all([ctx.resume(), music.play()]);
      bell(0.75);
    } else {
      music.pause();
      await ctx.suspend();
    }
  } catch {
    enabled = false;
    $('notice').textContent = 'Sound unavailable';
    setTimeout(() => ($('notice').textContent = ''), 3500);
  }
  $('sound').setAttribute('aria-pressed', String(enabled));
  $('sound').setAttribute('aria-label', enabled ? 'Mute music' : 'Turn music on');
};
document.addEventListener('visibilitychange', () => {
  if (!enabled) return;
  if (document.hidden) {
    music.pause();
    ctx.suspend();
  } else {
    ctx.resume();
    music.play().catch(() => {});
  }
});
export function score(t, dt) {
  if (!enabled || !ctx) return;
  const volume = book.open ? 0.19 : t < 4 ? 0.27 : t < 49 ? 0.48 : t < 65 ? 0.32 : t < 90 ? 0.68 : 0.35;
  gain.gain.setTargetAtTime(volume, ctx.currentTime, 1.36);
  chirp -= dt;
  if (chirp < 0 && t < 51) {
    chirp = 7 + Math.random() * 11;
    note(2340, 0, 0.006, 0.32, 3630);
    note(3100, 0.245, 0.004, 0.28, 2190);
  }
}
