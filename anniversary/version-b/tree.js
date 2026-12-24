import * as T from './vendor/three.module.min.js';
import { seed, shader, batch } from './common.js';
import { mass, crowns, tenderLeaves } from './brush.js';
import { light } from './light.js';
import { firstSpray } from './spark.js';
import { grain } from './horizon.js';

const barkMarks = grain();

// Retain separate spines, including radius, for later staged growth.
// prettier-ignore
const limbs=[
  [[-.52,-.3,0,1.03],[-.47,.51,.04,.646],[-.12,1.21,0,.476],[.36,1.84,-.09,.403],[.56,2.63,-.15,.367],[.34,3.43,-.1,.281],[.59,4.4,-.4,.188],[1.39,5.14,-.43,.109],[1.77,6.07,-.16,.013]],
  [[.224,1.795,-.063,.263],[-.29,2.17,.12,.264],[-1.14,2.57,.18,.19],[-2.16,2.51,.04,.137],[-3.28,2.79,.23,.102],[-4.24,2.67,.13,.058],[-5.18,3.01,.08,.012]],
  [[.33,1.81,-.08,.263],[1.05,2.07,-.24,.261],[2.02,2.51,-.05,.194],[3,2.57,.29,.16],[3.71,3.09,.32,.103],[4.62,3.27,.51,.067],[5.31,3.68,.27,.014]],
  [[.47,2.85,-.15,.21],[1.26,3.28,.14,.17],[2.32,3.62,.5,.118],[3.12,4.44,.74,.055],[4.38,4.96,1,.01]],
  [[.36,3.15,-.1,.26],[-.46,3.84,-.2,.212],[-1.36,4.15,-.07,.139],[-1.92,5.18,.05,.096],[-2.59,5.54,-.15,.014]],
  [[-1.12,2.58,.12,.162],[-1.64,3.41,.36,.123],[-2.62,3.76,.62,.09],[-3.63,4.22,.32,.05],[-4.24,4.9,.18,.009]],
  [[.58,4.29,-.4,.17],[.05,5.2,-.75,.115],[-.44,5.98,-.6,.09],[-.28,6.68,-.68,.01]],
  [[1.49,5.24,-.42,.112],[2.57,5.31,-.2,.08],[3.51,5.81,-.41,.009]],
  [[.31,2.06,0,.242],[.21,2.94,1.1,.197],[-.63,3.68,1.93,.121],[-.49,4.51,2.48,.008]],
  [[.21,2.94,1.1,.154],[1.02,3.2,1.86,.131],[1.59,3.98,2.12,.072],[2.26,4.36,2.28,.01]],
  [[.43,2.12,-.09,.27],[.06,2.67,-.95,.189],[-.47,2.97,-1.83,.14],[-.93,3.54,-2.55,.094],[-1.86,3.68,-3.2,.061],[-1.97,4.13,-4.11,.008]],
  [[-.53,2.97,-1.83,.125],[-.61,3.72,-1.98,.1],[.14,4.37,-2.5,.063],[.1,5.07,-3.15,.009]],
  [[.21,2.94,1.1,.158],[-.23,3.09,2.12,.123],[-.6,3.5,2.85,.093],[-.48,3.41,3.57,.069],[-.96,3.76,4.43,.038],[-1.06,3.84,5.07,.005]],
  [[-2.16,2.51,.04,.087],[-2.59,2.37,-.11,.078],[-3.27,2.44,-.35,.045],[-3.92,2.25,-.48,.005]],
  [[3.,2.57,.29,.122],[3.48,2.45,.03,.069],[4.32,2.73,-.14,.039],[5.,2.5,-.54,.004]]
];

function bark(hero) {
  return shader(
    `
  varying vec3 n,world,spillColor; varying vec2 grain;
  #ifdef GROWS
  attribute vec4 shoot;
 uniform float shootTip;
  #elif defined(GROVE)
  attribute vec4 site;
  #endif
  void main(){
    n=normalize(normal/vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz)));
    grain=uv;
    vec3 point=position;
    #ifdef GROWS
      float age=story-abs(shoot.w);
      float radius=smoothstep(0.,.64,age)*(.014+.986*smoothstep(5.1,16.,story)*(.39+.61*smoothstep(0.,3.8,age)));
      point=mix(shoot.xyz,position,radius);
      float curl=smoothstep(-.1,.15,age)*(1.-smoothstep(.15,1.26,age));
      point.x+=curl*.038*sin(shoot.w*2.8);
      point.y+=curl*.082;
      // The lowest rings of the hero stem are also the seedling. Close the
      // advancing end on the tip and let the wood slowly take its adult curve.
      if(shoot.w>0. && shoot.y<1.5){
        float h=min(shootTip,shoot.y);
        float seedling=1.-smoothstep(4.86,6.75,story);
        vec3 spine=mix(shoot.xyz,vec3(-.52-.022*sin(10.*h),h,-.61+.05*h),seedling);
        float width=.011+.044*smoothstep(5.1,7.3,story);
        float tip=smoothstep(0.,.054,shootTip-shoot.y);
        vec3 young=spine+(position-shoot.xyz)*width*tip;
        point=mix(young,point,smoothstep(5.82,6.76,story));
      }
      // Buttresses spread from the base beneath the soil before they emerge.
      if(shoot.w<0.){
        float flare=smoothstep(10.,16.,story);
        point=mix(vec3(-.51,-.36,-.59),point,flare);
      }
    #endif
    #ifdef GROVE
      float age=story-site.w;
      float height=point.y-site.y;
      float reach=smoothstep(0.,2.4,age-.18*height);
      point.xz=mix(site.xz,point.xz,reach);
      point.y=site.y+height*reach-.32*(1.-reach);
    #endif
    world=(modelMatrix*vec4(point,1.)).xyz;
    world.x+=.054*wind(world,.27)*smoothstep(1.6,5.5,world.y);
    world.x+=canopyBend(world)*smoothstep(6.,9.,length(world.xz));
    spillColor=reflectedLight(world,n);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`,
    light +
      `
  uniform sampler2D flecks;
  varying vec3 n,world,spillColor; varying vec2 grain;
  void main(){
    vec3 dir=normalize(n);
    // Blend the limbs into the shared trunk along its rising curve.
    float joint=exp(-sq((world.y-2.14)*1.61)-sq(world.x-.23)-sq(world.z));
    float spine=.31+.38*(world.y-2.);
    vec3 fork=normalize(vec3(world.x-spine,.085,world.z+.064));
    dir=normalize(mix(dir,fork,.94*joint));
    float lit=dot(dir,normalize(mix(vec3(-1.,.34,-.64),vec3(.76,.44,1.),vista)));
    float turn=grain.x*6.2832+.106*sin(grain.y*3.)+.135*sin(world.y*2.+world.z);
    // Long broken strokes follow each branch. Wrap exactly once at the UV seam.
    vec2 line=vec2(sin(turn),cos(turn));
    float wash=texture2D(flecks,(line*6.+vec2(.7,3.4)*grain.y)/256.).r;
    float score=texture2D(flecks,(line*18.+vec2(3.,11.)*grain.y+wash*3.)/256.).r;
    float cut=.196*sin(7.*turn+grain.y+1.3*wash)+.74*(wash-.5)+.32*(score-.5);
    cut+=.28*smoothstep(.67,.8,score)-.19*(1.-smoothstep(.18,.32,score));
    float rim=pow(1.-abs(dot(dir,normalize(cameraPosition-world))),2.);
    float edge=smoothstep(.17,.89,lit+.139*cut);
    float cherry=1.-smoothstep(5.,8.,abs(world.x)+abs(world.z));
    vec3 shadow=mix(vec3(.067,.121,.166),vec3(.171,.097,.134),cherry);
    vec3 day=mix(shadow,vec3(.82,.326,.148),edge*(.065+.64*cherry));
    vec3 nightColor=vec3(.024,.038,.088)+edge*vec3(.079,.076,.131);
    float moon=dot(dir,normalize(vec3(-.78,.64,.37)));
    nightColor+=cherry*(vec3(.044,.032,.061)+vec3(.166,.177,.259)*smoothstep(.05,1.,moon+.14*cut)
      +vec3(.18,.09,.058)*exp(-world.y*1.72));
    edge*=1.-.47*smoothstep(2.,3.3,world.y)*cherry;
    vec3 cool=shadow+vec3(.117,.151,.16)*(.52+.42*dir.y);
    vec3 c=palette(cool+edge*vec3(.46,.253,.165)*(.14+.86*cherry),cool+edge*vec3(.513,.357,.187)*(.14+.86*cherry),day,nightColor+.032);
    c+=(.012+.026*cherry+.013*lit)*cut;
    float lichen=smoothstep(.57,.81,wash+.42*(score-.5))*cherry*(1.-smoothstep(.64,2.9,world.y));
    c+=lichen*mix(vec3(.044,.081,.046),vec3(.033,.057,.081),night);
    c+=cherry*rim*(.23+.55*edge)*mix(vec3(.41,.256,.088),vec3(.17,.24,.433),night);
    c+=throughTree(world)*cherry*mix(blush,pearl,.76)*(.146+.325*rim+.071*smoothstep(.31,.82,wash+.27*score)+.035*sin(4.*turn+world.y*2.+wash));
    float moss=cherry*(1.-smoothstep(.34,1.08,world.y+.31*wash))*smoothstep(.02,.78,dir.y+.43*score);
    c=mix(c,mix(vec3(.093,.208,.174),vec3(.069,.126,.199),night)*(.7+.68*wash),moss*.76);
    #ifdef GROWS
      c=mix(mix(vec3(.182,.331,.117),vec3(.65,.66,.266),edge),c,smoothstep(5.,10.,story));
    #endif
    c+=spillColor*(.82+.21*cut);
    gl_FragColor=vec4(atmosphere(c,world),1.);
  }`,
    { defines: hero ? { GROWS: 1 } : {}, uniforms: { flecks: { value: barkMarks } } },
  );
}
export function wood(paths, hero = false) {
  const shoots = [],
    joints = [];
  // Schedule each branch from the nearest existing parent, including fine forks.
  function startOf(path) {
    if (path === limbs[0]) return 3.62;
    if (path.at(-1)[1] < 0) return 8;
    const root = new T.Vector3(...path[0]);
    let best = Infinity,
      birth = 0;
    for (const joint of joints) {
      const d = joint.p.distanceToSquared(root);
      if (d < best) {
        best = d;
        birth = joint.time;
      }
    }
    return birth + 0.16 + 0.21 * Math.abs(Math.sin(root.x * 2.1 + root.z));
  }
  const sites = [],
    xyz = [],
    uv = [],
    indices = [];
  for (const path of paths) {
    const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)));
    const root = path.at(-1)[1] < 0;
    const start = hero ? startOf(path) : 0;
    const duration = hero
      ? Math.min(16.4 - start, curve.getLength() * (path === limbs[0] ? 1.22 : 0.86))
      : 0;
    const sides = path[0][3] > 0.16 ? 14 : 6;
    const steps = (path.length - 1) * (hero ? (path === limbs[0] ? 44 : sides === 14 ? 12 : 6) : 3);
    let axis = new T.Vector3(0, 0, 1);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        p = curve.getPoint(t),
        tangent = curve.getTangent(t);
      const birth =
        path === limbs[0]
          ? start + t * duration + 1.01 * T.MathUtils.smoothstep(t, 0, 0.09)
          : start + t * duration;
      if (hero && !root) joints.push({ p, time: birth });
      const b = new T.Vector3().crossVectors(tangent, axis).normalize();
      axis.crossVectors(b, tangent).normalize();
      const u = t * (path.length - 1),
        j = Math.min(Math.floor(u), path.length - 2);
      const radius = T.MathUtils.lerp(path[j][3], path[j + 1][3], u - j);
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * Math.PI * 2,
          idx = xyz.length / 3;
        const r = radius * (1 + 0.045 * Math.sin(5 * a + t * 8) + 0.021 * Math.cos(9 * a - t * 7));
        xyz.push(
          ...p
            .clone()
            .addScaledVector(axis, r * Math.cos(a))
            .addScaledVector(b, r * Math.sin(a))
            .toArray(),
        );
        if (path.site) sites.push(...path.site);
        if (hero) shoots.push(p.x, p.y, p.z, root ? -birth : birth);
        uv.push(k / sides, u);
        if (i && k) indices.push(idx - sides - 2, idx - sides - 1, idx, idx - sides - 2, idx, idx - 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (sites.length) g.setAttribute('site', new T.Float32BufferAttribute(sites, 4));
  if (hero) g.setAttribute('shoot', new T.Float32BufferAttribute(shoots, 4));
  g.setIndex(indices);
  g.computeVertexNormals();
  const paint = bark(hero);
  if (sites.length) paint.defines.GROVE = 1;
  return new T.Mesh(g, paint);
}
// Spread the trunk into uneven ridges. The lowest forks reappear briefly in the grass.
function roots(paths, random) {
  for (let j = 0; j < 8; j++) {
    const a = j * 2.4;
    const reach = 1.78 + 1.08 * random();
    const flare = 0.5 + 0.5 * Math.sin(2.62 * j + 0.52);
    const bend = 0.31 * Math.cos(4.7 * a + 0.35);
    function knot(d, y, r, offset = 0) {
      const angle = a + offset;
      return [-0.47 + 0.48 * Math.max(0, y - 0.5) + d * Math.cos(angle), y, d * Math.sin(angle), r];
    }
    const ridge = [
      knot(0.06, 1.04 + 0.51 * flare, 0.3),
      knot(0.41, 0.67 + 0.15 * flare, 0.29 + 0.087 * flare, -bend * 0.5),
      knot(0.79, 0.31 + 0.18 * flare, 0.255 + 0.054 * flare, bend * 0.28),
      knot(reach * 0.61, 0.105 + 0.071 * flare, 0.178, bend),
      knot(reach * 0.81, 0.038, 0.104, bend * 0.62),
      knot(reach, -0.41, 0.012, bend + 0.09),
    ];
    paths.push(ridge);
    if (j % 3 !== 0)
      paths.push([
        [...ridge[2].slice(0, 3), 0.146],
        knot(1.12, 0.169, 0.128, -bend * 0.85),
        knot(reach * 0.72, 0.067, 0.079, -bend - 0.15),
        knot(reach * 0.93, -0.37, 0.012, -bend - 0.05),
      ]);
  }
}

function groundCover() {
  const rows = [],
    rand = seed(235);
  for (const [x, y, z, w] of [
    [-1.62, 0.23, 0.44, 0.65],
    [-0.86, 0.29, 0.67, 0.31],
    [0.34, 0.27, 0.11, 0.51],
    [-0.38, 0.14, 1.34, 0.48],
    [-1.26, 0.18, -0.58, 0.54],
  ]) {
    mass(rows, rand, [x, y, z], [w, w * 0.46, w * 0.69], 118, 0.19);
  }
  return crowns(rows, false);
}

// Paired new leaves open at the same rings that drive wood growth.
function sapling(stem) {
  const shoots = stem.geometry.attributes.shoot;
  const rows = [],
    rand = seed(741);
  for (let i = 0; i < shoots.count; i++) {
    if (stem.geometry.attributes.uv.getX(i) !== 0 || shoots.getY(i) < 0.47) continue;
    const age = shoots.getW(i);
    if (age < 5.84 || age > 13.8 || rand() > (i < 44 * 8 * 15 ? (age < 6.4 ? 0.23 : 0.125) : 0.34))
      continue;
    for (const side of [-1, 1])
      rows.push([
        shoots.getX(i),
        shoots.getY(i),
        shoots.getZ(i),
        0.15 + rand() * 0.29,
        0.12 + rand() * 0.17,
        side,
        age,
        rand(),
      ]);
  }
  return batch(
    rows,
    shader(
      `
 attribute vec3 origin,info;
 attribute vec2 size;
 varying vec2 v;
 varying float shade;
 void main(){
   float wave=length((origin-vec3(-2.75,3.3,1.3))*vec3(.69,.98,.7));
   float open=smoothstep(info.y+.02,info.y+.94+.34*info.z,story)*(1.-smoothstep(17.,19.14,story-.65*wave-.46*info.z));
   vec3 p=(modelMatrix*vec4(origin,1.)).xyz;
   float u=uv.y;
   float width=position.x*pow(max(0.,sin(u*3.14159)),.76)*size.y*(.77+.16*sin(u*4.+info.z));
   vec2 delta=vec2(u*size.x,.11*u+.109*sin(u*2.66)+width);
   float flutter=wind(p,.13);
   delta.y+=u*(.023*sin(time*2.+origin.y*4.)+.048*flutter);
   p.x+=.054*wind(p,.27)*smoothstep(1.6,5.5,p.y)+u*u*.051*flutter;
   delta.x=(delta.x*(.12+.88*open*open)*(.37+.91*info.z)-.42*width)*info.x;
   delta.y+=u*(.19*(1.-open)+.29*(info.z-.5));
   p+=facing(delta*open);
   p.z+=.51*u*(info.z-.5)*open+.08*sin(3.14159*u)*open*(1.-open);
   v=uv;shade=info.z;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
      `varying vec2 v;varying float shade;
 void main(){
   vec3 leaf=mix(vec3(.086,.226,.125),vec3(.65,.78,.348),.18*shade+.51*v.y+.25*v.x);
   float d=abs(v.x-.5);
   leaf+=vec3(.28,.21,.08)*(exp(-d*64.)+.23*pow(.5+.5*cos(47.*v.y-21.*d),6.)+.32*smoothstep(.445,.5,d));
   gl_FragColor=vec4(leaf,1.);
 }`,
      { userData: { segments: 8 }, side: T.DoubleSide },
    ),
  );
}
export function cherry() {
  const random = seed(372),
    paths = [...limbs],
    paint = [];
  roots(paths, random);
  limbs.forEach((branch, index) => {
    branch.forEach(([x, y, z, r], i) => {
      if (y < 2.48 || i < 1 || r > 0.2) return;
      const end = i === branch.length - 1;
      for (let k = 0; k < (end ? 4 : 2); k++) {
        const a = k * 2.17 + index * 0.81 + i * 0.46;
        const dx = Math.cos(a) * (0.55 + random() * 0.68);
        const dz = Math.sin(a) * (1 + random());
        const dy = 0.4 + random() * 0.69;
        const tip = [x + dx, y + dy, z + dz];
        paths.push([
          [x, y, z, Math.min(0.072, r)],
          [x + dx * 0.42, y + dy * 0.68, z + dz * 0.46, Math.min(0.039, r * 0.61)],
          [x + dx * 0.76 + 0.09 * Math.sin(a), y + dy * 0.73, z + dz * 0.82, Math.min(0.02, r * 0.38)],
          [...tip, 0.005],
        ]);
        const w = (0.563 + random() * 0.778) * (y < 3.3 ? 0.77 : 1);
        // Split off a fine upward spur, keeping the blossom spray attached.
        const fork = paths.at(-1)[1];
        const bud = [
          x + dx * 0.78 - 0.37 * Math.sin(a),
          y + dy * 1.17,
          z + dz * 0.72 + 0.35 * Math.cos(a),
        ];
        paths.push([
          fork,
          [
            fork[0] - 0.29 * Math.sin(a),
            fork[1] + 0.21,
            fork[2] + 0.22 * Math.cos(a),
            Math.min(0.017, r * 0.4),
          ],
          [...bud, 0.002],
        ]);
        mass(paint, random, bud, [0.35, 0.16, 0.26], 36, 0.57);
        mass(
          paint,
          random,
          tip,
          [w, w * (0.34 + random() * 0.32), w * 0.76],
          144,
          0.34 + 0.071 * (y - 3) - 0.036 * x,
        );
      }
    });
  });
  // Small accents at the rim and inner forks, on the same branch paths.
  for (const tip of [
    [-2.31, 3.34, 1.52],
    [0.21, 3.74, 2.56],
    [1.95, 3.47, 1.21],
    [-3.17, 3.3, 0.96],
    [-0.36, 5.17, 2.51],
  ]) {
    mass(paint, random, tip, [1.03, 0.54, 0.669], 187, 0.24);
  }
  // Small descending sprays hide the twig junctions without a solid canopy skirt.
  for (const [x, y, z, w] of [
    [0.49, 3.04, 1.42, 0.59],
    [-0.86, 3.17, 1.03, 0.58],
    [-2.38, 2.83, 0.96, 0.43],
    [3.21, 3.13, 0.82, 0.48],
  ]) {
    mass(paint, random, [x, y, z], [w, 0.34, w * 0.71], 69, 0.22);
  }
  // Tuck small cascades below the boughs. Give each spray a slender
  // supporting stem so the undersides still read during the orbit.
  for (const [start, tip] of [
    [limbs[13].at(-1), [-4.21, 2.44, -0.51]],
    [limbs[14].at(-1), [5.32, 2.45, -0.4]],
    [limbs[9][1], [1.61, 3.2, 2.5]],
    [limbs[8][1], [0.72, 3.04, 1.75]],
    [limbs[1][2], [-1.62, 2.74, 0.8]],
    [limbs[2][2], [2.54, 2.86, 0.46]],
    [limbs[12][3], [-0.94, 3.05, 4.18]],
    [limbs[10][2], [-1.19, 2.72, -2.65]],
  ]) {
    const [x, y, z] = tip;
    paths.push([
      [...start.slice(0, 3), Math.min(0.05, start[3])],
      [(start[0] + x) * 0.5, y + 0.09, (start[2] + z) * 0.5, 0.021],
      [x, y, z, 0.004],
    ]);
    mass(paint, random, tip, [0.42, 0.207, 0.297], 84, 0.39);
    mass(paint, random, [x + 0.21, y - 0.11, z + 0.11], [0.194, 0.143, 0.174], 49, 0.52);
  }
  const accents = [];
  for (const [x, y, z, w, h, a, tint] of paint) {
    if (random() > 0.092) continue;
    for (let k = 0; k < 5; k++) {
      const s = 0.039 + random() ** 1.6 * 0.135;
      accents.push([
        x + random() * 0.36 - 0.18,
        y + random() * 0.29 - 0.09,
        z + 0.15,
        s,
        s * 0.79,
        random() * 3,
        tint + 0.24,
        random(),
      ]);
    }
  }
  paths.push(firstSpray);
  const tree = new T.Group();
  tree.add(wood(paths, true), crowns(paint.concat(accents), true), groundCover());
  // Give the main trunk a curved rise in profile as well as from the front.
  for (const mesh of tree.children) {
    const vertices = mesh.geometry.attributes.origin ?? mesh.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const y = vertices.getY(i);
      const shoot = mesh.geometry.attributes.shoot;
      if (shoot) {
        const h = shoot.getY(i);
        shoot.setZ(i, shoot.getZ(i) - 0.61 * Math.exp(-0.75 * h * h) + 0.18 * Math.sin(1.56 * h));
      }
      vertices.setZ(i, vertices.getZ(i) - 0.61 * Math.exp(-0.75 * y * y) + 0.18 * Math.sin(1.56 * y));
    }
    if (!mesh.geometry.attributes.origin) {
      mesh.geometry.computeVertexNormals();
      // Each ring duplicates its first vertex for UVs. Join their normals
      // after bending the trunk to keep a moving highlight continuous.
      const { uv, normal } = mesh.geometry.attributes;
      const start = new T.Vector3(),
        end = new T.Vector3();
      let first = 0;
      for (let i = 0; i < uv.count; i++) {
        if (uv.getX(i) === 0) first = i;
        if (uv.getX(i) !== 1) continue;
        start.fromBufferAttribute(normal, first);
        end.fromBufferAttribute(normal, i);
        start.add(end).normalize();
        normal.setXYZ(first, start.x, start.y, start.z);
        normal.setXYZ(i, start.x, start.y, start.z);
      }
    }
  }
  const [stem, blossoms, cover] = tree.children;
  const leaves = sapling(stem);
  const sprays = tenderLeaves(stem.geometry);
  tree.add(leaves, sprays);
  const tip = { value: 0 };
  stem.material.uniforms.shootTip = tip;
  tree.userData.grow = (t) => {
    tip.value =
      0.052 + 0.32 * T.MathUtils.smoothstep(t, 3.03, 4.96) + 0.51 * T.MathUtils.smoothstep(t, 4.9, 6.55);
    stem.visible = t >= 3.03;
    blossoms.visible = t > 12.9;
    leaves.visible = t > 5 && t < 24;
    sprays.visible = t > 6.7 && t < 15.2;
    cover.visible = t > 9;
    cover.scale.setScalar(Math.max(0.0001, T.MathUtils.smoothstep(t, 9, 13)));
    return tip.value;
  };
  tree.position.y = 0.245;
  return tree;
}

// Each stand has its own geometry and depth. Leave a gap in the nearest
// trees at the opening to reveal the cherry from below.
export function forest() {
  const rand = seed(403),
    paths = [],
    paint = [];
  function oak(x, z, h, r, w) {
    // Bend the woodland around the western edge of the clearing.
    z -= 8 * T.MathUtils.smoothstep(-x, 3, 14);
    const extent =
      1 - 0.78 * T.MathUtils.smoothstep(x, 2, 17) - 0.51 * T.MathUtils.smoothstep(-x, 5, 15);
    // Keep the upper crowns apart along a narrow sightline to the sky.
    const gap = 1 - T.MathUtils.smoothstep(Math.abs(x + 0.13 * (17 - z)), 2.2, 8);
    h *= extent * (1 - 0.18 * gap);
    w *= 1 - 0.14 * gap;
    w *= Math.sqrt(extent);
    r *= extent;
    const lean = (rand() - 0.5) * h * 0.24;
    const top = x + lean;
    paths.push([
      [x, -2, z, r * 1.7],
      [x, 0.7, z, r],
      [x + lean * 0.33, h * 0.414, z + 0.16, r * 0.78],
      [top, h * 0.82, z, r * 0.58],
      [top - 0.64, h, z + 0.4, 0.025],
    ]);
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4 + x,
        dx = w * Math.sin(a),
        dz = w * Math.cos(a);
      const y = h * (0.68 + rand() * 0.39);
      const start = x + lean * 0.33;
      paths.push([
        [start, h * 0.406, z + 0.16, r * 0.518],
        [start + dx * 0.4, h * 0.58, z + dz * 0.42, r * 0.332],
        [top + dx, y, z + dz, 0.042],
      ]);
      mass(
        paint,
        rand,
        [top + dx, y, z + dz],
        [w * 1.19, w * 0.81, w],
        z < -10 ? 36 : 117,
        rand() * 0.38 + 0.16,
      );
    }
  }
  for (let row = 0; row < 4; row++) {
    const z = -5 - row * 7;
    for (let x = -34; x < 35; x += 2.74 + rand() * 2.31) {
      if (row === 0 && Math.abs(x) < 6.2) continue;
      oak(x, z - rand() * 4, 7 + rand() * 11, 0.3 + rand() * 0.56, 2.5 + rand() * 2.43);
    }
  }
  // Banks of woodland receding round the clearing.
  for (const [x, z, h, r, w] of [
    [-11, -7, 13, 0.87, 4.61],
    [-8.85, -7.2, 11, 0.47, 3.25],
    [8.2, -6.6, 6, 0.59, 3.41],
    [10, -8, 7, 0.71, 4.38],
  ]) {
    oak(x, z, h, r, w);
  }
  // Broken banks of low foliage keep the backlit forest floor irregular.
  for (let j = 0; j < 90; j++) {
    const h = 0.42 + rand() ** 2 * 1.36;
    mass(paint, rand, [rand() * 38 - 19, 0.02, -5 - rand() * 18], [1.9, h, 1.17], 49, 0.28);
  }
  const group = new T.Group();
  group.add(wood(paths), crowns(paint, false));
  return group;
}

export function wings() {
  const group = new T.Group(),
    rand = seed(493);
  for (const side of [-1, 1]) {
    const paint = [],
      paths = [
        [
          [0, -1, 0, 0.88],
          [0, 0.46, 0, 0.62],
          [side * 0.16, 2.6, 0.22, 0.51],
          [-side * 0.39, 4.68, 0.3, 0.396],
          [-side * 0.54, 7, 0.04, 0.27],
        ],
      ];
    for (let j = 0; j < 10; j++) {
      const reach = 0.21 + rand() * 3.22;
      const tip = [-side * reach, 3.78 + rand() * 2.2 + reach * 0.35, -rand() * 1.57];
      paths.push([
        [side * 0.1, 2.64, 0.19, 0.145],
        [-side * reach * 0.51, 3.66 + reach * 0.34, -0.42, 0.101],
        [...tip, 0.025],
      ]);
      mass(
        paint,
        rand,
        [-side * reach * 0.53, 3.71 + reach * 0.27, -0.52],
        [1.06, 0.74, 1.23],
        118,
        0.34 + rand() * 0.284,
      );
      mass(paint, rand, tip, [1.47, 0.915, 1.41], 208, 0.31 + rand() * 0.32);
    }
    const wing = new T.Group();
    wing.add(wood(paths), crowns(paint, false));
    group.add(wing);
  }
  return {
    group,
    layout({ x, z, span, aspect, portrait }) {
      group.children.forEach((wing, i) => {
        const side = i ? 1 : -1,
          depth = i ? 6.8 : 6.26;
        wing.position.set(
          x + side * depth * span * aspect * (i ? 0.54 : 0.528) + side * portrait * 0.62,
          0,
          z - depth,
        );
        // Extend the framing boughs across wide displays and let them
        // hang lower on phones, leaving small breaks between the leaves.
        const reach = 0.36 * T.MathUtils.smoothstep(aspect, 1.6, 2.2);
        wing.scale.set(1 - 0.53 * portrait + reach, 1.175 - 0.136 * portrait, 1);
      });
    },
  };
}
