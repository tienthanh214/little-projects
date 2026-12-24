import { MathUtils } from './vendor/three.module.min.js';
import { $, book } from './book.js';
const music = new Audio();
music.loop = true;
music.preload = 'none';
music.src = 'reverie.m4a';
let ctx,
  gain,
  airFilter,
  enabled = false,
  chirp = 0,
  mixUpdate = 0,
  intent = 0;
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
export function waterNote() {
  // The short upward pitch bend is the water. A quieter overtone lingers in the soil.
  note(390, 0, 0.042, 0.17, 870);
  note(1318.51, 0.093, 0.018, 1.58);
  note(659.25, 0.31, 0.019, 2.64);
}
export function turnPage() {
  note(493.88, 0, 0.011, 1.86);
  note(739.99, 0.21, 0.008, 1.49);
}
function start() {
  ctx = new AudioContext();
  gain = ctx.createGain();
  gain.gain.value = 0;
  ctx.createMediaElementSource(music).connect(gain).connect(ctx.destination);
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate),
    data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() - 0.5) * 0.043;
  const breeze = ctx.createBufferSource();
  airFilter = ctx.createBiquadFilter();
  airFilter.type = 'lowpass';
  airFilter.frequency.value = 490;
  breeze.buffer = buffer;
  breeze.loop = true;
  breeze.connect(airFilter).connect(ctx.destination);
  breeze.start();
}
function soundLabel() {
  $('sound').setAttribute('aria-pressed', String(enabled));
  $('sound').setAttribute('aria-label', enabled ? 'Mute music' : 'Turn music on');
}
$('sound').onclick = async () => {
  const request = ++intent;
  enabled = !enabled;
  soundLabel();
  try {
    if (enabled) {
      if (!ctx) start();
      await Promise.all([ctx.resume(), music.play()]);
      if (intent === request) bell(0.75);
    } else {
      music.pause();
      await ctx.suspend();
    }
  } catch {
    if (intent !== request) return;
    enabled = false;
    music.pause();
    ctx?.suspend();
    $('notice').textContent = 'Sound unavailable';
    setTimeout(() => ($('notice').textContent = ''), 3500);
    soundLabel();
  }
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
  const s = MathUtils.smoothstep;
  const swell = s(t, 64, 77) * (1 - s(t, 83, 91));
  const quiet =
    0.067 * s(t, 13, 15.8) * (1 - s(t, 16.7, 19.5)) + 0.067 * s(t, 54, 60) * (1 - s(t, 63, 67));
  const energy = 0.23 + 0.22 * s(t, 4, 25) - 0.18 * s(t, 48, 60) + 0.38 * swell - quiet;
  const settle = 0.07 * s(t, 95, 102) - 0.08 * s(t, 102, 105);
  mixUpdate -= dt;
  if (mixUpdate <= 0) {
    mixUpdate = 0.085;
    const rustle = Math.exp(-((t - 20.75) ** 2) * 0.73) + Math.exp(-((t - 29.48) ** 2) * 0.61);
    airFilter.frequency.setTargetAtTime(475 + 684 * rustle - 218 * s(t, 48, 60), ctx.currentTime, 0.27);
    const position = music.currentTime;
    const seam = Number.isFinite(music.duration)
      ? s(position, 0, 0.85) * s(music.duration - position, 0, 1.4)
      : 1;
    gain.gain.setTargetAtTime((book.open ? 0.135 : energy + settle) * seam, ctx.currentTime, 0.3);
  }
  chirp -= dt;
  if (!book.open && chirp < 0 && t < 51) {
    chirp = 7 + Math.random() * 11;
    note(2340, 0, 0.006, 0.32, 3630);
    note(3100, 0.245, 0.004, 0.28, 2190);
  }
}
