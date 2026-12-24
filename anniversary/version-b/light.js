import * as T from './vendor/three.module.min.js';
import { grain, horizon } from './horizon.js';
import { shader } from './common.js';

// All pigments are display-space. Wash out value differences first, then
// the hue, as forms recede through the lit clearing behind the cherry.
export const light = `
float opening(vec3 p) {
  vec3 ray=normalize(p-cameraPosition);
  return exp(-sq((ray.x+.235)*2.8)-sq(ray.y*2.6));
}
vec3 atmosphere(vec3 paint, vec3 p) {
  float dist=length(cameraPosition-p);
  float back=mix(max(0.,-p.z), max(0.,dist-14.)*.63*smoothstep(4.,16.,length(p.xz)),vista);
  float ground=1.-smoothstep(.0,14.,p.y);
  float gold=opening(p);
  float air=1.-exp(-back*(.021+.051*ground+.024*gold));
  // Let the far trunks dissolve into ground mist above the shrub line.
  float veil=smoothstep(4.,18.,-p.z)*(1.-smoothstep(.35,4.6,p.y));
  air=mix(air,1.,veil*.84*(1.-vista));
  vec3 sun=mix(vec3(.28,.43,.437),vec3(1.14,.57,.306),ground);
  sun+=vec3(.19,.213,.284)*gold*ground;
  sun=mix(sun,vec3(.947,.552,.388),vista);
  vec3 fog=palette(mix(vec3(.53,.593,.755),vec3(1.,.756,.663),ground*gold),vec3(.696,.848,.965)+.128*gold,sun,vec3(.147,.248,.423)+vec3(.17,.105,.093)*ground*gold);
  return mix(paint,fog,air*(1.-.21*vista));
}`;

const screen = `
varying vec2 v;
void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`;
function layer(source, order, additive = false, uniforms = {}) {
  const m = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    shader(screen, source, {
      uniforms,
      transparent: additive,
      depthWrite: false,
      depthTest: !additive,
      blending: additive ? T.AdditiveBlending : T.NormalBlending,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = order;
  return m;
}

// At the far depth, after opaque geometry, so hidden sky pixels can be skipped.
export function sky() {
  return layer(
    horizon +
      `
    varying vec2 v;
    float stars(vec2 q){
      vec2 i=floor(q);
      float h=fract(sin(dot(i,vec2(3.142,65.1)))*447.2);
      vec2 p=fract(q)-vec2(.2+.6*h,.15+.7*fract(78.*h));
      return smoothstep(.86,1.,h)*exp(-dot(p,p)*160.)*(.76+.2*sin(h*77.+time));
    }
    void main(){
      vec3 ray=normalize(vec3((v-.5)*vec2(aspect,1.)*.828427,-1.)*mat3(viewMatrix));
      vec2 p=vec2(atan(ray.z,ray.x),asin(ray.y));
      float dust=0.;
      if(night>0.)dust=stars(p*39.)+.58*stars(p*82.)+.36*stars(p*142.);
      dust+=magic.z*intensity*(stars(p*59.)+.45*stars(p*129.));
      vec2 fromHeart=(v-vec2(.5,.668))*vec2(aspect,1.);
      float answer=story-78.64-3.6*length(fromHeart);
      dust*=1.+.63*exp(-sq(2.4*answer));
      vec3 sky=heavens(p,dust);
      float t=time-wish.z;
      if(night>.01&&t>=0.&&t<1.7){
        vec2 q=(v-wish.xy)*vec2(aspect,1.);
        float u=dot(q,vec2(-.905,-.425));
        float across=dot(q,vec2(-.425,.905));
        float tail=.63*t-u;
        float k=exp(-sq(across*720.))*exp(-abs(tail)*12.)*smoothstep(-.002,.002,tail);
        k+=exp(-sq(across*153.)-sq(tail*153.));
        sky+=vec3(.94,.76,.56)*night*k*smoothstep(0.,.14,t)*(1.-smoothstep(.5,1.32,t));
      }
      vec2 gap=p+vec2(1.82,.02);
      sky+=vec3(.493,.38,.32)*exp(-length(gap)*2.8)*(1.-spring*.66-night*.68);
      // Fill the thin gaps under the distant crowns with the same air
      // as the forest floor instead of silhouette fragments from the valley.
      vec3 mist=palette(vec3(.92,.756,.696),vec3(.78,.903,.998),vec3(1.13,.648,.356),vec3(.171,.251,.424));
      sky=mix(sky,mist,(1.-vista)*(1.-smoothstep(.04,.22,ray.y)));
      gl_FragColor=vec4(sky,1.);
    }`,
    1,
    false,
    { grain: { value: grain() } },
  );
}

// A thin veil of light between the grove and its back row. Depth testing
// keeps the beams behind the cherry and in front of the distant oaks.
export function sunbeams() {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(22, 15),
    shader(
      `
    varying vec2 world;
    void main(){
      world=(modelMatrix*vec4(position,1.)).xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      `
    varying vec2 world;
    void main(){
      float h=world.y;
      float x=(world.x+8.1-h*.57)/max(.61,1.24-.048*h);
      float air=smoothstep(-.25,1.24,h)*(1.-smoothstep(7.,12.4,h));
      float sway=canopyBend(vec3(-3.54,8.,-4.28))+.038*sin(.89*time);
      float gaps=.64+.16*sin(8.2*x+sway)+.18*cos(12.71*x-sway*2.);
      float shaft=exp(-sq((x+.82+sway)*1.22))*.66
        +exp(-sq((x-.54-sway)*3.38))*.63
        +exp(-sq((x-1.48+sway)*1.44))*.46
        +exp(-sq((x+3.4-sway)*.8))*.23;
      vec3 glow=palette(vec3(1.,.856,.73),vec3(1.,.966,.725),vec3(1.,.694,.398),vec3(.218,.35,.65));
      float weight=.434+.04*spring-.263*night;
      gl_FragColor=vec4(glow,weight*shaft*gaps*air*(1.-vista));
    }`,
      { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
    ),
  );
  mesh.position.set(-3, 6.5, -4.28);
  mesh.renderOrder = -3;
  return mesh;
}

export function scattering() {
  return layer(
    `
    varying vec2 v;
    void main(){
      vec2 q=(v-vec2(.5,.5))*vec2(aspect,1.)+vec2((yaw+1.882*vista)/.8284,pitch/.8284);
      float u=(q.x+.32*(1.-vista)-.62*q.y)/(1.14+q.y);
      float bands=.52+.21*sin(u*37.+.16*time)+.18*sin(u*69.)+.07*sin(u*143.+time*.33);
      float haze=exp(-sq(q.y*8.));
      float shaft=exp(-sq(u*2.8))*bands*smoothstep(.02,.31,v.y);
      float sunSpot=exp(-length(q+vec2(.293,0.))*6.);
      vec3 day=vec3(1.,.495,.236)*(.086*haze+.152*shaft+.29*sunSpot);
      vec3 blue=vec3(.35,.54,.88)*(.073*haze+.08*shaft);
      vec3 sunrise=vec3(.94,.746,.792)*(.157*haze+.099*shaft+.128*sunSpot);
      vec3 noon=vec3(.961,1.,.87)*(.058*haze+(.134+.062*magic.x*intensity)*shaft+.101*sunSpot);
      gl_FragColor=vec4(palette(sunrise,noon,day,blue)*(1.-.32*vista),1.);
    }`,
    6,
    true,
  );
}
