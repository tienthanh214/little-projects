import * as T from '../version-b/vendor/three.module.min.js';
import { shader, globals } from './common.js';
import { memories } from './content.js';
import { ground, pathDistance } from './meadow.js';

import { featured } from './content.js';
import { view, $ } from './book.js';
import { landing } from './grove.js';
import { walkThrough } from './wander.js';
import { batch, seed } from './common.js';
import { glint, additive } from './sparkles.js';
const hover = matchMedia('(hover:hover)');
const buttons = memories.map((memory, i) => {
  const button = document.createElement('button');
  button.className = 'flower';
  button.hidden = true;
  button.setAttribute('aria-label', 'Open flower · ' + (memory.caption || 'memory ' + (i + 1)));
  let start;
  button.onpointerdown = (e) => {
    start = [e.clientX, e.clientY];
  };
  button.onclick = (e) => {
    if (e.detail && start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 12) return;
    button.visit();
  };
  $('memories').append(button);
  return button;
});
// Cup-shaped petals, each swept outwards along a curved midrib.
export function corolla(index) {
  const geometry = new T.BufferGeometry(),
    vertices = [],
    colors = [],
    faces = [];
  // A slight roll along each rim, with an indentation at the petal tip.
  const tint = [
    [1, 0.614, 0.707],
    [1, 0.749, 0.506],
    [0.845, 0.679, 0.94],
  ][index % 3];
  const rows = 14,
    cols = 14;
  for (let petal = 0; petal < 5; petal++) {
    const angle = (petal * 2 * Math.PI) / 5 + index * 0.53;
    const span = 0.483 + 0.066 * Math.sin(3.4 * petal + index);
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      for (let j = 0; j <= cols; j++) {
        const s = (2 * j) / cols - 1;
        const lip = 0.035 * Math.sin(s * 6 + angle) - 0.086 * Math.exp(-45 * s * s);
        const r = span * t * (1 + (lip - 0.29 * s * s) * t * t);
        const across = (0.58 + 0.076 * Math.sin(index + petal)) * span * s * Math.sin(2.82 * t) ** 0.72;
        const y =
          (0.225 + 0.098 * Math.sin(angle * 2)) * t -
          0.127 * t ** 3 +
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
     float vein=.5+.5*sin(s*42.+4.*sin(t*2.+s));
     vec3 c=tint*(.63+.21*t+v.z)+vec3(.14,.231,.21)*(abs(s)*.32+t*t*.45+rib);
     c+=vec3(.07,.04,.055)*vein*smoothstep(.1,.64,t);
     c=mix(c,vec3(1.,.824,.469),1.-smoothstep(.02,.39,t));
     c+=vec3(.26,.196,.19)*(rim+rib);
     gl_FragColor=vec4(c+spillColor*(.26+.44*t),.955-.225*t);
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
 varying vec2 p;varying float phase;
 void main(){
   p=position.xy;
   phase=dot(modelMatrix[3].xz,vec2(3.1,2.4));
   vec4 v=modelViewMatrix*vec4(0.,.09,0.,1.);
   v.xy+=p*length(modelMatrix[0].xyz);
   // Lift the glow toward the lens along the same ray as its center.
   v.xyz*=.91;
   gl_Position=projectionMatrix*v;
 }`,
      `
 varying vec2 p;varying float phase;
 void main(){
   float r=length(p);
   float power=.78+.22*sin(time*1.37+phase);
   float glow=power*((.26+.18*night)*exp(-5.9*r)+.66*exp(-108.*r*r));
   for(int i=0;i<7;i++){
     float a=float(i)*2.4+time*.38+phase;
     vec2 delta=p-vec2(.58*cos(a),.42*sin(a*1.42)+.18);
     glow+=(.08+.97*pow(.5+.5*sin(a*3.+time*.44),5.))*(exp(-dot(delta,delta)*2760.)+.16*exp(-dot(delta,delta)*197.));
   }
   gl_FragColor=vec4(vec3(1.,.701,.338),glow);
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
   float width= .026*sin(3.14159*t)*(1.+.38*t);
   vec3 p=vec3(.136*t-.022*sin(4.*t),.112*t+.087*sin(3.36*t),.068*sin(t*2.63));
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

export function memoryFlowers(camera) {
  const group = new T.Group(),
    center = new T.Vector3();
  const plants = buttons.map((button, i) => {
    const spine = new T.CatmullRomCurve3([
      new T.Vector3(),
      new T.Vector3(0.058 * Math.cos(i * 7.6), 0.55, 0.042),
      new T.Vector3(0, 1, 0),
    ]);
    const stem = new T.Mesh(
      new T.TubeGeometry(spine, 16, 0.0048, 7, false),
      shader(
        `varying float edge;void main(){
        edge=.49*normal.x+.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
        `varying float edge;void main(){
        gl_FragColor=vec4(mix(vec3(.116,.201,.168),vec3(.487,.498,.249),edge*edge),1.);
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
    return {
      plant,
      head,
      stem,
      button,
      hot: 0,
      index: i,
    };
  });
  const ease = T.MathUtils.smoothstep;
  const journey = walkThrough(camera),
    rand = seed(1806);
  // Anchor a few foreground encounters, then sample the banks and root pockets
  // with a minimum separation. Their identities never depend on the current view.
  const places = [
    [-28.09, 2.33],
    [-27.36, 3.04],
    [-25.18, 2.57],
    [-28.1, 4.14],
    [-27.52, 1.07],
    [-24.3, 3.32],
    [-6.87, -3.21],
    [-1.11, 0.79],
    [-9.21, 7.07],
    [-15.42, 7.34],
    [-12.58, -3.06],
    [-0.52, -1.45],
  ];
  const highlights = [
    [-18.9, 1.59],
    [-17.2, 4.91],
    [-19.6, 3.41],
    [-18.2, 2.14],
    [-19.91, 0.69],
    [-17.4, 3.52],
  ];
  featured.forEach((m, i) => (places[memories.indexOf(m)] = highlights[i]));
  const sites = [],
    targets = [];
  for (const entry of plants) {
    const { index: i, button, plant } = entry;
    if (!places[i]) {
      for (let attempt = 0; attempt < 200; attempt++) {
        const x = -31 + rand() * 30.2,
          z = rand() * 10.53 - 3.14;
        if (attempt < 199 && places.some(([a, b]) => Math.hypot(x - a, z - b) < 1.83)) continue;
        places[i] = [x, z];
        break;
      }
    }
    let [x, z] = places[i];
    // Preserve the placement sequence. Slide only the intruding blooms to
    // the closest open bank, without rerolling subsequent positions.
    if (pathDistance(x, z) < 0.88) {
      const free = (a, b) =>
        pathDistance(a, b) >= 0.88 &&
        b >= -3.2 &&
        b <= 7.38 &&
        a >= -31 &&
        !sites.some(([u, , v]) => Math.hypot(u - a, v - b) < 0.84) &&
        !places.some(([u, v], k) => k > i && Math.hypot(u - a, v - b) < 0.84);
      // Balance the two banks in the opening view down the lane.
      if (i === 1 && free(-25.8, 3.94)) {
        x = -25.8;
        z = 3.94;
      }
      findBank: for (let ring = 0; ring <= 35; ring++) {
        for (let j = 0; j < 24; j++) {
          const angle = (j * Math.PI) / 12 + i * 2.4;
          const a = x + 0.13 * ring * Math.cos(angle),
            b = z + 0.13 * ring * Math.sin(angle);
          if (free(a, b)) {
            x = a;
            z = b;
            break findBank;
          }
        }
      }
    }
    const y = ground(x, z);
    const at = 98.53 + Math.abs(x) * 0.081 + 0.48 * Math.sin(z * 0.87 + x * 0.37) + 0.27 * rand();
    const h = 0.64 + rand() * 0.211;
    plant.position.set(x, y - 0.023, z);
    plant.rotation.y = -Math.PI / 2;
    Object.assign(entry, { h, at, x, z });
    sites.push([x, y, z, at]);
    targets.push(new T.Vector3(x, y + 0.13, z));
    button.visit = () => {
      if (globals.story.value < 60) view(memories[i], featured, false, button);
      else if (x - camera.position.x > 7) journey.toward(x - 3.59, z);
      else view(memories[i], memories, false, button);
    };
  }
  const rings = landing(sites);
  group.add(rings);
  const embers = batch(
    Array.from({ length: sites.length * 23 }, (_, i) => {
      const [x, y, z, at] = sites[i % sites.length];
      return [x, y, z, rand(), rand(), at, rand(), rand()];
    }),
    shader(
      `
  attribute vec3 origin,info;attribute vec2 size;varying vec2 q;varying vec3 radiance;
  void main(){
    float until=info.x-story+info.y*.69;
    float u=clamp(until*.23,0.,1.);
    float a=info.z*6.28;
    vec3 p=origin+vec3(0.,.21,0.);
    p.y+=12.*pow(u,1.35);
    p.xz+=vec2(cos(u*7.+a),sin(u*5.+a))*(u*2.4+.16*size.x);
    float k=smoothstep(-.72,.03,until)*(1.-smoothstep(.75,1.,u));
    p.y+=.5*smoothstep(0.,1.,-until);
    float glow=.43+.48*cos(time*2.+a);
    float drift=max(0.,-until);
    p.z+=.16*sin(a+time)*smoothstep(.1,1.,drift);
    p.y+=.28*sin(a+time*.94)*smoothstep(.1,1.,drift);
    k+=smoothstep(.1,1.,drift)*max(.01,glow)*.58*step(.75,size.x);
    p+=facing(position.xy*(.053+.18*size.y));
    q=2.*position.xy;radiance=mix(blush,pearl,size.x)*k;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
      glint,
      additive,
    ),
  );
  group.add(embers);
  function update(t, dt, time, explore) {
    journey.enable(explore);
    const day = t > 40 && t < 52;
    group.visible = t >= 94 || day;
    rings.visible = embers.visible = t >= 94;
    if (!group.visible) {
      buttons.forEach((b) => (b.hidden = true));
      return;
    }
    let occupied = [],
      lamps = 0;
    globals.lamps.value.forEach((l) => l.set(100, 100, 100));
    for (const e of plants) {
      const { index: i, plant, button, stem, head, h, at, x, z } = e;
      const rank = featured.indexOf(memories[i]);
      const open = day
        ? rank < 0
          ? 0
          : ease(t, 41 + rank * 0.32, 42 + rank * 0.32) * (1 - ease(t, 49, 52))
        : ease(t, at, at + 1.59);
      const range = x - camera.position.x;
      plant.visible = open > 0.004 && range > 0.74;
      if (!plant.visible) {
        button.hidden = true;
        continue;
      }
      stem.children.forEach((leaf) => (leaf.visible = range < 10));
      head.children[1].visible = head.children[2].visible = range < 12;
      stem.scale.y = head.position.y = h * (0.24 + 0.76 * open);
      e.hot = T.MathUtils.damp(
        e.hot,
        button.matches(':focus-visible') || (hover.matches && button.matches(':hover')) ? 1 : 0,
        7,
        dt,
      );
      const wind = 0.036 * Math.sin(time * 1.36 - 0.88 * x + 0.63 * z) + 0.029 * Math.sin(time + i * 2);
      plant.rotation.z = wind + 0.08 * Math.cos(3.9 * i);
      head.rotation.set(0.81 + wind * 1.6, Math.sin(i * 2.1) * 0.66, 0.29 * Math.sin(i + time * 0.47));
      head.scale.setScalar(
        (day ? 0.309 : 0.207 + 0.033 * Math.sin(i * 8.7)) *
          (1 - 0.27 * globals.portrait.value) *
          open *
          (1 + 0.18 * e.hot),
      );
      head.scale.x *= 0.26 + 0.74 * open;
      head.getWorldPosition(center);
      if (lamps < 3 && range < 7 && Math.abs(z - camera.position.z) < 3)
        globals.lamps.value[lamps++].copy(center);
      if (!explore && (!day || open < 0.4)) {
        button.hidden = true;
        continue;
      }
      center.project(camera);
      const px = (center.x + 1) * innerWidth * 0.5,
        py = (1 - center.y) * innerHeight * 0.5;
      if (Math.abs(center.x) > 1 || py < 35 || py > innerHeight - 48 || range > 18) {
        button.hidden = true;
        continue;
      }
      occupied.push({ px, py, range, button });
    }
    const shown = [];
    for (const { px, py, range, button } of occupied.sort((a, b) => a.range - b.range)) {
      if (shown.some(([x, y]) => Math.abs(x - px) < 39 && Math.abs(y - py) < 39)) {
        button.hidden = true;
        continue;
      }
      shown.push([px, py]);
      button.hidden = false;
      Object.assign(button.style, { width: '46px', height: '46px', top: py + 'px', left: px + 'px' });
    }
  }
  return { group, targets, update, walk: journey.walk, reset: journey.reset };
}
