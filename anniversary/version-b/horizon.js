import * as T from './vendor/three.module.min.js';
import { seed } from './common.js';

// A shared field of small marks for the sky washes and distant tree line.
export function grain() {
  const rand = seed(987);
  const tex = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 }, () => rand() * 256),
    256,
    256,
    T.RedFormat,
  );
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export const horizon = `
uniform sampler2D grain;
float mark(vec2 p){return texture2D(grain,p/256.).r;}
float brush(vec2 q){
  return .48*mark(q)+.26*mark(q*2.21)+.16*mark(q*5.35)+.1*mark(q*13.41);
}
vec3 valley(vec3 c,vec2 p){
  float x=p.x,y=p.y;
  if(y>.31)return c;
  float tooth=mark(p*vec2(526.,168.))-.5;
  float folds=brush(vec2(x*9.,15.))-.5;
  float far=.142+.046*sin(x*8.6+2.)+.13*folds+.008*tooth;
  float mid=.099+.043*sin(10.*x-1.)-.12*folds+.013*tooth;
  float near=.05+.034*sin(8.*x+2.)+.053*(brush(vec2(x*28.,5.))-.5)+.015*tooth;
  vec3 mist=palette(vec3(.91,.74,.75),vec3(.806,.884,.96),vec3(1.,.656,.478),vec3(.33,.39,.626));
  vec3 ridge=palette(vec3(.223,.329,.418),vec3(.161,.375,.426),vec3(.29,.212,.271),vec3(.046,.107,.215));
  float tint=.21*(brush(p*vec2(46.,21.))-.5);
  c=mix(c,mix(ridge,mist,.66+tint),1.-smoothstep(far-.003,far+.003,y));
  c=mix(c,mix(ridge,mist,.39+tint),1.-smoothstep(mid-.002,mid+.002,y));
  c=mix(c,mix(ridge,mist,.11+tint),1.-smoothstep(near-.002,near+.002,y));
  return mix(c,mist,(.29+.25*dawn)*exp(-sq(y*22.)));
}
vec3 heavens(vec2 p,float stars){
  float y=p.y;
  float low=exp(-sq(y*3.47));
  vec3 zenith=palette(vec3(.41,.524,.763),vec3(.117,.477,.826),vec3(.386,.357,.58),vec3(.016,.043,.139));
  vec3 horizonLight=palette(vec3(1.,.68,.566),vec3(.919,.94,.963),vec3(1.1,.527,.22),vec3(.434,.337,.535));
  vec3 c=mix(zenith,horizonLight,low);
  vec2 q=vec2(p.x-.003*time,y-.18*p.x);
  float wisps=brush(q*vec2(7.,15.));
  float streak=brush(q*vec2(35.,105.)+wisps*2.);
  float edge=wisps+.32*(streak-.5);
  float cloud=smoothstep(.49,.71,edge)*smoothstep(.03,.29,y);
  vec3 white=palette(vec3(1.,.799,.756),vec3(1.,.983,.96),vec3(1.,.636,.461),vec3(.256,.347,.588));
  c=mix(c,white,cloud*(.79-.38*night));
  c+=(streak-.5)*.067;
  float r=length(p-vec2(mix(.312,.139,portrait),.205));
  c+=vec3(1.,.665,.298)*(.53*exp(-r*6.)+.68*exp(-r*47.))*(1.-night-spring-.44*dawn);
  float skyView=smoothstep(68.,76.,story)*(1.-smoothstep(95.,103.,story));
  float clearance=mix(.078,.032,smoothstep(95.,103.,story));
  vec2 moon=p-vec2(mix(.404+.073*skyView,.067,portrait),
    .268+clearance*(1.-portrait)*(1.-skyView)-.022*portrait*skyView);
  moon.x*=.957;
  float m=length(moon);
  float disc=1.-smoothstep(.026,.028,m);
  c+=night*(stars*(1.-cloud*.88)*smoothstep(.11,.25,y)+vec3(.55,.73,1.)*(.43*exp(-15.*m)+.18*exp(-34.*m)));
  c=mix(c,vec3(1.,.951,.864)*(.74+.409*brush(p*116.)),night*disc);
  return valley(c,p);
}
`;
