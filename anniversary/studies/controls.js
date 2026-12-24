import { $, book, letter } from './book.js';
import { words } from './content.js';
import { bell } from './sound.js';
import { MathUtils } from '../version-b/vendor/three.module.min.js';
const s = MathUtils.smoothstep;
const chapters = {
  1: [
    [0, 'Dewdrop'],
    [0.42, 'Gathering'],
    [0.74, 'Release'],
    [1.04, 'In flight'],
    [1.57, 'Liquid light'],
    [4.6, 'Sprout'],
    [8, 'Stem'],
    [11.9, 'Branches'],
    [15.8, 'Foliage'],
    [18.7, 'First light'],
    [21, 'Pink wave'],
    [27, 'Full bloom'],
  ],
  2: [
    [28, 'First wind'],
    [31.9, 'Petal flight'],
    [34.7, 'First grove'],
    [38, 'Meadow'],
    [41.6, 'Between trees'],
    [46.8, 'Featured'],
    [47, 'Daylight'],
    [52, 'Sunset'],
    [56.9, 'Blue hour'],
    [59.9, 'Moonlight'],
    [66, 'Starfall'],
    [70, 'Awakening'],
    [75, 'Explore'],
  ],
  3: [
    [63, 'Fireflies'],
    [67.8, 'Rising light'],
    [74, 'Two threads'],
    [78.9, 'Heart'],
    [82.6, 'Gathering'],
    [86, 'Portrait'],
    [89, 'Anniversary'],
    [94, 'Letter'],
    [97, 'Release'],
    [101, 'Starfall'],
    [105, 'Explore'],
  ],
};
export function controls(id) {
  const stages = chapters[id],
    first = stages[0][0],
    end = stages.at(-1)[0];
  const seek = $('seek'),
    stage = $('stage'),
    light = $('light'),
    play = $('play'),
    envelope = $('envelope');
  for (const [at, name] of stages) stage.add(new Option(name, at));
  seek.min = first;
  seek.max = end;
  light.hidden = id !== 2;
  $('skip').hidden = id === 1;
  $('read').hidden = id === 1;
  $('browse').hidden = id === 1;
  const text = $('dedication');
  text.querySelector('h1').textContent = words.headline;
  text.querySelector('p').textContent = words.subtitle;
  text.querySelector('small').textContent = words.anniversaryDate;
  envelope.querySelector('span').textContent = words.envelope;
  const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const query = new URLSearchParams(location.search);
  let t = first,
    paused = false,
    waiting = id === 1,
    reading = false,
    visit = 0,
    revision = 0;
  function jump(at, inspect = false) {
    t = MathUtils.clamp(+at || first, first, end);
    revision++;
    reading = false;
    waiting = (id === 1 && t === 0) || (id === 3 && t === 94) || t === end;
    paused = inspect && !waiting;
    visit = 0;
  }
  if (query.has('at')) jump(query.get('at'), true);
  else if (reduced && !waiting) paused = true;
  function fold() {
    const folded = $('tools').classList.toggle('folded');
    $('fold').setAttribute('aria-expanded', String(!folded));
  }
  if (query.has('clean') || innerWidth < 760) fold();
  $('fold').onclick = fold;
  $('replay').onclick = () => {
    light.selectedIndex = 0;
    jump(first);
  };
  $('skip').onclick = () => jump(end);
  seek.oninput = () => jump(seek.value, true);
  stage.onchange = () => {
    light.selectedIndex = 0;
    jump(stage.value, true);
  };
  function water() {
    waiting = false;
    paused = false;
    bell(0.94);
  }
  $('dew').onclick = water;
  envelope.onclick = () => {
    reading = true;
    letter();
  };
  book.addEventListener('close', () => {
    if (reading) {
      reading = waiting = paused = false;
      bell(1.25);
    }
  });
  play.onclick = () => {
    if (paused) paused = false;
    else if (t === end) jump(first);
    else if (waiting && id === 1) water();
    else if (waiting) envelope.click();
    else paused = true;
  };
  document.addEventListener('keydown', (e) => {
    if (book.open || e.target.matches('select,input')) return;
    if (e.key === 'h') fold();
    if (e.code === 'Space' && !e.target.matches('button')) {
      e.preventDefault();
      play.click();
    }
  });
  return (dt) => {
    const prev = t;
    if (paused) dt = 0;
    if (!waiting) t = Math.min(end, t + dt);
    if (id === 3 && prev < 94 && t >= 94) {
      t = 94;
      waiting = true;
    }
    if (t === end) waiting = true;
    if (id === 1 && prev < 1.16 && t >= 1.16) bell(1.44);
    if (id === 3 && prev < 78.65 && t >= 78.65) bell(1.24);
    const explore = t === end && id !== 1;
    if (explore) visit += dt;
    const label = paused
      ? 'Play'
      : t === end
        ? 'Replay'
        : waiting
          ? id === 1
            ? 'Play'
            : 'Read'
          : 'Pause';
    if (play.textContent !== label) play.textContent = label;
    seek.value = t;
    stage.value = stages.findLast((a) => a[0] <= t)[0];
    const message = id === 3 ? s(t, 86, 88.8) * (1 - s(t, 94, 95.5)) : 0;
    text.hidden = !message;
    text.style.opacity = message;
    envelope.hidden = id !== 3 || t < 93 || t > 94;
    envelope.disabled = t < 94;
    envelope.style.opacity = s(t, 93, 94);
    $('garden').hidden = !explore;
    const dew = id === 1 && waiting && !t;
    $('dew').hidden = !dew;
    const prompt = $('prompt');
    prompt.classList.toggle('walk', explore);
    const tip = dew
      ? words.water
      : explore && visit < 6
        ? words.garden
        : id === 2 && t >= 44.65 && t < 48.5
          ? words.field
          : '';
    if (prompt.firstChild.textContent !== tip) prompt.firstChild.textContent = tip;
    prompt.style.opacity = tip ? 1 : 0;
    const verse = $('verse');
    verse.hidden = id !== 1;
    if (id === 1) {
      const line = t < 10 ? words.opening : words.bloom;
      if (verse.textContent !== line) verse.textContent = line;
      verse.style.opacity = 1 - s(t, 0, 0.7) + s(t, 24, 26);
    }
    return {
      t,
      dt,
      revision,
      explore,
      light: light.selectedIndex,
      story: id === 2 && t >= 64 ? t + 30 : t,
    };
  };
}
