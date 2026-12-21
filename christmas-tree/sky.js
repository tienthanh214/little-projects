import { clamp, randomSource, smooth, TAU } from './geometry.js?v=garland-2';

export function createSky(canvas, foreground, compact) {
  const ctx = canvas.getContext('2d');
  const near = foreground.getContext('2d');
  const random = randomSource(912);
  const stars = Array.from({ length: 225 }, () => ({
    x: random(), y: random(), size: .5 + random() ** 2 * 1.28, a: .12 + random() ** 2 * .61,
    speed: .48 + random() * 1.3, phase: random() * TAU, warm: random() > .77,
  }));
  const snow = Array.from({ length: compact ? 140 : 218 }, (_, i) => {
    const close = i < (compact ? 42 : 67);
    return {
      close, x: random(), y: random(), size: close ? 1.65 + random() ** 1.6 * 2.05 : .85 + random() * 1.15,
      a: close ? .44 + random() * .36 : .23 + random() * .32,
      speed: close ? 24 + random() * 23 : 12 + random() * 18,
      phase: random() * TAU,
    };
  });
  const crosses = [
    [.082, .182, 4.1], [.26, .119, 3.1], [.375, .665, 3.3], [.462, .26, 4.9],
    [.55, .129, 2.4], [.87, .208, 4.2], [.921, .452, 3.5], [.904, .725, 4.2],
    [.44, .827, 3.1], [.158, .696, 2.1], [.756, .088, 2.8],
  ];
  const flurries = [];
  let width = 0;
  let height = 0;
  let ratio = 1;

  return {
    flurry(x, y, ground, stationary) {
      if (flurries.length >= 6) flurries.shift();
      const count = compact ? 37 : 50;
      const flakes = Array.from({ length: count }, (_, i) => {
        const distance = Math.max(75, ground - y + (random() - .5) * 52);
        return {
          distance, heading: (i + random() * .7) / count * TAU,
          spread: 10 + random() * 50, duration: clamp(distance / (86 + random() * 58), 2.6, 9.5),
          size: 1 + random() ** 1.6 * 2.65, warm: random() > .86,
        };
      });
      flurries.push({ x, y, flakes, stationary, start: performance.now() });
    },
    clearFlurries() {
      flurries.length = 0;
    },
    resize(w, h, dpr) {
      if (w === width && h === height && dpr === ratio) return;
      width = w;
      height = h;
      ratio = dpr;
      for (const layer of [canvas, foreground]) {
        layer.width = Math.round(w * dpr);
        layer.height = Math.round(h * dpr);
      }
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      near?.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    draw(time, ground) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      near?.clearRect(0, 0, width, height);
      const density = (width < 600 ? 124 : stars.length);
      for (let i = 0; i < density; i++) {
        const star = stars[i];
        ctx.fillStyle = star.warm ? '#f1c58c' : '#bed3f2';
        ctx.globalAlpha = star.a * (.24 + .76 * (.5 + .5 * Math.sin(time * star.speed + star.phase)) ** 2);
        const x = Math.round(star.x * width * ratio) / ratio;
        const y = Math.round(star.y * height * ratio) / ratio;
        ctx.fillRect(x, y, star.size, star.size);
      }
      const snowEnd = Math.min(height + 7, ground + 35);
      for (const flake of snow) {
        const layer = flake.close ? near : ctx;
        if (!layer) continue;
        const drift = flake.close ? 6.4 : 3.8;
        const sway = (flake.close ? 14 : 7) * Math.sin(flake.phase + time * .63);
        const x = ((flake.x * width + time * drift + sway) % width + width) % width;
        const y = (flake.y * (snowEnd + 14) + time * flake.speed) % (snowEnd + 14) - 7;
        layer.globalAlpha = flake.a * (.82 + .18 * Math.sin(flake.phase + time * 1.4)) * smooth(-7, 16, y) * (1 - smooth(ground - 26, snowEnd, y));
        layer.fillStyle = flake.close ? '#eef5ff' : '#b9d2ef';
        layer.fillRect(x, y, flake.size, flake.size);
        if (flake.close && flake.size > 2.65) {
          layer.globalAlpha *= .24;
          layer.fillRect(x - .8, y - .8, flake.size + 1.6, flake.size + 1.6);
        }
      }
      for (const [xn, yn, size] of crosses) {
        const x = xn * width;
        const y = yn * height;
        const pulse = (.5 + .5 * Math.sin(xn * 41 + time * (1.85 + xn * 1.34))) ** 3;
        const r = size * (width < 550 ? .84 : 1) * (.66 + .95 * pulse);
        const tint = xn > .45 ? '#ffe2ac' : '#d1e6ff';
        if (pulse > .17) {
          const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 2.75);
          halo.addColorStop(0, tint);
          halo.addColorStop(1, '#ffffff00');
          ctx.fillStyle = halo;
          ctx.globalAlpha = pulse * .31;
          ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
        }
        ctx.globalAlpha = .19 + pulse * .81;
        ctx.fillStyle = tint;
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + .7, y - .65);
        ctx.lineTo(x + r * .7, y);
        ctx.lineTo(x + .7, y + .65);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - .7, y + .65);
        ctx.lineTo(x - r * .7, y);
        ctx.lineTo(x - .7, y - .65);
        ctx.fill();
      }
      if (flurries.length) {
        const now = performance.now();
        const layer = near || ctx;
        for (let i = flurries.length - 1; i >= 0; i--) {
          const burst = flurries[i];
          const elapsed = (now - burst.start) / 1000;
          if (burst.stationary && elapsed > .65) {
            flurries.splice(i, 1);
            continue;
          }
          const t = burst.stationary ? .22 : elapsed;
          let visible = false;
          for (const flake of burst.flakes) {
            const progress = t / flake.duration;
            if (progress >= 1) continue;
            visible = true;
            const bloom = (1 - Math.exp(-t * 4.2)) * flake.spread;
            const dx = Math.cos(flake.heading) * bloom + Math.sin(t * 2.1 + flake.heading) * Math.min(t * 8, 18) + t * 3.6;
            const dy = Math.sin(flake.heading) * bloom * .42 * (1 - progress) + flake.distance * progress ** 1.16;
            layer.globalAlpha = smooth(0, .22, t) * (1 - smooth(.86, 1, progress)) * (.75 + .25 * Math.sin(t * 4 + flake.heading));
            layer.fillStyle = flake.warm ? '#ffe3b0' : '#e1efff';
            layer.fillRect(burst.x + dx, burst.y + dy, flake.size, flake.size);
          }
          if (!visible) flurries.splice(i, 1);
        }
      }
      ctx.globalAlpha = 1;
      if (near) near.globalAlpha = 1;
    },
  };
}
