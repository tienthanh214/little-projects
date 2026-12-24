import * as T from '../version-b/vendor/three.module.min.js';
import { shader, globals } from './common.js';
import { memories } from './content.js';
import { ground } from './meadow.js';

const dialog = document.querySelector('dialog');
const photo = dialog.querySelector('img');
const status = dialog.querySelector('[role=status]');

function open(memory) {
  photo.hidden = true;
  status.textContent = 'Opening your memory…';
  photo.onload = () => {
    status.textContent = '';
    photo.hidden = false;
  };
  photo.onerror = () => {
    status.textContent = 'This photo couldn’t load. Close and try again.';
  };
  photo.src = memory.src;
  dialog.querySelector('figcaption').textContent = [memory.caption, memory.date]
    .filter(Boolean)
    .join(' · ');
  dialog.showModal();
}
dialog.querySelector('button').onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};

const hover = matchMedia('(hover:hover)');
const buttons = memories.map((memory, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'flower';
  button.setAttribute('aria-label', 'Open ' + ['pink', 'golden', 'lavender'][i] + ' flower');
  button.textContent = memory.caption;
  button.onclick = () => {
    if (!dialog.open) open(memory);
  };
  document.querySelector('#memories').append(button);
  return button;
});

// Cup-shaped petals, each swept outwards along a curved midrib.
function corolla(index) {
  const geometry = new T.BufferGeometry(),
    vertices = [],
    colors = [],
    faces = [];
  // A slight roll along each rim, with an indentation at the petal tip.
  const tint = [
    [1, 0.488, 0.576],
    [1, 0.62, 0.295],
    [0.839, 0.53, 0.881],
  ][index];
  const rows = 14,
    cols = 14;
  for (let petal = 0; petal < 5; petal++) {
    const angle = (petal * 2 * Math.PI) / 5 + index * 0.53;
    const span = 0.483 + 0.035 * Math.sin(3.4 * petal + index);
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      for (let j = 0; j <= cols; j++) {
        const s = (2 * j) / cols - 1;
        const lip = 0.022 * Math.sin(s * 7 + angle) - 0.064 * Math.exp(-45 * s * s);
        const r = span * t * (1 + (lip - 0.29 * s * s) * t * t);
        const across = 0.622 * span * s * Math.sin(2.82 * t) ** 0.72;
        const y =
          (0.225 + 0.098 * Math.sin(angle * 2)) * t -
          0.091 * t ** 3 +
          0.073 * s * s * t +
          0.025 * Math.sin(s * 4 + angle) * t * t;
        const n = vertices.length / 3;
        vertices.push(
          r * Math.cos(angle) - across * Math.sin(angle),
          y,
          r * Math.sin(angle) + across * Math.cos(angle),
        );
        colors.push(s, t, 0.055 * Math.cos(2 * angle));
        if (i && j) faces.push(n - cols - 2, n - 1, n, n - cols - 2, n, n - cols - 1);
      }
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('petal', new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  const head = new T.Group();
  const petals = new T.Mesh(
    geometry,
    shader(
      `
   attribute vec3 petal;
   varying vec3 v,spillColor;
   void main(){
     v=petal;
     spillColor=reflectedLight((modelMatrix*vec4(position,1.)).xyz,vec3(0.));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
      `
   uniform vec3 tint;
   varying vec3 v,spillColor;
   void main(){
     float s=v.x,t=v.y;
     float rib=pow(.5+.5*sin(36.*s+sin(5.*t+s*4.)),6.)*.136;
     float rim=smoothstep(.86,1.,max(abs(s),t));
     vec3 c=tint*(.83+.13*t+v.z)+vec3(.17,.261,.19)*(abs(s)*.42+t*t*.53+rib);
     c=mix(c,vec3(1.,.737,.278),1.-smoothstep(.02,.51,t));
     c+=vec3(.39,.291,.214)*(rim+rib);
     gl_FragColor=vec4(c+spillColor*(.26+.44*t),.88-.062*t);
   }`,
      {
        uniforms: { tint: { value: new T.Vector3(...tint) } },
        side: T.DoubleSide,
        transparent: true,
        forceSinglePass: true,
      },
    ),
  );
  head.add(petals);
  const gold = new T.MeshBasicMaterial({ color: 0xffbd4e });
  const tips = new T.InstancedMesh(new T.SphereGeometry(0.019, 7, 5), gold, 13);
  const filaments = [];
  for (let j = 0; j < 13; j++) {
    const angle = j * 2.4;
    const r = 0.057 + (0.081 * j) / 13;
    const end = new T.Vector3(
      Math.cos(angle) * r,
      0.235 + 0.058 * Math.sin(j * 11),
      Math.sin(angle) * r,
    );
    tips.setMatrixAt(j, new T.Matrix4().makeTranslation(...end.toArray()));
    filaments.push(new T.Vector3(0, 0, 0), end);
  }
  head.add(
    tips,
    new T.LineSegments(
      new T.BufferGeometry().setFromPoints(filaments),
      new T.LineBasicMaterial({ color: 0xffb648 }),
    ),
  );
  const halo = new T.Mesh(
    new T.PlaneGeometry(2.55, 2.55),
    shader(
      `
 varying vec2 p;
 void main(){
   p=position.xy;
   vec4 v=modelViewMatrix*vec4(0.,.09,0.,1.);
   v.xy+=p*length(modelMatrix[0].xyz);
   // Lift the glow toward the lens along the same ray as its center.
   v.xyz*=.91;
   gl_Position=projectionMatrix*v;
 }`,
      `
 varying vec2 p;
 void main(){
   float r=length(p);
   float power=.85+.15*sin(time*1.66);
   float glow=power*((.34+.189*night)*exp(-5.9*r)+.41*exp(-83.*r*r));
   for(int i=0;i<7;i++){
     float a=float(i)*2.4+time*.38;
     vec2 delta=p-vec2(.58*cos(a),.42*sin(a*1.42)+.18);
     glow+=(.82+.57*sin(a*3.))*(exp(-dot(delta,delta)*2760.)+.16*exp(-dot(delta,delta)*197.));
   }
   gl_FragColor=vec4(vec3(1.,.57,.14),glow);
 }`,
      { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
    ),
  );
  halo.renderOrder = 2;
  head.add(halo);
  return head;
}

const leafPaint = shader(
  `
 varying vec2 v;
 void main(){
   v=uv;
   float t=uv.y;
   float width= .034*sin(3.14159*t)*(1.+.38*t);
   vec3 p=vec3(.199*t-.022*sin(4.*t),.112*t+.087*sin(3.36*t),.068*sin(t*2.63));
   p.xy+=vec2(-1.,.67)*width*position.x*2.;
   p.z-=abs(position.x)*width*.76;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
  `
 varying vec2 v;
 void main(){
   float pigment=.39+.28*v.y+.18*smoothstep(.49,.51,v.x)+.27*exp(-abs(v.x-.5)*27.);
   vec3 color=mix(vec3(.088,.19,.186),vec3(.53,.645,.36),pigment*pow(v.y,1.26));
   color+=vec3(.271,.175,.037)*v.y*v.y;
   vec2 bead=(v-vec2(.54,.68))*vec2(1.,3.);
   float shine=pow(.5+.5*sin(time*1.38+7.*yaw+gl_FragCoord.y*.006),5.);
   color+=magic.x*intensity*shine*vec3(1.,.913,.769)*exp(-dot(bead,bead)*38.);
   gl_FragColor=vec4(mix(color,color*vec3(.91,.91,.87),night),1.);
 }`,
  { side: T.DoubleSide },
);

export function memoryFlowers() {
  const group = new T.Group(),
    center = new T.Vector3();
  const plants = buttons.map((button, i) => {
    const spine = new T.CatmullRomCurve3([
      new T.Vector3(),
      new T.Vector3(i === 2 ? 0.073 : -0.073, 0.55, 0.042),
      new T.Vector3(0, 1, 0),
    ]);
    const stem = new T.Mesh(
      new T.TubeGeometry(spine, 16, 0.0068, 7, false),
      shader(
        `varying float edge;void main(){
        edge=.49*normal.x+.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
        `varying float edge;void main(){
        gl_FragColor=vec4(mix(vec3(.239,.313,.157),vec3(.89,.709,.312),edge*edge),1.);
      }`,
      ),
    );
    for (let k = 0; k < 2; k++) {
      const leaf = new T.Mesh(new T.PlaneGeometry(1, 1, 2, 10), leafPaint);
      leaf.position.copy(spine.getPoint(0.496 + k * 0.18));
      leaf.scale.set(k % 2 ? 1 : -1, 0.82 + 0.24 * Math.sin(i + 3 * k), 1);
      stem.add(leaf);
    }
    const head = corolla(i),
      plant = new T.Group();
    plant.add(stem, head);
    group.add(plant);
    return { plant, head, stem, button, hot: 0 };
  });
  return {
    group,
    layout({ x, z, aspect, portrait, span }) {
      plants.forEach(({ plant, head, stem }, i) => {
        const d = [3.48, 5.02, 3.89][i] + portrait * 0.52;
        const offset = T.MathUtils.lerp([-0.282, -0.105, 0.227][i], [-0.277, 0.038, 0.267][i], portrait);
        const px = x + d * offset * span * Math.min(aspect, 2.1),
          pz = z - d;
        const base = ground(px, pz);
        plant.position.set(px, base, pz);
        globals.lamps.value[i].copy(plant.position);
        const y = 1.045 - ([0.789, 0.772, 0.805][i] - 0.685) * span * d;
        stem.scale.y = head.position.y = Math.max(0.39, y - base);
        head.rotation.set([0.71, 0.76, 0.68][i], 0, [-0.29, 0.19, 0.32][i]);
        head.userData.width = [0.362, 0.36, 0.382][i] * (1 - 0.26 * portrait);
      });
    },
    update(camera, t, dt) {
      plants.forEach((entry, i) => {
        const { button, head, plant } = entry;
        const active = button.matches(':active')
          ? 1.4
          : button.matches(':focus-visible') || (hover.matches && button.matches(':hover'))
            ? 0.72
            : 0;
        entry.hot = T.MathUtils.damp(entry.hot, active, 9, dt);
        head.scale.setScalar(head.userData.width * (1 + entry.hot * 0.081));
        const phase = ((t + 0.27 * plant.position.z - 0.2 * plant.position.x + 4) % 15) - 8;
        // Let a passing crest nudge the stem. The projected hit target
        // follows the bent flower throughout the motion.
        let tilt = 0;
        if (globals.magic.value.y > 0.001) {
          for (const drop of globals.drops.value) {
            const age = t - drop.z;
            if (age < 0 || age > 6) continue;
            const x = plant.position.x - drop.x,
              z = plant.position.z - drop.y;
            if (globals.awakening.value >= 0 && globals.awakening.value - age < 1) continue;
            const r = Math.hypot(x, z),
              u = r - age * 3.5;
            tilt -=
              ((0.148 * x) / Math.max(0.1, r)) *
              Math.cos(3.1 * u) *
              Math.exp(-0.51 * u * u) *
              T.MathUtils.smoothstep(age, 0, 0.19) *
              (1 - T.MathUtils.smoothstep(age, 2.6, 6));
          }
        }
        plant.rotation.z =
          tilt * globals.magic.value.y +
          0.034 * Math.sin(t * 1.22 + i * 1.9) -
          0.106 * Math.exp(-phase * phase * 0.34) +
          [-0.081, -0.025, 0.085][i];
        head.getWorldPosition(center);
        const depth = -center.applyMatrix4(camera.matrixWorldInverse).z;
        center.applyMatrix4(camera.projectionMatrix);
        button.hidden =
          depth < 1.25 ||
          Math.abs(center.x) > 0.98 ||
          Math.abs(center.y) > 0.98 ||
          globals.vista.value > 0;
        if (button.hidden) return;
        const w = (innerHeight * head.scale.x * camera.projectionMatrix.elements[5]) / (2 * depth);
        const px = (center.x + 1) * innerWidth * 0.5,
          py = (1 - center.y) * innerHeight * 0.5;
        if (
          !entry.px ||
          Math.abs(entry.px - px) > 3 ||
          Math.abs(entry.py - py) > 3 ||
          Math.abs(entry.w - w) > 3
        ) {
          Object.assign(entry, { px, py, w });
          button.style.cssText =
            'left:' + px + 'px;top:' + py + 'px;width:' + w + 'px;height:' + w * 0.79 + 'px';
        }
      });
    },
  };
}
