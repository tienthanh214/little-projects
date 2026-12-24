import { MathUtils } from './vendor/three.module.min.js';
import { $, book, letter } from './book.js';
import { words } from './content.js';
import { bell, waterNote, turnPage } from './sound.js';

const { smoothstep: s } = MathUtils;
export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const start = -3.2;
const featured = 46.8;
const firefly = 63;
const invitation = 94;
const end = 105;
const stops = [0, featured, firefly, invitation, end];
const accents = [
  [16.78, 0.92],
  [34, 0.83],
  [78.62, 1.24],
  [86.75, 0.88],
  [99.7, 0.75],
];

export function story() {
  const verse = $('verse');
  const message = $('dedication');
  const envelope = $('envelope');
  const prompt = $('prompt');
  const hint = prompt.firstElementChild;
  const next = $('next');
  const dew = $('dew');
  const fly = $('fly');
  let time = start;
  let held = 0;
  let revision = 0;
  let wait = null;
  let reading = false;

  message.querySelector('h1').textContent = words.headline;
  message.querySelector('p').textContent = words.subtitle;
  message.querySelector('small').textContent = words.anniversaryDate;
  envelope.querySelector('span').textContent = words.envelope;
  next.textContent = words.onward;
  fly.querySelector('span').textContent = words.light;

  function jump(at) {
    time = at;
    held = 0;
    wait = stops.includes(at) ? at : null;
    revision++;
  }
  function onward() {
    if (wait === firefly) bell(1);
    wait = null;
  }
  $('replay').onclick = () => jump(start);
  $('skip').onclick = () => jump(end);
  dew.onclick = fly.onclick = next.onclick = onward;
  envelope.onclick = () => {
    reading = true;
    turnPage();
    letter();
  };
  book.addEventListener('close', () => {
    if (!reading) return;
    reading = false;
    onward();
    bell(0.74);
  });

  function update(dt) {
    const previous = time;
    if (wait === null && !book.open) {
      const boundary = stops.find((at) => at > time);
      time = Math.min(boundary, time + dt);
      if (time === boundary) {
        wait = boundary;
        held = 0;
      }
    } else if (!book.open) held += dt;

    if (previous < 1.16 && time >= 1.16) waterNote();
    if (time > previous) for (const [at, tone] of accents) if (previous < at && time >= at) bell(tone);

    const explore = time === end;
    const quote = time < 3 ? words.opening : time < featured ? words.bloom : words.closing;
    const opacity =
      s(time, -2.3, -0.35) * (1 - s(time, 0, 0.7)) +
      s(time, 24, 26) * (1 - s(time, 27.4, 29.3)) +
      s(time, 102, 104.8) * (explore ? 1 - s(held, 1.7, 4.9) : 1);
    if (verse.textContent !== quote) verse.textContent = quote;
    verse.hidden = !opacity || !quote;
    verse.style.opacity = opacity;

    $('veil').style.opacity = 1 - s(time, start, -0.8);
    dew.hidden = wait !== 0;
    fly.hidden = time < 60.55 || time >= 64.68;
    fly.disabled = wait !== firefly;
    fly.classList.toggle('awaiting', wait === firefly);
    fly.style.opacity = s(time, 60.55, 62.12) * (1 - s(time, 64, 64.68));

    fly.firstElementChild.style.opacity = 0.9 + 0.1 * s(time, 63, 63.23);
    const dedication = s(time, 86.84, 89.06) * (1 - s(time, 94, 95.5));
    message.hidden = !dedication;
    message.style.opacity = dedication;
    envelope.hidden = time < 92.7 || time > invitation;
    envelope.disabled = wait !== invitation;
    envelope.style.opacity = s(time, 92.7, 94);
    const arrive = s(time, 92.7, 94);
    envelope.style.transform =
      'translate(-50%, -50%) translateY(' +
      -27 * (1 - arrive) +
      'px) scale(' +
      (0.34 + 0.66 * arrive) +
      ')';
    $('garden').hidden = !explore;
    $('skip').hidden = explore;

    const tip =
      wait === 0
        ? words.water
        : wait === featured
          ? words.field
          : explore && held > 4 && held < 12
            ? words.garden
            : '';
    if (hint.textContent !== tip) hint.textContent = tip;
    next.hidden = wait !== featured && !(wait === firefly && held > 3.5);
    prompt.classList.toggle('walk', explore);
    prompt.style.opacity = tip || !next.hidden ? 1 : 0;
    return { time, explore, revision, choosing: wait === featured };
  }

  return update;
}
