import * as T from '../version-b/vendor/three.module.min.js';
import { shots } from './camera.js';
import { magic } from './magic.js';
import { globals } from './common.js';
import { sky, scattering, sunbeams } from './light.js';
import { cherry, forest, wings } from './tree.js';
import { meadow } from './meadow.js';
import { air } from './air.js';
import { finish } from './finish.js';
import { quality } from './quality.js';
import { controls } from './controls.js';
import { book, $, fallback } from './book.js';
import { score } from './sound.js';

const requested = Number(new URLSearchParams(location.search).get('study'));
const id = [1, 2, 3].includes(requested) ? requested : 1;
const s = T.MathUtils.smoothstep;
async function start() {
  const canvas = $('world');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(45, 1, 0.073, 110);
  const tree = cherry(),
    land = meadow(),
    layers = wings(),
    lens = finish(renderer),
    breeze = air(),
    effects = magic(land);
  const dew = id === 1 ? (await import('./macro.js')).macro() : null;
  const grove = id !== 1 ? (await import('./grove.js')).grove() : null;
  const garden = id !== 1 ? (await import('./memories.js')).memoryFlowers(camera) : null;
  const stars = id === 3 ? await (await import('./celestial.js')).celestial(garden.targets) : null;
  const advance = controls(id);
  scene.add(
    effects.group,
    sky(),
    sunbeams(),
    forest(),
    tree,
    land.group,
    layers.group,
    breeze.group,
    scattering(),
  );
  for (const part of [dew, grove, garden, stars]) if (part) scene.add(part.group);
  const qc = quality(renderer, land, breeze, lens, {
    density(f) {
      effects.density(f);
      stars?.density(f);
      grove?.density(f);
    },
  });
  let rail;
  function layout() {
    const aspect = innerWidth / innerHeight,
      portrait = 1 - s(aspect, 0.45, 1.28);
    globals.aspect.value = camera.aspect = aspect;
    globals.portrait.value = portrait;
    camera.updateProjectionMatrix();
    const x = -0.14 - 1.33 * s(aspect, 1, 1.56),
      span = 0.828427,
      z = Math.max(16.7, Math.min(27, (13.4 / (span * aspect)) * (1 - 0.317 * portrait)));
    tree.scale.set(1 - 0.406 * portrait, 1 + 0.16 * portrait, 1);
    rail = shots({ x, z, portrait, aspect, id });
    layers.layout({ x, z, aspect, portrait, span });
    qc.resize();
  }
  land.clearings();
  layout();
  window.addEventListener('resize', layout);
  let previous = -1,
    last = 0,
    lost = false,
    revision = -1;
  function frame(now) {
    const interval = last ? (now - last) * 0.001 : 0;
    last = now;
    if (document.hidden || lost || book.open) {
      if (book.open) score(previous, 0);
      last = 0;
      return;
    }
    qc.sample(interval);
    const { story: t, dt, explore, light, revision: rev } = advance(Math.min(interval, 0.073));
    if (rev !== revision) {
      revision = rev;
      garden?.reset();
      previous = t - 0.001;
      globals.drops.value.forEach((d) => (d.z = -100));
      if (t >= 1.16 && t < 6.5)
        effects.ripple(-0.52 * (1 - 0.406 * globals.portrait.value), -0.61, t - 1.16);
    }
    globals.touch.value.z *= Math.exp(-dt * 2.98);
    globals.time.value += dt;
    globals.story.value = t;
    const l = [t, 47, 52, 56.9, 62][light];
    globals.dawn.value = 1 - s(l, 3, 13);
    globals.spring.value =
      s(l, 3, 13) * (1 - 0.66 * s(l, 17, 25) + 0.66 * s(l, 29, 42)) * (1 - s(l, 47, 52));
    globals.night.value = s(l, 52, 61);
    const progress = rail(camera, t, garden, dt);
    layers.group.visible = progress < 0.52;
    layers.group.position.y = id === 1 ? 4.9 * (1 - s(t, 17, 21.6)) : 0;
    land.field.visible = progress > 0.08;
    const shootTip = tree.userData.grow(t);
    grove?.update(t);
    const time = globals.time.value;
    dew?.update(t, time, camera, globals.portrait.value, shootTip);
    effects.update(t, previous);
    stars?.update(t, previous, time);
    garden?.update(t, dt, time, explore);
    score(t, dt);
    previous = t;
    lens.render(scene, camera);
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    fallback('WebGL context lost');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    document.body.classList.remove('fallback');
    layout();
    $('loading').hidden = true;
  });
  frame(0);
  renderer.setAnimationLoop(frame);
  $('loading').hidden = true;
}
start().catch(fallback);
