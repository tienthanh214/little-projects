import * as T from './vendor/three.module.min.js';
import { batch, shader, seed } from './common.js';
import { wood } from './tree.js';
import { crowns, mass } from './brush.js';
import { ground } from './meadow.js';
import { additive, glint } from './sparkles.js';

// Every site is both a flight destination and the origin of a tree's local clock.
export function grove() {
  const random = seed(561),
    group = new T.Group(),
    paths = [],
    paint = [],
    tags = [],
    sites = [];
  const branchRand = seed(6225);
  const places = [
    [1.15, 5.89, 3.19],
    [-6.4, -4.45, 3.41],
    [-8.9, 9.05, 3.25],
    [-12, -4.59, 3.26],
    [-2.6, 11.6, 4.55],
    [4.84, 9.27, 3.38],
    [-16.4, 11.47, 3.28],
    [-19.2, -4.7, 4.5],
    [-22.2, 10.12, 3.48],
    [-25.5, -4.9, 5.18],
    [-31, 10.17, 3.2],
    [-33, -4.3, 3.78],
  ];
  // Clusters with different densities and large gaps for the distant hills.
  for (const [cx, cz, r, n] of [
    [-6, -8, 6, 7],
    [-13, 14, 6, 8],
    [-22, -10, 7, 6],
    [6, 14, 8, 9],
    [15, -10, 12, 13],
    [26, 20, 14, 10],
    [29, -4, 9, 6],
    [-31, 16, 7, 6],
  ]) {
    for (let k = 0; k < n; k++) {
      const a = 2.4 * k + random(),
        d = Math.sqrt(random()) * r;
      const x = cx + Math.cos(a) * d,
        z = cz + Math.sin(a) * d;
      if (
        places.some(([u, v]) => Math.hypot(x - u, z - v) < 3.19) ||
        Math.abs(z - 2) < 5 ||
        Math.hypot(x, z) < 7
      )
        continue;
      places.push([x, z, 2.56 + random() * 3.11]);
    }
  }
  for (const [x, z, h] of places) {
    const y = ground(x, z),
      site = [x, y, z, 32.35 + Math.hypot(x, z) * 0.334];
    sites.push(site);
    const lean = random() * 0.33 - 0.14,
      wide = 0.39 + 0.267 * random(),
      spin = random() * 6.28;
    const arch = 0.109 * Math.sin(4 * x + z),
      tilt = 0.23 * Math.cos(z * 4),
      habit = Math.sin(x * 5.7 - z);
    const point = (a, b, c, r) => [
      x + h * (a + b * lean + arch * Math.sin(4.2 * b)),
      y + h * (b + tilt * c),
      z + h * (c + arch * 0.61 * Math.sin(5 * b)),
      r * h * (0.91 + 0.2 * habit),
    ];
    const trunk = [
      point(0, -0.12, 0, 0.082),
      point(-0.036, 0.147, 0.026, 0.054),
      point(0.024, 0.349, -0.025, 0.043),
      point(0.007, 0.57, 0.034, 0.031),
      point(-0.036, 0.785, 0.038, 0.013),
      point(0.032, 0.95, 0, 0.002),
    ];
    const add = (path) => {
      path.site = site;
      paths.push(path);
    };
    add(trunk);
    if (x < 4 && Math.abs(z) < 12)
      for (let j = 0; j < 4; j++) {
        const a = spin + 2.4 * j,
          u = Math.cos(a),
          v = Math.sin(a);
        add([
          trunk[1],
          point(0.068 * u, 0.041, 0.065 * v, 0.033),
          point(0.122 * u, -0.004, 0.13 * v, 0.017),
          point(0.23 * u, -0.042, 0.187 * v, 0.002),
        ]);
      }
    const start = paint.length,
      near = x < 3 && Math.abs(z) < 11;
    function cloud(tip, w, e) {
      mass(
        paint,
        random,
        tip,
        [h * w, h * w * (0.53 + random() * 0.28 + 0.17 * habit), h * w * 0.94],
        near ? 161 : 78,
        e,
      );
    }
    cloud(trunk.at(-1), 0.236 + 0.047 * habit, 0.59);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + spin,
        v = 0.525 + (0.38 * i) / 9 + 0.13 * random() + 0.069 * Math.sin(3.52 * i + spin),
        r = (1.06 - 0.055 * i) * wide * (0.68 + 0.44 * random());
      const u = Math.cos(a) * r * (1 + 0.22 * habit),
        w = Math.sin(a) * r * (1 + 0.26 * Math.cos(a + spin));
      const fork = point(u * 0.57, v * 0.78, w * 0.58, 0.018);
      const tip = point(u, v, w, 0.002);
      add([
        trunk[i < 5 ? 2 : 3],
        point(0.31 * u, 0.66 * v + 0.03, 0.19 * w, 0.026),
        fork,
        point(0.87 * u, 0.86 * v, 0.92 * w, 0.009),
        tip,
      ]);
      const side = point(
        0.78 * u - 0.137 * Math.sin(a),
        v + 0.078,
        w * 0.81 + 0.15 * Math.cos(a),
        0.002,
      );
      add([fork, point(u * 0.6, v - 0.05, 0.65 * w, 0.009), side]);
      cloud(tip, 0.206 + random() * 0.067, 0.103 + (0.34 * i) / 9);
      cloud(side, 0.168 + random() * 0.071, 0.205 + (0.39 * i) / 9);
    }
    // Reach into the near edge of each long view from an existing lateral bough.
    if (x === -22.2 || x === -8.9 || x === -19.2) {
      const dir = z > 0 ? -1 : 1;
      const reach = x === -22.2 ? 2.65 : x === -8.9 ? 2.33 : 3.16;
      const joint = [x + 0.33, y + h * 0.76, z + dir * reach * 0.54, 0.078];
      const ends = [
        [1.1, 0.852, 1],
        [-0.62, 0.91, 0.84],
        [0.39, 0.76, 0.82],
      ];
      add([trunk[3], [x - 0.091, y + h * 0.72, z + dir * reach * 0.27, 0.116], joint]);
      for (const [dx, dy, dz] of ends) {
        const tip = [x + dx, y + h * dy, z + dir * reach * dz, 0.006];
        add([joint, [x + dx * 0.85, y + h * (dy - 0.047), z + dir * reach * dz * 0.9, 0.035], tip]);
        mass(paint, branchRand, tip, [0.83, 0.405, 0.79], 128, 0.345 + dx * 0.118);
        mass(
          paint,
          branchRand,
          [tip[0] + 0.24, tip[1] - 0.25, tip[2] + dir * 0.32],
          [0.49, 0.227, 0.39],
          61,
          0.47,
        );
      }
    }
    for (let i = start; i < paint.length; i++) tags.push(site);
  }
  // Interleave near and far strokes so budget changes never remove entire trees.
  for (let i = paint.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [paint[i], paint[j]] = [paint[j], paint[i]];
    [tags[i], tags[j]] = [tags[j], tags[i]];
  }
  const blossom = crowns(paint, true);
  blossom.material.defines.GROVE = 1;
  blossom.geometry.setAttribute(
    'site',
    new T.InstancedBufferAttribute(new Float32Array(tags.flat()), 4),
  );
  const boughs = wood(paths),
    rings = landing(sites),
    flight = windborne(sites, random);
  group.add(boughs, blossom, rings, flight);
  return {
    group,
    update(t) {
      boughs.visible = blossom.visible = t >= 34.31;
      rings.visible = t > 34 && t < 49;
      flight.visible = t < 48;
    },
    density(f) {
      blossom.geometry.instanceCount = Math.round(paint.length * (0.44 + 0.56 * f));
    },
  };
}
export function landing(sites) {
  const rows = sites.map(([x, y, z, at]) => [x, y, z, 2.98, 2.98, at, Math.sin(x), 0]);
  return batch(
    rows,
    shader(
      `
 attribute vec3 origin,info;attribute vec2 size;varying vec2 p;varying float age;
 void main(){
 age=story-info.x; p=2.*position.xy;
 vec3 world=origin+vec3(p.x*1.53,.145+.06*sin(4.*p.y+info.y),p.y*1.53);
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
      `
 varying vec2 p;varying float age;
 void main(){
 float d=length(p)+.017*sin(p.x*12.+p.y*8.);
 float r=d-.68*age+.019*sin(8.*p.y+3.*p.x+age*4.);
 float pulse=smoothstep(-.11,.17,age)*(1.-smoothstep(.53,1.37,age));
 vec3 c=mix(pearl,blush,smoothstep(.2,.94,d));
 c+=vec3(.27,.24,.144)*exp(-sq(7.*r));
 float k=.82*exp(-abs(r)*46.)+.31*exp(-abs(r+.17)*41.)+.32*exp(-abs(r)*5.);
 gl_FragColor=vec4(c*pulse*k*(1.-smoothstep(.77,1.,d)),1.);
 }`,
      { ...additive, side: T.DoubleSide },
    ),
  );
}
function windborne(sites, r) {
  const rows = Array.from({ length: sites.length * 24 }, (_, i) => {
    const [x, y, z, at] = sites[i % sites.length];
    return [x, y, z, r(), r(), at, r(), r()];
  });
  return batch(
    rows,
    shader(
      `
 attribute vec3 origin,info;attribute vec2 size;varying vec2 q;varying vec3 radiance;
 varying float hot;
 void main(){
 float start=28.4+size.x*1.38+min(6.,(info.x-34.)*.57);
 float u=smoothstep(start,info.x+.41*info.z,story);
 float arc=sin(u*3.14159),a=size.y*6.28;
 vec3 root=vec3(-2.6+cos(a)*1.72,3.66+info.y,1.68+sin(a));
 root.x*=1.-.406*portrait;
 vec3 curl=vec3(sin(7.*u+info.y)*1.27,1.55*cos(4.5*u)+1.54,cos(8.*u+info.y)*1.58);
 vec3 p=mix(root,origin,u)+arc*(curl+vec3(.79*sin(a),.53*cos(a),.92*cos(a)));
 p.y+=.14+.16*sin(a+time*2.)*(1.-u);
 p.xz+=vec2(.46,-.22)*wind(p,.08)*arc;
 hot=smoothstep(.72,.96,u);q=position.xy*2.;
 float turn=4.*time+a;
 vec2 v=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*q;
 p+=facing(v*mix(vec2(.049,.012+.022*abs(sin(a+time))),vec2(.086+.049*size.y),hot));
 radiance=mix(vec3(.94,.45,.49),pearl,hot)*(.29+.25*size.x)*smoothstep(start,start+.42,story)*(1.-smoothstep(.93,1.,u));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
      `varying vec2 q;varying vec3 radiance;varying float hot;
 void main(){
 float d=dot(q,q);
 float k=mix(.86*(1.-smoothstep(.44,.95,d)),1.21*exp(-87.*d)+.14*exp(-4.*d),hot);
 gl_FragColor=vec4(radiance*k,1.);
 }`,
      additive,
    ),
  );
}
