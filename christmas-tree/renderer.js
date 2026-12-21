import { TOPPER_Y, PITCH, project, smooth } from './geometry.js?v=garland-2';
import { timing } from './content.js';

const vertexSource = `
attribute vec3 aPosition;
attribute vec3 aColor;
attribute vec4 aInfo;
uniform vec3 uViewport;
uniform vec3 uView;
uniform vec2 uRotation;
uniform vec4 uCues;
uniform vec2 uRise;
uniform vec2 uSnowbank;
uniform vec2 uGarland;
uniform vec2 uGarlandTwinkle;
uniform vec2 uLights;
uniform vec2 uGifts;
uniform mediump float uGlow;
varying mediump vec3 vColor;
varying mediump vec3 vStyle;

float bell(float x) { return exp(-x * x); }

void main() {
  vec3 p = aPosition;
  float size = aInfo.x;
  float kind = aInfo.y;
  if (uGlow > .5 && kind == 11.0 && uCues.x >= uSnowbank.y) {
    gl_Position = vec4(3.0, 3.0, 0.0, 1.0);
    gl_PointSize = 1.0;
    return;
  }
  float cue = aInfo.z;
  float seed = aInfo.w;
  float age = uCues.x;
  float time = uCues.y;
  float motion = uCues.z;
  float topperTime = uCues.w;
  float alpha = 1.0;
  vec3 color = aColor;
  const vec3 champagne = vec3(1.0, 0.79, 0.43);
  float rise = clamp((age - uRise.x) / (uRise.y - uRise.x), 0.0, 1.0);
  float height = clamp(p.y / 5.12, 0.0, 1.0);
  float tremble = sin(time * 1.8 + seed * 30.0);

  if (kind == 0.0 || kind == 5.0) {
    float lift = smoothstep(0.08 + height * .26, .68 + height * .32, rise);
    float gather = smoothstep(0.0, uRise.x + .24, age);
    float radius = mix(.39, 1.0, lift);
    float swirl = (1.0 - lift) * (1.1 + height * 2.9) + sin(seed * 7.0) * lift * (1.0 - lift);
    p.xz = mat2(cos(swirl), -sin(swirl), sin(swirl), cos(swirl)) * p.xz * radius;
    float overshoot = sin(lift * 3.1416) * (.33 + .22 * seed);
    p.y = mix(.06 + seed * .11, p.y + overshoot, lift);
    float wave = bell((height - (rise * 1.38 - .19)) * 6.2) * sin(rise * 3.1416);
    alpha = gather * mix(.53, 1.0, smoothstep(.07, .28, rise));
    color = mix(champagne * (.39 + .33 * seed), color, smoothstep(0.0, .43, rise));
    color += vec3(.40, .53, .35) * wave * (.34 + .7 * seed);
    color *= .93 + .055 * tremble * motion;
    p.x += .015 * height * sin(time * 1.15 + p.y * 1.17 + p.z * 2.0) * motion;
  } else if (kind == 1.0) {
    float draw = clamp((age - uGarland.x) / (uGarland.y - uGarland.x), 0.0, 1.0);
    alpha = smoothstep(-.012, .016, draw - cue) * step(uGarland.x, age);
    float head = exp(-abs(draw - cue) * 65.0) * sin(draw * 3.1416);
    float twinkle = uGarlandTwinkle.y * bell((cue - uGarlandTwinkle.x) * 46.0);
    color *= .80 + .17 * seed + .09 * tremble * motion + 1.3 * head + .53 * twinkle;
    color += vec3(.14, .08, .02) * twinkle;
    size *= 1.0 + head * .65;
    if (uGlow > 0.5) {
      alpha *= (seed > .962 ? .27 : .10) + head * .67 + twinkle * .24;
      size *= 5.5 + 9.0 * head + twinkle * 1.35;
    }
  } else if (kind == 2.0) {
    float pop = max(0.0, age - mix(uLights.x, uLights.y, cue));
    alpha = smoothstep(0.0, .22, pop);
    size *= smoothstep(0.0, .28, pop) + .32 * bell((pop - .22) * 9.0);
    color *= .81 + .24 * seed + .14 * tremble * motion;
    if (uGlow > .5) { size *= 5.6; alpha *= .38; }
  } else if (kind == 3.0) {
    float ripple = sin(cue * 19.0 - time * 2.5 + seed);
    alpha = (.57 + .30 * ripple) * (.33 + .67 * smoothstep(.4, 2.7, age));
    color *= .9 + .22 * ripple;
    p.y += .009 * ripple * motion;
  } else if (kind == 4.0) {
    float enter = smoothstep(0.0, .68, age - topperTime - .25 * cue);
    float settle = enter + .13 * sin(enter * 3.1416);
    p.xy = (p.xy - vec2(0.0, ${TOPPER_Y})) * mix(.35, 1.0, settle) + vec2(0.0, ${TOPPER_Y});
    p.y += .022 * sin(time * 2.15) * motion;
    alpha = enter;
    color *= .92 + .14 * tremble * motion + .27 * sin(enter * 3.1416);
    if (uGlow > .5) { size *= 5.1; alpha *= .19; }
  } else if (kind == 6.0) {
    float ascend = bell((height - rise * 1.13) * 5.0) * sin(rise * 3.1416);
    float burst = max(0.0, age - topperTime - .18 * cue);
    float burstLight = smoothstep(0.0, .17, burst) * (1.0 - smoothstep(.20, 1.3, burst));
    float idle = pow(max(0.0, sin(time * (1.15 + cue) + seed * 27.0)), 16.0) * motion;
    float high = step(.72, height);
    alpha = max(max(ascend * (.7 + .31 * tremble), burstLight * high), idle * .63 * smoothstep(topperTime, topperTime + 1.2, age));
    p.xz *= mix(.55, 1.0, smoothstep(0.0, .55, rise));
    p.y += motion * (.10 * sin(time + seed * 12.0) + burstLight * high * .36);
    p.x += motion * .07 * sin(time + cue * 8.0);
    if (uGlow > .5) { size *= 6.5; alpha *= .45; }
  } else if (kind == 7.0) {
    float gather = smoothstep(0.0, uRise.x + .8, age);
    float phase = age * 2.75 + cue * 3.0;
    p.xz = mat2(cos(phase), -sin(phase), sin(phase), cos(phase)) * p.xz * (1.0 - .75 * gather);
    p.y += gather * smoothstep(0.0, 1.5, cue) * .43;
    alpha = mix(.36, .91, gather) * (1.0 - smoothstep(.25, .62, rise));
    alpha *= .51 + .49 * sin(time * 3.2 + seed * 19.0);
    if (uGlow > .5) { size *= 7.0; alpha *= .52; }
  } else if (kind == 8.0 || kind == 10.0) {
    float dropAge = age - mix(uGifts.x, uGifts.y, cue);
    float fall = clamp(dropAge / .67, 0.0, 1.0);
    float impact = max(0.0, dropAge - .67);
    if (kind == 8.0) {
      float bounce = max(0.0, sin(impact * 18.0)) * exp(-10.0 * impact);
      p.y = p.y * (1.0 - .12 * bell((dropAge - .69) * 24.0) * smoothstep(.58, .67, dropAge))
        + (1.0 - fall * fall) * 1.03 + bounce * .23;
      alpha = smoothstep(0.0, .23, dropAge);
    } else {
      alpha = smoothstep(.64, .77, dropAge) * (1.0 - smoothstep(.86, 1.35, dropAge));
      p.y += impact * .42 * seed;
      if (uGlow > .5) { size *= 5.4; alpha *= .43; }
    }
  } else if (kind == 9.0) {
    float pop = age - mix(uLights.x + .27, uLights.y + .34, cue);
    alpha = smoothstep(0.0, .29, pop);
    size *= .68 + .32 * alpha + .22 * bell((pop - .21) * 8.0);
    color *= .91 + .09 * tremble * motion;
  } else if (kind == 11.0) {
    // The frost front carries powder outward before each fleck settles on the bank.
    float edge = clamp(cue + .038 * sin(p.x * 6.2 + p.z * 2.4) + (seed - .5) * .11, 0.0, 1.0);
    float travel = uSnowbank.y - uSnowbank.x;
    float driftAge = age - uSnowbank.x - travel * .73 * pow(edge, .86);
    float settle = smoothstep(0.0, travel * .27, driftAge);
    float fresh = smoothstep(0.0, .15, driftAge);
    float crest = bell((settle - .33) * 3.9) * fresh;

    float turn = (1.0 - settle) * (.25 + seed * .29);
    p.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p.xz * mix(.67, 1.0, settle);
    p.y += sin(settle * 3.14159) * mix(.045, .31, seed * seed) * (.38 + cue * .62);
    alpha = fresh * mix(.70, 1.0, settle) * mix(.85, .30, smoothstep(.68, 1.0, cue));
    color *= .93 + .18 * seed;
    color += vec3(.27, .40, .47) * crest * (.55 + seed * .45);
    if (uGlow > .5) {
      size *= 5.6;
      alpha *= crest * .48;
    }
  }

  vec2 rotation = (kind == 4.0 || kind == 11.0) ? vec2(1.0, 0.0) : uRotation;
  float rx = p.x * rotation.x - p.z * rotation.y;
  float rz = p.x * rotation.y + p.z * rotation.x;
  float cy = p.y * ${Math.cos(PITCH)} - rz * ${Math.sin(PITCH)};
  float cz = rz * ${Math.cos(PITCH)} + p.y * ${Math.sin(PITCH)};

  if (kind == 0.0 || kind == 5.0) {
    vec2 normal = normalize(vec2(rx + .0001, rz + .0001));
    float lit = max(0.0, dot(normal, vec2(-.45, .89)));
    color *= (.53 + lit * .66 + seed * .14);
  } else if (kind == 1.0 || kind == 2.0) {
    float front = smoothstep(-.5, .21, rz / max(.12, length(p.xz)));
    color *= mix(.44, 1.1, front);
    if (kind == 1.0) alpha *= .35 + .65 * front;
  }
  if (kind == 8.0 || kind == 10.0) {
    float behindBranches = smoothstep(.40, 1.48, -rz) * (1.0 - smoothstep(1.05, 1.80, abs(rx)));
    alpha *= 1.0 - .98 * behindBranches;
  }

  vec2 screen = vec2(uView.x + rx * uView.z, uView.y - cy * uView.z);
  gl_Position = vec4(2.0 * screen.x / uViewport.x - 1.0, 1.0 - 2.0 * screen.y / uViewport.y, -.2 * cz, 1.0);
  gl_PointSize = max(1.1, size * clamp(uView.z / 97.0, .77, 1.55) * uViewport.z);
  vColor = color;
  vStyle = vec3(alpha, kind, seed);
}
`;

const fragmentSource = `
precision mediump float;
uniform mediump float uGlow;
varying mediump vec3 vColor;
varying mediump vec3 vStyle;
void main() {
  float alpha = vStyle.x;
  float kind = vStyle.y;
  float seed = vStyle.z;
  vec2 p = abs(gl_PointCoord * 2.0 - 1.0);
  if (uGlow > .5) {
    float r = length(p);
    alpha *= max(0.0, 1.0 - r) * max(0.0, 1.0 - r);
  } else if (kind == 3.0 || kind == 11.0) {
    alpha *= step(p.y, kind == 11.0 ? .61 : .39) * step(p.x, .97);
  } else if (kind == 0.0 || kind == 5.0) {
    float shortSide = seed < .43 ? p.x : p.y;
    alpha *= step(shortSide, .56 + .38 * seed);
  } else if (kind == 6.0 || kind == 10.0 || (kind == 2.0 && seed > .82)) {
    alpha *= max(step(p.x, .30), step(p.y, .30)) * step(p.x + p.y, 1.05);
  } else {
    alpha *= step(p.x + p.y * .58, 1.29);
  }
  if (alpha < (uGlow > .5 ? .009 : .07)) discard;
  gl_FragColor = vec4(vColor, min(1.0, alpha));
}
`;

function shader(gl, type, source) {
  const result = gl.createShader(type);
  gl.shaderSource(result, source);
  gl.compileShader(result);
  if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(result));
  return result;
}

export function createRenderer(canvas, points) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl, gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, shader(gl, gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);

  // Only luminous points need the additive pass. Pack them after the main draw.
  const glowPoints = [];
  for (let offset = 0; offset < points.length; offset += 10) {
    const kind = points[offset + 7];
    const glows = kind === 1 || kind === 2 || kind === 4 || kind === 6 || kind === 7 ||
      kind === 10 || (kind === 11 && points[offset + 9] >= .94);
    if (glows) glowPoints.push(...points.subarray(offset, offset + 10));
  }
  const glow = new Float32Array(glowPoints);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, points.byteLength + glow.byteLength, gl.STATIC_DRAW);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, points);
  gl.bufferSubData(gl.ARRAY_BUFFER, points.byteLength, glow);
  for (const [name, size, offset] of [['aPosition', 3, 0], ['aColor', 3, 12], ['aInfo', 4, 24]]) {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 40, offset);
  }
  const uniform = {};
  for (const name of ['Viewport', 'View', 'Rotation', 'Cues', 'Rise', 'Snowbank', 'Garland', 'GarlandTwinkle', 'Lights', 'Gifts', 'Glow']) {
    uniform[name] = gl.getUniformLocation(program, 'u' + name);
  }
  gl.uniform2f(uniform.Garland, ...timing.garland);
  gl.uniform2f(uniform.Lights, ...timing.lights);
  gl.uniform2f(uniform.Gifts, ...timing.gifts);
  gl.uniform2f(uniform.Rise, ...timing.rise);
  gl.uniform2f(uniform.Snowbank, ...timing.snowbank);
  gl.enable(gl.BLEND);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.clearColor(0, 0, 0, 0);

  return {
    resize(width, height, ratio) {
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform3f(uniform.Viewport, width, height, ratio);
    },
    draw(view, cosine, sine, age, time, motion, garlandCue, garlandTwinkle) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(uniform.View, view.x, view.base, view.scale);
      gl.uniform2f(uniform.Rotation, cosine, sine);
      gl.uniform4f(uniform.Cues, age, time, Number(motion), timing.topper);
      gl.uniform2f(uniform.GarlandTwinkle, garlandCue, garlandTwinkle);
      gl.uniform1f(uniform.Glow, 0);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.POINTS, 0, points.length / 10);

      gl.uniform1f(uniform.Glow, 1);
      gl.depthMask(false);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.POINTS, points.length / 10, glow.length / 10);
      gl.depthMask(true);
    },
  };
}

// A still projection of the same tree for devices without a working WebGL context.
export function createStillRenderer(canvas, points) {
  const ctx = canvas.getContext('2d');
  let width, height, ratio;
  let needsPaint = true;
  return {
    resize(w, h, dpr) {
      width = w;
      height = h;
      ratio = dpr;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      needsPaint = true;
    },
    draw(view, cosine, sine) {
      if (!ctx || !needsPaint) return;
      needsPaint = false;
      ctx.clearRect(0, 0, width, height);
      const picture = [];
      for (let i = 0; i < points.length; i += 10) {
        const kind = points[i + 7];
        if (kind === 6 || kind === 7 || kind === 10) continue;
        const stationary = kind === 4 || kind === 11;
        const xy = project(view, points[i], points[i + 1], points[i + 2],
          stationary ? 1 : cosine, stationary ? 0 : sine);
        const size = Math.max(1 / ratio, points[i + 6] * view.scale / 103);
        const shade = stationary || kind === 8 ? 1 : .59 + .43 * Math.max(0, xy.facing / 2 + .34);
        const color = Array.from(points.subarray(i + 3, i + 6), v => Math.min(255, Math.round(v * shade * 255)));
        picture.push({ ...xy, size, color, kind, cue: points[i + 8] });
      }
      picture.sort((a, b) => a.depth - b.depth);
      for (const { x, y, size, color, kind, facing, cue } of picture) {
        const behindBranches = smooth(.40, 1.48, -facing) * (1 - smooth(1.05, 1.80, Math.abs(x - view.x) / view.scale));
        ctx.globalAlpha = kind === 8 ? 1 - .98 * behindBranches : kind === 11 ? .82 - .48 * smooth(.68, 1, cue) : 1;
        ctx.fillStyle = `rgb(${color.join(' ')})`;
        ctx.fillRect(x, y, size, kind === 3 || kind === 0 ? size * .65 : size);
      }
      ctx.globalAlpha = 1;
    },
  };
}
