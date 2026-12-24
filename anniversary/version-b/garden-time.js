import { MathUtils, Vector3 } from './vendor/three.module.min.js';
import { globals } from './common.js';
import { $ } from './book.js';

const phases = {
  Dawn: new Vector3(1, 0, 0),
  Daylight: new Vector3(0, 1, 0),
  Sunset: new Vector3(0, 0, 0),
  Night: new Vector3(0, 0, 1),
};

export function gardenTime() {
  const picker = $('gardenTime');
  const current = phases.Night.clone();
  const start = current.clone();
  let elapsed = 1;
  for (const phase of Object.keys(phases)) picker.add(new Option(phase, phase));
  function reset() {
    current.copy(phases.Night);
    picker.value = 'Night';
    elapsed = 1;
  }
  reset();
  picker.onchange = () => {
    start.copy(current);
    elapsed = 0;
  };
  function update(dt, reduced) {
    elapsed = Math.min(1, elapsed + dt / (reduced ? 0.3 : 2.6));
    current.lerpVectors(start, phases[picker.value], MathUtils.smootherstep(elapsed, 0, 1));
    globals.dawn.value = current.x;
    globals.spring.value = current.y;
    globals.night.value = current.z;
  }
  return { update, reset };
}
