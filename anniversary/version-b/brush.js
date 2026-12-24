import * as T from './vendor/three.module.min.js';
import { batch, shader, seed } from './common.js';
import { light } from './light.js';

// One dry, broken mark. Its alpha describes the bristles, not the lighting.
function brush() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'),
    rand = seed(951);
  for (let i = 0; i < 92; i++) {
    const a = rand() * Math.PI * 2,
      r = Math.sqrt(rand()) * 51;
    const k = 3 + rand() * 9;
    const tone = Math.round(130 + rand() * 125);
    g.fillStyle = 'rgb(' + tone + ',' + tone + ',' + tone + ')';
    g.beginPath();
    g.ellipse(
      64 + Math.cos(a) * r,
      64 + Math.sin(a) * r,
      k,
      k * (0.36 + 0.47 * rand()),
      -0.65 + rand(),
      0,
      Math.PI * 2,
    );
    g.fill();
  }
  return new T.CanvasTexture(c);
}
let stamp;
export function crowns(rows, cherry) {
  stamp ??= brush();
  return batch(
    rows,
    shader(
      `
    attribute vec3 origin,info;
    #ifdef GROVE
     attribute vec4 site;
    #endif
    attribute vec2 size;
    varying vec2 v;
    varying vec3 day,blue,world;
    varying float dew;
    void main(){
      vec3 p=(modelMatrix*vec4(origin,1.)).xyz;
      vec2 q=position.xy*size;
      #ifdef CHERRY
        float wake=length((origin-vec3(-2.75,3.3,1.3))*vec3(.69,.98,.7));
        #ifdef GROVE
        float age=story-site.w-.18*(p.y-site.y);
        float reach=smoothstep(0.,2.4,age);
        p=mix(site.xyz,p,reach);
        float bud=smoothstep(1.17,2.65,age-.44*info.z);
        float blossom=smoothstep(1.84,3.82,age-.43*info.z);
        q*=bud;
        #else
        float bud=smoothstep(12.42,15.32,story-.117*origin.y-.43*info.z);
        float blossom=smoothstep(17.,19.14,story-.65*wake-.55*info.z);
        q*=bud*(.869+.131*blossom);
        #endif
      #endif
      q=mat2(cos(info.x),sin(info.x),-sin(info.x),cos(info.x))*q;
      p+=facing(q);
      p+=vec3(sin(yaw),0.,cos(yaw))*q.x*sin(info.x*2.1)*.42;
      #ifdef CHERRY
        float toss=wind(p,.18);
        p.x+=toss*(.081+.037*position.y);
        p.y-=.027*toss*(.6+info.z);
      #else
        vec3 anchor=(modelMatrix*vec4(origin,1.)).xyz;
        float breeze=wind(anchor);
        float ripple=sin(1.72*time+anchor.x*1.3+anchor.z*.86+info.z*2.);
        float sway=smoothstep(0.,1.6,anchor.y);
        p.x+=canopyBend(anchor)+(.108*breeze+.035*ripple)*sway;
        p.y+=((.031+.023*position.x)*ripple-.049*breeze)*sway;
      #endif
      world=p;
      v=uv;
      float tint=info.z;
      vec3 eye=normalize(cameraPosition-p);
      float phase=dot(eye,vec3(4.,1.8,2.))+info.z*39.+.62*wind(p)+time*.87;
      dew=magic.x*intensity*step(.914,tint)*pow(max(0.,cos(phase)),10.);
      float value=info.y+.18*position.y+.04*sin(3.*origin.x+origin.z);
      #ifdef CHERRY
        float transmitted=exp(-sq((p.x+3.)*.3)-sq((p.y-3.)*.34));
        float hot=smoothstep(.27,.97,value+transmitted*.19);
        vec3 rose=mix(vec3(.36,.144,.236),vec3(.885,.263,.309),smoothstep(-.1,.59,value));
        day=mix(rose,vec3(1.1,.697,.576),hot)+vec3(.186,.137,.062)*transmitted;
        day+=vec3(.08,.14,.17)*(tint-.5);
        vec3 pink=mix(vec3(.56,.255,.42),vec3(1.025,.583,.673),smoothstep(-.08,.55,value));
        pink=mix(pink,vec3(1.07,.913,.83),hot)+.105*(tint-.5);
        day=mix(day,pink,spring);
        day=mix(day,pink*vec3(.766,.78,.909)+transmitted*vec3(.184,.127,.096),dawn);
        blue=mix(vec3(.215,.176,.366),vec3(1.,.66,.826),hot*.71+value*.24+.065);
        blue+=vec3(.14,.061,.082)*transmitted;
        blue+=vec3(.055,.094,.19)*smoothstep(.61,.95,value);
      #else
        float lit=smoothstep(-.184,.86,value);
        day=mix(vec3(.071,.155,.19),vec3(.225,.41,.395),lit);
        day+=vec3(.37,.17,.051)*exp(-sq((p.y-3.)*.36))*(1.-smoothstep(-3.,9.,p.z));
        day=mix(day,mix(vec3(.083,.185,.219),vec3(.49,.695,.37),lit*lit),spring);
        day=mix(day,mix(vec3(.104,.145,.26),vec3(.362,.541,.52),lit),dawn);
        blue=mix(vec3(.023,.044,.113),vec3(.103,.209,.313),lit);
        vec3 reflected=reflectedLight(world,vec3(0.))*(.12+.23*lit);
        day+=reflected;
        blue+=reflected;
      #endif
      #ifdef CHERRY
        vec3 lightWave=mix(blush,pearl,tint)*throughTree(world)*(.13+.49*max(0.,value));
        lightWave+=reflectedLight(world,vec3(0.))*(.58+.52*tint);
        day=mix(mix(vec3(.052,.207,.18),vec3(.79,.856,.369),smoothstep(-.23,1.,value)),day,blossom);
        lightWave+=pearl*.17*exp(-sq((story-.65*wake-.55*info.z-17.55)*1.46))*(.32+hot);
        #ifdef GROVE
          float variation=.5+.5*sin(site.x*8.3+site.z*7.);
          day=mix(day,vec3(.96,.784,.729),variation*.19)*(.85+.12*variation);
          blue*=vec3(.53,.57,.76)+.16*variation;
          float farGrove=smoothstep(18.,49.,length(cameraPosition-site.xyz));
          day=mix(day,vec3(.82,.77,.86),.405*farGrove);
          blue=mix(blue,vec3(.22,.26,.49),.29*farGrove);
          day+=pearl*.36*exp(-sq((age-2.12)*2.));
        #endif
        blue+=lightWave+pearl*.12*nightWave(world);
        day+=lightWave;
      #endif
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
      light +
        `
    uniform sampler2D mark;
    varying vec2 v;
    varying vec3 day,blue,world;
    varying float dew;
    void main(){
      vec4 stroke=texture2D(mark,v);
      if(stroke.a<.47)discard;
      vec3 pigment=mix(day,blue,night)*(.842+stroke.r*.214);
      vec2 fleck=v-vec2(.37,.64);
      float gleam=exp(-dot(fleck,fleck)*486.)+.19*exp(-dot(fleck,fleck)*62.);
      pigment+=vec3(1.,.88,.68)*dew*gleam;
      gl_FragColor=vec4(atmosphere(pigment,world),1.);
    }`,
      { uniforms: { mark: { value: stamp } }, defines: cherry ? { CHERRY: 1 } : {} },
    ),
  );
}

// Build interlocking volumes of marks around irregular branch tips. Each dab
// has a local exposure from its height and orientation within its own mass.
export function mass(rows, rand, center, radii, count, exposure) {
  const [x, y, z] = center,
    [w, h, d] = radii;
  const tilt = (rand() - 0.5) * 0.52;
  for (let j = 0; j < count; j++) {
    const a = rand() * 6.283,
      t = rand() * 2 - 1,
      r = Math.sqrt(1 - t * t) * (0.64 + rand() * 0.46);
    const u = r * Math.cos(a),
      v = r * Math.sin(a);
    const s = (0.127 + rand() * 0.382) * Math.min(w, h * 1.68);
    const value = exposure + 0.34 * t - 0.126 * u - 0.145 * v + 0.218 * (rand() - 0.5);
    rows.push([
      x + w * u,
      y + h * t + tilt * u * w,
      z + d * v,
      s * 1.39,
      s * (0.61 + 0.47 * rand()),
      tilt + (rand() - 0.5) * 1.28,
      value,
      rand(),
    ]);
  }
}

// Short-lived leaf sprays follow the branch rings through the timelapse.
// This uses the crown's brush texture so the transition to clustered leaves
// can happen while the camera is still inside the tree.
export function tenderLeaves(geometry) {
  const { shoot, uv } = geometry.attributes;
  const rand = seed(109);
  const rows = [];
  for (let i = 0; i < shoot.count; i++) {
    const birth = shoot.getW(i);
    if (uv.getX(i) !== 0 || birth < 6.85 || birth > 14 || rand() > 0.24) continue;
    for (let j = 0; j < 6; j++) {
      const radius = 0.085 + rand() * 0.16;
      rows.push([
        shoot.getX(i),
        shoot.getY(i),
        shoot.getZ(i),
        radius,
        radius * (0.54 + 0.22 * rand()),
        birth,
        j * 2.4 + rand(),
        rand(),
      ]);
    }
  }
  return batch(
    rows,
    shader(
      `
    attribute vec3 origin,info;
    attribute vec2 size;
    varying vec2 v;
    varying vec3 ink;
    void main(){
      float age=story-info.x;
      float open=smoothstep(-.11,.7,age-.18*info.z)*(1.-smoothstep(12.8,15.16,story));
      vec3 p=(modelMatrix*vec4(origin,1.)).xyz;
      float sway=wind(p,.18);
      float a=info.y+.22*sway;
      vec2 axis=vec2(cos(a),abs(sin(a))*.83+.15);
      vec2 leaf=axis*(.34+position.x)*size.x+vec2(-axis.y,axis.x)*position.y*size.y;
      p+=facing(leaf*open);
      p.x+=.054*sway*smoothstep(1.6,5.5,p.y);
      p.z+=cos(a*2.)*open*.085;
      v=uv;
      ink=mix(vec3(.118,.278,.162),vec3(.83,.845,.377),.19+.47*info.z+.23*uv.x);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
      `
    uniform sampler2D mark;
    varying vec2 v;
    varying vec3 ink;
    void main(){
      vec4 stroke=texture2D(mark,v);
      if(stroke.a<.46)discard;
      gl_FragColor=vec4(ink*(.78+.32*stroke.r),1.);
    }`,
      { uniforms: { mark: { value: stamp } } },
    ),
  );
}
