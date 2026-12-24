import * as T from '../version-b/vendor/three.module.min.js';
import { globals, shader } from './common.js';
import { lightStreams } from './starlight.js';
import { shimmer, stardust } from './sparkles.js';

export function magic(land) {
  const group = new T.Group();
  // Follow the existing terrain a little above the grass. The light is
  // depth-tested so the tree and near plants can interrupt the rings.
  const sheen = new T.Mesh(
    land.terrain.geometry,
    shader(
      `
 varying vec3 world;
 void main(){
   world=position;
   vec3 p=position;
   p.y+=.314+.053*sin(p.x*1.53-p.z*.49)+.039*wind(p);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
      `
 varying vec3 world;
 void main(){
   float crest=waves(world).z;
   vec2 drift=world.xz+.24*vec2(sin(world.z*2.+time),cos(world.x*2.-time));
   float lace=sin(6.*drift.x+time)+cos(5.*drift.y-time*.86);
   float filigree=exp(-lace*lace*7.);
   float broken=.53+.36*filigree+.17*sin(5.*world.x-4.*world.z+time)+.15*sin(11.*world.z+world.x);
   float depth=length(cameraPosition-world);
   vec3 line=vec3(.59,.94,1.)*pow(min(1.,crest/sqrt(intensity)),9.)*.55*intensity;
   gl_FragColor=vec4(caustic(crest)*.225+line,broken*smoothstep(.72,2.4,depth)*smoothstep(0.,.08,crest));
 }`,
      { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
    ),
  );
  sheen.renderOrder = -1;
  group.add(sheen);
  const dew = shimmer(land.grass),
    fieldDew = shimmer(land.longGrass),
    stars = stardust(),
    rise = stardust(true, land.blooms);
  group.add(dew, fieldDew, stars.group, rise.group);
  rise.group.visible = false;
  const target = new T.Vector4(1, 0, 0, 1);
  let strength = 1;
  const elapsed = globals.awakening;
  const combined = new T.Vector4(1, 1, 0, 1);
  function stop() {
    rise.group.visible = false;
    if (elapsed.value >= 0) globals.drops.value.forEach((d) => (d.z = -100));
    elapsed.value = -1;
  }
  function awaken(reduce) {
    stop();
    globals.drops.value.forEach((d) => (d.z = -100));
    elapsed.value = reduce ? 7 : 0;
    ripple(-0.35, 0.42, reduce ? 1.3 : 0);
    if (reduce) play(true);
  }
  function play(reduce = false) {
    rise.clock.value = reduce ? 5 : 0;
    rise.group.visible = true;
  }
  const drops = globals.drops.value;
  let cursor = 0;
  function ripple(x, z, age = 0) {
    drops[cursor].set(x, z, globals.time.value - age);
    cursor = (cursor + 1) % drops.length;
  }
  function density(fraction) {
    for (const mesh of [dew, fieldDew, stars.dust, rise.dust]) {
      const g = mesh.geometry;
      g.instanceCount = Math.round(g.attributes.origin.count * fraction);
    }
  }
  function update(dt, reduce) {
    const weight = globals.magic.value;
    if (elapsed.value >= 0 && !reduce) {
      const prev = elapsed.value;
      elapsed.value += dt;
      if (prev < 5.34 && elapsed.value >= 5.34) ripple(-1.2, 2.1);
      if (prev < 6.58 && elapsed.value >= 6.58) play();
      if (elapsed.value >= 17.65) stop();
    }
    weight.lerp(elapsed.value >= 0 ? combined : target, reduce ? 1 : 1 - Math.exp(-4.5 * dt));
    sheen.visible = weight.y > 0.001;
    globals.intensity.value = T.MathUtils.damp(globals.intensity.value, strength, 6, dt);
    if (rise.group.visible && !reduce) {
      rise.clock.value += dt;
      if (rise.clock.value >= 11) rise.group.visible = false;
    }
    dew.visible = weight.x > 0.001 || weight.y > 0.001;
    fieldDew.visible = dew.visible && land.field.visible;
    stars.group.visible = weight.z > 0.001;
    if (stars.group.visible && !reduce) stars.clock.value += dt;
    lightStreams(stars, rise, globals);
  }
  return {
    group,
    target,
    ripple,
    density,
    update,
    play,
    get playing() {
      return rise.group.visible;
    },
    stop,
    awaken,
    get active() {
      return elapsed.value >= 0;
    },
    set strength(value) {
      strength = value;
    },
  };
}

// Preview-only controls. A future scene can set the same four weights
// and emit a ripple directly at a world coordinate.
export function previewEffects(effects, terrain, camera, canvas, reduce) {
  const buttons = document.querySelectorAll('#magic .switches button');
  const ray = new T.Raycaster();
  const tap = new T.Vector2();
  let press = null;
  function emit(x = 0, y = -0.51) {
    ray.setFromCamera(tap.set(x, y), camera);
    const hit = ray.intersectObject(terrain, false)[0];
    if (!hit || hit.distance > 30) {
      ray.setFromCamera(tap.set(x, -0.58), camera);
    }
    const point = hit && hit.distance <= 30 ? hit.point : ray.intersectObject(terrain, false)[0]?.point;
    if (point) effects.ripple(point.x, point.z, reduce.matches ? 1.05 : 0);
  }
  const cycle = document.querySelector('#awaken');
  cycle.onclick = () => (effects.active ? effects.stop() : effects.awaken(reduce.matches));
  const play = document.querySelector('#rise'),
    intensity = document.querySelector('#intensity');
  intensity.onchange = () => {
    effects.strength = [0.54, 1, 1.44][intensity.selectedIndex];
    intensity.parentElement.querySelector('span').textContent = intensity.value;
  };
  intensity.onchange();
  const channels = ['x', 'w', 'y', 'z'];
  function sync() {
    const all = channels.every((key) => effects.target[key]);
    buttons.forEach((b, i) =>
      b.setAttribute('aria-pressed', String(i === 4 ? all : !!effects.target[channels[i]])),
    );
  }
  sync();
  buttons.forEach((button, i) => {
    button.onclick = () => {
      if (effects.active) effects.stop();
      const enabled = button.getAttribute('aria-pressed') !== 'true';
      if (i === 4) effects.target.setScalar(+enabled);
      else effects.target[channels[i]] = +enabled;
      if (i >= 3) effects.stop();
      if ((i === 2 || i === 4) && enabled) {
        globals.drops.value.forEach((d) => (d.z = -100));
        emit();
      }
      sync();
    };
  });
  play.onclick = () => {
    if (effects.active) effects.stop();
    if (effects.playing) {
      effects.stop();
      return;
    }
    effects.target.z = 0;
    sync();
    effects.play(reduce.matches);
    play.textContent = '□ Stop stardust';
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (!effects.active && effects.target.y && e.isPrimary && e.button === 0)
      press = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (press?.id === e.pointerId && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6)
      press = null;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (press?.id === e.pointerId && effects.target.y)
      emit((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight);
    press = null;
  });
  canvas.addEventListener('pointercancel', () => (press = null));
  return (dt) => {
    const label = effects.active ? '□ Stop' : '▷ Awaken';
    if (cycle.textContent !== label) cycle.textContent = label;
    if ((!effects.playing || effects.active) && play.textContent !== '▷ Play stardust')
      play.textContent = '▷ Play stardust';
    effects.update(dt, reduce.matches);
  };
}
