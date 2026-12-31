// The homepage sea in 3D: a water surface seen in perspective, drawn on the graphics chip
// with WebGL2. Its height is the sum of rolling waves, a crest that follows the pointer, and
// ripples kept in a small texture (the "pool") that the pointer stirs.
//
// Units: the eye floats 1 above the water. z is the distance from it, x is sideways.
// A point sits FOCAL * (1 - height) / z canvas-heights below the horizon.
const FOCAL = 2.5;
const NEAR = 2.2; // the ripple pool starts here,
const FAR = 25; // and ends here; beyond it there are only rolling waves
const CELL = 0.12; // size of one square of the ripple pool

// The rolling waves: direction x, direction z, wavelength, height, speed
const WAVES = [
  [0.25, -0.97, 4.6, 0.034, 0.95],
  [-0.42, -0.91, 2.7, 0.021, 1.15],
  [0.72, -0.69, 1.55, 0.011, 1.3],
  [-0.8, -0.6, 0.92, 0.006, 1.5],
];
const waveGlsl = WAVES.map(([x, z, l, a, s]) => {
  const k = (2 * Math.PI) / l;
  return `addWave(p, vec2(${x.toFixed(3)}, ${z.toFixed(3)}), ${k.toFixed(3)}, ${a.toFixed(4)}, ${(s * Math.sqrt(k)).toFixed(3)}, r);`;
}).join('\n');

// Height (x) and slope (yz) of the water at a point
const surface = `
uniform float time; uniform vec2 pool; uniform sampler2D ripples; uniform vec3 swell; uniform vec2 swellSize;
void addWave(vec2 p, vec2 d, float k, float a, float w, inout vec3 r) {
  float fade = 1.0 - smoothstep(4.0, 13.0, p.y * k / 6.28);  // drop waves too far away to see
  float q = dot(p, d) * k - w * time;
  float s = sin(q);
  r.x += a * fade * (s + 0.25 * cos(2.0 * q));
  r.yz += a * fade * k * d * (cos(q) - 0.5 * sin(2.0 * q));
}
vec2 poolUv(vec2 p) { return vec2(p.x / (2.0 * pool.x) + 0.5, (p.y - ${NEAR.toFixed(1)}) / (pool.y - ${NEAR.toFixed(1)})); }
float ripple(vec2 uv) { return texture(ripples, uv).r; }
vec3 water(vec2 p) {
  vec3 r = vec3(0.0);
  ${waveGlsl}
  // The swell that travels with the pointer
  vec2 to = p - swell.xy;
  float bend = to.y + 0.35 * to.x * to.x / swellSize.x;  // the ends curl back
  float g = swell.z * exp(-to.x * to.x / (swellSize.x * swellSize.x) - bend * bend / (swellSize.y * swellSize.y));
  float dBend = -2.0 * bend * g / (swellSize.y * swellSize.y);
  r += vec3(g, -2.0 * to.x * g / (swellSize.x * swellSize.x) + dBend * 0.7 * to.x / swellSize.x, dBend);
  vec2 uv = poolUv(p);
  vec2 e = 1.0 / vec2(textureSize(ripples, 0));
  float inside = smoothstep(0.0, 0.05, uv.x) * smoothstep(1.0, 0.95, uv.x) * smoothstep(1.0, 0.7, uv.y);
  r.x += ripple(uv) * inside;
  r.yz += vec2(ripple(uv + vec2(e.x, 0)) - ripple(uv - vec2(e.x, 0)),
               ripple(uv + vec2(0, e.y)) - ripple(uv - vec2(0, e.y))) / ${(2 * CELL).toFixed(2)} * inside;
  return r;
}`;

const seaVertex = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 spot; uniform float aspect; out vec2 place;
${surface}
void main() {
  // The grid is even on screen, so near and far water get the same detail
  float down = mix(0.0005, 1.18, spot.y * spot.y * 0.6 + spot.y * 0.4);
  float z = ${FOCAL.toFixed(1)} / down;
  float x = (spot.x - 0.5) * 1.1 * aspect * z / ${FOCAL.toFixed(1)};
  place = vec2(x, z);
  float y = down < 0.001 ? -0.02 : ${FOCAL.toFixed(1)} * (1.0 - water(place).x) / z;
  gl_Position = vec4(x * ${FOCAL.toFixed(1)} / z / aspect * 2.0, 1.0 - 2.0 * y, (1.0 - down / 1.3) * 2.0 - 1.0, 1.0);
}`;

const seaFragment = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 place; uniform float night; out vec4 color;
${surface}
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec3 w = water(place);
  // Small chop, only in the light, not the shape
  vec2 q = place * vec2(2.6, 4.2);
  vec2 chop = vec2(noise(q + time * 0.5) - noise(q + vec2(0.35, 0) + time * 0.5), noise(q - time * 0.45) - noise(q + vec2(0, 0.35) - time * 0.45));
  chop += 0.6 * vec2(noise(q * 2.3 - time) - noise(q * 2.3 + vec2(0.35, 0) - time), noise(q * 2.3 + time) - noise(q * 2.3 + vec2(0, 0.35) + time));
  w.yz += chop * 0.34 * (1.0 - smoothstep(4.0, 16.0, place.y));
  float z = place.y;
  float down = clamp(${FOCAL.toFixed(1)} / z, 0.0, 1.0);
  float calm = 1.0 / (1.0 + z * 0.045);
  vec3 n = normalize(vec3(-w.y * calm, 1.0, -w.z * calm));
  vec3 eye = normalize(vec3(-place.x, 1.0, -z));
  float facing = max(dot(n, eye), 0.0);
  float mirror = 0.03 + 0.97 * pow(1.0 - facing, 5.0);
  vec3 r = reflect(-eye, n);

  vec3 deep = mix(vec3(0.125, 0.315, 0.665), vec3(0.030, 0.070, 0.225), night);
  vec3 mid = mix(vec3(0.200, 0.485, 0.820), vec3(0.060, 0.125, 0.345), night);
  vec3 shallow = mix(vec3(0.500, 0.760, 0.915), vec3(0.150, 0.225, 0.460), night);
  vec3 body = mix(deep, mid, smoothstep(0.0, 0.42, down));
  body = mix(body, shallow, smoothstep(0.45, 0.95, down));
  // Thin crests let light through, troughs are darker
  body = mix(body, shallow, clamp(w.x * 5.0, 0.0, 0.55));
  body *= 1.0 + clamp(w.x * 2.4, -0.16, 0.1);

  vec3 low = mix(vec3(0.800, 0.720, 0.880), vec3(0.200, 0.230, 0.480), night);
  vec3 high = mix(vec3(0.240, 0.360, 0.720), vec3(0.020, 0.035, 0.130), night);
  vec3 sky = mix(low, high, smoothstep(0.0, 0.55, max(r.y, 0.0)));
  vec3 c = mix(body, sky, clamp(mirror * 0.8, 0.0, 0.4));

  // Light comes from the left, as on the cliffs
  vec3 sun = normalize(vec3(-0.55, 0.42, 0.75));
  float toSun = max(dot(r, sun), 0.0);
  float glint = smoothstep(0.984, 0.998, toSun) * 0.26 + pow(toSun, 16.0) * 0.04;
  c += glint * mix(vec3(1.0, 0.93, 0.86), vec3(0.38, 0.46, 0.70), night);

  // Foam where the water is steep, and in lines rolling up to the sand
  float steep = smoothstep(0.34, 0.75, length(w.yz)) * smoothstep(0.0, 0.05, w.x);
  float roll = sin((z + w.x * 5.0 + 0.10 * sin(place.x * 2.1 + time * 0.4)) * 7.0 + time * 1.1);
  float shore = smoothstep(0.62, 0.95, down) * smoothstep(0.78, 1.0, roll) * 0.6;
  // White water along the top of the crest that follows the pointer
  vec2 to = place - swell.xy;
  float bend = to.y + 0.35 * to.x * to.x / swellSize.x;
  float along = exp(-to.x * to.x / (swellSize.x * swellSize.x) * 1.6);
  float fromTop = (bend + 0.25 * swellSize.y) / swellSize.y;
  float lace = noise(place * vec2(5.0, 9.0) + vec2(0, time * 0.8)) * 0.6 + noise(place * vec2(13.0, 22.0) - time * 0.5) * 0.4;
  float cap = along * (1.0 - smoothstep(0.05, 0.75, abs(fromTop))) * smoothstep(0.006, 0.022, swell.z / swell.y);
  shore += smoothstep(0.58, 0.80, cap * 0.55 + lace * 0.62) * mix(cap, 1.0, 0.4);
  c = mix(c, mix(vec3(0.96, 0.98, 1.0), vec3(0.42, 0.50, 0.72), night), clamp(steep * 0.5 * smoothstep(0.35, 0.6, lace) + shore, 0.0, 0.88));

  color = vec4(c, 1.0);
}`;

const poolVertex = `#version 300 es
in vec2 spot; out vec2 uv; void main() { uv = spot; gl_Position = vec4(spot * 2.0 - 1.0, 0, 1); }`;
// The wave equation: r is height now, g is height one step ago
const poolFragment = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 uv; uniform sampler2D ripples; uniform vec2 pool; uniform vec4 from; uniform vec2 push; out vec4 next;
void main() {
  vec2 e = 1.0 / vec2(textureSize(ripples, 0));
  vec2 h = texture(ripples, uv).rg;
  float around = texture(ripples, uv + vec2(e.x, 0)).r + texture(ripples, uv - vec2(e.x, 0)).r
               + texture(ripples, uv + vec2(0, e.y)).r + texture(ripples, uv - vec2(0, e.y)).r;
  float v = 2.0 * h.r - h.g + 0.16 * (around - 4.0 * h.r);
  v = mix(v, h.r, 0.012) * 0.991;
  vec2 p = vec2((uv.x - 0.5) * 2.0 * pool.x, mix(${NEAR.toFixed(1)}, pool.y, uv.y));
  // Push along the whole path since the last step, so fast moves leave no gaps
  vec2 a = from.xy, b = from.zw, ab = b - a;
  vec2 near = a + ab * clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
  float d = length(p - near) / push.y;
  v += push.x * (1.0 - d * d) * exp(-d * d);
  next = vec4(clamp(v, -0.25, 0.25), h.r, 0, 1);
}`;

type Pair = [number, number];
type Program = { program: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };

// Preparing a program can take over a second, so where possible the browser does it in the
// background: asking for any result before it is done would freeze the page.
async function build(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
): Promise<Program> {
  const background = gl.getExtension('KHR_parallel_shader_compile');
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'spot');
  gl.linkProgram(program);
  while (
    background &&
    !gl.isContextLost() &&
    !gl.getProgramParameter(program, background.COMPLETION_STATUS_KHR)
  ) {
    await new Promise((done) => setTimeout(done, 50));
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`The sea could not be drawn: ${gl.getProgramInfoLog(program)}`);
  }
  const at: Program['at'] = {};
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(program, i)!;
    at[name] = gl.getUniformLocation(program, name);
  }
  return { program, at };
}

function shape(gl: WebGL2RenderingContext, spots: Float32Array, order?: Uint32Array) {
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, spots, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  if (order) {
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
  }
  return array;
}

// A sheet of small triangles covering the canvas, for the waves to bend
function sheet(cols: number, rows: number) {
  const spots: number[] = [];
  const order: number[] = [];
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      spots.push(c / cols, r / rows);
      if (r === rows || c === cols) continue;
      const a = r * (cols + 1) + c;
      const b = a + cols + 1;
      order.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return { spots: new Float32Array(spots), order: new Uint32Array(order) };
}

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

/**
 * Draws the sea on the canvas and calls `onChange(true)` once it shows. The boat, if given,
 * gets --ride and --lean to move with the water under it. The sea stops for good, with
 * `onChange(false)`, when `signal` aborts or the browser takes the graphics chip away.
 * Returns without drawing if the browser can't do it.
 */
export async function startOcean(
  canvas: HTMLCanvasElement,
  beach: HTMLElement,
  boat: HTMLElement | null,
  signal: AbortSignal,
  onChange: (running: boolean) => void,
) {
  const gl = canvas.getContext('webgl2', { alpha: false, powerPreference: 'low-power' });
  // Drawing into the pool needs one of these; some phones only have the second
  if (!gl || gl.isContextLost()) return;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float'))
    return;

  const [sea, pool] = await Promise.all([
    build(gl, seaVertex, seaFragment),
    build(gl, poolVertex, poolFragment),
  ]);
  if (signal.aborted) return;
  const { spots, order } = sheet(260, 120);
  const water = shape(gl, spots, order);
  const square = shape(gl, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));

  let width = 0;
  let height = 0;
  let cols = 0;
  const rows = Math.round((FAR - NEAR) / CELL);
  // Two copies of the pool: each step reads one and draws the other
  let pools: { texture: WebGLTexture; target: WebGLFramebuffer }[] = [];
  let boatSpot: Pair = [0, 0];

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!gl || !w || !h) return;
    // Sharp on dense screens, but never more than about 4 million pixels
    const wanted = Math.round(w * Math.min(devicePixelRatio, 1.75, Math.sqrt(4e6 / (w * h))));
    if (w === width && h === height && canvas.width === wanted) return;
    width = w;
    height = h;
    canvas.width = wanted;
    canvas.height = Math.round((h * wanted) / w);
    if (boat) {
      const top = canvas.offsetParent instanceof HTMLElement ? canvas.offsetParent.offsetTop : 0;
      // The waterline, in the middle of the hull
      const drawing = boat.offsetWidth;
      boatSpot = toWater(boat.offsetLeft + drawing / 2, boat.offsetTop + drawing * 0.8 - top);
    }

    cols = Math.min(640, Math.ceil(((w / h) * (FAR / FOCAL)) / CELL));
    for (const { texture, target } of pools) {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(target);
    }
    pools = [0, 1].map(() => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG16F, cols, rows); // starts out flat: all zeros
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const target = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      return { texture, target };
    });
  }

  // From a spot on the canvas to the spot on the water that shows there
  function toWater(x: number, y: number): Pair {
    const z = (FOCAL * height) / y;
    return [((x - width / 2) * z) / (FOCAL * height), z];
  }

  // Where the pointer is, kept on the water so it still leads the crest from the sky or sand
  const pointer = { x: 0, y: 0, strength: 0 };
  // The crest, chasing the pointer
  const crest = { x: 0, y: 0, strength: 0 };
  let met = false;
  let splash = false;
  let previous: Pair | undefined;

  function follow({ clientX, clientY }: { clientX: number; clientY: number }) {
    const box = canvas.getBoundingClientRect();
    if (!box.height) return;
    const y = clientY - box.top;
    const away = Math.max(-y, y - box.height, 0) / box.height;
    pointer.x = clientX - box.left;
    pointer.y = clamp(y, box.height * 0.16, box.height * 0.72);
    pointer.strength = Math.max(0.45, 1 - away * 0.6);
    // The first time, rise where the pointer is instead of rushing in from the corner
    if (!met) Object.assign(crest, { x: pointer.x, y: pointer.y });
    met = true;
  }
  const settle = () => (pointer.strength = 0);

  const listen = { passive: true, signal };
  let resting = 0;
  beach.addEventListener('pointermove', follow, listen);
  beach.addEventListener(
    'pointerdown',
    (event) => {
      follow(event);
      splash = event.target === canvas; // not the boat, or the sand the crab digs in
    },
    listen,
  );
  beach.addEventListener(
    'pointerleave',
    (event) => {
      if (event.pointerType !== 'touch') settle();
    },
    listen,
  );
  // Fingers: unlike pointer events, touch events keep coming while the page scrolls.
  // The crest rolls on for a moment after the finger lifts.
  beach.addEventListener('touchstart', () => clearTimeout(resting), listen);
  beach.addEventListener('touchmove', (event) => follow(event.touches[0]), listen);
  for (const end of ['touchend', 'touchcancel'] as const) {
    beach.addEventListener(
      end,
      (event) => {
        clearTimeout(resting);
        if (!event.touches.length) resting = window.setTimeout(settle, 1500);
      },
      listen,
    );
  }

  // The two biggest rolling waves and the crest, worked out again here for the boat
  function rideBoat(time: number, [x, z]: Pair, tall: number, [wide, deep]: Pair) {
    if (!boat) return;
    const [boatX, boatZ] = boatSpot;
    const heightAt = (at: number) => {
      let h = tall * Math.exp(-(((at - x) / wide) ** 2) - ((boatZ - z) / deep) ** 2);
      for (const [dx, dz, length, size, speed] of WAVES.slice(0, 2)) {
        const k = (2 * Math.PI) / length;
        h += size * Math.sin((at * dx + boatZ * dz) * k - speed * Math.sqrt(k) * time);
      }
      return h;
    };
    const ride = (-heightAt(boatX) * FOCAL * height) / boatZ;
    const slope = (heightAt(boatX + 0.3) - heightAt(boatX - 0.3)) / 0.6;
    boat.style.setProperty('--ride', `${ride.toFixed(2)}px`);
    boat.style.setProperty('--lean', `${clamp(-75 * Math.atan(slope), -14, 14).toFixed(2)}deg`);
  }

  const { dataset } = document.documentElement;
  const isNight = () => (dataset.theme === 'dark' ? 1 : 0);
  let night = isNight();
  let frame = 0;
  let before = 0;
  let time = 0;
  let owed = 0; // time the pool still has to catch up on
  let visible = false;
  let shown = false;

  function draw(now: number) {
    if (!gl) return;
    frame = requestAnimationFrame(draw);
    const passed = Math.min((now - before) / 1000, 0.05);
    before = now;
    time += passed;
    owed += passed;
    resize();
    if (!width) return;

    // Same 0.8s as the rest of the scene
    night += clamp(isNight() - night, -passed / 0.8, passed / 0.8);

    const { x, y } = crest;
    const catchUp = 1 - Math.exp(-passed * 6);
    crest.x += (pointer.x - x) * catchUp;
    crest.y += (pointer.y - y) * catchUp;
    crest.strength += (pointer.strength - crest.strength) * (1 - Math.exp(-passed * 2.5));
    const here = toWater(crest.x, Math.max(crest.y, 1));
    const z = here[1];
    // Bigger when far away, so it looks the same size anywhere on screen
    const size: Pair = [0.42 * z, 0.17 * z];
    const tall = 0.03 * z * crest.strength;

    const poolSize: Pair = [(cols * CELL) / 2, FAR];
    const speed = Math.hypot(crest.x - x, crest.y - y) / Math.max(passed, 0.001) / width;
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(pool.program);
    gl.bindVertexArray(square);
    gl.viewport(0, 0, cols, rows);
    gl.uniform2f(pool.at.pool, ...poolSize);
    // Always 60 steps a second, so ripples run at one speed on every screen
    for (; owed >= 1 / 60; owed -= 1 / 60) {
      const stir = Math.min(speed * 0.016, 0.011) * crest.strength + (splash ? 0.09 : 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, pools[1].target);
      gl.bindTexture(gl.TEXTURE_2D, pools[0].texture);
      gl.uniform4f(pool.at.from, ...(previous ?? here), ...here);
      gl.uniform2f(pool.at.push, stir, Math.min(0.2 + z * 0.045, 0.9));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      pools.reverse();
      previous = here;
      splash = false;
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(sea.program);
    gl.bindVertexArray(water);
    gl.bindTexture(gl.TEXTURE_2D, pools[0].texture);
    gl.uniform1f(sea.at.time, time);
    gl.uniform1f(sea.at.aspect, width / height);
    gl.uniform1f(sea.at.night, night);
    gl.uniform2f(sea.at.pool, ...poolSize);
    gl.uniform3f(sea.at.swell, ...here, tall);
    gl.uniform2f(sea.at.swellSize, ...size);
    gl.drawElements(gl.TRIANGLES, order.length, gl.UNSIGNED_INT, 0);

    rideBoat(time, here, tall, size);
    if (!shown) onChange((shown = true));
  }

  // Rest while the sea is off screen; the browser already pauses hidden tabs
  const watcher = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting === visible) return;
    visible = entry.isIntersecting;
    before = performance.now();
    if (visible) frame = requestAnimationFrame(draw);
    else cancelAnimationFrame(frame);
  });
  watcher.observe(canvas);

  signal.addEventListener('abort', () => {
    watcher.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(resting);
    onChange(false);
  });
}
