import * as T from '../version-b/vendor/three.module.min.js';
import { ground } from './meadow.js';
import { globals } from './common.js';

// Measure distance in units of the five segments up to the meadow.
const stops = [0, 1, 7 / 5];

// Exit between the two near oaks before turning west along the clearing.
// Sample one continuous rail so reversing a shot retraces the same ground.
export function rail({ x, z, portrait, aspect }) {
  const fieldX = -21 - 10 * portrait;
  const path = new T.CatmullRomCurve3(
    [
      [x, 1.045, z],
      [x - 0.24, 1.31, z * 0.74],
      [-3.2, 1.61, 8.9],
      [-9.45, 1.92, 5.85],
      [-14, 2.06, 3.53],
      [fieldX, 1.65, 2.66],
      [fieldX - 4, 1.25, 1.32],
      [fieldX - 9, 1.04, 0.25],
    ].map((p) => new T.Vector3(...p)),
  );
  // Stops at control points 0, 5 and 7. Keep velocity continuous
  // when travelling directly from the grove to the sky.
  const target = 1 / stops[2];
  return (camera, progress, pan, remaining) => {
    const u = progress * target;
    const p = path.getPoint(u, camera.position);
    const sky = T.MathUtils.smoothstep(progress, 1, stops[2]);
    const open = T.MathUtils.smoothstep(progress, 0.31, 1);
    const drift = (-0.715 + 0.593 * portrait) * remaining * (1 - open);
    const angle = Math.atan2(p.x, p.z);
    const framing =
      (0.126 - 0.067 * portrait + (0.087 + 0.072 * portrait) * sky) * Math.min(aspect, 1.67) * open;
    const aim = T.MathUtils.smoothstep(progress, 0, 0.6);
    const yaw = angle * aim - framing + pan.x * aspect * 0.82 + drift / z;
    const pitch =
      0.152 +
      0.005 * remaining -
      0.091 * open +
      0.157 * sky +
      0.051 * Math.sin(Math.PI * Math.min(1, progress)) -
      pan.y * 0.82;
    p.x += drift;
    p.y -= 0.093 * remaining;
    p.z += 0.55 * remaining;
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    globals.pitch.value = pitch;
    globals.yaw.value = yaw;
    globals.vista.value = open;
  };
}

const { lerp, smootherstep: ease } = T.MathUtils;
export function shots(layout) {
  const { x, z, portrait: m } = layout,
    move = rail(layout);
  const ax = -0.52 * (1 - 0.406 * m);
  // Seconds, eye x/y/z, pitch, yaw. Look up into the first forks before clearing the crown.
  const steps = [
    [0, ax, 0.55, 0.65, -0.044, 0],
    [2.98, ax, 0.51, 0.55, -0.109, 0],
    [4.6, ax, 0.498, 0.76, -0.01, 0],
    [6.75, ax + 0.13, 0.78, 2.06 + 0.81 * m, 0.105, 0.027],
    [9.3, 0.67, 1.66, 3.93 + m * 1.1, 0.21, 0.098],
    [11.8, 1.43, 2.6, 5.06 + m * 2, 0.246, 0.232],
    [14.67, 2.68, 4.34, 4.21 + m * 1.6, 0.122, 0.46],
    [16.8, 2.21, 5.04, 7.89 + m * 3, -0.064, 0.26],
    [21.8, x, 1.045, z, 0.152, 0],
    [28, x, 1.045, z, 0.152, 0],
  ];
  // Hermite tangents keep velocity continuous during the expanding close-up.
  function shotAt(t, k) {
    const j = steps.findIndex((p) => p[0] >= t);
    if (j <= 0) return steps[0][k];
    const a = steps[j - 1],
      b = steps[j],
      d = b[0] - a[0],
      f = (t - a[0]) / d;
    function slope(i) {
      const p = steps[i - 1],
        q = steps[i + 1],
        c = steps[i];
      if (!p || !q || (p[k] - c[k]) * (q[k] - c[k]) >= 0) return 0;
      return (q[k] - p[k]) / (q[0] - p[0]);
    }
    return (
      lerp(a[k], b[k], f * f * (3 - 2 * f)) + d * f * (1 - f) * ((1 - f) * slope(j - 1) - f * slope(j))
    );
  }
  return (camera, t, garden, dt) => {
    const p = camera.position;
    const travel = ease(t, 29, 47);
    move(camera, travel, { x: 0, y: 0 }, 0);
    let pitch = camera.rotation.x,
      yaw = camera.rotation.y;
    if (t < 28) {
      p.set(shotAt(t, 1), shotAt(t, 2), shotAt(t, 3));
      pitch = shotAt(t, 4);
      yaw = shotAt(t, 5);
    } else if (t <= 47) {
      const low = Math.exp(-((t - 39) ** 2) * 0.54);
      p.y -= low * 1.03;
      pitch += low * 0.055;
      const wide = ease(t, 41, 47);
      p.x -= wide * 6;
      p.y += wide * 2.02;
      pitch -= wide * 0.083;
      yaw += 0.06 * wide;
    } else {
      const close = ease(t, 48, 62),
        sky = layout.id === 2 ? ease(t, 59, 64) : ease(t, 67, 76),
        down = ease(t, 94.9, 103);
      const distance = lerp(16.6, 27, m) + sky * 5.8;
      p.x = lerp(p.x - 6, -distance, close);
      p.y = lerp(p.y + 2.02, 1.23, close) + sky * 0.38;
      p.z = lerp(p.z, 1.4, close);
      yaw = lerp(yaw + 0.06, Math.atan2(p.x, p.z), close);
      pitch = lerp(lerp(-0.022, 0.169, close), Math.atan2(6.8 + m * 1.16, distance) + 0.214, sky);
      if (down) {
        const eye = garden.walk(dt);
        p.lerp(eye, down);
        yaw = lerp(yaw, -Math.PI / 2, down);
        pitch = lerp(pitch, 0.013, down);
      }
    }
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    globals.pitch.value = pitch;
    globals.yaw.value = yaw;
    return travel;
  };
}
