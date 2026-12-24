import * as T from './vendor/three.module.min.js';
import { shader, seed, batch } from './common.js';
import { grain } from './horizon.js';
import { glint, additive } from './sparkles.js';
import { dewPlant } from './dew.js';
const { smoothstep: s, lerp } = T.MathUtils;
const pigment = `
 uniform sampler2D flecks;
 float grain(vec2 uv){return texture2D(flecks,uv).r;}
 float wash(vec2 uv){return .46*grain(uv)+.31*grain(2.37*uv)+.17*grain(6.7*uv)+.06*grain(19.*uv);}
 float pulse(){return smoothstep(1.12,1.28,story)*(1.-smoothstep(1.65,4.9,story));}
`;
const paints = { uniforms: { flecks: { value: grain() } }, side: T.DoubleSide };
const relief = (x, z) =>
  0.066 -
  0.115 * (x * x + z * z) +
  (0.009 * Math.sin(27 * x + 11 * z) +
    0.014 * Math.cos(18 * z - 14 * x) +
    0.005 * Math.sin(47 * z + 52 * x)) *
    (0.26 + Math.min(1, 3 * Math.hypot(x, z)));
function moss(group) {
  const rand = seed(987);
  const g = new T.PlaneGeometry(2.6, 2.45, 144, 128).rotateX(-Math.PI / 2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, relief(p.getX(i), p.getZ(i)) + 0.005 * rand());
  g.computeVertexNormals();
  group.add(
    new T.Mesh(
      g,
      shader(
        `
 varying vec2 v;varying float shade;
 void main(){v=position.xz;shade=dot(normal,normalize(vec3(-.6,.55,-.7)));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        pigment +
          `
 varying vec2 v;varying float shade;
 void main(){
 float g=wash(v*.23),a=wash(v*.052);
 float d=length(v);float r=d+.032*(a-.5)-.46*(story-1.16);
 float green=smoothstep(.08,.35,d+.26*(a-.53));
 vec3 c=mix(vec3(.29,.135,.116),vec3(.196,.285,.157),green);
 c*=.25+.67*g+.47*shade+.41*a;
 c+=vec3(.34,.211,.088)*smoothstep(.54,.89,g);
 c*=.5+.5*smoothstep(.01,.109,d);
 c+=pearl*pulse()*(exp(-abs(r)*87.)+.39*exp(-abs(r+.075)*66.)+.76*exp(-abs(r)*12.)+1.3*exp(-d*9.)*g);
 gl_FragColor=vec4(c,1.);
 }`,
        paints,
      ),
    ),
  );
  // Round, scalloped cushions in banks, breaking into stray strokes of ochre by the seed.
  const rows = [];
  for (let i = 0; i < 29600; i++) {
    const x = (rand() - 0.5) * 2.28,
      z = (rand() - 0.64) * 1.76,
      d = Math.hypot(x, z);
    const bank = 0.56 + 0.24 * Math.sin(13 * x + 14 * z) + 0.22 * Math.cos(z * 22 - 7 * x);
    const k = bank * s(d, 0.062, 0.361);
    if (d < 0.049 || rand() > 0.21 + k) continue;
    const a = 0.005 + 0.021 * rand();
    rows.push([x, relief(x, z), z, a, 0.004 + (0.008 + 0.032 * k) * rand(), rand(), rand(), k]);
  }
  group.add(
    batch(
      rows,
      shader(
        `
 attribute vec3 origin,info;attribute vec2 size;varying vec2 v;varying vec3 c;
 void main(){
 v=uv*2.-1.;vec3 p=origin;
 float n=info.y*6.28;float h=size.y;
 p.xy+=vec2(position.x*size.x+.71*h*sin(n)*uv.y,uv.y*h-.003);
 float r=length(origin.xz)-.46*(story-1.16);
 float a=exp(-abs(r)*29.)*smoothstep(1.16,1.29,story)*(1.-smoothstep(1.6,3.4,story));
 p.x+=h*uv.y*(.18*wind(origin)+sign(p.x)*.44*a);
 float bank=.18*sin(19.*p.x+6.*p.z)+.16*cos(29.*p.z-7.*p.x);
 float lit=smoothstep(.04,.92,.6*info.x+.36*info.z-.24*origin.z+bank);
 c=mix(vec3(.169,.086,.084),vec3(.61,.35,.164),lit);
 c=mix(c,mix(vec3(.045,.184,.156),vec3(.416,.531,.257),lit),smoothstep(.015,.19,info.z));
 c*=.61+uv.y*.395;
 c+=pearl*(a*.83+.23*pow(lit,8.)*pow(uv.y,5.));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
        `varying vec2 v;varying vec3 c;
 void main(){if(dot(v,v)>.975+.17*sin(v.x*9.+v.y*5.)+.084*sin(19.*v.y-5.*v.x))discard;gl_FragColor=vec4(c,1.);}`,
      ),
    ),
  );
}
// Fold along the midrib, then cup each half and curl its uneven outer margin.
const leafMat = shader(
  `
 varying vec2 v;varying float light;
 void main(){
 v=uv;float u=uv.y,x=uv.x*2.-1.;
 float w=pow(max(.0001,sin(3.14159*pow(u,1.21))),.8)*(1.-.29*u);
 float edge=.013*sin(u*87.+x*4.)+.034*cos(u*21.);
 vec3 p=vec3(u,.195*sin(u*3.35)+.055*u,.056*sin(u*5.6));
 p.z+=.34*w*x*(1.+edge);
 p.y+=w*(.092*abs(x)-.193*x+.024*x*sin(u*14.)+edge*x*x);
 p.y+=u*u*(.012*sin(time*1.6+modelMatrix[3].x*5.)+.014*wind(modelMatrix[3].xyz));
 light=.37+.34*u+.17*x+.09*sin(u*6.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
  pigment +
    `
 varying vec2 v;varying float light;
 void main(){
 float x=abs(v.x*2.-1.),u=v.y;
 float noise=wash(v*.093);
 float drift=10.*u-1.83*x+.54*x*x+noise*.11;
 float vein=exp(-24.*abs(fract(drift)-.5))*(1.-x);
 float rib=exp(-54.*x);
 float glow=smoothstep(.93,1.,x)+smoothstep(.8,1.,u);
 vec3 color=mix(vec3(.019,.145,.165),vec3(.53,.668,.281),clamp(light+.39*(noise-.51)+.085*sin(6.28*drift)-.12,0.,1.));
 color+=vec3(.42,.351,.135)*(rib*.71+vein*.44+glow*.57);
 gl_FragColor=vec4(color,1.);
 }`,
  paints,
);
export function macro() {
  const group = new T.Group(),
    rand = seed(826);
  moss(group);
  const blade = new T.PlaneGeometry(1, 1, 32, 68);
  const plantDew = dewPlant(group, paints, leafMat);
  const atlas = new T.TextureLoader().load('field.webp');
  const patch = [];
  for (let i = 0; i < 53; i++) {
    const x = (rand() - 0.5) * 2.14,
      z = rand() * 1.43 - 0.94;
    if (Math.abs(x) < 0.202 || z > 0.37) continue;
    const h = 0.085 + rand() * 0.158;
    patch.push([x, relief(x, z) - 0.045, z, h * 1.14, h, rand(), rand(), rand()]);
  }
  group.add(
    batch(
      patch,
      shader(
        `
 attribute vec3 origin,info;attribute vec2 size; varying vec2 v;varying float tint;
 void main(){
 vec3 p=origin;p.xy+=vec2(position.x,uv.y)*size;
 p.x+=uv.y*uv.y*(.011*sin(time*1.61+info.z*6.)+.033*wind(origin));
 p.z+=position.x*(info.y-.5)*.19;
 v=vec2(.5*step(.77,info.x),.5)+.5*(uv*.98+.01);
 tint=.64+.34*info.z;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        `uniform sampler2D atlas;varying vec2 v;varying float tint;
 void main(){vec4 c=texture2D(atlas,v);if(c.a<.49)discard;
 gl_FragColor=vec4(c.rgb*tint*vec3(.93,.94,1.)+vec3(.014,.034,.078),1.);}`,
        { uniforms: { atlas: { value: atlas } }, userData: { segments: 4 } },
      ),
    ),
  );
  const ball = new T.SphereGeometry(1, 44, 32);
  const shoot = [];
  for (let i = 0; i < 34; i++) {
    const angle = rand() * 6.283,
      r = 0.31 + rand() * 0.83;
    const x = Math.cos(angle) * r,
      z = Math.sin(angle) * r;
    if (Math.abs(x) < 0.27) continue;
    for (let j = 0; j < 3; j++) {
      const plant = new T.Mesh(new T.PlaneGeometry(1, 1, 6, 14), leafMat);
      plant.position.set(x, relief(x, z) - 0.012, z);
      plant.rotation.set(rand() * 0.51, rand() * 6.28, 0.45 + 0.82 * rand(), 'YZX');
      plant.scale.setScalar(0.048 + 0.122 * rand() + 0.061 * (z < -0.47 ? 1 : 0));
      group.add(plant);
    }
  }
  for (let i of [-1, 1]) {
    const bud = new T.Mesh(blade, leafMat);
    bud.position.set(0, 0.09, 0.013);
    group.add(bud);
    shoot.push(bud);
  }
  // Almond testa with a raised seam and short, broken longitudinal strokes.
  const seedMesh = new T.Mesh(
    ball,
    shader(
      `varying vec3 n;varying vec2 v;
 void main(){v=uv;n=normal;vec3 p=position;
 p.xz*=.94-.423*p.y+.022*sin(uv.x*44.+p.y*3.);
 p.x+=.29*p.y*p.y-.12*p.y;p.z+=.11*p.y;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      pigment +
        `varying vec3 n;varying vec2 v;
 void main(){
 float f=wash(v*vec2(.37,.028));
 float seam=exp(-54.*abs(n.x+.12+.18*n.y+.05*sin(n.y*4.)));
 float edge=pow(1.-abs(n.z),2.);
 float lit=.27+dot(n,vec3(-.45,.35,.07))+.47*f;
 vec3 c=mix(vec3(.142,.051,.061),vec3(.521,.238,.096),lit);
 c+=pearl*(.31*edge+.23*seam+.07*f+.09*smoothstep(.55,.77,f)+pulse()*(1.6*seam+.41+edge));
 gl_FragColor=vec4(c,1.);}`,
      paints,
    ),
  );
  group.add(seedMesh);
  const lights = batch(
    Array.from({ length: 172 }, () => [rand(), rand(), rand(), rand(), rand(), rand(), rand(), rand()]),
    shader(
      `
 attribute vec3 origin,info;attribute vec2 size;varying vec2 q;varying vec3 radiance;
 void main(){
 float a=origin.x*6.28, t=story-1.16;
 vec3 p;float k;float w;
 if(info.x<.49){
 p=vec3(origin.x*2.4-1.2,origin.y+.07*sin(time+5.*info.y),origin.z*2.-1.44);
 p.x+=.085*sin(.6*time+a);k=.16*pow(.51+.48*cos(time*1.34+size.y*43.),4.);
 w=.016+.09*pow(size.x,5.);
 }else{
 float u=clamp(t/(.58+info.z),0.,1.);
 p=vec3(cos(a)*.43*u*origin.y,.114+.77*u*(1.-u)*origin.z-.09*u,sin(a)*.43*u*origin.y);
 k=sin(3.14159*u);w=.022+.039*size.x;
 }
 q=2.*position.xy;radiance=pearl*k*(1.-smoothstep(4.,6.,story));
 p.xy+=position.xy*w;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
      glint,
      additive,
    ),
  );
  lights.renderOrder = 5;
  group.add(lights);
  return {
    group,
    update(t, time, camera, mobile, shootTip) {
      group.visible = t < 11;
      if (!group.visible) return;
      group.position.set(-0.52 * (1 - 0.406 * mobile), 0.246 - 0.41 * s(t, 7.73, 10.4), -0.61);
      plantDew(t, time, camera);
      seedMesh.scale.set(0.037, 0.065, 0.039).multiplyScalar(1 - s(t, 2.63, 4.8));
      seedMesh.position.set(0, 0.076 - 0.045 * s(t, 2.3, 4.7), 0);
      seedMesh.rotation.z = -0.83 + 0.53 * s(t, 1.7, 3.23);
      shoot.forEach((m, i) => {
        const k = s(t, 3.38 + 0.158 * i, 4.91 + 0.21 * i);
        // Cotyledons ride the same meristem as the first rings of the tree.
        const h = Math.min(0.32, shootTip - 0.026),
          w = s(t, 4.86, 6.75);
        m.position.set(
          lerp(-0.022 * Math.sin(10 * h), 0.014, w) * (1 - 0.406 * mobile),
          h * (1 + 0.16 * mobile) - 0.001,
          lerp(0.05 * h, 0.162, w),
        );
        m.scale
          .set(0.19 * (0.58 + 0.42 * k), 0.19, 0.157 + 0.014 * i)
          .multiplyScalar(k * (1 - s(t, 6.74, 8.12)));
        m.rotation.set((1 - k) * 0.44, i ? Math.PI : 0, 1.45 - k * (1.18 - 0.23 * i), 'YZX');
      });
    },
  };
}
