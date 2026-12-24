import * as T from './vendor/three.module.min.js';
import { shader, seed, batch } from './common.js';
import { additive, glint } from './sparkles.js';
import { portrait } from './portrait.js';
// The heart is composed in angular space. Its threads leave the crown and
// return to the projected positions of individual buds on the garden path.
export async function celestial(targets) {
  const print = await portrait(targets).catch((error) => {
    console.error('Could not prepare the particle portrait:', error);
    return new T.Group();
  });
  const rand = seed(413),
    group = new T.Group(),
    count = 17200;
  const stream = batch(
    Array.from({ length: count }, (_, i) => [
      rand(),
      rand(),
      rand(),
      rand(),
      rand(),
      i % 2,
      rand(),
      rand(),
    ]),
    shader(
      `
 attribute vec3 origin,info;
 attribute vec2 size;
 varying vec2 q;
 varying vec3 radiance;
 uniform vec3 buds[${targets.length}];
 uniform vec3 meteor;
 vec2 screenPoint(vec3 p){
   vec4 v=projectionMatrix*viewMatrix*vec4(p,1.);
   return v.xy/max(.1,v.w)*.5;
 }
 void main(){
   float u=origin.x,phase=origin.y*6.283,j=origin.z,side=info.x*2.-1.;
   float swirl=phase+time*(.42+.48*size.x);
   float beat=.17+.83*pow(.5+.5*sin(time*(1.2+info.z*3.)+phase*9.),3.);
   vec3 tint=mix(vec3(1.,.536,.127),vec3(1.,.145,.327),info.x);
   tint=mix(tint,vec3(1.,.88,.61),size.y*size.y*.73);
   float magnitude=(.005+.022*pow(info.y,5.)+.012*size.x)*mix(1.24,.86,portrait);

   vec2 span=vec2(min(.97/aspect,.853),min(.549,.715*aspect))*(1.+.006*sin(time*2.02));
   vec2 mid=vec2(0.,.168);
   vec2 point; float energy;
   if(info.y<.068){
     float since=time-meteor.z;
     float k=since-u*.48;
     point=meteor.xy+vec2(-.63/aspect,-.27)*k;
     energy=smoothstep(0.,.14,k)*(1.-smoothstep(.41,1.,k))*(1.-u)*.39;
     magnitude=.004+.012*(1.-u);
   }else{
     float draw=smoothstep(71.4,79.,story);
     float follow=smoothstep(69.+j*2.,74.3+u*3.1,story);
     float v=min(u,draw);
     float a=3.141593*(1.-v);
     vec2 curve=vec2(side*pow(max(0.,sin(a)),3.)*.5,(13.*cos(a)-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a)+2.5)/29.);
     float radius=.002+.072*pow(j,4.);
     float lace=sin(a*9.+time*.91+info.x*1.8);
     vec2 filament=vec2(cos(swirl),sin(swirl))*(radius+.004*beat);
     filament+=.008*vec2(sin(12.*a+time*.8),lace)*sign(info.z-.5);
     point=mid+span*(curve+filament);
     float head=exp(-abs(draw-u)*35.)*(1.-smoothstep(.94,1.,draw));
     energy=(.17+.74*beat)*(.64+head*1.64)*(1.-.68*j);
     energy*=1.-smoothstep(draw,draw+.014,u);
     float reply=story-78.8-(1.-u)*1.64;
     energy*=1.+.57*exp(-sq(reply*3.6));
     energy*=1.+.065*sin(time*1.41)*smoothstep(82.,86.,story);
     if(info.y>.80){
       // Two loose, tilted orbits and the halo of escaped embers.
       float b=6.283*u+time*.23;
       vec2 orbit=vec2(.713*cos(b),.28*sin(b)+.085*cos(b)*side);
       point=mid+span*(orbit+filament*1.65);
       energy=(.15+.66*beat)*smoothstep(73.,78.6,story)*(.42+.52*sin(b*3.+time*.76));
       energy=max(0.,energy)*(1.-.29*smoothstep(81.,86.,story));
       if(info.y>.962){
         point=vec2(origin.y-.5,j-.5);
         energy=beat*.78*smoothstep(72.,77.,story);
       }
     }
     vec2 root=screenPoint(vec3(0.,6.55,0.));
     vec2 climb=mix(screenPoint(vec3(-10.-9.*size.y,.56,side*6.*j)),root,follow);
     climb+=vec2(side*.13*sin(follow*7.+phase*.31)/aspect,.09*sin(phase+time))*sin(follow*3.14159);
     float launch=smoothstep(70.15+u*3.1,74.43+u*4.,story);
     point=mix(climb,point,launch);
     energy=mix(.39*beat*smoothstep(69.+u*2.,71.+u*2.,story),energy,launch);
     vec3 destination=buds[int(floor(min(info.z,.999999)*float(${targets.length})))];
     float arrival=98.53+abs(destination.x)*.081+.48*sin(destination.z*.87+destination.x*.37);
     float fall=smoothstep(94.73+u*1.64,arrival+.44*j,story);
     vec2 bud=screenPoint(destination);
     bud+=vec2((j-.5)*.035/aspect,(size.y-.5)*.043);
     if(j>.62)bud=vec2((origin.y-.5),-.29-.24*size.x);
     point=mix(point,bud,fall)+sin(fall*3.14159)*vec2(.09*sin(phase+fall*5.)/aspect,.16*(size.x-.44));
     energy*=1.-smoothstep(.84,1.,fall);
     if(info.y>.75&&info.y<.8){
       float burst=story-78.57;
       float pulse=smoothstep(-.19,.28,burst)*(1.-smoothstep(.28,2.24,burst));
       vec2 ripple=vec2(cos(phase),sin(phase))/vec2(aspect,1.);
       vec2 center=mid+span*vec2(0.,.259);
       point=mix(point,center+ripple*max(.0,burst)*(.071+.072*size.y),smoothstep(78.1,78.6,story));
       energy=mix(energy,.42*beat*pulse,smoothstep(78.1,78.6,story));
     }
   }
   // Let the arc pass behind the faces as the portrait resolves.
   float reserve=1.-smoothstep(.124,.246,length((point-mid)*vec2(aspect,.75)));
   energy*=1.-(info.y>.8?.93:.26)*reserve*smoothstep(81.,85.,story)*(1.-smoothstep(94.,97.,story));
   q=position.xy*2.;
   // One ember leaves the heart and writes a tail down to the envelope.
   if(info.y<.068)energy*=.23;
   else if(info.y>.966&&story>89.){
     float trail=u*.79;
     float clock=story-trail;
     float descent=smoothstep(89.,94.,clock);
     vec2 letterPoint=vec2(.075*sin((clock-89.)*2.)*sin(descent*3.14159),.11-mix(.43,.42,portrait)*descent);
     point=letterPoint+vec2(.035*cos(swirl)/aspect,.04*sin(swirl))*(.1+u);
     tint=vec3(1.,.64,.247);
     energy=.245*(1.-u)*beat*smoothstep(89.,90.2,clock)*(1.-smoothstep(93.35,94.56,story));
     magnitude*=.88;
   }
   gl_Position=vec4(2.*(point+position.xy*magnitude*vec2(1./aspect,1.)),0.,1.);
   radiance=tint*energy*mix(1.78,.95,portrait);
 }`,
      glint,
      {
        ...additive,
        depthTest: false,
        uniforms: { buds: { value: targets }, meteor: { value: new T.Vector3(0, 0, -20) } },
      },
    ),
  );
  stream.renderOrder = 8;
  group.add(stream, print);
  const star = stream.material.uniforms.meteor.value;
  function shoot(x, y, time) {
    star.set(x, y, time);
  }
  function update(t, prev, time) {
    if (prev < 77 && t >= 77 && t < 78) shoot(0.46, 0.406, time);
    if (prev < 86 && t >= 86 && t < 87) shoot(-0.22, 0.45, time);
    group.visible = (t >= 69 && t < 103) || time - star.z < 1.5;
    print.visible = t >= 78.31 && t < 103;
  }
  return {
    group,
    update,
    shoot,
    density: (f) => (stream.geometry.instanceCount = Math.round(count * (0.28 + 0.72 * f))),
  };
}
