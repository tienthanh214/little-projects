import * as T from './vendor/three.module.min.js';
import { batch, shader } from './common.js';
import { glint, additive } from './sparkles.js';
import { windAt } from './wind.js';

const { smoothstep: ease, lerp } = T.MathUtils;
export const firstSpray = [
  [-0.96, 3.76, 4.43, 0.033],
  [-0.42, 3.86, 5.19, 0.021],
  [0.17, 4.07, 5.62, 0.012],
  [0.43, 4.27, 5.96, 0.005],
];

// Keep the golden trace on the growing stem.
export function spark(tree) {
  const group = new T.Group();
  const points = Array.from({ length: 26 }, () => new T.Vector4());
  const trail = batch(
    points.map((_, i) => [i, 0, 0, 0, 0, 0, 0, 0]),
    shader(
      `
    attribute vec3 origin;
    uniform vec4 path[${points.length}];
    varying vec2 q;
    varying vec3 radiance;
    void main(){
      vec4 knot=path[int(origin.x)];
      float f=origin.x/${points.length}.;
      vec4 eye=viewMatrix*vec4(knot.xyz,1.);
      float head=exp(-origin.x*1.47);
      eye.xy+=position.xy*(.017+.07*head)*clamp(-eye.z,.96,10.);
      q=position.xy*2.;
      radiance=mix(pearl,vec3(1.,.945,.76),head)*knot.w*(.29+1.55*head)*(1.-f)*(1.-f);
      gl_Position=projectionMatrix*eye;
    }`,
      glint,
      { ...additive, uniforms: { path: { value: points } } },
    ),
  );
  group.add(trail);
  trail.renderOrder = 6;
  function update(t, clock) {
    trail.visible = t > 2.4 && t < 6.82;
    if (!trail.visible) return;
    for (let i = 0; i < points.length; i++) {
      const age = t - i * 0.015;
      const h = 0.076 + 0.288 * ease(age, 3.15, 5.02) + 0.42 * ease(age, 5, 6.57);
      const bend = ease(age, 4.86, 6.75);
      const x = lerp(-0.52 - 0.022 * Math.sin(10 * h), -0.39, bend) * tree.scale.x + tree.position.x;
      const z = lerp(-0.61 + 0.05 * h, -0.24, bend) + 0.014;
      const power = ease(age, 2.4, 3.42) * (1 - ease(age, 5.52, 6.48));
      points[i].set(x + 0.045 * windAt(x, z, clock - i * 0.015, 0.27),
        h * tree.scale.y + tree.position.y, z + tree.position.z, power);
    }
  }
  return { group, update };
}
