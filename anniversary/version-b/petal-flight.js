import { batch, shader, seed } from './common.js';
// The breeze picks up a single petal. Its companions spiral down to the
// exact world point used by the widening flower wave.
export function flight() {
  const random = seed(137);
  const petals = batch(
    Array.from({ length: 540 }, (_, i) => [
      i ? random() : 0,
      random(),
      random(),
      i ? 0.039 + random() * 0.097 : 0.216,
      0,
      random(),
      random(),
      random(),
    ]),
    shader(
      `
 attribute vec3 origin,info;
 attribute vec2 size;
 varying vec2 v; varying float fade,hue;
 void main(){
   float wait=origin.x*3.;
   float f=smoothstep(27.+wait,34.+wait,story);
   float a=info.x*6.28+f*6.;
   vec3 p=mix(vec3(-2.75,3.46,1.3),vec3(-1.2,.32,2.1),f);
   p+=sin(3.14159*f)*vec3(-1.92+1.57*sin(f*6.2),1.29*sin(f*4.43),5.36);
   p+=origin.x*vec3(2.*sin(a),cos(a)*.68,sin(a*.8));
   // Keep the leading curl in the narrower portrait field of view.
   p.x+=portrait*(1.-f)*1.07+portrait*1.26*sin(f*3.14159);
   p+=vec3(.21,-.05,.34)*sin(f*3.14159)*wind(p);
   float spin=time*1.36+info.y*6.28;
   vec2 q=position.xy*size.x*vec2(1.,.53+.36*cos(a));
   p+=facing(mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*q);
   v=position.xy*2.;hue=info.z;
   fade=smoothstep(27.+wait,27.7+wait,story)*(1.-smoothstep(33.9+wait,34.6+wait,story));
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
      `varying vec2 v;varying float fade,hue;
 void main(){float d=length(vec2(v.x,v.y+.29*v.x*v.x));gl_FragColor=vec4(mix(vec3(1.,.38,.5),vec3(1.,.94,.677),hue*.62+d*.46),fade*(1.-smoothstep(.61,1.,d)));}`,
      { transparent: true, depthWrite: false },
    ),
  );
  return petals;
}
