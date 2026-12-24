import * as T from './vendor/three.module.min.js';
import { shader } from './common.js';

// Cup-shaped petals, each swept outwards along a curved midrib.
export function corolla(index) {
  const geometry = new T.BufferGeometry(),
    vertices = [],
    colors = [],
    faces = [];
  // A slight roll along each rim, with an indentation at the petal tip.
  const tint = [
    [1, 0.614, 0.707],
    [1, 0.749, 0.506],
    [0.845, 0.679, 0.94],
  ][index % 3];
  const rows = 14,
    cols = 14;
  for (let petal = 0; petal < 5; petal++) {
    const angle = (petal * 2 * Math.PI) / 5 + index * 0.53;
    const span = 0.483 + 0.066 * Math.sin(3.4 * petal + index);
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      for (let j = 0; j <= cols; j++) {
        const s = (2 * j) / cols - 1;
        const lip = 0.035 * Math.sin(s * 6 + angle) - 0.086 * Math.exp(-45 * s * s);
        const r = span * t * (1 + (lip - 0.29 * s * s) * t * t);
        const across = (0.58 + 0.076 * Math.sin(index + petal)) * span * s * Math.sin(2.82 * t) ** 0.72;
        const y =
          (0.225 + 0.098 * Math.sin(angle * 2)) * t -
          0.127 * t ** 3 +
          0.073 * s * s * t +
          0.025 * Math.sin(s * 4 + angle) * t * t;
        const n = vertices.length / 3;
        vertices.push(
          r * Math.cos(angle) - across * Math.sin(angle),
          y,
          r * Math.sin(angle) + across * Math.cos(angle),
        );
        colors.push(s, t, 0.055 * Math.cos(2 * angle));
        if (i && j) faces.push(n - cols - 2, n - 1, n, n - cols - 2, n, n - cols - 1);
      }
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('petal', new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  const head = new T.Group();
  const bloom = (head.userData.bloom = { value: 1 });
  const warmth = (head.userData.warmth = { value: 0 });
  const release = (head.userData.release = { value: -20 });
  const petals = new T.Mesh(
    geometry,
    shader(
      `
   attribute vec3 petal;
   uniform float bloom;
   varying vec3 v,spillColor;
   void main(){
     v=petal;
     float curl=(1.-smoothstep(0.,1.,bloom+petal.z*3.))*petal.y;
     vec3 point=position;
     point.xz*=1.-.82*curl;
     point.y+=.354*curl;
     spillColor=reflectedLight((modelMatrix*vec4(position,1.)).xyz,vec3(0.));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
   }`,
      `
   uniform vec3 tint;
   uniform float warmth;
   varying vec3 v,spillColor;
   void main(){
     float s=v.x,t=v.y;
     float rib=pow(.5+.5*sin(36.*s+sin(5.*t+s*4.)),6.)*.136;
     float rim=smoothstep(.86,1.,max(abs(s),t));
     float vein=.5+.5*sin(s*42.+4.*sin(t*2.+s));
     vec3 c=tint*(.63+.21*t+v.z)+vec3(.14,.231,.21)*(abs(s)*.32+t*t*.45+rib);
     c+=vec3(.07,.04,.055)*vein*smoothstep(.1,.64,t);
     c=mix(c,vec3(1.,.824,.469),1.-smoothstep(.02,.39,t));
     c+=vec3(.26,.196,.19)*(rim+rib);
     float angle=sin(time*1.19+v.z*23.+yaw*1.8);
     float gleam=exp(-sq(9.*(s-.74*angle+.41*t)))*rim*t;
     c+=mix(vec3(.16,.18,.29),pearl*.35,.5+.5*angle)*gleam;
     c+=pearl*warmth*(.23*(1.-t)+.07*rim);
     gl_FragColor=vec4(c+spillColor*(.26+.44*t),.955-.225*t);
   }`,
      {
        uniforms: { bloom, warmth, tint: { value: new T.Vector3(...tint) } },
        side: T.DoubleSide,
        transparent: true,
        forceSinglePass: true,
      },
    ),
  );
  head.add(petals);
  const gold = new T.MeshBasicMaterial({ color: 0xffbd4e });
  const tips = new T.InstancedMesh(new T.SphereGeometry(0.019, 7, 5), gold, 13);
  const filaments = [];
  for (let j = 0; j < 13; j++) {
    const angle = j * 2.4;
    const r = 0.057 + (0.081 * j) / 13;
    const end = new T.Vector3(
      Math.cos(angle) * r,
      0.235 + 0.058 * Math.sin(j * 11),
      Math.sin(angle) * r,
    );
    tips.setMatrixAt(j, new T.Matrix4().makeTranslation(...end.toArray()));
    filaments.push(new T.Vector3(0, 0, 0), end);
  }
  head.add(
    tips,
    new T.LineSegments(
      new T.BufferGeometry().setFromPoints(filaments),
      new T.LineBasicMaterial({ color: 0xffb648 }),
    ),
  );
  const halo = new T.Mesh(
    new T.PlaneGeometry(2.55, 2.55),
    shader(
      `
 varying vec2 p;varying float phase;
 void main(){
   p=position.xy;
   phase=dot(modelMatrix[3].xz,vec2(3.1,2.4));
   vec4 v=modelViewMatrix*vec4(0.,.09,0.,1.);
   v.xy+=p*length(modelMatrix[0].xyz);
   // Lift the glow toward the lens along the same ray as its center.
   v.xyz*=.91;
   gl_Position=projectionMatrix*v;
 }`,
      `
 varying vec2 p;varying float phase;
 uniform float warmth,release;
 void main(){
   float r=length(p);
   float power=.78+.22*sin(time*1.37+phase);
   float glow=power*((.26+.18*night)*exp(-5.9*r)+.66*exp(-108.*r*r));
   glow+=warmth*(.72*exp(-23.*r*r)+.126*exp(-3.1*r*r));
   for(int i=0;i<7;i++){
     float a=float(i)*2.4+time*.38+phase;
     vec2 delta=p-vec2(.58*cos(a),.42*sin(a*1.42)+.18);
     float up=clamp((time-release-.067*float(i))*.69,0.,1.);
     vec2 pollen=delta-vec2(0.,up*.81);
     glow+=.7*sin(up*3.14159)*exp(-dot(pollen,pollen)*780.);
     glow+=(.08+.97*pow(.5+.5*sin(a*3.+time*.44),5.))*(exp(-dot(delta,delta)*2760.)+.16*exp(-dot(delta,delta)*197.));
   }
   gl_FragColor=vec4(vec3(1.,.701,.338),glow);
 }`,
      {
        uniforms: { warmth, release },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      },
    ),
  );
  halo.renderOrder = 2;
  head.add(halo);
  return head;
}
