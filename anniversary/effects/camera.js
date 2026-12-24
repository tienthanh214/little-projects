import * as T from '../version-b/vendor/three.module.min.js';
import { globals } from './common.js';

// Measure distance in units of the five segments up to the meadow.
export const stops = [0, 1, 7 / 5];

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

// Continuous progress, including changes of destination partway through a move.
export function travel(start, seconds) {
  let value = start,
    from = start,
    to = start,
    elapsed = 0,
    duration = 0;
  return (target, dt, reduce) => {
    if (target !== to) {
      from = value;
      to = target;
      elapsed = 0;
      duration = seconds * Math.max(0.28, Math.abs(from - to));
    }
    elapsed = reduce ? duration : elapsed + dt;
    const p = reduce || !duration ? 1 : T.MathUtils.smootherstep(elapsed, 0, duration);
    value = T.MathUtils.lerp(from, to, p);
    return value;
  };
}
