import * as T from './vendor/three.module.min.js';
import { batch, seed, shader } from './common.js';
import { trailPath, pathShader } from './starlight.js';

export const additive = {
  transparent: true,
  depthWrite: false, // Add light without overwriting the meadow focus mask.
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.OneFactor,
  blendSrcAlpha: T.ZeroFactor,
  blendDstAlpha: T.OneFactor,
};
export const glint = `
 varying vec2 q;
 varying vec3 radiance;
 void main(){
   float d=dot(q,q);
   float light=.18*exp(-4.8*d)+1.86*exp(-d*99.);
   float crosslight=exp(-abs(q.x*q.y)*101.)*exp(-d*5.);
   gl_FragColor=vec4(radiance*(light+.58*crosslight),1.);
 }`;

// Sample actual grass clumps. Half the marks float free as pollen.
export function shimmer(blades) {
  const { origin, size, info } = blades.geometry.attributes;
  const rows = [];
  for (let i = 0; i < origin.count; i += 17) {
    rows.push([
      origin.getX(i),
      origin.getY(i),
      origin.getZ(i),
      size.getX(i),
      size.getY(i),
      info.getX(i),
      info.getY(i),
      info.getZ(i),
    ]);
  }
  return batch(
    rows,
    shader(
      `
 attribute vec3 origin,info;
 attribute vec2 size;
 varying vec2 q;
 varying vec3 radiance;
 void main(){
   float id=fract(info.z*91.);
   float t=time*(.54+.48*id)+info.x*47.;
   vec3 p=origin;
   float sway=wind(p);
   vec3 wave=waves(p);
   bool dew=info.y<0.;
   if(dew){
     p+=size.y*vec3(info.x+.31*sway,1.-.25*abs(info.x),info.y-.19*sway);
     p.xz+=wave.xy*.21;
     p.y+=wave.z*.09;
   }else{
     p+=vec3(.34*sin(t)+.41*sway,.53+3.8*id*id+.22*cos(t),.26*cos(t*.72));
     p.y+=wave.z*.32;
   }
   // Each seed wakes once as the front passes its own patch of soil.
   float spray=0.;
   if(magic.y>.001){
     for(int i=0;i<3;i++){
       vec2 delta=origin.xz-drops[i].xy;
       float r=length(delta);
       float age=(time-drops[i].z-r/3.5-.14*id)/(.62+.87*id);
       if(age<=0.||age>=1.)continue;
       if(awakening>=0.&&awakening-time+drops[i].z<1.&&r>2.7) continue;
       float strength=sin(age*3.14159)*(1.-smoothstep(8.,17.,r))*magic.y*drops[i].w;
       if(drops[i].w<1.)strength*=1.-smoothstep(.55,2.12,r);
       if(strength<=spray)continue;
       spray=strength;
       p=origin+vec3(.26*sin(t+age*4.),size.y+.12+age*(.37+.91*id),.17*cos(t+age*4.));
       p.xz+=delta/max(.1,r)*age*.51;
     }
   }
   vec4 eye=viewMatrix*vec4(p,1.);
   float phase=t*1.85+dot(normalize(cameraPosition-p),vec3(2.,.8,1.5))+sway*2.;
   float shine=pow(max(0.,cos(phase)),dew?11.+id*13.:4.+id*5.);
   float strength=(dew?.016:.088)+shine*(dew?1.46:.88)+.32*wave.z;
   vec3 hue=mix(vec3(.89,.948,1.),vec3(1.,.58,.71),.5+.5*sin(phase*.56+id*6.));
   hue=mix(hue,vec3(1.,.819,.506),dew?.21:.72);
   float pearlShift=shine*.54*pow(.5+.5*sin(phase*.73+id*11.),3.);
   hue=mix(hue,vec3(.78,.705,1.),pearlShift);
   float dusk=smoothstep(49.,59.,story)*(1.-.57*smoothstep(63.,68.,story));
   strength*=1.-dusk*(dew?.47:.84);
   radiance=hue*strength*magic.x*intensity*(dew?1.:.71)*smoothstep(.9,3.3,-eye.z)*(1.-smoothstep(19.,41.,-eye.z))*(.89-night*.15);
   q=position.xy*2.;
   float a=info.x+.22*sway;
   q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
   radiance+=mix(vec3(.52,.93,1.),vec3(1.,.75,.47),id)*spray*intensity*(.24+shine)*smoothstep(.75,2.,-eye.z);
   float bokeh=1.-smoothstep(1.3,3.7,-eye.z);
   radiance*=1.-.75*bokeh;
   eye.xy+=position.xy*(1.+bokeh*2.6)*(.062+.145*shine+.094*spray+.045*id)*clamp(-eye.z*.13,.4,1.69);
   gl_Position=projectionMatrix*eye;
 }`,
      glint,
      additive,
    ),
  );
}

// Two travelling comets share a path function with their filaments.
// The tail broadens and drifts away from the spine as it cools.
export function stardust(recital = false, flowers = null) {
  const rand = seed(192);
  const rows = [];
  for (let i = 0; i < 4400; i++) {
    const core = i % 5 === 0;
    rows.push([rand(), rand(), rand(), rand(), rand(), i % 2, core ? 1 : 0, rand()]);
  }
  const path = trailPath(recital);
  const source =
    pathShader +
    `
 uniform float flight;
 uniform bool recital;
 float gather(){return smoothstep(1.3,4.2,flight)*(1.-smoothstep(6.8,9.4,flight));}
 vec3 ink(float side){return mix(vec3(1.,.665,.219),vec3(1.,.321,.496),side);}
 `;
  const clock = { value: recital ? 0 : 1.16 };
  const opts = {
    ...additive,
    uniforms: { course: { value: path.points }, flight: clock, recital: { value: recital } },
  };
  const dust = batch(
    rows,
    shader(
      source +
        `
  attribute vec3 origin,info,sourcePoint;
  attribute vec2 size;
  varying vec2 q;
  varying vec3 radiance;
  void main(){
    float side=info.x;
    float age=recital?origin.x:fract(origin.x+flight*.071);
    float u=age*(recital?.515:.69);
    vec3 p=arc(u,side);
    float spin=origin.z*6.283+flight*.61;
    float spread=(.076+age*.98)*origin.y*origin.y*(1.-info.y*.84);
    p+=vec3(sin(spin),cos(spin),sin(spin*2.))*spread;
    p.y-=age*age*size.y*.54;
    p.x+=age*.22*wind(p);
    float twinkle=.23+.77*pow(.5+.5*cos(flight*3.7+size.x*78.),3.);
    float fade=(1.-smoothstep(.16,1.,age))*smoothstep(0.,.035,age);
    if(recital){
      float start=size.x*1.56;
      float rise=smoothstep(start,start+2.31,flight);
      float gatherAt=smoothstep(.68+start,3.26+start,flight);
      float free=smoothstep(6.1+origin.z*.86,10.25,flight);
      vec3 source=sourcePoint;
      source+=rise*vec3(.53*sin(spin),.67+1.85*origin.z,.57*cos(spin));
      p=mix(source,p,gatherAt);
      p+=free*vec3(4.6*sin(spin+.45*flight)-2.3,4.4*size.x-1.6,4.*cos(spin)-.91);
      fade=mix(.43,fade,gatherAt)*smoothstep(start,start+.75,flight)*(1.-smoothstep(7.55+size.y*2.,11.,flight));
    }
    vec4 eye=viewMatrix*vec4(p,1.);
    float width=(.055+.241*pow(info.z,4.))*(.71+twinkle*.59);
    eye.xy+=position.xy*width*clamp(-eye.z/15.,.63,2.3);
    q=position.xy*2.;
    radiance=ink(side)*(recital?1.:magic.z)*intensity*twinkle*fade*(.76+.94*size.x)*smoothstep(1.2,4.,-eye.z);
    gl_Position=projectionMatrix*eye;
  }`,
      glint,
      opts,
    ),
  );
  if (recital) {
    // Launch from real painted flower heads close to the cherry.
    const { origin, size, info } = flowers.geometry.attributes;
    const heads = [];
    for (let i = 0; i < origin.count; i++) {
      const x = origin.getX(i),
        z = origin.getZ(i);
      if (Math.hypot(x + 1.2, z - 2.1) > 6.5 || z < 0.4) continue;
      heads.push([x + info.getX(i) * size.getY(i), origin.getY(i) + size.getY(i), z]);
    }
    const points = rows.flatMap(() => heads[Math.floor(rand() * heads.length)]);
    dust.geometry.setAttribute(
      'sourcePoint',
      new T.InstancedBufferAttribute(new Float32Array(points), 3),
    );
  }
  const ribbons = batch(
    Array.from({ length: 8 }, (_, i) => [i % 2, Math.floor(i / 2), 0, 0, 0, 0, 0, 0]),
    shader(
      source +
        `
   attribute vec3 origin;
   varying vec3 color;
   varying vec2 v;
   void main(){
     float age=uv.y,side=origin.x,k=origin.y;
     float u=age*.39;
     vec3 p=arc(u,side);
     p.y+=k*.046*sin(21.*u+flight*.37+k);
     p.x+=k*.053*cos(17.*u+k);
     vec4 eye=viewMatrix*vec4(p,1.);
     vec2 dir=(mat3(viewMatrix)*(arc(u-.007,side)-arc(u+.007,side))).xy;
     vec2 perp=normalize(vec2(-dir.y,dir.x));
     eye.xy+=perp*position.x*(k==0.?.194:.062)*clamp(-eye.z/14.,.73,2.);
     v=vec2(position.x*2.,age);
     color=ink(side)*(recital?gather():magic.z)*intensity*(k==0.?1.:.54)*smoothstep(1.2,4.,-eye.z);
     gl_Position=projectionMatrix*eye;
   }`,
      `varying vec3 color;varying vec2 v;
   void main(){
     float line=.16*exp(-v.x*v.x*4.)+.58*exp(-v.x*v.x*69.);
     gl_FragColor=vec4(color*line*smoothstep(0.,.057,v.y)*(1.-smoothstep(.05,1.,v.y)),1.);
   }`,
      { ...opts, userData: { segments: 144 }, side: T.DoubleSide, forceSinglePass: true },
    ),
  );
  const group = new T.Group();
  group.add(dust, ribbons);
  return { group, clock, dust, path };
}
