import * as T from './vendor/three.module.min.js';
import { $, book } from './book.js';
import { globals } from './common.js';
import { ground } from './meadow.js';
export function walkThrough(onMeadowTap) {
  const home = new T.Vector2(-32.85, 2.8),
    eye = home.clone(),
    goal = home.clone(),
    world = new T.Vector3();
  let drag,
    enabled = false;
  function toward(x, z) {
    goal.set(T.MathUtils.clamp(x, -35, -3.25), T.MathUtils.clamp(z, -3.3, 7.38));
    // Steer past trunks instead of parking inside a branch.
    for (const [a, b] of [
      [-6.4, -4.45],
      [-8.9, 8.58],
      [-12, -4.59],
      [-19.2, -4.7],
    ]) {
      if (Math.abs(goal.x - a) < 1.12 && Math.abs(goal.y - b) < 0.86)
        goal.y = b + Math.sign(2 - b) * 0.86;
    }
  }
  $('home').onclick = () => goal.copy(home);
  const scene = $('world').parentElement;
  let nextEvent = 0;
  function ambient() {
    const now = globals.time.value;
    if (now < nextEvent || book.open) return;
    nextEvent = now + 17 + Math.random() * 26;
    if (now - globals.wish.value.z > 9)
      globals.wish.value.set(0.49 + Math.random() * 0.42, 0.87 + Math.random() * 0.11, now);
  }
  window.addEventListener('keydown', (e) => {
    if (!enabled || book.open || e.target.matches('select,input')) return;
    if (e.key === 'ArrowLeft') toward(goal.x, goal.y - 1.35);
    if (e.key === 'ArrowRight') toward(goal.x, goal.y + 1.35);
    if (e.key === 'ArrowUp') toward(goal.x + 2.5, goal.y);
    if (e.key === 'ArrowDown') toward(goal.x - 2.5, goal.y);
    if (e.key === 'Home') goal.copy(home);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(e.key)) e.preventDefault();
  });
  const stir = (e) => {
    if (enabled || globals.story.value < 28) return;
    globals.touch.value.set((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight, 1);
  };
  $('world').addEventListener('pointerdown', stir);
  $('world').addEventListener('pointermove', (e) => {
    if (e.buttons) stir(e);
  });

  scene.addEventListener('pointerdown', (e) => {
    if (!enabled || book.open || !e.isPrimary || e.button !== 0 || !e.target.matches('#world, .flower')) return;
    e.target.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, from: goal.clone(), id: e.pointerId };
  });
  scene.addEventListener('pointermove', (e) => {
    if (!enabled || drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 8) drag.moved = true;
    if (drag.moved) toward(drag.from.x - (15 * dy) / innerHeight, drag.from.y - (9 * dx) / innerWidth);
  });
  scene.addEventListener('pointerup', (e) => {
    if (!enabled || book.open || drag?.id !== e.pointerId || drag.moved || e.target.id !== 'world') return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) <= 8)
      onMeadowTap(2 * e.clientX / innerWidth - 1, 1 - 2 * e.clientY / innerHeight);
  });
  scene.addEventListener('lostpointercapture', (e) => {
    if (drag?.id === e.pointerId) drag = null;
  });
  scene.addEventListener('wheel', (e) => {
    if (!enabled || book.open || e.ctrlKey || !e.target.matches('#world, .flower')) return;
    const pixels = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    toward(goal.x + e.deltaY * pixels * 0.008, goal.y + e.deltaX * pixels * 0.008);
  });
  return {
    stop() {
      goal.copy(eye);
    },
    enable(v) {
      if (v && !enabled) nextEvent = globals.time.value + 12 + Math.random() * 10;
      enabled = v;
      if (v) ambient();
    },
    reset() {
      goal.copy(home);
      eye.copy(home);
      drag = null;
    },
    walk(dt) {
      const gap = eye.distanceTo(goal);
      eye.lerp(goal, Math.min(1 - Math.exp(-dt * 2.76), (6.8 * dt) / (gap + 0.001)));
      return world.set(eye.x, 1.32 + ground(eye.x, eye.y), eye.y);
    },
  };
}
