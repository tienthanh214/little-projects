import { letter, ornaments, photos, timing } from './content.js?v=webp-1';
import { GARLAND_START, GARLAND_TURNS, TOPPER_Y, PITCH, REST_ANGLE, TAU, clamp, crownRadius, makeTree, mix, project, smooth } from './geometry.js?v=garland-2';
import { createRenderer, createStillRenderer } from './renderer.js?v=garland-2';
import { createSky } from './sky.js?v=garland-2';

const byId = id => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 600;
const detail = compact || navigator.hardwareConcurrency <= 4 ? .59 : 1;
const points = makeTree(detail);
const complete = Math.max(timing.topper + 2, timing.gifts[1] + 1.35, timing.snowbank[1]);
const stage = byId('stage');
const experience = byId('experience');
const replay = byId('replay');
const topper = byId('topper');
const memory = byId('memory');
const letterDialog = byId('letter');
const sky = createSky(byId('sky'), byId('foreground-snow'), compact);
const view = { x: 0, base: 0, scale: 1 };
let frameAge = -1;
let pixelRatio = 0;
const photoAspect = photo => photo.aspect ?? 2 / 3;
const photoPath = (photo, thumb = false) => `./assets/${thumb ? 'thumbs/' : ''}${encodeURIComponent(thumb && photo.thumb ? photo.thumb : photo.file)}`;

let canvas = byId('tree');
let renderer;
let still = false;
let age = 0;
let time = 0;
let angle = REST_ANGLE - .54;
let velocity = 0;
let rotation = 1;
let gesture = null;
let ignoredClick = 0;
let frame = 0;
let previousFrame = null;
let stageWidth = 1;
let stageHeight = 1;
let stageTop = 0;
let focusReturn = null;
let pointerOver = false;
let selected = null;
const glintDuration = 2.2;
const garlandTwinkleDuration = 1.25;
let glinting = null;
let nextGlint = 0;
let nextGarlandTwinkle = 0;
let garlandTwinkleStart = -Infinity;
let garlandTwinkleCue = 0;

const attachments = ornaments.filter(({ photo }) => photos[photo]).map(({ photo, y, angle: heading, tilt }) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ornament';
  button.hidden = true;
  button.setAttribute('aria-label', `Open memory ${photo + 1}: ${photos[photo].alt}`);
  const frame = document.createElement('span');
  frame.className = 'frame';
  frame.style.setProperty('--tilt', `${tilt}deg`);
  const img = new Image();
  img.alt = '';
  img.decoding = 'async';
  img.draggable = false;
  img.addEventListener('error', () => { img.src = photoPath(photos[photo]); }, { once: true });
  img.src = photoPath(photos[photo], true);
  const glint = document.createElement('span');
  glint.className = 'frame-glint';
  glint.setAttribute('aria-hidden', 'true');
  frame.style.setProperty('--glint-duration', `${glintDuration}s`);
  frame.append(img, glint);
  button.append(frame);
  button.addEventListener('click', event => {
    if (!event.detail || performance.now() >= ignoredClick) openMemory(photo, button);
  });
  byId('ornaments').append(button);
  const radius = crownRadius(y) * .96 + .105;
  const aspect = photoAspect(photos[photo]);
  return {
    button, frame, aspect, frontSince: null, facing: 0, lastGlint: -Infinity,
    x: Math.cos(heading) * radius, y, z: Math.sin(heading) * radius, radius,
  };
});

function idlePose() {
  age = complete;
  angle = REST_ANGLE;
  velocity = 0;
}

function fallback() {
  const replacement = canvas.cloneNode(false);
  canvas.replaceWith(replacement);
  canvas = replacement;
  renderer = createStillRenderer(canvas, points);
  pixelRatio = 0;
  still = true;
  idlePose();
  replay.hidden = true;
  stage.tabIndex = -1;
  stage.style.cursor = 'default';
  byId('tree-hint').querySelector('span').textContent = 'Tap a frame for a memory · Tap sky for snow';
  byId('tree-hint').querySelector('svg').hidden = true;
  resize();
}

try {
  renderer = createRenderer(canvas, points);
} catch (error) {
  console.info('Using the still Christmas tree.', error.message);
}
if (!renderer) fallback();
else canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  fallback();
});
if (reducedMotion.matches) idlePose();
updateReplayLabel();

function updateReplayLabel() {
  replay.querySelector('span').textContent = reducedMotion.matches ? 'Reset' : 'Replay';
  replay.setAttribute('aria-label', reducedMotion.matches ? 'Reset the tree orientation' : 'Replay the tree reveal');
}

function positionButton(button, location, opacity, scale) {
  const hasFocus = document.activeElement === button;
  const hidden = opacity < .045 && !hasFocus;
  if (button.hidden !== hidden) button.hidden = hidden;
  if (hidden) return;
  button.style.opacity = hasFocus ? Math.max(.65, opacity) : opacity;
  button.style.transform = `translate3d(${location.x.toFixed(2)}px,${location.y.toFixed(2)}px,0)`;
  button.style.pointerEvents = opacity > .35 ? 'auto' : 'none';
  const tabIndex = opacity > .35 || hasFocus ? 0 : -1;
  if (button.tabIndex !== tabIndex) button.tabIndex = tabIndex;
  button.style.setProperty('--pop', scale.toFixed(3));
}

function snowLine() {
  return stageTop + view.base + view.scale * .53;
}

function clearGlint() {
  glinting?.button.classList.remove('is-glinting');
  glinting = null;
}

function updateIdleHighlights() {
  const sceneBusy = age < complete || !moving() || gesture || memory.open || letterDialog.open;
  if (sceneBusy) {
    clearGlint();
    nextGlint = time + .55;
    nextGarlandTwinkle = time + 3.35;
    garlandTwinkleStart = -Infinity;
    return 0;
  }

  if (time >= nextGarlandTwinkle) {
    clearGlint();
    garlandTwinkleStart = time;
    // Pick one turn and a position near its visible front arc.
    const front = (Math.PI / 2 - angle - GARLAND_START) / TAU;
    const turn = Math.floor(Math.random() * Math.floor(GARLAND_TURNS));
    const offset = (Math.random() - .5) * .24;
    garlandTwinkleCue = clamp((turn + front - Math.floor(front) + offset) / GARLAND_TURNS, .025, .975);
    nextGarlandTwinkle = time + 4 + Math.random() * .6;
    nextGlint = time + garlandTwinkleDuration + .19;
  }
  const garlandProgress = (time - garlandTwinkleStart) / garlandTwinkleDuration;
  if (garlandProgress < 1) {
    return smooth(0, .44, garlandProgress) * (1 - smooth(.44, 1, garlandProgress));
  }

  if (pointerOver || document.activeElement?.matches('.ornament:focus-visible, .topper:focus-visible')) {
    clearGlint();
    nextGlint = Math.max(nextGlint, time + .8);
    return 0;
  }

  if (glinting && (glinting.frontSince === null || time - glinting.lastGlint >= glintDuration)) clearGlint();
  if (time < nextGlint || time + glintDuration + .2 > nextGarlandTwinkle) return 0;

  // A frame that has just turned into view gets first choice of the next gap.
  let candidate = null;
  let candidateIsNew = false;
  for (const ornament of attachments) {
    if (ornament.frontSince === null || time - ornament.frontSince < .13 || time - ornament.lastGlint < 7.5) continue;
    const recentlyArrived = time - ornament.frontSince < 4.8;
    const winsTie = candidate && (ornament.lastGlint < candidate.lastGlint ||
      (ornament.lastGlint === candidate.lastGlint && ornament.facing > candidate.facing));
    if (!candidate || (recentlyArrived && !candidateIsNew) || (recentlyArrived === candidateIsNew && winsTie)) {
      candidate = ornament;
      candidateIsNew = recentlyArrived;
    }
  }
  if (!candidate) {
    nextGlint = time + .16;
    return 0;
  }

  clearGlint();
  glinting = candidate;
  candidate.lastGlint = time;
  candidate.button.classList.add('is-glinting');
  nextGlint = time + 3.55;
  return 0;
}

function render() {
  const zoom = mix(.953, 1, smooth(timing.topper - .5, complete - .33, age));
  const scale = Math.min(stageWidth / 5.35, stageHeight / 6.35) * zoom;
  const base = stageHeight * .5 + scale * 2.49;
  if (view.scale !== scale || view.base !== base) {
    view.scale = scale;
    view.base = base;
    stage.style.setProperty('--halo-y', `${base - scale * 2.45}px`);
    stage.style.setProperty('--ground-y', `${base}px`);
    stage.style.setProperty('--ground-w', `${scale * 5.8}px`);
    stage.style.setProperty('--ground-h', `${scale * 1.24}px`);
    const size = clamp(scale * .33, 27, 42);
    for (const { frame, aspect } of attachments) {
      const height = aspect > 1 ? size * .84 : size;
      frame.style.setProperty('--frame-w', `${height * aspect + 6}px`);
      frame.style.setProperty('--frame-h', `${height + 6}px`);
    }
  }
  view.x = stageWidth / 2;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const staticMotion = reducedMotion.matches || still;
  sky.draw(staticMotion ? 0 : time, snowLine());
  if (frameAge !== age) {
    frameAge = age;
    stage.style.setProperty('--halo', mix(.28, .94, smooth(timing.rise[0], complete, age)));
    stage.style.setProperty('--ground', mix(.22, .81, smooth(.3, timing.topper, age)));
  }

  for (let i = 0; i < attachments.length; i++) {
    const ornament = attachments[i];
    const location = project(view, ornament.x, ornament.y, ornament.z, cosine, sine);
    ornament.facing = location.facing / ornament.radius;
    const visibleSide = smooth(.12, .51, ornament.facing);
    const since = age - mix(...timing.photos, i / Math.max(1, attachments.length - 1));
    const revealed = smooth(0, .42, since);
    if (revealed < .98 || ornament.facing < .46) ornament.frontSince = null;
    else if (ornament.facing >= .54) ornament.frontSince ??= time;
    const pop = .62 + .38 * revealed + .13 * Math.sin(revealed * Math.PI);
    positionButton(ornament.button, location, visibleSide * revealed, pop);
    if (!ornament.button.hidden) ornament.button.style.zIndex = Math.round(30 + location.depth * 26);
  }
  const bow = project(view, 0, TOPPER_Y + .074 + (staticMotion ? 0 : .022 * Math.sin(time * 2.15)), 0);
  positionButton(topper, bow, smooth(timing.topper, timing.topper + .64, age), 1);
  const garlandTwinkle = updateIdleHighlights();
  renderer.draw(view, cosine, sine, age, time, !staticMotion, garlandTwinkleCue, garlandTwinkle);
}

function moving() {
  return !still && !reducedMotion.matches && !document.hidden;
}

function requestFrame() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
}

function tick(now) {
  frame = 0;
  const modal = memory.open || letterDialog.open;
  const canMove = moving();
  const elapsed = previousFrame === null ? 0 : (now - previousFrame) / 1000;
  if (canMove && modal && elapsed < .032 && previousFrame !== null) {
    requestFrame();
    return;
  }
  previousFrame = now;
  if (canMove) {
    const dt = Math.min(elapsed, .05);
    time += elapsed * (modal ? .37 : 1);
    if (!modal) age = Math.min(complete, age + elapsed);
    const focused = stage.contains(document.activeElement) && document.activeElement !== stage;
    const target = modal || gesture || focused || pointerOver ? 0 : 1;
    rotation = mix(rotation, target, 1 - Math.exp(-dt * (target ? 2.3 : 8)));
    if (!gesture) {
      angle = (angle + (timing.rotation * rotation + velocity) * dt) % TAU;
      velocity *= Math.exp(-dt * (target ? 2.9 : 13));
    }
  }
  render();
  if (canMove) requestFrame();
}

function resize() {
  if (!renderer) return;
  const width = Math.max(1, stage.clientWidth);
  const height = Math.max(1, stage.clientHeight);
  const ratio = Math.min(devicePixelRatio || 1, compact ? 1.55 : 1.8);
  stageTop = stage.offsetTop;
  if (width !== stageWidth || height !== stageHeight || ratio !== pixelRatio) {
    stageWidth = width;
    stageHeight = height;
    pixelRatio = ratio;
    renderer.resize(width, height, ratio);
  }
  sky.resize(experience.clientWidth, experience.clientHeight, Math.min(1.5, ratio));
  requestFrame();
}

new ResizeObserver(resize).observe(stage);
window.addEventListener('resize', resize);
reducedMotion.addEventListener('change', () => {
  previousFrame = null;
  if (reducedMotion.matches) idlePose();
  updateReplayLabel();
  requestFrame();
});
document.addEventListener('visibilitychange', () => {
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  previousFrame = null;
  if (!document.hidden) requestFrame();
});

// Sky taps are separate from dragging the scene or opening a keepsake.
let skyTap = null;

function isOpenSky(x, y) {
  if (y > experience.clientHeight * .48) return false;
  const intro = document.querySelector('.intro').getBoundingClientRect();
  if (x >= intro.left && x <= intro.right && y >= intro.top && y <= intro.bottom) return false;
  const bounds = stage.getBoundingClientRect();
  const treeHeight = (bounds.top + view.base - y) / (view.scale * Math.cos(PITCH));
  const distance = Math.abs(x - bounds.left - view.x) / view.scale;
  if (treeHeight > TOPPER_Y + .36) return true;
  if (treeHeight > 4.95) return distance > .64;
  return distance > crownRadius(Math.max(.4, treeHeight - .26)) + .27;
}

experience.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  skyTap = null;
  if (event.target.closest('button') || !isOpenSky(event.clientX, event.clientY)) return;
  skyTap = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
window.addEventListener('pointermove', event => {
  if (skyTap?.id === event.pointerId && Math.hypot(skyTap.x - event.clientX, skyTap.y - event.clientY) > 7) skyTap = null;
});
window.addEventListener('pointerup', event => {
  if (skyTap?.id !== event.pointerId) return;
  skyTap = null;
  if (!isOpenSky(event.clientX, event.clientY) || event.target.closest('button')) return;
  const stationary = still || reducedMotion.matches;
  sky.flurry(event.clientX, event.clientY, snowLine(), stationary);
  requestFrame();
  if (stationary) setTimeout(requestFrame, 680);
});
window.addEventListener('pointercancel', event => {
  if (skyTap?.id === event.pointerId) skyTap = null;
});

stage.addEventListener('pointerdown', event => {
  if (still || !event.isPrimary || event.button !== 0) return;
  gesture = { id: event.pointerId, pointerType: event.pointerType, startX: event.clientX, startY: event.clientY,
    x: event.clientX, at: event.timeStamp, dragging: false };
  ignoredClick = 0;
  velocity = 0;
});
stage.addEventListener('pointerover', event => {
  if (event.pointerType === 'mouse') pointerOver = Boolean(event.target.closest('.ornament, .topper'));
});
stage.addEventListener('pointerout', event => {
  if (event.pointerType === 'mouse') pointerOver = Boolean(event.relatedTarget?.closest?.('.ornament, .topper'));
});
window.addEventListener('pointermove', event => {
  if (gesture?.id !== event.pointerId) return;
  const displacement = Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY);
  if (!gesture.dragging && displacement < 7) return;
  if (!gesture.dragging) {
    gesture.dragging = true;
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('is-dragging');
    if (document.activeElement?.matches('.ornament, .topper')) document.activeElement.blur();
  }
  const dx = event.clientX - gesture.x;
  const dt = Math.max(13, event.timeStamp - gesture.at) / 1000;
  const turn = dx * (stageWidth < 550 ? .0125 : .008);
  angle = (angle + turn) % TAU;
  velocity = clamp(mix(velocity, turn / dt, .44), -3.25, 3.25);
  gesture.x = event.clientX;
  gesture.at = event.timeStamp;
  requestFrame();
});
function finishGesture(event) {
  if (gesture?.id !== event.pointerId) return;
  if (gesture.dragging) ignoredClick = performance.now() + 260;
  if (event.type !== 'pointerup' || event.timeStamp - gesture.at > 90 || reducedMotion.matches) velocity = 0;
  gesture = null;
  stage.classList.remove('is-dragging');
}
window.addEventListener('pointerup', finishGesture);
window.addEventListener('pointercancel', finishGesture);
stage.addEventListener('lostpointercapture', event => {
  // Touch starts with capture on the ornament. Transferring it to the stage
  // fires a bubbling event from the ornament while the drag is still active.
  if (event.target === stage) finishGesture(event);
});
stage.addEventListener('contextmenu', event => {
  if (gesture?.pointerType === 'touch') event.preventDefault();
});
window.addEventListener('blur', () => {
  gesture = null;
  stage.classList.remove('is-dragging');
  skyTap = null;
  velocity = 0;
  pointerOver = false;
});
stage.addEventListener('pointerleave', () => { pointerOver = false; });
stage.addEventListener('keydown', event => {
  if (still || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  if (event.target !== stage) stage.focus({ preventScroll: true });
  angle += event.key === 'ArrowRight' ? .27 : -.27;
  requestFrame();
});
stage.addEventListener('focusout', requestFrame);
replay.addEventListener('click', () => {
  if (reducedMotion.matches) idlePose();
  else {
    sky.clearFlurries();
    clearGlint();
    for (const ornament of attachments) {
      ornament.lastGlint = -Infinity;
      ornament.frontSince = null;
    }
    age = 0;
    time = 0;
    nextGlint = 0;
    nextGarlandTwinkle = 0;
    garlandTwinkleStart = -Infinity;
    previousFrame = null;
    angle = REST_ANGLE - .54;
    velocity = 0;
    rotation = 1;
  }
  requestFrame();
});

const original = byId('photo-original');
const pixel = byId('photo-pixel');
const caption = byId('photo-caption');
const photoMat = byId('photo-mat');
let photoIndex = 0;
let imageVersion = 0;
let flyingPhoto = null;

function showPhoto(index, revealDelay = 0) {
  flyingPhoto?.remove();
  flyingPhoto = null;
  photoIndex = (index + photos.length) % photos.length;
  const photo = photos[photoIndex];
  const version = ++imageVersion;
  const src = photoPath(photo);
  pixel.src = photoPath(photo, true);
  pixel.alt = photo.alt;
  photoMat.style.setProperty('--photo-aspect', photoAspect(photo));
  photoMat.style.setProperty('--photo-delay', `${revealDelay}ms`);
  original.classList.remove('ready');
  original.src = src;
  const sharpen = () => {
    if (version !== imageVersion) return;
    photoMat.style.setProperty('--photo-aspect', original.naturalWidth / original.naturalHeight);
    original.classList.add('ready');
  };
  original.decode().then(sharpen).catch(() => {
    if (version === imageVersion && original.complete && original.naturalWidth) sharpen();
  });
  caption.textContent = [photo.caption, photo.date].filter(Boolean).join(' · ');
  caption.hidden = !caption.textContent;
  byId('photo-count').textContent = `${String(photoIndex + 1).padStart(2, '0')} / ${String(photos.length).padStart(2, '0')}`;
}

function openKeepsake(dialog, source) {
  focusReturn = source;
  selected = source.matches('.ornament, .topper') ? source : null;
  selected?.classList.add('selected');
  velocity = 0;
  pointerOver = false;
  dialog.showModal();
  requestFrame();
}

function flyIntoFrame(from) {
  if (!from) return;
  const to = photoMat.getBoundingClientRect();
  const photo = new Image();
  flyingPhoto = photo;
  photo.src = pixel.src;
  photo.alt = '';
  photo.className = 'flying-photo';
  memory.append(photo);
  const bounds = (rect, opacity) => ({
    left: `${rect.left}px`, top: `${rect.top}px`,
    width: `${rect.width}px`, height: `${rect.height}px`, opacity,
  });
  const animation = photo.animate([bounds(from, .99), bounds(to, 0)], {
    duration: 440, easing: 'cubic-bezier(.21,.72,.24,1)', fill: 'forwards',
  });
  const finish = () => {
    photo.remove();
    if (flyingPhoto === photo) flyingPhoto = null;
  };
  animation.finished.then(finish, finish);
}

function openMemory(index, source) {
  if (!photos.length || memory.open) return;
  const from = reducedMotion.matches ? null : source.querySelector('.frame img')?.getBoundingClientRect();
  memory.classList.toggle('from-ornament', Boolean(from));
  showPhoto(index, from ? 180 : 0);
  openKeepsake(memory, source);
  flyIntoFrame(from);
}

function openLetter(source) {
  if (letterDialog.open) return;
  const seal = letterDialog.querySelector('.letter-seal');
  seal.querySelectorAll('.letter-spark').forEach(spark => spark.remove());
  if (!reducedMotion.matches) {
    for (let i = 0; i < 20; i++) {
      const spark = document.createElement('i');
      const heading = i * TAU / 20;
      const distance = 44 + 28 * Math.sin(i * 2.7) ** 2;
      spark.className = 'letter-spark';
      spark.style.setProperty('--x', `${Math.cos(heading) * distance}px`);
      spark.style.setProperty('--y', `${Math.sin(heading) * distance}px`);
      seal.append(spark);
    }
  }
  openKeepsake(letterDialog, source);
}

byId('letter-title').textContent = letter.title;
byId('letter-signature').textContent = letter.signature;
for (const paragraph of letter.paragraphs) {
  const node = document.createElement('p');
  node.textContent = paragraph;
  byId('letter-body').append(node);
}
topper.addEventListener('click', event => {
  if (!event.detail || performance.now() >= ignoredClick) openLetter(topper);
});
byId('letter-link').addEventListener('click', event => openLetter(event.currentTarget));
byId('memories-link').addEventListener('click', event => openMemory(0, event.currentTarget));
byId('memories-link').hidden = !photos.length;
byId('previous').addEventListener('click', () => showPhoto(photoIndex - 1));
byId('next').addEventListener('click', () => showPhoto(photoIndex + 1));
memory.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  showPhoto(photoIndex + (event.key === 'ArrowLeft' ? -1 : 1));
});
let swipeStart = null;
photoMat.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch' && event.isPrimary) {
    swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
    photoMat.setPointerCapture(event.pointerId);
  }
});
photoMat.addEventListener('pointerup', event => {
  if (swipeStart?.id !== event.pointerId) return;
  const x = event.clientX - swipeStart.x;
  const y = event.clientY - swipeStart.y;
  if (Math.abs(x) > 42 && Math.abs(x) > Math.abs(y) * 1.4) showPhoto(photoIndex + (x < 0 ? 1 : -1));
  swipeStart = null;
});
photoMat.addEventListener('pointercancel', event => {
  if (swipeStart?.id === event.pointerId) swipeStart = null;
});
for (const dialog of [memory, letterDialog]) {
  dialog.querySelector('.close-button').addEventListener('click', () => dialog.close());
  let backdropDown = false;
  dialog.addEventListener('pointerdown', event => { backdropDown = event.target === dialog; });
  dialog.addEventListener('click', event => {
    if (backdropDown && event.target === dialog) dialog.close();
    backdropDown = false;
  });
  dialog.addEventListener('close', () => {
    selected?.classList.remove('selected');
    selected = null;
    flyingPhoto?.remove();
    flyingPhoto = null;
    focusReturn?.focus({ preventScroll: true });
    // A pointer-opened keepsake shouldn't lock the rotation after it closes.
    if (focusReturn?.closest('.stage') && !focusReturn.matches(':focus-visible')) focusReturn.blur();
    focusReturn = null;
    requestFrame();
  });
}

resize();
