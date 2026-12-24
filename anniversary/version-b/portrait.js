import * as T from './vendor/three.module.min.js';
import { finale } from './content.js';
import { batch, seed, shader } from './common.js';
import { additive } from './sparkles.js';

// One outline follows the linked arms and shoulders in the new finale (600 × 828).
const masks = [
  'M210 503 Q215 464 224 432 Q228 412 241 412 L250 394 Q260 356 286 370 Q304 376 293 402 L282 423 Q289 416 311 409 L312 397 Q306 393 309 381 Q308 355 326 356 Q347 354 346 382 Q351 391 341 401 L343 409 Q375 416 380 436 Q399 470 387 521 L364 551 L289 561 L250 553 Z',
];
export async function portrait(targets) {
  const pic = new Image();
  pic.src = finale.src;
  await pic.decode();
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 828;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(pic, 0, 0, 600, 828);
  const data = ctx.getImageData(0, 0, 600, 828).data;
  ctx.clearRect(0, 0, 600, 828);
  for (const path of masks) ctx.fill(new Path2D(path));
  const mask = ctx.getImageData(0, 0, 600, 828).data;
  const r = seed(4249),
    rows = [],
    s = T.MathUtils.smoothstep;
  const inside = (x, y) => mask[((y | 0) * 600 + (x | 0)) * 4 + 3] > 120;
  const light = (x, y) => {
    const i = ((y | 0) * 600 + (x | 0)) * 4;
    return (0.32 * data[i] + 0.56 * data[i + 1] + 0.12 * data[i + 2]) / 255;
  };
  // Irregular sampling preserves small contrasts in eyes and lips. The fabric
  // has fewer points and an increasingly broken silhouette below the faces.
  for (let y = 351; y < 555; y += 0.88)
    for (let x = 206; x < 399; x += 0.88) {
      const a = x + r() * 0.77,
        b = y + r() * 0.77;
      if (!inside(a, b)) continue;
      const shirt = b > 413 && a > 283 && !(a < 300 && b > 461 && b < 508);
      const edge = !inside(a + 2, b) || !inside(a - 2, b) || !inside(a, b + 2) || !inside(a, b - 2);
      const fringe = edge ? 1 : !inside(a + 5, b) || !inside(a - 5, b) || !inside(a, b - 5) ? 0.43 : 0;
      const dissolve = Math.max(s(b, 463, 539), fringe * (0.25 + 0.21 * r()));
      if (r() < dissolve * 0.92 + (shirt ? 0.14 : 0)) continue;
      const l = light(a, b);
      const local = (light(a + 3, b) + light(a - 3, b) + light(a, b + 3) + light(a, b - 3)) * 0.25;
      const lum = Math.min(1, Math.max(0, l + (l - local) * 0.92));
      let value = shirt ? 0.044 + 0.232 * lum : 0.026 + 0.58 * s(lum, 0.34, 1);
      if (edge) value += 0.088 + 0.16 * r();
      value *= 0.77 + 0.41 * r();
      const drift = dissolve * dissolve * (r() - 0.5) * 56;
      const tint = shirt ? 0.65 + 0.17 * r() : lum < 0.19 ? 0.76 : r() * 0.32;
      rows.push([a + drift, b + dissolve * r() * 39, value, r(), r(), tint, r(), r()]);
    }
  const print = batch(
    rows,
    shader(
      `
 attribute vec3 origin,info;attribute vec2 size;
 varying vec3 glow;varying vec2 q;varying float twinkle;
 uniform vec3 buds[` +
        targets.length +
        `];
 void main(){
  float phase=size.x*6.283;
  float depth=info.z;
  vec2 span=vec2(min(.97/aspect,.853),min(.549,.715*aspect));
  vec2 mid=vec2(0.,.168);
  float scale=min(.00191,.00278*aspect);
  vec2 offset=vec2(origin.x-300.,432.-origin.y)*scale;
  offset*=1.+.003*sin(time*2.02);
  vec2 target=mid+offset/vec2(aspect,1.);
  float a=phase;
  vec2 shape=vec2(pow(abs(sin(a)),3.)*sign(sin(a))*.5,(13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a)+2.5)/29.);
  vec2 launch=mid+span*shape*(1.+.74*pow(depth,6.));
  float start=78.55+size.y*1.69+.65*abs(sin(phase*2.));
  float gather=smoothstep(start,start+2.95,story);
  float fine=smoothstep(.17,.56,origin.z);
  float settle=smoothstep(80.23+info.y*1.72+.64*fine,83.54+size.y*1.24+.71*fine,story);
  float loose=pow(info.y,51.);
  float turn=phase+gather*3.2+time*.56;
  vec2 spin=vec2(cos(turn),sin(turn))/vec2(aspect,1.);
  vec2 cloud=mid+spin*span.y*(.054+.29*depth);
  vec2 inward=mix(launch,cloud,gather);
  inward+=sin(gather*3.14159)*vec2(-shape.y,shape.x)*span*.36;
  vec2 p=mix(inward,target,settle);
  p+=spin*(.073*gather*(1.-settle)+.00051+.015*loose);
  float release=smoothstep(94.+1.19*size.y,97.35+1.85*size.y,story);
  p+=spin*(.037+depth*.184)*release;
  vec3 root=buds[int(floor(min(depth,.999999)*float(` +
        targets.length +
        `)))];
  vec4 land=projectionMatrix*viewMatrix*vec4(root,1.);
  float down=smoothstep(95.+size.y*1.74,98.73+abs(root.x)*.081+size.y*.69,story);
  p=mix(p,land.xy/max(.1,land.w)*.5,down)+spin*.058*sin(down*3.1416);
  float t=.86+.14*sin(phase*7.+time*(1.17+depth));
  float visible=smoothstep(start,start+1.32,story)*(1.-smoothstep(.62,1.,down));
  float resolved=settle*(1.-release);
  float power=mix(.062*t,origin.z*(.91+.122*size.y)*t,resolved);
  vec3 pigment=mix(vec3(1.,.506,.409),vec3(1.,.9,.728),smoothstep(.065,.775,origin.z));
  pigment=mix(pigment,vec3(.823,.714,1.),smoothstep(.38,.88,info.x));
  pigment=mix(pigment,mix(pearl,blush,info.z),1.-resolved);
  twinkle=pow(max(0.,cos(phase*6.+time*1.48)),10.)*step(.94,size.y);
  glow=pigment*visible*(power*(1.48-.18*portrait)+twinkle*.17);
  float width=scale*mix(7.,3.42,resolved)*(.712+.60*depth);
  q=position.xy*2.;
  gl_Position=vec4((p+position.xy*width/vec2(aspect,1.))*2.,0.,1.);
 }`,
      `
 varying vec3 glow;varying vec2 q;varying float twinkle;
 void main(){
  float d=dot(q,q);
  float k=1.39*exp(-d*17.)+.048*exp(-d*3.4)+twinkle*exp(-78.*abs(q.x*q.y)-d*3.);
  gl_FragColor=vec4(glow*k,1.);
 }`,
      { ...additive, depthTest: false, uniforms: { buds: { value: targets } } },
    ),
  );
  print.renderOrder = 9;
  return print;
}
