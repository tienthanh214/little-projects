import * as T from './vendor/three.module.min.js';

// Sample the two streams once per frame. Filaments, particles and pools of
// reflected light all use these same positions, including on a paused frame.
const count = 64,
  spacing = 0.011;
export const pathShader = `
uniform vec3 course[${2 * count}];
vec3 arc(float lag,float side){
  float index=clamp(lag/${spacing},0.,${count - 1}.0);
  int base=min(int(index),${count - 2});
  int i=int(side)*${count}+base;
  return mix(course[i],course[i+1],index-float(base));
}`;

export function trailPath(recital) {
  const points = Array.from({ length: 2 * count }, () => new T.Vector3());
  function update(t, portrait, vista) {
    const head = recital ? -0.16 + 0.49 * T.MathUtils.smoothstep(t, 0.6, 10) : t * 0.079;
    for (let i = 0; i < points.length; i++) {
      const side = i < count ? 0 : 1;
      const a = 2 * Math.PI * (head + side * 0.052 - (i % count) * spacing);
      if (recital) {
        const b = a + 0.76,
          s = side * 2 - 1;
        const sweep = (5.22 * Math.sin(b) + s * 0.53 * Math.cos(2 * b)) * (1 - 0.335 * portrait);
        const depth = 3.48 + 1.73 * Math.cos(b) + s * 0.81 * Math.cos(2.46 * b + 0.58);
        points[i].set(
          T.MathUtils.lerp(sweep, -depth, vista),
          3.28 + 1.76 * Math.sin(b - 0.39) + s * 0.64 * Math.sin(2.46 * b + 0.58),
          T.MathUtils.lerp(depth, sweep + 2.6, vista),
        );
      } else {
        const r = 5.18 + 0.45 * Math.sin(2 * a + 0.81);
        const braid = a * 2 + side * Math.PI;
        points[i].set(
          (r + 0.44 * Math.cos(braid)) * Math.sin(a) * (1 - 0.21 * portrait),
          3.58 - 2.26 * Math.cos(a + 1.02) + 0.54 * Math.sin(braid),
          r * Math.cos(a) + 0.35 * Math.cos(braid),
        );
      }
    }
  }
  return { points, update };
}

// Six samples along each bright section, fading towards the tail.
const weights = [0.94, 1, 0.88, 0.67, 0.46, 0.24];
export const starlight = {
  emitters: { value: Array.from({ length: weights.length * 2 }, () => new T.Vector4()) },
  spill: { value: 0 },
};

export function lightStreams(loop, rise, globals) {
  const { portrait, vista, intensity, magic } = globals;
  for (const stream of [loop, rise]) {
    if (stream.group.visible) stream.path.update(stream.clock.value, portrait.value, vista.value);
  }
  const t = rise.clock.value;
  const burst = rise.group.visible
    ? T.MathUtils.smoothstep(t, 1.25, 4.2) * (1 - T.MathUtils.smoothstep(t, 6.8, 10.1))
    : 0;
  // Crossfade the reflected light as the rising strands overtake the orbit.
  const blend = T.MathUtils.smoothstep(t, 2, 6.6);
  const warmth = T.MathUtils.smoothstep(globals.story.value, 64.2, 68.65);
  starlight.spill.value = Math.max(magic.value.z, burst) * intensity.value * warmth * 0.82;
  if (starlight.spill.value < 0.001) return;
  for (let i = 0; i < weights.length; i++) {
    for (let j = 0; j < 2; j++) {
      const index = j * count + 3 + i * 6;
      const a = loop.path.points[index], b = rise.path.points[index];
      const lamp = starlight.emitters.value[i * 2 + j];
      lamp.set(
        T.MathUtils.lerp(a.x, b.x, blend),
        T.MathUtils.lerp(a.y, b.y, blend),
        T.MathUtils.lerp(a.z, b.z, blend),
        weights[i],
      );
    }
  }
}

export const illumination = `
uniform vec4 emitters[${weights.length * 2}];
uniform float spill;
float bounce(vec4 lamp,vec3 point,vec3 normal){
  vec3 delta=lamp.xyz-point;
  float d2=dot(delta,delta);
  float extent=max(0.,1.-d2/41.);
  float facingLight=max(.09,.68+.61*dot(normal,delta)*inversesqrt(.12+d2));
  return lamp.w*facingLight*extent*extent/(1.+.48*d2);
}
// A zero normal gives two-sided transmission through petals and grass.
vec3 reflectedLight(vec3 point,vec3 normal){
  if(spill<.001||dot(point.xz,point.xz)>225.)return vec3(0.);
  vec2 power=vec2(0.);
  for(int i=0;i<${weights.length * 2};i+=2){
    power.x+=bounce(emitters[i],point,normal);
    power.y+=bounce(emitters[i+1],point,normal);
  }
  vec3 light=vec3(1.,.60,.18)*power.x+vec3(1.,.235,.38)*power.y;
  return light*(spill*(.34+.49*night))/(1.+.42*(power.x+power.y));
}`;
