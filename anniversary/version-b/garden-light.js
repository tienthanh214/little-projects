import * as T from './vendor/three.module.min.js';
import { batch, globals, seed, shader } from './common.js';
import { ground } from './meadow.js';
import { additive } from './sparkles.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function gardenLight(camera, awaken) {
  const clock = globals.time;
  const sites = Array.from({ length: 2 }, () => new T.Vector4(0, 0, 0, -100));
  const airborne = new T.Vector2();
  const ray = new T.Raycaster(), screen = new T.Vector2(), point = new T.Vector3();
  const rand = seed(6021);
  let next = 0, last = -100;
  const mesh = batch(
    sites.flatMap((_, slot) => Array.from({ length: 29 }, (_, i) => [
      slot, rand() * 6.283, rand(), i < 8 ? 1 : 0, rand(), rand(), rand(), rand(),
    ])),
    shader(
      `
      uniform vec4 sites[2];
      uniform vec2 airborne;
      attribute vec3 origin,info;
      attribute vec2 size;
      varying vec2 q;
      varying vec3 radiance;
      varying float kind;
      void main(){
        vec4 site=sites[int(origin.x)];
        float age=time-site.w;
        float u=clamp((age-info.x*.29)/(1.12+info.y*.73),0.,1.);
        float angle=origin.y+u*(1.15+info.z);
        float radius=(.12+origin.z*.51)+u*(.37+info.y*.54);
        vec3 p=site.xyz+vec3(cos(angle)*radius,.15+info.y*.24+sin(1.99*u)*(.36+origin.z*.81),sin(angle)*radius);
        p.x+=wind(p)*u*.27;
        p.y-=size.x*u*.19;
        float life=smoothstep(0.,.15,u)*(1.-smoothstep(.52,1.,u));
        float petal=step(.5,size.x);
        if(airborne[int(origin.x)]>.5){
          // Approach on a loose spiral, hover briefly, then peel away on the breeze.
          float pull=smoothstep(.0,.46,u)*(1.-smoothstep(.57,1.,u));
          float spin=origin.y+u*(1.72+1.7*origin.z);
          float reach=mix(.58+1.28*info.z,.04+.18*info.y,pull);
          vec2 flutter=vec2(cos(spin),sin(spin)*.81)*reach;
          flutter.y+=.086*sin(time*2.1+origin.y)+.48*smoothstep(.58,1.,u);
          p=site.xyz+facing(flutter);
          p.x+=.38*(size.y-.5);
          petal=0.;
          life*=.55+.45*pull;
        }
        kind=petal;
        vec2 shape=position.xy*mix(.025+.078*size.y,.127+.064*size.y,petal);
        if(airborne[int(origin.x)]>.5) shape*=2.5;
        float spin=5.*u+origin.y;
        shape.y*=mix(1.,.42+.4*abs(cos(spin*1.4)),petal);
        p+=facing(mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*shape);
        q=2.*position.xy;
        vec3 color=mix(pearl,blush,.76*petal+.24*origin.z);
        radiance=color*life*mix(.86,1.34,.5+.5*sin(age*4.+origin.y));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      `
      varying vec2 q;
      varying vec3 radiance;
      varying float kind;
      void main(){
        float d=dot(q,q);
        float star=.27*exp(-4.8*d)+1.36*exp(-90.*d)+.43*exp(-abs(q.x*q.y)*93.-5.*d);
        vec2 curve=vec2(q.x+.31*q.y*q.y,q.y);
        float edge=length(curve*vec2(1.46,.91))+.21*max(0.,-q.y);
        float pigment=(1.-smoothstep(.52,.97,edge))*(.42+.38*smoothstep(-.3,.65,q.x));
        gl_FragColor=vec4(radiance*mix(star,pigment,kind),1.);
      }`,
      { ...additive, uniforms: { sites: { value: sites }, airborne: { value: airborne } } },
    ),
  );
  mesh.visible = false;

  function tap(x, y) {
    if (clock.value - last < 0.55) return;
    if (reduced.matches) return;
    ray.setFromCamera(screen.set(x, y), camera);
    const downward = ray.ray.direction.y < -0.06;
    // Locate a nearby patch of the actual meadow, including its slopes.
    for (let distance = 1.45; downward && distance <= 12; distance += 0.32) {
      ray.ray.at(distance, point);
      const floor = ground(point.x, point.z);
      if (point.y > floor + 0.12) continue;
      if (point.x < -36 || point.x > 0 || point.z < -5.5 || point.z > 9) break;
      airborne.setComponent(next, 0);
      sites[next].set(point.x, floor, point.z, clock.value);
      next = (next + 1) % sites.length;
      last = clock.value;
      awaken(point.x, point.z);
      return;
    }
    ray.ray.at(4.3, point);
    airborne.setComponent(next, 1);
    sites[next].set(point.x, point.y, point.z, clock.value);
    globals.attraction.value.copy(sites[next]);
    next = (next + 1) % sites.length;
    last = clock.value;
  }
  return {
    mesh,
    tap,
    update(explore) {
      mesh.visible = explore && clock.value - last < 2.24;
    },
    reset() {
      last = -100;
      globals.attraction.value.w = -100;
      sites.forEach((site) => (site.w = -100));
    },
  };
}
