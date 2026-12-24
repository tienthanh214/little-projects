import * as T from './vendor/three.module.min.js';
import { seed, batch, shader } from './common.js';
import { light } from './light.js';

export function ground(x, z) {
  return (
    0.44 * T.MathUtils.smoothstep(Math.abs(x), 7, 20) * Math.sin(0.205 * x + 0.21 * z) +
    0.29 * Math.exp(-x * x * 0.052 - z * z * 0.047) +
    0.074 * Math.sin(0.74 * x - 0.6 * z) * Math.cos(0.48 * z) +
    0.21 * Math.sin(0.36 * x + 0.21 * z) * Math.min(1, Math.abs(x) * 0.24) -
    0.042
  );
}
const trail = (z) => -1.16 + 0.893 * Math.cos(z * 0.61) + 0.36 * Math.sin(z * 0.32);

// Match both paths painted by the terrain shader. Reserve the shoulders for
// petal spread and wind lean as well as the centre of each flower.
export function pathDistance(x, z) {
  const lane = 2.6 + 0.98 * Math.sin(x * 0.38) + 0.41 * Math.sin(x * 0.73);
  return Math.min(x < -5 ? Math.abs(z - lane) : Infinity, z > 2 ? Math.abs(x - trail(z)) : Infinity);
}
const paint = `
float brushed(vec3 p){
 if(touch.z<.005||story<40.)return 0.;
 vec4 eye=projectionMatrix*viewMatrix*vec4(p,1.);
 vec2 delta=(eye.xy/max(.1,eye.w)-touch.xy)*vec2(aspect,1.);
 return touch.z*exp(-dot(delta,delta)*25.)*(1.-smoothstep(4.,11.,eye.w))*tanh(delta.x*15.);
}
// Long slashes of transmitted light cross the floor in the canopy gaps.
float sun(vec3 p){
 float u=p.x-.68*p.z;
 float breakUp=.103*sin(1.47*p.x+.72*p.z)+.052*cos(p.x*2.2-p.z);
 float stripe=.32*sin(u*1.21+sin(p.z)+.136*sin(time*.43))+.169*sin(u*2.83+.27*sin(time*.57))+breakUp;
 float pool=exp(-sq((p.z-3.)*.19))*1.014;
 float d=length(cameraPosition-p);
 float field=.5+.267*sin(.52*p.x-.193*p.z)+.163*sin(.8*p.x+.671*p.z)+.25*stripe;
 field=mix(field,.64,.42*smoothstep(13.,30.,d));
 field*=smoothstep(1.2,5.3,length(p.xz-vec2(-1.,.5)));
 float foot=mix(.2,1.,smoothstep(.5,2.26,length(p.xz+vec2(.48,.49))));
 return mix(smoothstep(-.15,.8, stripe+pool-.241+breakUp),field,vista)*smoothstep(2.8,9.,d)*foot;
}
float localLight(vec3 p){
 if(night==0.)return 0.;
 float pool=0.;
 for(int i=0;i<3;i++){
   vec2 delta=p.xz-lamps[i].xz;
   pool+=exp(-dot(delta,delta)*2.13);
 }
 return (pool+.67*nightWave(p))*night;
}
vec3 grass(float lit,float value){
 vec3 cool=vec3(.063,.137,.173)+value*vec3(.082,.136,.175);
 vec3 warm=vec3(.484,.231,.122)+value*vec3(.835,.662,.337);
 vec3 moonlit=vec3(.031,.064,.135)+vec3(.156,.273,.363)*value*(.42+.8*lit);
 vec3 blueGreen=vec3(.054,.159,.176)+vec3(.134,.25,.182)*value;
 vec3 leaf=vec3(.253,.398,.176)+vec3(.714,.584,.268)*value;
 vec3 morning=mix(cool,vec3(.212,.28,.217)+value*vec3(.641,.58,.252),lit);
 return palette(morning,mix(blueGreen,leaf,lit),mix(cool,warm,lit),moonlit);
}
`;

function land() {
  const geo = new T.PlaneGeometry(98, 77, 252, 190).rotateX(-Math.PI / 2);
  const points = geo.attributes.position,
    paths = [];
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      z = points.getZ(i) - 4;
    points.setY(i, ground(x, z));
    points.setZ(i, z);
    paths.push(x - trail(z));
  }
  geo.setAttribute('path', new T.Float32BufferAttribute(paths, 1));
  return new T.Mesh(
    geo,
    shader(
      `
   attribute float path;
   varying vec3 pigment;
   ` +
        light +
        paint +
        `
   void main(){
     float lit=sun(position);
     float soil=(1.-smoothstep(.16,.72,abs(path)))*smoothstep(2.,6.,position.z);
     float walk=position.z-2.6-.98*sin(position.x*.38)-.41*sin(position.x*.73);
     soil=max(soil,(1.-smoothstep(.12,.68,abs(walk)))*smoothstep(5.,10.,-position.x));
     vec3 pathColor=mix(vec3(.145,.121,.154)+vec3(.79,.438,.175)*lit*(1.-.62*spring-.57*dawn),vec3(.095,.092,.16),night);
     pigment=atmosphere(mix(grass(lit,.34+.11*vista),pathColor,soil),position);
     pigment=mix(mix(vec3(.086,.157,.131),vec3(.149,.081,.084),smoothstep(6.,10.,story)),pigment,smoothstep(.68,1.19,length(position.xz+vec2(.52,.61))));
     pigment+=reflectedLight(position,vec3(0.,1.,0.))*.32;
     pigment+=caustic(waves(position).z)*.34;
     pigment+=vec3(.167,.087,.023)*localLight(position);
     gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }`,
      `varying vec3 pigment; void main(){ gl_FragColor=vec4(pigment,.08); }`,
    ),
  );
}

// Actual curved blades with broad painted faces. Each tuft leans as a group.
function grasses(rows) {
  return batch(
    rows,
    shader(
      light +
        paint +
        `
   attribute vec3 origin,info;
   attribute vec2 size;
   varying vec3 pigment;
   void main(){
     float t=uv.y;
     vec3 p=origin;
     float intimate=(1.-smoothstep(5.,9.,story))*(1.-smoothstep(.98,3.4,length(origin.xz-vec2(-.52+.21*portrait,-.61))));
     p.y-=intimate*size.y*(.27+.69*(1.-smoothstep(.26,.695,length(origin.xz-vec2(-.52+.21*portrait,-.61)))));
     p+=facing(vec2(position.x*size.x*(1.-t*t)*(.91+.34*t),0.));
     float sway=wind(p)+.65*brushed(origin);
     p.x+=size.y*(info.x*t*(.34+.66*t)+.31*sway*t*t);
     p.y+=size.y*t*(1.-.25*abs(info.x)*t);
     p.z+=size.y*(info.y-.19*sway)*t*t;
     vec3 wave=waves(origin);
     float lit=sun(origin);
     p.xz+=wave.xy*.21*t*t;
     p.y+=wave.z*.09*t;
     pigment=atmosphere(grass(lit,(.287+.437*t)*info.z),p);
     pigment+=reflectedLight(p,vec3(0.))*(.12+.52*t)*info.z;
     pigment+=caustic(wave.z)*(.18+.44*t)*info.z;
     pigment+=vec3(.46,.263,.063)*localLight(origin)*t*info.z;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
      `varying vec3 pigment; void main(){gl_FragColor=vec4(pigment,.08);}`,
      { userData: { segments: 2 } },
    ),
  );
}

// Each little flower and its stem share a curved strip. Below the tip the
// strip tapers to keep the transparent area small as the camera passes.
function wildflowers(rows) {
  const blooms = batch(
    rows,
    shader(
      light +
        paint +
        `
    attribute vec3 origin,info;
    attribute vec2 size;
    varying vec3 petal,stem;
    varying vec2 q;
    varying float variety,angle,shade;
    void main(){
      vec3 wave=waves(origin);
      float open=max(bloomAt(origin),min(1.,wave.z)*.46)+.43*nightWave(origin);
      float front=story-32.74-length(origin.xz)*.334-.32*sin(.8*origin.x+.36*origin.z);
      open=max(open,.78*exp(-sq((front-.62)*1.31)));
      float planted=mix(.02+.98*step(.90,fract(info.x*137.)),1.,smoothstep(-.13,.94,front));
      float width=max(size.x,.0001)*(1.+.41*open)*planted;
      float h=size.y*(.15+.85*planted);
      float reach=min(1.,uv.y*1.5);
      float lift=reach*h+max(0.,uv.y*3.-2.)*width;
      float breeze=wind(origin,.13+.12*info.z)+.6*brushed(origin);
      // Anchor the movement at soil level and carry the stem's lean into the head.
      float lean=info.x+.26*breeze*cos(yaw);
      float a=lean*.59;
      vec2 local=vec2(position.x*width*(.19+.81*reach),lift-h);
      q=local*2./width;
      angle=-a;
      shade=info.z;
      variety=fract(info.z*17.);
      vec3 p=origin+facing(vec2(local.x+lean*h*reach*reach,lift-.11*h*lean*lean*reach));
      p.xz+=vec2(.26*h*sin(yaw)*sin(yaw),-.089)*breeze*reach*reach;
      float lit=sun(origin);
      vec3 cool=info.y<.18?vec3(.303,.48,.611):vec3(.49,.315,.435);
      vec3 warm=info.y<.18?vec3(1.19,1.01,.71):vec3(1.23,.619,.286);
      vec3 moon=info.y<.18?vec3(.39,.55,.753):vec3(.581,.371,.608);
      vec3 pearl=info.y<-.43?vec3(.563,.693,.978):info.y<.17?vec3(1.,.972,.871):info.y<1.18?vec3(1.,.554,.651):vec3(1.,.767,.369);
      vec3 bloom=pearl*mix(.69,1.29,lit)+vec3(.022,.036,.108)*(1.-lit);
      vec3 ink=palette(bloom*.88,bloom,mix(cool,warm,lit),moon*(.57+lit*.52));
      p.xz+=wave.xy*.22*reach*reach;
      p.y+=wave.z*.103*reach;
      stem=atmosphere(grass(lit,.84)+vec3(.072,.081,.004)*(1.-night*.6),p);
      petal=atmosphere(ink*info.z,p);
      petal+=caustic(wave.z)*.46+open*intensity*mix(blush,vec3(1.,.73,.36),variety)*(.21+.38*variety);
      petal+=vec3(.43,.243,.08)*localLight(origin);
      vec3 reflected=reflectedLight(p,vec3(0.));
      stem+=reflected*.32;
      petal+=reflected*(.84+.25*variety);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
      `
    varying vec3 petal,stem;
    varying vec2 q;
    varying float variety,angle,shade;
    void main(){
      float aa=min(.48,fwidth(q.x)*.78);
      float stalk=(1.-smoothstep(.022,.106+aa,abs(q.x)))*step(q.y,0.)*.86;
      if(q.y< -1.2){
        gl_FragColor=vec4(stem,stalk);
        return;
      }
      vec2 p=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*q;
      // Mix cupped buttercups, little daisies and side-on sprays.
      float tilt=.35+.51*variety;
      p.y=(p.y-.187*p.x*p.x)/tilt;
      float a=atan(p.y,p.x+.00001);
      float r=length(p);
      float count=variety<.34?8.:5.;
      float lobe=cos(count*a+shade*19.+.39*sin(a*3.));
      float edge=.647+.158*lobe+.047*sin(a*3.+shade);
      float opacity=1.-smoothstep(edge-.18,edge+.162+aa,r);
      float heart=1.-smoothstep(.083,.225+aa,r);
      vec3 gold=mix(vec3(.988,.627,.215),vec3(.817,.507,.26),night);
      vec3 c=petal*(.91+.126*p.y+.093*lobe+.16*r);
      c=mix(c,gold,heart*.84);
      // Lose some edges in the neighboring pigments. A few catch the light.
      float veil=exp(-r*r*1.82);
      float alpha=opacity*(.58+.34*shade)+.17*veil;
      gl_FragColor=vec4(mix(stem,c,min(1.,alpha*2.)),max(stalk,alpha));
    }`,
      {
        transparent: true,
        depthWrite: false,
        userData: { segments: 3 },
        // Keep the underlying meadow's focus tag when blending a petal.
        blending: T.CustomBlending,
        blendSrc: T.SrcAlphaFactor,
        blendDst: T.OneMinusSrcAlphaFactor,
        blendSrcAlpha: T.ZeroFactor,
        blendDstAlpha: T.OneFactor,
      },
    ),
  );
  blooms.renderOrder = -2;
  return blooms;
}

export function meadow() {
  const rand = seed(258),
    blades = [],
    flowers = [];
  const group = new T.Group();
  const fieldBlades = [],
    fieldFlowers = [];
  for (let i = 0; i < 12300 + 17000; i++) {
    const field = i >= 12300;
    const wide = i % 4 === 0;
    const z = field ? rand() * (wide ? 35 : 18) - 7 : rand() * 32 - 5,
      x = field
        ? -43 + rand() * (wide ? 79 : 31)
        : (rand() - 0.5) * Math.min(36, 5 + (28 - z) * 1.37) - 1;
    if (field && x > -12 && x < 11 && z < 14) continue;
    const road = Math.abs(x - trail(z));
    if (z > 2 && road < 0.15 + rand() * 0.33) continue;
    const bank = Math.sin(x * 1.62 - z * 0.49) + 0.61 * Math.sin(z * 1.6 + x * 0.47);
    const h = ((field ? 0.183 : 0.14) + rand() * 0.24) * (1 + bank * 0.28);
    const hue = Math.sin(x * 0.86 + z * 0.71) + 0.66 * Math.cos(x * 1.4 - z) + rand() * 0.7;
    const y = ground(x, z);
    for (let j = 0; j < 7; j++) {
      const a = rand() * 6.28;
      const bend = 0.184 * Math.sin(x * 0.88 + 0.476 * z);
      (field ? fieldBlades : blades).push([
        x + Math.cos(a) * 0.13,
        y - 0.038,
        z + Math.sin(a) * 0.13,
        0.022 + rand() * 0.036,
        h * (0.47 + rand() * 0.58),
        Math.cos(a) * 0.43 + bend,
        Math.sin(a) * 0.436 - bend,
        0.686 + rand() * 0.378,
      ]);
    }
    if (rand() < (field ? 0.19 : 0.262) + bank * 0.194) {
      for (let j = 0; j < 3; j++) {
        const w = (0.063 + rand() ** 2 * 0.147) * (field ? 1.04 : 1);
        (field ? fieldFlowers : flowers).push([
          x + rand() * 0.42 - 0.21,
          y - 0.018,
          z + rand() * 0.34,
          w,
          h * (0.75 + rand() * 0.71),
          rand() * 0.6 - 0.258,
          hue,
          0.735 + rand() * 0.397,
        ]);
      }
    }
  }
  for (const rows of [flowers, fieldFlowers]) {
    for (let i = rows.length - 1; i >= 0; i--) {
      const [x, , z] = rows[i];
      if (pathDistance(x, z) < 0.79) rows.splice(i, 1);
    }
  }
  const grass = grasses(blades),
    blooms = wildflowers(flowers);
  const field = new T.Group(),
    longGrass = grasses(fieldBlades),
    drifts = wildflowers(fieldFlowers);
  field.add(longGrass, drifts);
  const terrain = land();
  group.add(terrain, grass, blooms, field);
  return {
    group,
    field,
    terrain,
    grass,
    longGrass,
    // Pick the nearest planted wildflower on the bank for the first firefly.
    fireflySource(eyeX, out) {
      let best = Infinity;
      for (const rows of [flowers, fieldFlowers]) {
        for (let i = 0; i < rows.length * 0.46; i++) {
          const [x, y, z, , height] = rows[i];
          const distance = Math.hypot(x - eyeX - 4.8, (z - 2.5) * 1.8, (y + height - 0.72) * 2.5);
          if (distance >= best) continue;
          best = distance;
          out.set(x, y + height, z);
        }
      }
    },
    blooms,
    density(v) {
      longGrass.geometry.instanceCount = Math.floor(v * fieldBlades.length);
      drifts.geometry.instanceCount = Math.floor(v * fieldFlowers.length);
      grass.geometry.instanceCount = Math.floor(v * blades.length);
      blooms.geometry.instanceCount = Math.floor(v * flowers.length);
    },
    clearings() {
      for (const [mesh, rows] of [
        [grass, blades],
        [blooms, flowers],
        [longGrass, fieldBlades],
        [drifts, fieldFlowers],
      ]) {
        const size = mesh.geometry.attributes.size;
        rows.forEach(([x, , z, w, h], i) => {
          let k = T.MathUtils.smoothstep(Math.hypot(x + 0.52, z + 0.58), 0.26, 0.68);
          if (x < -6)
            k *=
              0.13 +
              0.87 *
                T.MathUtils.smoothstep(
                  Math.abs(z - 2.6 - 0.98 * Math.sin(x * 0.38) - 0.41 * Math.sin(x * 0.73)),
                  0.17,
                  0.54,
                );
          size.setXY(i, w * k, h * k);
        });
        size.data.needsUpdate = true;
      }
    },
  };
}
