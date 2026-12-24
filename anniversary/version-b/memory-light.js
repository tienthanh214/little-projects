const canvas = document.getElementById('memoryLight');
const context = canvas.getContext('2d');
let frame = 0;

const clamp = (value) => Math.min(1, Math.max(0, value));
const smooth = (value) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
const palette = ['#fff3c5', '#ffc769', '#ffadcb', '#e1c6ff'];

function glowSprite(color) {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 48;
  const brush = sprite.getContext('2d');
  const light = brush.createRadialGradient(24, 24, 0, 24, 24, 24);
  light.addColorStop(0, '#fffaf0');
  light.addColorStop(0.16, color);
  light.addColorStop(0.38, color + '74');
  light.addColorStop(1, color + '00');
  brush.fillStyle = light;
  brush.fillRect(0, 0, 48, 48);
  return sprite;
}
const glows = context ? palette.map(glowSprite) : [];

function edgePoint(rect, side, fraction) {
  const center = (rect.left + rect.right) / 2;
  const half = rect.width / 2;
  const length = fraction * (rect.width + rect.height);
  if (length < half) return [center + side * length, rect.bottom];
  if (length < half + rect.height) return [center + side * half, rect.bottom - length + half];
  return [center + side * (rect.width + rect.height - length), rect.top];
}

// Each strand approaches its own part of the frame, then curves along the rim.
function flow(rect, sx, sy, side, progress, reach, drift = 0) {
  const t = clamp(progress);
  const arrival = 0.38 + 0.15 * reach;
  const entry = reach * (0.19 + 0.22 * (1 - reach)) + 0.065;
  const travel = clamp(t / arrival);
  const trace = clamp((t - arrival) / (1 - arrival));
  const [x, y] = edgePoint(rect, side, mix(entry, reach, trace));
  const curl = Math.sin(Math.PI * travel);
  const lift = (sy - rect.top) * 0.14 + 26;
  const feather = Math.sin(Math.PI * t) * drift;
  return [
    mix(sx, x, travel) + side * (curl * Math.min(68, rect.width * 0.14) + feather),
    mix(sy, y, travel) - curl * (lift + drift * 0.5) + feather * 0.35,
  ];
}

export function clearMemoryLight() {
  cancelAnimationFrame(frame);
  canvas.hidden = true;
}

export function animateMemoryLight({ source, paper, returning, reveal, complete }) {
  clearMemoryLight();
  if (!context) {
    reveal?.();
    complete?.();
    return;
  }
  canvas.hidden = false;
  const start = performance.now();
  const duration = returning ? 980 : 1170;
  const motes = innerWidth < 600 ? 96 : 132;
  let revealed = false;

  function draw(now) {
    if (source.hidden) {
      clearMemoryLight();
      if (!revealed) reveal?.();
      complete?.();
      return;
    }
    const t = clamp((now - start) / duration);
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = 'lighter';
    const flower = source.getBoundingClientRect();
    const sx = flower.left + flower.width / 2, sy = flower.top + flower.height / 2;
    const bounds = paper.getBoundingClientRect();
    const rect = { left: bounds.left + 2, right: bounds.right - 2, top: bounds.top + 2,
      bottom: bounds.bottom - 2, width: bounds.width - 4, height: bounds.height - 4 };

    // Two lit threads rise from the blossom, each tracing half of the keepsake.
    const front = returning ? 1 - smooth((t - 0.04) / 0.86) : smooth(t / 0.73);
    const light = smooth(t * 17) * (1 - smooth((t - 0.72) / 0.28));
    for (const side of [-1, 1]) {
      const color = side < 0 ? 0 : 2;
      const length = 0.23;
      context.lineCap = context.lineJoin = 'round';
      for (let segment = 0; segment < 20; segment++) {
        const fade = 1 - segment / 20;
        const step = (returning ? 1 : -1) * length / 20;
        const a = flow(rect, sx, sy, side, front + step * segment, 1);
        const b = flow(rect, sx, sy, side, front + step * (segment + 1), 1);
        context.strokeStyle = palette[color];
        context.globalAlpha = fade * light * 0.17;
        context.lineWidth = 7 * fade + 2;
        context.beginPath();
        context.moveTo(...a);
        context.lineTo(...b);
        context.stroke();
        context.globalAlpha = fade * light * 0.9;
        context.lineWidth = 1.8;
        context.stroke();
      }
      const [x, y] = flow(rect, sx, sy, side, front, 1);
      context.globalAlpha = light * 0.88;
      context.drawImage(glows[color], x - 21, y - 21, 42, 42);
    }

    for (let i = 0; i < motes; i++) {
      const side = i % 2 ? 1 : -1;
      const variation = 0.5 + 0.5 * Math.sin(i * 4.19);
      const edge = 0.08 + 0.92 * ((i * 0.618034) % 1);
      const delay = 0.17 * variation;
      const u = clamp((t - delay) / (0.7 + 0.065 * Math.sin(i * 3.1)));
      const progress = returning ? 1 - u : u;
      const drift = (i % 7 === 0 ? 68 : 44) * Math.sin(i * 8.7) * (0.76 + 0.24 * Math.sin(t * 4 + i));
      const [x, y] = flow(rect, sx, sy, side, progress, edge, drift);
      const twinkle = 0.65 + 0.35 * Math.sin(t * 12 + i * 2);
      const life = smooth((t - delay) * 13) * (1 - smooth((t - 0.77) / 0.23));
      const size = (i % 11 === 0 ? 24 : 6 + variation * 11) * (0.74 + 0.26 * Math.sin(progress * Math.PI));
      context.globalAlpha = life * twinkle * 0.8;
      context.drawImage(glows[i % glows.length], x - size / 2, y - size / 2, size, size);
      if (i % 11 === 0) {
        const [bx, by] = flow(rect, sx, sy, side, progress + (returning ? 0.026 : -0.026), edge, drift);
        context.strokeStyle = palette[i % palette.length];
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(bx, by);
        context.lineTo(x, y);
        context.stroke();
      }
    }

    const rim = returning
      ? smooth(t * 18) * (1 - smooth(t / 0.32))
      : smooth((t - 0.52) / 0.22) * (1 - smooth((t - 0.8) / 0.2));
    context.globalAlpha = rim * 0.76;
    context.strokeStyle = '#ffe5b5';
    context.lineWidth = 1.5;
    context.strokeRect(rect.left, rect.top, rect.width, rect.height);

    if (!returning) {
      const meeting = Math.sin(Math.PI * clamp((t - 0.67) / 0.2));
      context.globalAlpha = meeting * 0.84;
      const x = (rect.left + rect.right) / 2, y = rect.top;
      context.drawImage(glows[0], x - 34, y - 22, 68, 44);
      context.drawImage(glows[2], x - 20, y - 28, 40, 56);
    }

    // Give the light a home at both ends of the journey.
    const spark = returning ? Math.sin(Math.PI * clamp((t - 0.67) / 0.33)) : Math.sin(Math.PI * clamp(t / 0.36));
    context.globalAlpha = spark * 0.84;
    context.drawImage(glows[1], sx - 26, sy - 26, 52, 52);
    if (!returning && !revealed && t >= 0.63) {
      reveal?.();
      revealed = true;
    }
    if (t < 1) frame = requestAnimationFrame(draw);
    else {
      clearMemoryLight();
      complete?.();
    }
  }
  frame = requestAnimationFrame(draw);
}
