import * as T from '../version-b/vendor/three.module.min.js';
import { rail, travel, stops } from './camera.js';
import { magic, previewEffects } from './magic.js';
import { globals } from './common.js';
import { sky, scattering, sunbeams } from './light.js';
import { cherry, forest, wings } from './tree.js';
import { meadow } from './meadow.js';
import { air } from './air.js';
import { memoryFlowers } from './memories.js';

import { finish } from './finish.js';
import { quality } from './quality.js';

const canvas = document.querySelector('canvas');
const loading = document.querySelector('#loading');
const dialog = document.querySelector('dialog');
const reduce = matchMedia('(prefers-reduced-motion:reduce)');

function fallback(error) {
  console.error(error);
  document.body.classList.add('fallback');
  loading.hidden = false;
  loading.textContent = 'The garden is unavailable. Open a memory below.';
}

// Separate a small press from a deliberate drag. The response continues
// briefly after a tap and stays active for as long as a finger is down.
function lookAround() {
  const target = new T.Vector2(),
    pan = new T.Vector2(),
    output = new T.Vector2();
  const touch = globals.touch.value;
  const point = new T.Vector2();
  let drag,
    pulse = 0;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      from: new T.Vector2(
        0.084 * Math.atanh(T.MathUtils.clamp(target.x / 0.084, -0.999, 0.999)),
        0.056 * Math.atanh(T.MathUtils.clamp(target.y / 0.056, -0.999, 0.999)),
      ),
      moving: false,
    };
    point.set((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight);
    if (touch.z < 0.02) touch.set(point.x, point.y, 0);
    pulse = 0.26;
  };
  canvas.onpointermove = (e) => {
    if (e.pointerId !== drag?.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moving && Math.hypot(dx, dy) < 6) return;
    drag.moving = true;
    pulse = 0;
    target.set(
      0.084 * Math.tanh((drag.from.x + (0.34 * dx) / innerWidth) / 0.084),
      0.056 * Math.tanh((drag.from.y - (0.29 * dy) / innerHeight) / 0.056),
    );
  };
  canvas.onlostpointercapture = (e) => {
    if (e.pointerId === drag?.id) drag = null;
  };
  canvas.ondblclick = () => {
    target.set(0, 0);
    pulse = 0;
  };
  return (dt) => {
    pulse = Math.max(0, pulse - dt);
    const drawIn = !reduce.matches && ((drag && !drag.moving) || pulse > 0);
    touch.x = T.MathUtils.damp(touch.x, point.x, 9, dt);
    touch.y = T.MathUtils.damp(touch.y, point.y, 9, dt);
    touch.z = T.MathUtils.damp(touch.z, drawIn ? 1 : 0, drawIn ? 5 : 2.7, dt);
    return output.copy(pan.lerp(target, reduce.matches ? 1 : 1 - Math.exp(-dt * 8)));
  };
}

async function start() {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(45, 1, 0.1, 100);
  const tree = cherry(),
    land = meadow(),
    layers = wings(),
    lens = finish(renderer),
    breeze = air(),
    garden = memoryFlowers();
  const effects = magic(land);
  const preview = previewEffects(effects, land.terrain, camera, canvas, reduce);
  scene.add(
    effects.group,
    sky(),
    sunbeams(),
    forest(),
    tree,
    land.group,
    layers.group,
    breeze.group,
    garden.group,
    scattering(),
  );
  const qualityControl = quality(renderer, land, breeze, lens, effects);
  const panCamera = lookAround();
  const span = 2 * Math.tan((camera.fov * Math.PI) / 360);
  let cameraRail;
  function layout() {
    const aspect = innerWidth / innerHeight;
    const portrait = 1 - T.MathUtils.smoothstep(aspect, 0.45, 1.28);
    globals.aspect.value = camera.aspect = aspect;
    globals.portrait.value = portrait;
    camera.updateProjectionMatrix();
    const x = -0.14 - 1.33 * T.MathUtils.smoothstep(aspect, 1, 1.56);
    const z = Math.max(16.7, Math.min(27, (13.4 / (span * aspect)) * (1 - 0.317 * portrait)));
    tree.scale.set(1 - 0.406 * portrait, 1 + 0.16 * portrait, 1);
    cameraRail = rail({ x, z, aspect, portrait });
    layers.layout({ x, z, aspect, portrait, span });
    garden.layout({ x, z, aspect, portrait, span });
    land.clearings(garden.group.children);
    qualityControl.resize();
  }
  layout();
  window.addEventListener('resize', layout);
  const light = document.querySelector('#light'),
    view = document.querySelector('#view'),
    hint = document.querySelector('#hint');
  const lighting = travel(2, 2.6),
    shot = travel(0, 8.5);
  for (const menu of [light, view]) {
    menu.onchange = () => (menu.parentElement.querySelector('span').textContent = menu.value);
    menu.onchange();
  }
  let last = 0,
    lost = false;
  function frame(now) {
    const interval = last ? (now - last) * 0.001 : 0;
    last = now;
    if (document.hidden || dialog.open || lost) {
      last = 0;
      return;
    }
    qualityControl.sample(interval);
    const dt = Math.min(interval, 0.06);
    if (!reduce.matches) globals.time.value += dt;
    const t = globals.time.value;
    const pan = panCamera(dt);
    pan.x *= 1 - 0.6 * globals.portrait.value;
    const state = lighting(light.selectedIndex, dt, reduce.matches);
    globals.dawn.value = Math.max(0, 1 - state);
    globals.spring.value = Math.max(0, 1 - Math.abs(state - 1));
    globals.night.value = Math.max(0, state - 2);
    const progress = shot(stops[view.selectedIndex], dt, reduce.matches);
    const remaining = reduce.matches ? 0 : 1 - T.MathUtils.smootherstep(t, 0, 13);
    cameraRail(camera, progress, pan, remaining);
    // The two close framing branches are a foreground layer of the grove.
    // Stop drawing them once the dolly has passed underneath.
    layers.group.visible = progress < 0.52;
    land.field.visible = progress > 0.08;
    hint.hidden = progress > 0.04;
    preview(dt);
    garden.update(camera, t, dt);
    lens.render(scene, camera);
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    fallback('WebGL context lost');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    layout();
    loading.hidden = true;
    document.body.classList.remove('fallback');
  });
  frame(0);
  renderer.setAnimationLoop(frame);
  loading.hidden = true;
}

start().catch(fallback);
