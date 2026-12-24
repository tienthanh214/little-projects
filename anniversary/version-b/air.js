import * as T from './vendor/three.module.min.js';
import { shader, seed, batch } from './common.js';
import { ground } from './meadow.js';

function petals(rand) {
  const rows = [];
  for (let i = 0; i < 720; i++) {
    const field = i % 4 === 0,
      nearby = !field && rand() < 0.32;
    const z = field ? rand() * 22 - 6 : nearby ? 6 + rand() * 27 : rand() * 6 - 2.5;
    const width = 0.039 + rand() ** 2 * 0.114;
    rows.push([
      field ? -rand() * 38 : nearby ? rand() * 16 - 10 : rand() * 10 - 5.5,
      nearby ? 2.1 + rand() * 3.1 : 2.9 + rand() * 3.7,
      z,
      width,
      width * (0.47 + 0.27 * rand()),
      rand() * 6.28,
      rand(),
      rand(),
    ]);
  }
  return batch(
    rows,
    shader(
      `
    attribute vec3 origin,info;
    attribute vec2 size;
    varying vec2 local;
    varying float fade,tint,flash,defocus;
    varying vec3 spillColor;
    void main(){
      bool released=info.z<.42 && origin.z<6. && abs(origin.x)<7.;
      // One cohort lifts from the crown just as the gust reaches the limbs.
      float elapsed=story<41.?story-20.75+origin.z*.22-.16*origin.x-info.y*1.31:mod(time+origin.z*.22-.16*origin.x-info.y*1.31,17.);
      elapsed=max(elapsed,0.);
      float age=released ? elapsed/(8.+5.*info.y):fract(time*(.056+.051*info.y)+info.x);
      float t=age*12.;
      float a=info.x+t*(.67+info.z);
      vec3 p=origin;
      p.y-=age*origin.y;
      float breeze=wind(p);
      float curl=sin(age*3.14159)*(.15+.5*info.z);
      p.x+=age*(1.47+info.z*3.1)+curl*sin(a)+(.38+.33*info.y)*breeze;
      p.z+=curl*cos(a)+sin(a*.35)*.34-.25*breeze-age*1.4;
      p.y+=curl*.47*cos(a)+.145*breeze;
      if(released) p.y+=sin(min(1.,age*3.)*3.14159)*.62;
      vec3 swell=waves(p)*exp(-.63*max(p.y,0.));
      p.xz+=swell.xy*.32;
      p.y+=swell.z*.44;
      vec4 screen=projectionMatrix*viewMatrix*vec4(p,1.);
      // Drop the illuminated cohort onto the meadow wave's origin.
      float falling=clamp((awakening-2.18-.91*info.y)/3.16,0.,1.);
      bool chosen=abs(origin.x)<5. && abs(origin.z)<4. && info.z<.36;
      bool carried=chosen && story>28. && falling>0. && falling<1.;
      if(carried){
        p=mix(vec3(origin.x,4.12+1.61*info.z,origin.z),vec3(-1.2,.32,2.1),falling);
        p+=vec3(.91*cos(info.x+falling*8.),.21*sin(a),.76*sin(info.x+falling*7.))*sin(falling*3.14159);
        p.xz+=info.y*vec2(sin(info.x),cos(info.x))*2.23*falling;
        screen=projectionMatrix*viewMatrix*vec4(p,1.);
      }
      float dist=screen.w;
      defocus=1.-smoothstep(.84,3.25,dist);
      vec2 delta=(screen.xy/max(dist,.1)-touch.xy)*vec2(aspect,1.);
      float lift=touch.z*exp(-dot(delta,delta)*5.8);
      p+=facing(vec2(.16*delta.x+.021*sin(a),.038+.013*cos(a))*dist*lift);
      fade=smoothstep(.15,.64,p.y)*smoothstep(0.,.073,age)*(1.-smoothstep(.89,1.,age))*smoothstep(.71,2.53,dist);
      fade*=mix(.93,.69,night)*smoothstep(19.7,22.8,story);
      if(released)fade*=1.-smoothstep(37.,41.,story)+smoothstep(41.,45.,story);
      if(chosen&&story>28.)fade*=1.-smoothstep(1.58,2.18,awakening)+smoothstep(6.25,7.,awakening);
      if(carried)fade=smoothstep(0.,.12,falling)*(1.-smoothstep(.91,1.,falling));
      vec2 q=position.xy*size;
      q*=1.+defocus*.64;
      if(carried)q*=1.53;
      q.y*=.61+.38*sin(a*2.3);
      float angle=info.x+t*(1.11+.57*info.y)+.64*sin(a)+breeze;
      p+=facing(mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q);
      local=position.xy*2.;
      float tilt=dot(normalize(cameraPosition-p),vec3(.72,.47,.39));
      flash=magic.w*intensity*pow(.5+.5*sin(angle*2.+tilt*3.+p.x*.8),4.);
      if(carried)flash+=.83*intensity;
      tint=info.z*.41+.39*sin(angle);
      spillColor=reflectedLight(p,vec3(0.));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
      `
    varying vec2 local;
    varying float fade,tint,flash,defocus;
    varying vec3 spillColor;
    void main(){
      vec2 p=local;
      p.y+=.32*p.x*p.x;
      float shape=length(p)+.105*p.x;
      vec3 c=vec3(1.,.595,.573)+vec3(.13,.38,.31)*(tint+local.y*.41);
      float rim=smoothstep(.41,.83,shape);
      c+=spillColor*(.49+.44*rim);
      c+=rim*(.32*magic.w*intensity+flash)*vec3(1.,.78,.52);
      c+=flash*mix(vec3(.26,.53,.61),vec3(.57,.37,.15),smoothstep(-1.,1.,local.x));
      gl_FragColor=vec4(c*mix(vec3(1.22,1.1,.96),vec3(1.,.73,1.11),night),fade*(1.-.23*magic.w+.37*flash)*(1.-smoothstep(.6-.62*defocus,1.,shape))*(1.-defocus*.52));
    }`,
      { transparent: true, depthWrite: false },
    ),
  );
}

function fireflies(rand) {
  const rows = [];
  for (let i = 0; i < 1400; i++) {
    const x = i % 3 === 0 ? -rand() * 37 : rand() * 30 - 15,
      z = rand() * 35 - 5;
    const s = 0.077 + rand() ** 3 * 0.365;
    rows.push([
      x,
      ground(x, z) + 0.34 + rand() ** 2.4 * 2.6,
      z,
      s,
      s,
      rand() * 6,
      0.46 + rand(),
      rand(),
    ]);
  }
  return batch(
    rows,
    shader(
      `
    attribute vec3 origin,info;
    attribute vec2 size;
    varying vec2 local;
    varying float glow;
    uniform vec4 attraction;
    void main(){
      float t=time*info.y+info.x;
      vec3 p=origin+vec3(.36*sin(t*.64)+.23*cos(t),.21*sin(t)+.14*cos(t*1.56),.29*cos(t*.78));
      p.x+=wind(origin)*.26;
      p+=magic.z*vec3(.32*sin(.37*t+info.z),.15*sin(t*.81),.3*cos(t*.49));
      vec3 swell=waves(p)*exp(-.63*max(p.y,0.));
      p.xz+=swell.xy*.32;
      p.y+=swell.z*.44;
      vec4 screen=projectionMatrix*viewMatrix*vec4(p,1.);
      vec2 delta=touch.xy-screen.xy/max(screen.w,.1);
      vec2 radius=delta*vec2(aspect,1.);
      float nearTouch=exp(-dot(radius,radius)*5.8)*touch.z;
      vec2 curl=vec2(-radius.y,radius.x)*.038*sin(t*.76);
      p+=facing((radius*.135+curl)*nearTouch*screen.w);
      float rhythm=.5+.5*sin(t*1.61+sin(.37*t)*2.);
      float hush=smoothstep(100.,105.,story);
      float passing=gust(origin,.63)*hush;
      p.z+=passing*.55;
      p.y+=passing*.32;
      glow=(.07+.93*rhythm*rhythm+nearTouch*.51+swell.z*.85)*mix(.37,1.27,night)*smoothstep(1.5,4.2,screen.w);
      float answer=smoothstep(0.,1.33,story-63.-length(origin.xz-fireflyOrigin.xz)/4.6-.47*info.z);
      float rising=smoothstep(65.5,70.,story-.73*info.x);
      p.y+=rising*(1.-smoothstep(71.,77.,story))*(.7+info.z*2.1);
      glow*=mix(.14,.105,night)+1.26*answer+.3*nightWave(origin);
      glow*=1.-.41*rising*(1.-smoothstep(95.,103.,story));
      glow+=bloomAt(origin)*intensity*.62;
      glow*=1.-.22*hush+.54*passing;
      glow*=1.-.62*smoothstep(43.,46.8,story)*(1.-smoothstep(47.1,51.,story));
      glow*=1.+magic.z*intensity*night*.32;
      float age=time-attraction.w-.24*info.z;
      if(age>0. && age<2.21){
        vec3 offset=attraction.xyz-p;
        float pull=(1.-smoothstep(.8,3.8,length(offset)))*smoothstep(0.,.82,age)*(1.-smoothstep(.94,2.21,age));
        p+=pull*(offset*.88+facing(vec2(sin(t),cos(t))*.14));
        glow+=.55*pull;
      }
      glow*=mix(1.,.24+.76*night,hush);
      local=position.xy*2.;
      p+=facing(position.xy*size*(.54+night*.56));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
      `
    varying vec2 local;
    varying float glow;
    void main(){
      float r=length(local);
      vec3 c=vec3(1.,.51,.057)*exp(-r*4.)*.91+vec3(1.,.90,.44)*exp(-r*r*144.)*1.6;
      gl_FragColor=vec4(c,glow*(1.-smoothstep(.65,1.,r)));
    }`,
      { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
    ),
  );
}

export function air() {
  const rand = seed(55);
  const pink = petals(rand),
    gold = fireflies(rand);
  const group = new T.Group();
  const lowLights = meadowLights(rand);
  group.add(pink, gold, lowLights, butterflies());
  return {
    group,
    density(fraction) {
      pink.geometry.instanceCount = Math.round(720 * fraction);
      lowLights.geometry.instanceCount = Math.round(820 * fraction);
      gold.geometry.instanceCount = Math.round(1400 * fraction);
    },
  };
}

// Paired wings hinge around one body while the flight path follows the gust.
function butterflies() {
  const rows = [];
  for (let i = 0; i < 11; i++) {
    const z = 3 + ((i * 5.3) % 11);
    for (const side of [-1, 1]) {
      rows.push([
        Math.sin(i * 13) * 4 - 1.4,
        0.68 + ((i * 1.36) % 3.89),
        z,
        0.093 + 0.038 * Math.cos(i),
        0.114,
        side,
        i * 4.75,
        i % 3,
      ]);
    }
  }
  return batch(
    rows,
    shader(
      `
   attribute vec3 origin,info;
   attribute vec2 size;
   varying vec2 q;
   varying vec3 ink;
   void main(){
     float phase=time*.79+info.y;
     float beat=sin(time*20.+info.y+sin(phase*1.71)*2.);
     vec3 p=origin+vec3(1.74*sin(phase*.53)+.47*wind(origin),.33*sin(phase*1.9)+.033*beat,.726*cos(phase*.75));
     float hinge=.21+beat*(.58+.41*sin(phase));
     float tilt=.36*cos(phase*2.);
     vec2 point=vec2(info.x*uv.x*size.x*cos(hinge),size.x*uv.x*sin(hinge)+position.y*size.y*.71);
     p+=facing(mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*point);
     p+=vec3(sin(yaw),0.,cos(yaw))*position.y*size.y;
     q=uv;
     ink=info.z<1.?vec3(1.17,.879,.437):vec3(1.,.286,.108);
     ink*=.79+.2*uv.x+.18*cos(hinge);
     p=mix(origin,p,smoothstep(.25,1.45,length(cameraPosition-origin)));
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
      `
   varying vec2 q;
   varying vec3 ink;
   void main(){
     float a=length((q-vec2(.51,.675))*vec2(1.05,1.55));
     float b=length((q-vec2(.37,.31))*vec2(1.24,1.67));
     float edge=1.-smoothstep(.39,.5,min(a,b));
     gl_FragColor=vec4(ink,smoothstep(19.,25.,story)*(1.-night)*edge*smoothstep(-.12,.36,q.x));
   }`,
      { side: T.DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true },
    ),
  );
}

// Soft pools of low-moving lights follow two sweeps of the ground. Keep
// these smaller than the free fireflies and well below the future heart.
function meadowLights(rand) {
  const lights = [];
  for (let i = 0; i < 820; i++) {
    const z = rand() * 31 - 6;
    const x = (i % 2 ? -12 : -4) + 0.38 * z + 2.2 * Math.sin(0.48 * z) + 5 * (rand() + rand() - 1);
    const size = 0.12 + 0.47 * rand() ** 2;
    lights.push([
      x,
      ground(x, z) + 0.23 + 0.47 * rand() ** 2,
      z,
      size,
      size,
      rand() * 6.283,
      0.58 + 0.58 * rand(),
      rand(),
    ]);
  }
  return batch(
    lights,
    shader(
      `
    attribute vec3 origin, info;
    attribute vec2 size;
    varying vec2 q;
    varying float weight;
    void main(){
      float t=time*info.y+info.x;
      vec3 p=origin+vec3(.17*sin(t)+.16*wind(origin),.079*cos(t*1.09),.12*cos(t));
      vec4 eye=viewMatrix*vec4(p,1.);
      eye.xy+=position.xy*size;
      weight=(.19*smoothstep(57.,62.,story)+.81*smoothstep(0.,1.3,story-63.-length(origin.xz-fireflyOrigin.xz)/4.6))*night*vista*(.075+.65*pow(.5+.5*sin(t*1.66+info.z),2.))*smoothstep(3.,8.,-eye.z);
      q=position.xy*2.;
      gl_Position=projectionMatrix*eye;
    }
  `,
      `
    varying vec2 q;
    varying float weight;
    void main(){
      float r=dot(q,q);
      vec3 glow=vec3(1.,.5,.136)*exp(-r*6.)*.46+vec3(1.,.87,.463)*exp(-r*103.)*1.74;
      gl_FragColor=vec4(glow,weight);
    }
  `,
      { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
    ),
  );
}
