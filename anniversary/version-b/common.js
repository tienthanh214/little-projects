import { weather, windShader } from './wind.js';
import * as T from './vendor/three.module.min.js';
import { starlight, illumination } from './starlight.js';

export function seed(start) {
  return () => (start = (Math.imul(start, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export const globals = {
  ...starlight,
  weather,
  attraction: { value: new T.Vector4(0, 0, 0, -100) },
  fireflyOrigin: { value: new T.Vector3() },
  wish: { value: new T.Vector3(0, 0, -100) },
  story: { value: -5 },
  // Dew, ripple, continuous stardust and petal illumination.
  magic: { value: new T.Vector4(0, 0, 0, 0) },
  awakening: { value: -1 },
  intensity: { value: 1 },
  drops: { value: Array.from({ length: 3 }, () => new T.Vector4(0, 0, -100, 1)) },
  time: { value: 0 },
  night: { value: 0 },
  dawn: { value: 0 },
  spring: { value: 0 },
  vista: { value: 0 },
  yaw: { value: 0 },
  pitch: { value: 0 },
  lamps: { value: [new T.Vector3(), new T.Vector3(), new T.Vector3()] },
  aspect: { value: 1 },
  touch: { value: new T.Vector3() },
  portrait: { value: 0 },
};

const header = `
uniform float story, time, night, dawn, spring, aspect, portrait, vista, yaw, pitch;
uniform vec3 lamps[3],fireflyOrigin;
uniform vec4 drops[3];
float nightWave(vec3 p){
  if(story<60.||story>76.)return 0.;
  float r=length(p.xz-fireflyOrigin.xz);
  float lag=story-63.-r/4.6;
  float source=(1.-smoothstep(.1,1.12,r))*smoothstep(60.,61.86,story)*(1.-smoothstep(63.,64.,story));
  return source+smoothstep(-.24,1.12,lag)*(1.-smoothstep(1.12,3.46,lag));
}
uniform vec4 magic;
uniform float intensity,awakening;
${illumination}
const vec3 pearl=vec3(1.,.752,.39);
const vec3 blush=vec3(1.,.385,.552);
float throughTree(vec3 p){
  if(awakening<0.||awakening>5.4)return 0.;
  float d=length(vec3(p.x*.78,p.y,p.z*.78));
  float dt=awakening-.36-d*.346;
  return exp(-dt*dt*4.1)*intensity;
}
float bloomAt(vec3 p){
  if(awakening<5.)return 0.;
  float t=awakening-5.34-length(p.xz-vec2(-1.2,2.1))/3.5;
  return smoothstep(-.22,.27,t)*(1.-smoothstep(.61,2.74,t));
}
// xy is horizontal displacement, z is the light caught by the wave crests.
vec3 waves(vec3 p){
  vec3 sum=vec3(0.);
  if(magic.y<.001)return sum;
  for(int i=0;i<3;i++){
    float age=time-drops[i].z;
    if(age<0.||age>6.)continue;
    vec2 d=p.xz-drops[i].xy;
    float r=length(d);
    float u=r-3.5*age;
    if(u>1.6||u< -5.)continue;
    u+=.075*sin(2.4*p.x+.8*p.z)+.065*cos(2.*p.z);
    float amp=drops[i].w*(1.-smoothstep(2.6,6.,age))*smoothstep(0.,.19,age);
    if(drops[i].w<1.)amp*=1.-smoothstep(.73,2.84,r);
    // The first pulse stays at the roots. Only the petal landing
    // sends energy out across the whole field.
    if(awakening>=0.&&awakening-age<1.)amp*=1.-smoothstep(.65,3.4,r);
    float crest=exp(-6.*u*u)+.52*exp(-8.*(u+1.31)*(u+1.31))+.22*exp(-6.*(u+2.5)*(u+2.5));
    sum+=amp*vec3(d/max(.1,r)*cos(3.1*u)*exp(-.51*u*u),crest);
  }
  return sum*magic.y*sqrt(intensity);
}
vec3 caustic(float power){
  vec3 tint=mix(vec3(.48,.89,1.),blush,smoothstep(.34,1.,power));
  return mix(tint,pearl,awakening<0.?.29:.67)*power*(.73+.18*night);
}
vec3 palette(vec3 morning,vec3 noon,vec3 evening,vec3 blue){
  return morning*dawn+noon*spring+evening*max(0.,1.-dawn-spring-night)+blue*night;
}
vec3 facing(vec2 offset){
  return vec3(cos(yaw)*offset.x,offset.y,-sin(yaw)*offset.x);
}
uniform vec3 touch,wish;

${windShader}
float sq(float x) { return x*x; }
`;

export function shader(vertex, fragment, options = {}) {
  const { uniforms, ...rest } = options;
  return new T.ShaderMaterial({
    uniforms: { ...globals, ...uniforms },
    vertexShader: header + vertex,
    fragmentShader: header + fragment,
    ...rest,
  });
}

// Instance one strip per blade, brush mark or particle from a shared attribute layout.
export function batch(rows, material) {
  const g = new T.InstancedBufferGeometry().copy(
    new T.PlaneGeometry(1, 1, 1, material.userData.segments || 1),
  );
  const data = new Float32Array(rows.flat());
  const buffer = new T.InstancedInterleavedBuffer(data, 8);
  g.setAttribute('origin', new T.InterleavedBufferAttribute(buffer, 3, 0));
  g.setAttribute('size', new T.InterleavedBufferAttribute(buffer, 2, 3));
  g.setAttribute('info', new T.InterleavedBufferAttribute(buffer, 3, 5));
  g.instanceCount = rows.length;
  const mesh = new T.Mesh(g, material);
  mesh.frustumCulled = false;
  return mesh;
}
