import * as T from './vendor/three.module.min.js';
import { finale } from './content.js';
import { batch, seed, shader } from './common.js';

// Trace the photographed hairlines, shoulders, and linked silhouettes in 600 × 828 coordinates.
const outline = 'M208 501 Q209 477 216 452 Q218 432 225 421 Q230 411 243 412 Q247 410 252 402 Q255 393 257 384 Q258 376 264 371 Q270 367 276 367 Q283 367 287 373 Q292 375 294 383 Q296 394 295 402 Q294 414 288 428 Q298 415 313 410 Q315 404 313 398 Q307 399 308 390 L309 383 Q309 379 309 375 Q308 368 313 364 Q318 359 323 358 Q328 355 334 357 Q339 358 342 362 Q346 365 346 372 Q348 377 346 384 Q350 388 348 394 Q346 398 342 397 L342 408 Q351 411 360 414 Q374 419 380 429 Q392 445 393 483 Q394 514 376 539 L358 551 Q315 563 263 551 L229 542 L222 517 Z';
const settings = {
  faceContrast: 1.5,
  fadeAt: 460,
  edgeLoss: 0.12,
  grain: 0.097,
  shadows: [0.17, 0.15, 0.23],
  pearl: [0.81, 0.83, 0.96],
  rose: [0.88, 0.53, 0.67],
  palette: 0.56,
  faceExposure: 0.96,
  fabricExposure: 0.73,
  warm: [0.99, 1.005, 1.045],
  scatter: 30,
  bodyStep: 0.81,
  faceStep: 0.4,
  shimmer: 0.28,
  bodyWidth: 3.34,
  faceWidth: 2.19,
  shape: 0.035,
  core: 0.21,
  raised: 0.07,
};

export async function portrait(targets) {
  const photo = new Image();
  photo.src = finale.src;
  await photo.decode();
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1656;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(2, 2);
  ctx.fill(new Path2D(outline));
  const mask = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const rand = seed(4249);
  const rows = [];
  const colors = [];
  const smooth = T.MathUtils.smoothstep;
  const clamp = (value) => T.MathUtils.clamp(value, 0, 1);
  const mix = T.MathUtils.lerp;
  const index = (x, y) => (Math.floor(y * 2) * canvas.width + Math.floor(x * 2)) * 4;
  const inside = (x, y) => mask[index(x, y) + 3] > 127;
  function light(x, y) {
    const i = index(x, y);
    return (0.266 * pixels[i] + 0.627 * pixels[i + 1] + 0.107 * pixels[i + 2]) / 255;
  }

  function faceRegion(x, y) {
    const left = Math.hypot((x - 277) / 18, (y - 397) / 24);
    const right = Math.hypot((x - 327) / 20, (y - 390) / 28);
    return 1 - smooth(Math.min(left, right), 0.7, 1.3);
  }
  function sample(x, y, detailed) {
    if (!inside(x, y)) return;
    const edge = !inside(x + 2, y) || !inside(x - 2, y) || !inside(x, y + 2) || !inside(x, y - 2);
    const dissolve = smooth(y, settings.fadeAt, 545);
    if (rand() < dissolve * 0.97 + (edge ? settings.edgeLoss : 0)) return;
    const i = index(x, y);
    const luma = light(x, y);
    const face = faceRegion(x, y);
    const skin = face * smooth(luma, 0.20, 0.48);
    const average = (light(x - 2.6, y) + light(x + 2.6, y) + light(x, y - 2.6) + light(x, y + 2.6)) * 0.25;
    const detail = luma - average;
    const eyeLine = x < 301 ? 388.5 : 382.4;
    const eyeDetail = face * (1 - smooth(Math.abs(y - eyeLine), 2.3, 8.5));
    const contrast = mix(mix(0.48, 0.83, face), settings.faceContrast, eyeDetail);
    const tone = clamp(luma + detail * contrast * (detail > 0 ? 0.74 : 1));
    const exposure = luma > 0.04 ? tone / luma : 1;
    const grain = settings.grain * (1 - 0.91 * skin) * (rand() - 0.5);
    const shadowWeight = 1 - smooth(luma, 0.12, 0.43);
    const fabric = smooth(y, 420, 456);
    const rose = smooth((pixels[i] - pixels[i + 1]) / 255, 0.18, 0.58);
    const patch = Math.sin(x * 0.43 + Math.sin(y * 0.32)) * Math.sin(y * 0.38 - x * 0.16);
    for (let channel = 0; channel < 3; channel++) {
      const real = pixels[i + channel] / 255 * exposure;
      const shadow = settings.shadows[channel] * (0.7 + 0.6 * tone + patch * 0.16);
      const moonlit = mix(settings.pearl[channel], settings.rose[channel], rose) * (0.47 + 0.53 * tone);
      const colored = mix(real, moonlit, settings.palette * (1 - face * 0.82));
      const shaded = mix(colored, Math.max(colored * 0.8, shadow), shadowWeight * (1 - face * 0.38));
      const color = shaded * mix(settings.faceExposure, settings.fabricExposure, fabric) + grain;
      colors.push(clamp(color * mix(1, settings.warm[channel], skin)));
    }
    const spread = dissolve * dissolve * settings.scatter;
    rows.push([
      x + spread * (rand() - 0.5),
      y + spread * rand() * 0.66,
      tone,
      rand(),
      rand(),
      detailed ? 1 : 0,
      rand(),
      rand(),
    ]);
  }

  // Keep grain visible on clothes while giving facial features overlapping
  // fine samples from the original pixels.
  for (let y = 351; y < 551; y += settings.bodyStep) {
    for (let x = 204; x < 397; x += settings.bodyStep) {
      if (faceRegion(x, y) > 0.5) continue;
      sample(x + rand() * settings.bodyStep * 0.88, y + rand() * settings.bodyStep * 0.88, false);
    }
  }
  for (let y = 357; y < 426; y += settings.faceStep) {
    for (let x = 247; x < 350; x += settings.faceStep) {
      if (faceRegion(x, y) <= 0.5) continue;
      sample(x + rand() * settings.faceStep * 0.22, y + rand() * settings.faceStep * 0.22, true);
    }
  }
  const print = batch(
    rows,
    shader(
      `
 attribute vec3 origin,info,pigment;attribute vec2 size;
 varying vec3 glow;varying vec2 q;varying float twinkle,coverage,grain,settled;
 uniform vec3 buds[` +
        targets.length +
        `];
 void main(){
  float phase=size.x*6.283;
  float depth=info.z;
  vec2 span=vec2(min(.97/aspect,.853),min(.549,.715*aspect));
  vec2 mid=vec2(0.,.171);
  float scale=min(.00217,.00312*aspect);
  vec2 offset=vec2(origin.x-300.,430.-origin.y)*scale;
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
  p+=spin*(.073*gather*(1.-settle)+.00028+.009*loose)*(1.-.68*info.x*settle);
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
  float sizeVariation=mix(.72+.68*depth,1.,info.x);
  vec3 dust=mix(pearl,blush,info.z)*.104;
  float randomLight=pow(size.y,16.)*(1.-.93*info.x)*mix(.25,1.,smoothstep(.09,.52,origin.z));
  vec3 lit=pigment*(.91+.09*t)+vec3(1.,.83,.77)*randomLight*${settings.shimmer.toFixed(3)};
  glow=mix(dust,lit,resolved)*visible;
  twinkle=pow(max(0.,cos(phase*6.+time*1.48)),12.)*step(.976,size.y)*visible*(1.-info.x);
  coverage=resolved*visible;
  grain=phase;
  settled=resolved;
  float width=scale*mix(6.1,mix(${settings.bodyWidth.toFixed(3)},${settings.faceWidth.toFixed(3)},info.x),resolved)*sizeVariation;
  q=position.xy*2.;
  gl_Position=vec4((p+position.xy*width/vec2(aspect,1.))*2.,0.,1.);
 }`,
      `
 varying vec3 glow;varying vec2 q;varying float twinkle,coverage,grain,settled;
 void main(){
  float angle=atan(q.y,q.x);
  float radius=length(q);
  float petals=${settings.shape.toFixed(3)}*(.64*sin(angle*3.+grain)+.36*cos(angle*5.-grain));
  float pebble=1.-smoothstep(${settings.core.toFixed(3)},.69,radius+petals*settled);
  float spark=exp(-radius*radius*15.);
  float alpha=coverage*pebble;
  float speck=1.+${settings.raised.toFixed(3)}*exp(-21.*dot(q-vec2(-.12,.16),q-vec2(-.12,.16)));
  vec3 light=glow*mix(1.13*spark,pebble*speck,settled);
  light+=vec3(1.,.76,.63)*twinkle*(.27*spark+.15*exp(-73.*abs(q.x*q.y)-radius*radius*5.));
  gl_FragColor=vec4(light,alpha);
 } `,
      {
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: T.CustomBlending,
        blendSrc: T.OneFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.OneFactor,
        uniforms: { buds: { value: targets } },
      },
    ),
  );
  print.geometry.setAttribute('pigment', new T.InstancedBufferAttribute(Float32Array.from(colors), 3));
  print.renderOrder = 9;
  return print;
}
