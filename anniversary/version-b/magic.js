import * as T from './vendor/three.module.min.js';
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
  const drops = globals.drops.value;
  let cursor = 0;
  function ripple(x, z, age = 0, strength = 1) {
    drops[cursor].set(x, z, globals.time.value - age, strength);
    cursor = (cursor + 1) % drops.length;
  }
  function density(fraction) {
    for (const mesh of [dew, fieldDew, stars.dust, rise.dust]) {
      const g = mesh.geometry;
      g.instanceCount = Math.round(g.attributes.origin.count * fraction);
    }
  }
  const s = T.MathUtils.smoothstep;
  function update(t, last) {
    if (t < last) drops.forEach((d) => (d.z = -100));
    for (const [at, x, z] of [
      [1.16, -0.52 * (1 - 0.406 * globals.portrait.value), -0.61],
      [34, -1.2, 2.1],
      [35.1, -3, 3],
      [63.02, globals.fireflyOrigin.value.x, globals.fireflyOrigin.value.z],
    ]) {
      if (last < at && t >= at && t - at < 6) ripple(x, z, t - at);
    }
    globals.awakening.value =
      t < 5 ? t - 1.12 : t > 15.5 && t < 20.5 ? t - 15.5 : t > 28.66 && t < 45 ? t - 28.66 : -1;
    const wave = drops.some((d) => globals.time.value - d.z < 6);
    const orbit = s(t, 64, 67) * (1 - s(t, 69, 73));
    globals.magic.value.set(0.64 + 0.36 * s(t, 4, 20), wave ? 1 : 0, orbit, 1);
    globals.intensity.value = 0.84 + 0.23 * s(t, 15, 20) + 0.2 * orbit;
    sheen.visible = wave;
    fieldDew.visible = land.field.visible;
    stars.group.visible = orbit > 0;
    stars.clock.value = 1.16 + Math.max(0, t - 64);
    rise.group.visible = t >= 66 && t < 77;
    rise.clock.value = t - 66;
    lightStreams(stars, rise, globals);
  }
  return { group, density, update, ripple };
}
