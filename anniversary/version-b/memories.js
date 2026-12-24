import { windAt } from './wind.js';
import { corolla } from './flower.js';
import * as T from './vendor/three.module.min.js';
import { shader, globals } from './common.js';
import { memories } from './content.js';
import { ground, pathDistance } from './meadow.js';

import { featured } from './content.js';
import { view, $, book } from './book.js';
import { landing } from './grove.js';
import { walkThrough } from './wander.js';
import { batch, seed } from './common.js';
import { glint, additive } from './sparkles.js';
import { gardenLight } from './garden-light.js';

import { meadowView } from './camera.js';

// Depth, horizontal offset on desktop and portrait, and height in the original wide shot.
const vistaFlowers = [
  [3.3, -0.352, -0.327, 0.779],
  [4.85, -0.22, -0.28, 0.656],
  [3.96, -0.078, -0.095, 0.777],
  [5.65, 0.083, 0.081, 0.682],
  [3.16, 0.22, 0.249, 0.779],
  [4.48, 0.35, 0.356, 0.647],
];

const hover = matchMedia('(hover:hover)');
const buttons = memories.map((memory, i) => {
  const button = document.createElement('button');
  button.className = 'flower';
  button.hidden = true;
  button.setAttribute('aria-label', 'Open flower · ' + (memory.caption || 'memory ' + (i + 1)));
  let start, dragged;
  button.onpointermove = (e) => {
    if (start && e.buttons && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 8) dragged = true;
  };
  button.onpointerdown = (e) => {
    start = [e.clientX, e.clientY];
    dragged = false;
  };
  button.onclick = (e) => {
    if (e.detail && (dragged || (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 8)))
      return;
    button.visit();
  };
  $('memories').append(button);
  return button;
});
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

export function memoryFlowers(camera, ripple) {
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
      seen: false,
      echo: -30,
      index: i,
    };
  });
  const ease = T.MathUtils.smoothstep;
  const lantern = gardenLight(camera, (x, z) => {
    ripple(x, z, 0, 0.59);
    echoAround(x, z, 2.2);
  });
  group.add(lantern.mesh);
  const journey = walkThrough(lantern.tap),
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
  let selected = null;
  function echoAround(x, z, radius) {
    for (const nearby of plants) {
      const distance = Math.hypot(nearby.plant.position.x - x, nearby.plant.position.z - z);
      if (distance < radius) nearby.echo = globals.time.value + distance * 0.25;
    }
  }
  function touchBloom(entry, strength) {
    const now = globals.time.value;
    entry.head.userData.release.value = now;
    const { x, z } = entry.plant.position;
    ripple(x, z, 0, strength);
    echoAround(x, z, 3.25);
  }
  book.addEventListener('close', () => {
    if (!selected) return;
    touchBloom(selected, 0.36);
    selected = null;
  });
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
    const rank = featured.indexOf(memories[i]);
    Object.assign(entry, { h, at, x, y, z, rank });
    sites.push([x, y, z, at]);
    targets.push(new T.Vector3(x, y + 0.13, z));
    button.visit = () => {
      const day = globals.story.value < 60;
      if (button.hidden || book.open) return;
      if (!day) journey.stop();
      selected = entry;
      entry.seen = true;
      touchBloom(entry, 0.29);
      view(memories[i], day ? featured : memories, false, button);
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
  function layout({ aspect, portrait, span }) {
    const { position, angle } = meadowView({ aspect, portrait });
    for (const entry of plants) {
      if (entry.rank < 0) continue;
      const [depth, wide, narrow, row] = vistaFlowers[entry.rank % 6];
      const offset = T.MathUtils.lerp(wide, narrow, portrait) * span * Math.min(2.1, aspect) * depth;
      const x = position[0] - Math.sin(angle) * depth + Math.cos(angle) * offset;
      const z = position[2] - Math.cos(angle) * depth - Math.sin(angle) * offset;
      const y = ground(x, z);
      const h = Math.max(0.37, position[1] - y - depth * ((row - 0.5) * span - 0.061));
      entry.daySite = { x, y, z, h };
    }
  }

  function update(t, dt, time, explore, choosing) {
    journey.enable(explore);
    lantern.update(explore);
    globals.lamps.value.forEach((l) => l.set(100, 100, 100));
    const day = t > 38 && t < 53;
    group.visible = t >= 94 || day;
    rings.visible = embers.visible = t >= 94;
    if (!group.visible) {
      buttons.forEach((b) => (b.hidden = true));
      return;
    }
    const occupied = [];
    let lamps = 0;
    for (const e of plants) {
      const { index: i, plant, button, stem, head, at, rank } = e;
      const { x, y, z, h } = (day && e.daySite) || e;
      const open = day
        ? rank < 0
          ? 0
          : ease(t, 38.9 + rank * 0.92, 40.56 + rank * 0.92) * (1 - ease(t, 49, 53))
        : ease(t, at, at + 1.59);
      const range = x - camera.position.x;
      plant.position.set(x, day ? y : y - 0.023, z);
      plant.rotation.y = day ? globals.yaw.value : -Math.PI / 2;
      plant.visible = open > 0.004 && range > 0.74;
      if (!plant.visible) {
        button.hidden = true;
        continue;
      }
      stem.children.forEach((leaf) => (leaf.visible = day || range < 10));
      head.children[1].visible = head.children[2].visible = day || range < 12;
      stem.scale.y = head.position.y = h * (0.24 + 0.76 * open);
      e.hot = T.MathUtils.damp(
        e.hot,
        button.matches(':focus-visible') || (hover.matches && button.matches(':hover')) ? 1 : 0,
        7,
        dt,
      );
      const wind = (day ? 0.045 : 0.115) * windAt(x, z, time, 0.24) + 0.021 * Math.sin(time + i * 2);
      const distance = Math.hypot(range, z - camera.position.z);
      const close = 1 - ease(distance, 2.7, 6.2);
      const age = time - e.echo;
      const pulse = ease(age, 0, 0.25) * (1 - ease(age, 0.25, 1.67));
      const warmth = 0.18 * close + 0.31 * e.hot + (e.seen ? 0.26 : 0) + pulse * 0.59;
      head.userData.warmth.value = warmth;
      head.userData.bloom.value = Math.min(1, open * (0.83 + 0.19 * warmth));
      plant.rotation.z = day ? wind + 0.052 * Math.cos(i * 4) : wind + 0.08 * Math.cos(3.9 * i);
      if (day) head.rotation.set(0.74 + 0.056 * Math.sin(i + time), 0, 0.32 * Math.sin(i * 4));
      else head.rotation.set(0.81 + wind * 1.6, Math.sin(i * 2.1) * 0.66, 0.29 * Math.sin(i + time * 0.47));
      const width = day
        ? (0.327 - 0.158 * globals.portrait.value) * (1 + 0.059 * Math.sin(i * 7 + time * 1.6))
        : (0.207 + 0.033 * Math.sin(i * 8.7)) * (1 - 0.27 * globals.portrait.value);
      head.scale.setScalar(width * open * (1 + 0.13 * e.hot + 0.064 * pulse));
      head.scale.x *= 0.26 + 0.74 * open;
      head.getWorldPosition(center);
      if (lamps < 3 && range < 7 && Math.abs(z - camera.position.z) < 3)
        globals.lamps.value[lamps++].copy(center);
      if ((!explore && !choosing) || open < 0.4) {
        button.hidden = true;
        continue;
      }
      center.project(camera);
      const px = (center.x + 1) * innerWidth * 0.5,
        py = (1 - center.y) * innerHeight * 0.5;
      const size = choosing ? T.MathUtils.clamp(innerHeight * width / range, 46, 92) : 46;
      const margin = size * 0.5;
      if (px < margin || px > innerWidth - margin || py < margin || py > innerHeight - Math.max(margin, choosing ? 54 : 68) ||
          (!choosing && range > 8.5)) {
        button.hidden = true;
        continue;
      }
      occupied.push({ px, py, range, button, size });
    }
    const shown = [];
    for (const { px, py, button, size } of occupied.sort((a, b) => a.range - b.range)) {
      if (shown.some(([x, y, width]) => Math.hypot(x - px, y - py) < Math.max(width, size) * 0.52)) {
        button.hidden = true;
        continue;
      }
      shown.push([px, py, size]);
      button.hidden = false;
      Object.assign(button.style, { width: size + 'px', height: size + 'px', top: py + 'px', left: px + 'px' });
    }
  }
  return {
    group, targets, layout, update, walk: journey.walk,
    reset() {
      journey.reset();
      lantern.reset();
    },
  };
}
