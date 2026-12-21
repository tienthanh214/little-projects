export const TAU = Math.PI * 2;
export const GARLAND_START = .95;
export const GARLAND_TURNS = 5.12;
export const PITCH = 0.205;
export const TOPPER_Y = 5.36;
export const REST_ANGLE = 0.07;

export function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function crownRadius(y) {
  const h = clamp((y - .42) / 4.64);
  return .085 + 1.87 * Math.pow(1 - h, .86);
}

function rgb(hex) {
  return [hex >> 16, (hex >> 8) & 255, hex & 255].map(v => v / 255);
}

const pine = [0x256045, 0x337153, 0x408362, 0x518e60, 0x50826e, 0x679873, 0x8aac85].map(rgb);
const light = [0xfde2a6, 0xf4b665, 0xffecce, 0xe4786c, 0xe49683, 0x9bc9d5].map(rgb);
const ribbon = [0x741e36, 0xae374d, 0xcf515d, 0xea776f, 0xff9d92, 0xffc1a3].map(rgb);

// Each row is position, color, size, type, reveal order, and a per-point seed.
export function makeTree(detail) {
  const data = [];
  const random = randomSource(1225);
  const spread = () => random() + random() + random() - 1.5;
  const pick = array => array[Math.floor(random() * array.length)];
  function point(x, y, z, color, size, kind, cue = 0, brightness = 1) {
    data.push(x, y, z, color[0] * brightness, color[1] * brightness,
      color[2] * brightness, size, kind, cue, random());
  }

  // Curved whorls with narrower branchlets along each limb. The inner needles
  // connect the limbs, while their asymmetric tips break up the silhouette.
  for (let tier = 0; tier < 12; tier++) {
    const y = .46 + tier * .392;
    const count = Math.round(13 - tier * .59);
    for (let limb = 0; limb < count; limb++) {
      const heading = (limb + .23 * spread()) * TAU / count + tier * .82;
      const radius = crownRadius(y) * (.86 + .23 * random());
      const curl = spread() * .6;
      const droop = .13 + random() * .16;
      const lift = .24 + .13 * random();
      const needles = Math.round((230 + radius * 137) * detail);
      for (let i = 0; i < needles; i++) {
        const t = Math.pow(random(), .68);
        const a = heading + curl * t * t;
        const r = radius * t + spread() * .12;
        const branchlets = Math.sin((t * 4.5 + limb * .37) * Math.PI);
        const breadth = (.06 + radius * .169) * Math.pow(1 - t, .48);
        const side = spread() * breadth * (.55 + .63 * Math.abs(branchlets));
        const x = Math.cos(a) * r - Math.sin(a) * side;
        const z = Math.sin(a) * r + Math.cos(a) * side;
        const h = y + lift * (1 - t) - droop * Math.sin(Math.PI * t) + spread() * (.13 + .12 * (1 - t));
        const color = pick(pine);
        point(x, h, z, color, mix(.73, 2.48, random() ** 1.55), 0, 0,
          .64 + .4 * t + .22 * random());
      }
    }
  }

  for (let i = 0; i < 5400 * detail; i++) {
    const y = mix(.49, 5.1, random() ** 1.12);
    const a = random() * TAU;
    const r = crownRadius(y) * (.35 + .56 * Math.sqrt(random()));
    const folds = .88 + .09 * Math.cos(y * 15.2 + a * 2.3) + .08 * Math.sin(a * 7 + y * 5);
    point(Math.cos(a) * r * folds, y + spread() * .13, Math.sin(a) * r * folds,
      pick(pine), mix(.8, 2.2, random()), 0, 0, mix(.52, .88, random()));
  }
  const bark = rgb(0x7b5a41);
  for (let i = 0; i < 650 * detail; i++) {
    const y = .04 + random() * .96;
    const a = random() * TAU;
    const r = .14 * (1 - y * .36) * (.75 + random() * .32);
    point(Math.cos(a) * r, y, Math.sin(a) * r, bark, 1 + random(), 5, 0, .58 + .63 * random());
  }

  // A continuous helix, with several filaments at slightly different radii.
  const gold = [0x99622e, 0xd89b4d, 0xe6b25e, 0xffd685, 0xffefba].map(rgb);
  const garlandCount = Math.round(2900 * detail);
  for (let i = 0; i < garlandCount; i++) {
    const t = i / garlandCount;
    const a = GARLAND_START + t * TAU * GARLAND_TURNS;
    const y = .61 + t * 4.1 + Math.sin(a * 1.93) * .038 + spread() * .065;
    const r = crownRadius(y) * (.992 + .044 * Math.cos(a * 2.08)) + .065 + spread() * .044;
    point(Math.cos(a) * r, y, Math.sin(a) * r, pick(gold), mix(.8, 2.65, random() ** 1.5), 1, t);
  }

  for (let i = 0; i < 188 * detail; i++) {
    const y = mix(.44, 4.95, random() ** 1.38);
    const a = random() * TAU;
    const r = crownRadius(y) * (.79 + .26 * random()) + .03;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const color = pick(light);
    const cue = random() * .75 + .25 * y / 5;
    const size = mix(2.25, 4.65, random() ** 1.85);
    point(x, y, z, color, size, 2, cue);
    if (size < 3.62) continue;
    for (let j = 0; j < 12; j++) {
      point(x + spread() * .048, y + spread() * .051, z + spread() * .049,
        color, mix(1, 2.15, random()), 2, cue, mix(.66, .93, random()));
    }
  }

  // Broken ripple lines on a shallow plane, with a small gold reflection.
  const water = [0x385575, 0x4b6882, 0x5c7a96, 0x6d8295, 0xac8655].map(rgb);
  const coolWater = water.slice(0, 4);
  for (let ring = 0; ring < 40; ring++) {
    const radius = .18 + ring * .064;
    const count = Math.floor((18 + 122 * radius / 2.7) * detail);
    for (let i = 0; i < count; i++) {
      const a = (i + spread() * .92) / count * TAU;
      if (Math.sin(a * 16 + ring * .42) + Math.sin(a * 7 - ring * .82) + spread() < -.72) continue;
      const r = radius + spread() * .035;
      const color = r < 1.12 && random() > .42 ? water[4] : pick(coolWater);
      point(Math.cos(a) * r, -.045 + spread() * .026, Math.sin(a) * r, color,
        mix(.85, 3.5, random() ** 1.28), 3, r, (.63 + random() * .52) * (1 - r / 4.8));
    }
  }

  // A low bank of snow beneath the gifts, with scattered flakes at its edge.
  const snowTones = [0xd3e1ec, 0xb7cddd, 0x90b1c9, 0xe1e4dc, 0x728fa9].map(rgb);
  const bankRandom = randomSource(2601);
  for (let i = 0; i < 9800 * detail; i++) {
    const a = bankRandom() * TAU;
    const edge = 2.59 + .115 * Math.sin(a * 5 - .6) + .081 * Math.cos(a * 9);
    const r = edge * Math.sqrt(bankRandom());
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const texture = Math.sin(x * 6 + Math.cos(z * 5)) * Math.sin(z * 6 - x * 2);
    if (r > edge - .32 && bankRandom() < (r - edge + .32) * 2.6) continue;
    const tint = snowTones[Math.floor(bankRandom() * snowTones.length)];
    const y = -.037 + (.5 + .5 * texture) * .044 + bankRandom() * .017;
    point(x, y, z, tint, mix(1.15, 2.85, bankRandom() ** 1.3), 11,
      r / edge, (.62 + .23 * bankRandom()) * (.91 + texture * .14));
  }

  // Folded ribbon loops. A varying cross section puts a crease and a rim in each loop.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 575 * detail; i++) {
      const a = random() * TAU;
      const t = (1 - Math.cos(a)) * .5;
      const x = side * (.05 + .43 * t + .022 * spread());
      const y = .033 + .128 * t + Math.sin(a) * .116 * (.68 + .45 * t);
      const fold = spread() * .06;
      const shade = clamp(Math.floor(1.8 + 1.8 * Math.sin(a) + 2.3 * random()), 0, ribbon.length - 1);
      point(x, TOPPER_Y + y + fold, .11 * Math.sin(a) + spread() * .068,
        ribbon[shade], mix(.8, 2.35, random() ** 1.45), 4, random());
    }
    for (let i = 0; i < 325 * detail; i++) {
      const t = random();
      const w = spread();
      if (t > .89 && Math.abs(w) < (t - .89) * 3.4) continue;
      const x = side * (.026 + .27 * t * t + w * (.055 + t * .08));
      const y = .03 - t * .44 + w * .055;
      const shade = clamp(Math.floor(2.1 + 1.6 * w + 1.8 * random()), 0, ribbon.length - 1);
      point(x, TOPPER_Y + y, .041 + .09 * Math.sin(t * 5) + w * .055,
        ribbon[shade], mix(.8, 2.31, random() ** 1.42), 4, random());
    }
  }
  for (let i = 0; i < 185 * detail; i++) {
    const a = random() * TAU;
    const r = Math.sqrt(random());
    point(Math.cos(a) * r * .088, TOPPER_Y + Math.sin(a) * r * .10 + .062,
      .146 + spread() * .06, pick(ribbon.slice(1)), mix(1, 2.4, random()), 4, random());
  }

  // A tiny pulse of gold in the snow before the needles begin to rise.
  for (let i = 0; i < 150 * detail; i++) {
    const a = random() * TAU;
    const r = .18 + random() ** 2.3 * 1.5;
    point(Math.cos(a) * r, .095 + spread() * .055, Math.sin(a) * r,
      pick(gold.slice(2)), mix(1, 3, random() ** 1.6), 7, r);
  }

  // Airborne sparks gather with the first light and reappear around the bow.
  for (let i = 0; i < 230 * detail; i++) {
    const y = mix(.12, 5.75, random() ** 1.2);
    const a = random() * TAU;
    const r = crownRadius(y) + mix(.09, .68, random() ** 2);
    point(Math.cos(a) * r, y, Math.sin(a) * r, pick(light), mix(.9, 3.1, random() ** 1.7), 6, random());
  }
  // Baubles use a shaded sphere with a warm highlight and a small metal cap.
  const glass = [0xb54b53, 0xc9994c, 0x85a6b4, 0xb25e44, 0xd6b6a3].map(rgb);
  for (let i = 0; i < 57; i++) {
    const y = mix(.53, 4.61, (i / 57) ** 1.21);
    const a = i * 2.39996 + .29;
    const r = crownRadius(y) * (.96 + .07 * random());
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const size = mix(.038, .085, random()) * mix(1.14, .65, y / 5);
    const color = glass[i % glass.length];
    const order = random();
    for (let j = 0; j < 88 * detail; j++) {
      const ny = 1 - 2 * random();
      const arc = random() * TAU;
      const band = Math.sqrt(1 - ny * ny);
      const nx = band * Math.cos(arc);
      const nz = band * Math.sin(arc);
      const shine = Math.max(0, -.52 * nx + .69 * ny + .52 * nz);
      const tone = shine ** 10 * .85;
      const tint = color.map((channel, axis) => mix(channel, [1, .88, .68][axis], tone));
      point(x + nx * size, y + ny * size, z + nz * size, tint,
        mix(1.1, 2.05, random()), 9, order, .64 + .51 * shine);
    }
    for (let j = 0; j < 10; j++) {
      point(x + spread() * size * .62, y + size + random() * .022,
        z + spread() * size * .52, gold[3], 1.6, 9, order);
    }
  }

  // Gifts share the tree’s rotation around the base, with paper and ribbons on all faces.
  const presents = [
    [-1.99, .88, .49, .48, .49, -.22, 0x9c3c55, 0xe5bd78],
    [1.84, 1.06, .57, .44, .51, .36, 0x426789, 0xe2c185],
    [-1.41, 1.62, .43, .36, .42, .18, 0x507f6e, 0xe9ca94],
    [1.17, 1.83, .45, .55, .42, -.30, 0x9c4753, 0xf1d69d],
    [.47, 2.14, .51, .30, .42, .19, 0xc49349, 0xf2dcae],
    [-.49, 2.07, .45, .37, .43, -.38, 0x52698a, 0xe6c583],
    [2.13, -.32, .46, .49, .46, .6, 0x8c475f, 0xf0c894],
    [1.39, -1.65, .53, .34, .41, -.5, 0x498476, 0xe8c785],
    [-.16, -2.11, .59, .49, .44, .32, 0x9e5147, 0xe8c785],
    [-1.59, -1.42, .44, .33, .42, -.4, 0xbb9149, 0xf4daad],
    [-2.12, -.43, .45, .49, .48, .12, 0x5e587f, 0xeac896],
  ];
  presents.forEach(([x, z, w, h, d, yaw, wrap, trim], i) => {
    const paper = rgb(wrap);
    const ribbon = rgb(trim);
    const order = i / (presents.length - 1);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    function giftPoint(px, py, pz, color, shade, size) {
      point(x + px * c - pz * s, py, z + px * s + pz * c, color, size, 8, order, shade);
    }
    const spacing = detail < .8 ? .024 : .020;
    const rows = Math.ceil(h / spacing);
    const across = Math.ceil(w / spacing);
    const deep = Math.ceil(d / spacing);
    for (let j = 0; j <= rows; j++) {
      const y = j / rows * h + .012;
      for (const side of [-1, 1]) {
        for (let k = 0; k <= across; k++) {
          const px = (k / across - .5) * w;
          const trimBand = Math.abs(px) < w * .092;
          giftPoint(px, y, d * .5 * side, trimBand ? ribbon : paper,
            (side > 0 ? .93 : .68) + random() * .18, 2.45);
        }
        for (let k = 0; k <= deep; k++) {
          const pz = (k / deep - .5) * d;
          const trimBand = Math.abs(pz) < d * .092;
          giftPoint(w * .5 * side, y, pz, trimBand ? ribbon : paper,
            (side > 0 ? .90 : .65) + random() * .15, 2.45);
        }
      }
    }
    for (let j = 0; j <= across; j++) {
      const px = (j / across - .5) * w;
      for (let k = 0; k <= deep; k++) {
        const pz = (k / deep - .5) * d;
        const trimBand = Math.abs(px) < w * .092 || Math.abs(pz) < d * .092;
        giftPoint(px, h + .012, pz, trimBand ? ribbon : paper, 1.03 + random() * .21, 2.45);
      }
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 109; j++) {
        const a = random() * TAU;
        const t = (1 - Math.cos(a)) * .5;
        giftPoint(side * (.016 + t * .135), h + .049 + t * .06 + .064 * Math.sin(a),
          spread() * .069, ribbon, .65 + random() * .42, 1.7);
      }
    }
    for (let j = 0; j < 43; j++) {
      const a = random() * TAU;
      const r = .15 + random() * .44;
      point(x + Math.cos(a) * r, .052 + random() ** 2 * .23, z + Math.sin(a) * r,
        ribbon, mix(1.15, 2.5, random()), 10, order);
    }
  });

  return new Float32Array(data);
}

export function project(view, x, y, z, cosine = 1, sine = 0) {
  const rx = x * cosine - z * sine;
  const rz = x * sine + z * cosine;
  const cameraY = y * Math.cos(PITCH) - rz * Math.sin(PITCH);
  return {
    x: view.x + rx * view.scale,
    y: view.base - cameraY * view.scale,
    depth: rz * Math.cos(PITCH) + y * Math.sin(PITCH),
    facing: rz,
  };
}
