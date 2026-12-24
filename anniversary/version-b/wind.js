import { MathUtils, Vector4 } from './vendor/three.module.min.js';

// A positive phase is the wake behind a gust. Delaying a sample gives
// heavier stems a little time to follow the lighter grass.
export const weather = { value: new Vector4() };
const { smoothstep } = MathUtils;
export function updateWind(story, time, reduced) {
  const calm = smoothstep(story, 49, 60) * (1 - smoothstep(story, 64, 77) * 0.55);
  // Both authored crests are tied to the story clock, independent of the
  // time spent waiting for a touch. Later breezes use the live garden clock.
  const passage = story - 20.75;
  const ambient = time + 1.8 * Math.sin(0.23 * time) + 2.3 * Math.sin(0.091 * time);
  const phase = (ambient % 34) - 17;
  weather.value.set(
    passage,
    phase,
    (1 - 0.64 * calm) * (reduced ? 0.32 : 1),
    (0.47 + 0.14 * Math.sin(time * 0.13)) * smoothstep(story, 31, 40),
  );
}

function crest(age) {
  return Math.exp(-age * age * 0.87) - 0.2 * Math.exp(-((age - 1.7) ** 2) * 1.43);
}

export function windAt(x, z, time, delay = 0) {
  const w = weather.value;
  const offset = 0.22 * z - 0.16 * x - delay;
  const wave = (time - delay) * 1.36 - x * 0.88 + z * 0.63;
  const ripple =
    0.24 * Math.sin(wave) + 0.19 * Math.sin(1.63 * wave + z) + 0.12 * Math.sin(0.51 * wave - x * 0.62);
  return (
    w.z * (0.63 * ripple + crest(w.x + offset) + crest(w.x + offset - 8.73) + w.w * crest(w.y + offset))
  );
}

export const windShader = `
uniform vec4 weather;
float crest(float t){
  float trail=t-1.7;
  return exp(-.87*t*t)-.20*exp(-1.43*trail*trail);
}
float gust(vec3 p,float delay){
  float lag=.22*p.z-.16*p.x-delay;
  return crest(weather.x+lag)+crest(weather.x+lag-8.73)+weather.w*crest(weather.y+lag);
}
float wind(vec3 p,float delay){
  float wave=(time-delay)*1.36-p.x*.88+p.z*.63;
  float ripple=.24*sin(wave)+.19*sin(1.63*wave+p.z)+.12*sin(.51*wave-p.x*.62);
  return weather.z*(.63*ripple+gust(p,delay));
}
float wind(vec3 p){return wind(p,0.);}
float canopyBend(vec3 p){
  float beat=time*.79-p.x*.31+p.z*.23;
  return weather.z*smoothstep(1.,7.,p.y)*(.105*sin(beat)+.06*sin(1.53*beat+.3*p.z)+.185*gust(p,.31));
}
`;
