import * as T from './vendor/three.module.min.js';
import { shots } from './camera.js';
import { magic } from './magic.js';
import { globals } from './common.js';
import { sky, scattering, sunbeams } from './light.js';
import { cherry, forest, wings } from './tree.js';
import { meadow } from './meadow.js';
import { air } from './air.js';
import { finish } from './finish.js';
import { quality } from './quality.js';
import { story, reduced } from './story.js';
import { flight } from './petal-flight.js';
import { spark } from './spark.js';
import { macro } from './macro.js';
import { grove as blossomGrove } from './grove.js';
import { memoryFlowers } from './memories.js';
import { celestial } from './celestial.js';
import { book, $, fallback } from './book.js';
import { updateWind } from './wind.js';
import { gardenTime } from './garden-time.js';
import { score } from './sound.js';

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
  const dew = macro(),
    grove = blossomGrove(),
    sparkLight = spark(tree),
    petals = flight(),
    garden = memoryFlowers(camera, effects.ripple),
    phase = gardenTime(),
    advance = story();
  // Let the opening run even if a large photo is still decoding.
  let stars;
  celestial(garden.targets).then(
    (skyEffects) => {
      stars = skyEffects;
      scene.add(stars.group);
      qc.resize();
    },
    (error) => console.error('Could not prepare the particle portrait:', error),
  );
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
    dew.group,
    grove.group,
    garden.group,
    sparkLight.group,
    petals,
  );
  const qc = quality(renderer, land, breeze, lens, {
    density(f) {
      effects.density(f);
      stars?.density(f);
      grove.density(f);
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
    rail = shots({ x, z, portrait, aspect });
    garden.layout({ aspect, portrait, span });
    land.fireflySource(T.MathUtils.lerp(-16.6, -27, portrait), globals.fireflyOrigin.value);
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
  const flyPosition = new T.Vector3();
  const fly = $('fly');
  function frame(now) {
    const interval = last ? (now - last) * 0.001 : 0;
    if (book.open && interval > 0 && interval < 0.066) return;
    last = now;
    if (document.hidden || lost) {
      last = 0;
      return;
    }
    if (!book.open) qc.sample(interval);
    const dt = Math.min(interval, 0.073);
    const { time: t, explore, revision: rev, choosing } = advance(dt);
    if (rev !== revision) {
      revision = rev;
      garden.reset();
      phase.reset();
      previous = t - 0.001;
      globals.drops.value.forEach((d) => (d.z = -100));
      globals.wish.value.z = -100;
      globals.touch.value.z = 0;
    }
    const breezeStep = dt * (reduced.matches ? 0.23 : 1);
    globals.touch.value.z *= Math.exp(-dt * 2.98);
    const time = (globals.time.value += breezeStep);
    globals.story.value = t;
    updateWind(t, time, reduced.matches);
    globals.dawn.value = 1 - s(t, 3, 13);
    globals.spring.value =
      s(t, 3, 13) * (1 - 0.66 * s(t, 17, 25) + 0.66 * s(t, 29, 42)) * (1 - s(t, 47, 52));
    globals.night.value = s(t, 52, 61);
    if (explore) phase.update(dt, reduced.matches);
    const progress = rail(camera, reduced.matches ? Math.max(t, 0) : t, garden, book.open ? 0 : dt);
    layers.group.visible = progress < 0.52;
    layers.group.position.y = 4.9 * (1 - s(t, 12, 16.7));
    land.field.visible = progress > 0.08;
    const shootTip = tree.userData.grow(t);
    grove.update(t);
    sparkLight.update(t, time);
    petals.visible = t > 26 && t < 38;
    dew.update(Math.max(0, t), time, camera, globals.portrait.value, shootTip);
    if (!fly.hidden) {
      flyPosition.copy(globals.fireflyOrigin.value);
      const rise = s(t, 60.55, 62.88);
      const turn = s(t, 63, 64.68);
      const hover = reduced.matches ? 0 : rise;
      flyPosition.y += rise * (1.12 - flyPosition.y) + hover * 0.071 * Math.sin(time * 1.73);
      flyPosition.y += 0.48 * Math.sin(turn * Math.PI);
      flyPosition.z += hover * 0.17 * Math.sin(time * 0.89) + 0.61 * turn;
      flyPosition.x += 1.63 * turn;
      flyPosition.project(camera);
      fly.style.left = 50 + 50 * flyPosition.x + '%';
      fly.style.top = 50 - 50 * flyPosition.y + '%';
    }
    effects.update(t, previous);
    stars?.update(t, previous, time);
    garden.update(t, dt, time, explore, choosing);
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
  document.addEventListener('visibilitychange', () => {
    last = 0;
  });
  frame(0);
  renderer.setAnimationLoop(frame);
  $('loading').hidden = true;
}
start().catch(fallback);
