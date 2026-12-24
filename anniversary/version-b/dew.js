import * as T from './vendor/three.module.min.js';
import { windAt } from './wind.js';
import { shader } from './common.js';
import { $ } from './book.js';
const { smoothstep: s, lerp, clamp } = T.MathUtils;
const pi = Math.PI;

// The same folded lamina drives the mesh, the dew contacts and the touch target.
// u follows the midrib and v measures signed distance across each section.
function surface(u, v, load, out) {
  const w = Math.pow(Math.max(0, Math.sin(pi * u)), 0.76) * (1.14 - 0.39 * u);
  const cross = v * w * (1 + 0.019 * Math.cos(45 * u) + 0.012 * Math.sin(108 * u + v));
  return out.set(
    -0.586 * (1 - u) + 0.022 * cross * Math.sin(4 * u),
    0.529 +
      0.064 * Math.sin(3.65 * u) -
      0.072 * u +
      load * u * u +
      cross * (-0.083 + 0.024 * Math.sin(5 * u)) +
      0.032 * w * v * v +
      0.006 * Math.sin(13 * u) * v * w,
    -0.031 + 0.081 * Math.sin(3.17 * u) + 0.163 * cross,
  );
}
function flex(t, time) {
  const since = Math.max(0, t - 0.785);
  return (
    0.0035 * Math.sin(1.54 * time) +
    0.014 * windAt(-0.7, -0.61, time, 0.19) -
    0.07 * s(t, 0, 0.73) +
    0.07 * (1 - Math.exp(-5.3 * since) * Math.cos(11.9 * since))
  );
}
function blade(paints) {
  const g = new T.PlaneGeometry(1, 1, 50, 20),
    { uv, position } = g.attributes;
  const p = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    surface(uv.getX(i), uv.getY(i) * 2 - 1, 0, p);
    position.setXYZ(i, p.x, p.y, p.z);
  }
  const load = { value: 0 },
    contacts = { value: Array.from({ length: 7 }, () => new T.Vector3()) };
  const paint = shader(
    `uniform float bend; varying vec2 v;
 void main(){v=uv;
 vec3 p=position;p.y+=bend*uv.x*uv.x;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    `
 uniform sampler2D flecks; uniform vec3 contacts[7]; varying vec2 v;
 void main(){
 float u=v.x,x=v.y*2.-1.,a=abs(x);
 float wash=texture2D(flecks,vec2(u*.068,x*.021)).r;
 float stroke=texture2D(flecks,vec2(u*.286,x*.124)).r;
 float stria=8.3*u-1.8*a+.72*a*a+.15*wash;
 float veins=exp(-27.*abs(fract(stria)-.5))*(1.-a);
 float rib=exp(-44.*a);
 float light=clamp(.16+.54*u-.27*x+.33*(wash-.5)+.143*(stroke-.5)+.04*sin(6.28*stria),0.,1.);
 vec3 ink=mix(vec3(.037,.172,.172),vec3(.51,.631,.257),light);
 ink+=vec3(.94,.75,.31)*(.136*veins+.21*rib+.19*smoothstep(.91,1.,a)+.18*smoothstep(.74,1.,u));
 for(int i=0;i<7;i++){
   vec3 bead=contacts[i]; vec2 q=(vec2(u,x)-bead.xy)*vec2(.586,.125)/max(.0001,bead.z);
   ink*=1.-.44*exp(-dot(q,q)*1.15);
   q+=vec2(.45,-.33);
   ink+=vec3(.21,.152,.056)*exp(-dot(q,q)*6.);
 }
 gl_FragColor=vec4(ink,1.);
 }`,
    { side: T.DoubleSide, uniforms: { ...paints.uniforms, bend: load, contacts } },
  );
  return { leaf: new T.Mesh(g, paint), load, contacts };
}

// A rounded water cap flattens at the leaf. Only the last attached film
// stretches. Once the contact breaks the free drop oscillates around a sphere.
function water() {
  return shader(
    `
 varying vec3 eye;
 void main(){
  float mainBead=step(.021,length(modelMatrix[0].xyz));
  float roll=mainBead*smoothstep(.525,.683,story);
  float thread=roll*smoothstep(.67,.79,story)*(1.-smoothstep(.785,.85,story));
  vec3 p=position;
  float y=p.y;

  p.y+=.36*max(-y,0.)*(1.-roll);
  p.xz*=1.-thread*.33*smoothstep(.15,1.,y);
  p.y+=thread*.54*pow(max(0.,y),3.);
  p.x-=thread*.094*max(0.,y);
  vec4 e=modelViewMatrix*vec4(p,1.);eye=e.xyz;
  gl_Position=projectionMatrix*e;
 }`,
    `
 varying vec3 eye;
 void main(){
   vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
   vec3 ray=normalize(eye);
   vec3 r=reflect(ray,n);
   float fres=pow(1.-max(0.,dot(n,-ray)),1.75);
   vec2 q=n.xy;
   float canopy=.13*sin(9.*r.x+1.7*r.z)+.047*sin(31.*r.x+.4*time);
   vec3 env=mix(vec3(.13,.285,.245),vec3(.56,.703,.798),smoothstep(.12,.43,r.y+canopy));
   float back=smoothstep(.09,.77,-q.y+.24*q.x);
   vec3 c=mix(env,vec3(1.,.837,.521),back*.9);
   float sun=length((q-vec2(-.31,.431))*vec2(.91,1.42));
   float shine=exp(-sq(6.2*sun))+.42*exp(-4.6*sun)+.81*exp(-sq(17.*length(q-vec2(.018,.54))));
   shine+=.51*exp(-sq((length(q+.085)-.622)*13.))*back;
   shine+=.45*exp(-sq((length(q)-.86)*19.))*smoothstep(.1,.65,q.x);
   float inFlight=smoothstep(.786,.855,story);
   c=mix(c,vec3(.91,.966,1.),fres)+shine;
   float body=mix(.31,.14,inFlight);
   float rim=.56*fres+.37*back+shine+.13*abs(r.y);
   gl_FragColor=vec4(c,min(1.,body+rim));
 }`,
    { transparent: true, depthWrite: true },
  );
}
export function dewPlant(group, paints, foliage) {
  const { leaf, load, contacts } = blade(paints);
  group.add(leaf);
  const spine = new T.CatmullRomCurve3(
    [
      [-0.731, -0.08, 0.03],
      [-0.705, 0.19, 0.062],
      [-0.691, 0.381, 0.02],
      [-0.649, 0.482, -0.01],
      [-0.586, 0.529, -0.031],
    ].map((v) => new T.Vector3(...v)),
  );
  const stem = new T.Mesh(
    new T.TubeGeometry(spine, 32, 0.0067, 9),
    shader(
      `varying vec2 v;void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      `varying vec2 v;void main(){gl_FragColor=vec4(mix(vec3(.052,.162,.128),vec3(.48,.56,.226),v.x*(.55+.37*cos(v.y*6.28))),1.);}`,
    ),
  );
  group.add(stem);
  for (const [at, sz, yaw, angle] of [
    [0.33, 0.315, 0.4, 0.35],
    [0.51, 0.366, 2.99, 0.52],
    [0.63, 0.234, 1.34, 0.92],
    [0.717, 0.288, -0.69, 0.31],
    [0.848, 0.365, 3.44, 0.34],
    [0.93, 0.227, 1.97, 0.68],
  ]) {
    const side = new T.Mesh(new T.PlaneGeometry(1, 1, 9, 26), foliage);
    side.position.copy(spine.getPoint(at));
    side.rotation.set(0.1, yaw, angle, 'YZX');
    side.scale.set(sz, sz * 0.82, sz * 0.83);
    group.add(side);
  }
  const ball = new T.SphereGeometry(1, 52, 38),
    material = water();
  const bead = () => {
    const b = new T.Mesh(ball, material);
    group.add(b);
    return b;
  };
  const drop = bead(),
    satellites = [
      [0.38, -0.24, 0.013, 0.055, 0.51],
      [0.56, 0.24, 0.018, 0.086, 0.54],
      [0.707, -0.16, 0.014, 0.012, 0.34],
      [0.805, 0.313, 0.01, 0.104, 0.38],
      [0.264, 0.22, 0.008, 0.145, 0.62],
      [0.67, 0.49, 0.006, 0.165, 0.578],
    ].map(([u, v, r, start, end]) => ({ u, v, r, start, end, mesh: bead() }));
  const hinge = new T.Vector3(-0.586, 0.529, -0.031),
    project = new T.Vector3(),
    hit = $('dew');
  return (t, time, camera) => {
    // As the stem unloads, the blade turns back into the understory.
    const open = s(t, 1.18, 4.82),
      turn = 0.89 * open;
    leaf.rotation.set(0, turn, 0.155 * open, 'YZX');
    leaf.position.copy(hinge).applyQuaternion(leaf.quaternion).multiplyScalar(-1).add(hinge);
    if (t > 1.28) {
      contacts.value.forEach((c) => (c.z = 0));
      drop.visible = false;
      satellites.forEach((b) => (b.mesh.visible = false));
      load.value = flex(t, time);
      return;
    }
    const bend = (load.value = flex(t, time));
    const slide = s(t, 0.14, 0.605);
    const u = lerp(0.887, 1, slide);
    let volume = 0.03 ** 3;
    let i = 0;
    for (const b of satellites) {
      const run = s(t, b.start, b.end),
        gain = s(run, 0.805, 1);
      const radius = b.r * Math.cbrt(1 - gain);
      volume += b.r ** 3 * gain;
      contacts.value[i++].set(lerp(b.u, u, run), b.v * (1 - run), radius);
      b.mesh.visible = radius > 0.0002;
      surface(lerp(b.u, u, run), b.v * (1 - run), bend, b.mesh.position);
      b.mesh.position.y += radius * 0.56;
      b.mesh.scale.set(radius, radius * 0.925, radius);
    }
    const radius = Math.cbrt(volume);
    contacts.value[i].set(u, 0, radius * (1 - s(t, 0.5, 0.64)));
    const around = pi * s(t, 0.495, 0.697);
    const flight = clamp((t - 0.785) / 0.375, 0, 1);
    const stretch = s(t, 0.66, 0.785);
    const relax = Math.exp(-flight * 7.5) * Math.cos(flight * 11.8);
    const vertical = 0.91 + 0.09 * slide + 0.151 * stretch * relax;
    surface(u, 0, flex(Math.min(t, 0.785), time - Math.max(0, t - 0.785)), drop.position);
    drop.position.x += radius * 0.54 * Math.sin(around);
    drop.position.y += radius * (0.58 * Math.cos(around) - 0.37 * s(t, 0.55, 0.7) - 0.72 * stretch);
    drop.position.y = lerp(drop.position.y, 0.151, 0.13 * flight + 0.87 * flight * flight);
    drop.scale
      .set(radius / Math.sqrt(vertical), radius * vertical, radius / Math.sqrt(vertical))
      .multiplyScalar(1 - s(t, 1.146, 1.23));
    drop.visible = t < 1.23;
    if (t === 0) {
      // Include the smaller beads in the same forgiving touch region.
      project.set(-0.194, 0.503, 0.018).add(group.position).project(camera);
      hit.style.left = 50 + 50 * project.x + '%';
      hit.style.top = 50 - 50 * project.y + '%';
      hit.style.width = Math.max(104, innerHeight * 0.659) + 'px';
      hit.style.height = Math.max(78, innerHeight * 0.31) + 'px';
    }
  };
}
