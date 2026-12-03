// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Relief Map
// A piece of real terrain in WebGL2, no library, behind the whole section: the elevation grid at
// the end of the file, seen from the valley floor, lit by the real sun over that place at this
// minute, its shadows cast across the ridges, the far slopes lost in haze. On arrival the camera
// glides in over the flat contour map while the relief rises and the sun runs up to the present
// hour. A slider moves the sun through the day, Now goes back to the real time. The peaks
// are the <li data-lat data-lon> of the markup, set on their summits and hidden when a ridge
// stands in front; the first one is the summit the camera turns around. data-tz on the root is
// the place's time zone, for the slider's hours. The tunable numbers are the constants below; the
// look is in the --kz-relief-map-* variables. Without WebGL2 the peaks stay a list.
(() => {
  const SELECTOR = '[data-kodza-relief-map]';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  const RISE = 2.2;              // s, the flat map rising into relief
  const SWEEP = 2.6;             // s, the sun running up to the present hour, from…
  const SWEEP_FROM = 240;        // …this many minutes earlier
  const SWEEP_AT = 0.6;          // the sun starts when the relief is this far up
  const SUN_TWEEN = 0.8;         // s, the sun going back to the real time on Now
  const PITCH = 0.16;            // rad above the summit's level, the resting view: low, from the valley
  const PITCH_TOP = 0.42;        // rad, the view it starts from, a little higher…
  const DISTANCE = 1.7;          // the camera's distance to the summit, the slab being 2 across…
  const DISTANCE_TOP = 2.15;     // …and further back: close enough that the terrain fills the frame
  const PITCH_MIN = 0.05;
  const PITCH_MAX = 0.6;
  const YAW = -Math.PI / 2 - 0.35; // rad, where the camera stands: west-north-west of the summit, the midday sun from the side
  const YAW_SPAN = 0.6;          // rad it can turn either way, before the mirrored terrain shows close up
  const YAW_ENTER = 0.3;         // rad it turns while it comes in
  const SWAY = 0.12;             // rad, the slow swing left and right at rest…
  const SWAY_PERIOD = 22;        // …s per swing
  const AIM = [0.66, 0.4];       // where the summit sits in the section, at most this far right
  const HAZE = 0.85;             // the haze on the far slopes, 0 to 1…
  const HAZE_FROM = 0.15;        // …from this far behind the summit…
  const HAZE_TO = 1.9;           // …to this far
  const MIST = 0.5;              // the mist on the valley floors…
  const MIST_DEPTH = 1100;       // …in the lowest metres
  const EDGE = 0.22;             // how far in from the terrain's outer edges it fades into the page
  const SPREAD = 0.5;            // how far the terrain goes on past the real data, mirrored, as a share of its width
  const RESUME = 3.5;            // s after a drag or a key before the swing goes on (waiting, not motion)
  const FRICTION = 4;            // how fast a flung map slows down
  const KEY_TURN = Math.PI / 12; // a left or right arrow: 15°
  const KEY_TILT = Math.PI / 18; // an up or down arrow: 10°
  const FOV = 36;                // degrees, the camera's vertical field
  const STEM = 26;               // px, the line from a label down to its summit (as in the CSS)
  const SOFT = 10;               // shadow edges: higher is sharper
  const MOON = 0.5;              // the night light, from the west-south-west, times the sun
  const DPR_MAX = 2;
  const WORDS = {
    stage: 'Relief map: drag or use the arrow keys to turn the view',
    sun: 'Sun',
    now: 'Now',
  };

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const mix = (a, b, t) => a + (b - a) * t;
  const rad = Math.PI / 180;
  // The sun seen from a place at that date (NOAA's short formulas): east, north and up
  const sunFrom = (date, latDeg, lonDeg) => {
    const d = date / 864e5 - 10957.5;
    const g = (357.529 + 0.98560028 * d) * rad;
    const q = 280.459 + 0.98564736 * d;
    const l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
    const e = (23.439 - 0.00000036 * d) * rad;
    const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
    const dec = Math.asin(Math.sin(e) * Math.sin(l));
    const gmst = (18.697374558 + 24.06570982441908 * d) * 15 * rad;
    const h = gmst + lonDeg * rad - ra;
    const phi = latDeg * rad;
    return [
      -Math.cos(dec) * Math.sin(h),
      Math.cos(phi) * Math.sin(dec) - Math.sin(phi) * Math.cos(dec) * Math.cos(h),
      Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(h),
    ];
  };
  // A CSS colour as 0–1 channels, whatever its syntax (color-mix, oklch…)
  let probe = null;
  const rgbOf = (value) => {
    probe ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = '#000';
    probe.fillStyle = value;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  };
  // Column-major 4x4 matrices, as GLSL reads them
  const multiply = (a, b) => {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
    }
    return out;
  };
  const perspective = (fovy, aspect, near, far) => {
    const f = 1 / Math.tan(fovy / 2);
    const nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  };
  const lookAt = (eye, target) => {
    let z = eye.map((v, i) => v - target[i]);
    const zl = Math.hypot(...z);
    z = z.map((v) => v / zl);
    let x = [z[2], 0, -z[0]]; // up × z, with up = +Y
    const xl = Math.hypot(...x) || 1;
    x = x.map((v) => v / xl);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const dot = (a) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2];
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x), -dot(y), -dot(z), 1]);
  };

  // The map: x east, y up, z south, the real grid from -1 to 1. Past it the terrain goes on as its
  // mirror image (as a texture's MIRRORED_REPEAT reads it), so the ground reaches the frame's edges
  // and only the haze ends it. Heights in metres from the grid, read by texelFetch
  const VERTEX = `#version 300 es
  in vec2 a_v;
  uniform highp sampler2D u_h;
  uniform mat4 u_mvp;
  uniform float u_n, u_low, u_k;
  out vec3 v_n, v_w;
  out float v_h;
  out vec2 v_uv;
  int top;
  int fold(int c) { return c < 0 ? -c - 1 : c > top ? 2 * top + 1 - c : c; }
  float at(ivec2 c) { return texelFetch(u_h, ivec2(fold(c.x), fold(c.y)), 0).r; }
  void main() {
    top = int(u_n) - 1;
    ivec2 c = ivec2(a_v);
    float h = at(c);
    float hl = at(c - ivec2(1, 0));
    float hr = at(c + ivec2(1, 0));
    float hu = at(c - ivec2(0, 1));
    float hd = at(c + ivec2(0, 1));
    float span = 4.0 / (u_n - 1.0);
    v_n = normalize(vec3((hl - hr) * u_k / span, 1.0, (hu - hd) * u_k / span));
    v_h = h;
    v_uv = (a_v + 0.5) / u_n;
    v_w = vec3(-1.0 + 2.0 * a_v.x / (u_n - 1.0), (h - u_low) * u_k, -1.0 + 2.0 * a_v.y / (u_n - 1.0));
    gl_Position = u_mvp * vec4(v_w, 1.0);
  }`;

  const FRAGMENT = `#version 300 es
  precision highp float;
  in vec3 v_n, v_w;
  in float v_h;
  in vec2 v_uv;
  uniform sampler2D u_shadow;
  uniform vec3 u_sun, u_moon, u_ink, u_lit, u_shade, u_haze, u_eye;
  uniform vec2 u_fog;
  uniform float u_day, u_lines, u_alpha, u_low;
  out vec4 o;
  // A line every unit of f, w px wide, faded where the lines crowd together
  float contour(float f, float w, float crowd) {
    float fw = max(fwidth(f), 1e-5);
    float d = abs(fract(f - 0.5) - 0.5) / fw;
    return clamp(w * 0.5 + 0.5 - d, 0.0, 1.0) * (1.0 - smoothstep(crowd * 0.5, crowd, fw));
  }
  void main() {
    vec3 n = normalize(v_n);
    float shadow = texture(u_shadow, v_uv).r;
    float sun = max(dot(n, u_sun), 0.0) * shadow * smoothstep(-0.01, 0.08, u_sun.y);
    float moon = max(dot(n, u_moon), 0.0) * ${MOON.toFixed(2)};
    float sky = (0.1 + 0.26 * n.y * n.y) * mix(0.6, 1.0, u_day);
    float light = clamp(sky + mix(moon, sun, u_day) * 0.8, 0.0, 1.0);
    vec3 col = mix(u_shade, u_lit, light);
    float lines = max(contour(v_h / 100.0, 1.0, 0.4) * 0.6, contour(v_h / 500.0, 1.4, 0.5));
    col = mix(col, u_ink, u_lines * lines);
    // Lost in the page: the far slopes in haze, the valley floors in mist, the grid's edges faded
    float far = smoothstep(u_fog.x, u_fog.y, distance(v_w, u_eye)) * ${HAZE.toFixed(2)};
    float mist = (1.0 - smoothstep(u_low, u_low + ${MIST_DEPTH.toFixed(1)}, v_h)) * ${MIST.toFixed(2)};
    vec2 e = ${(1 + 2 * SPREAD).toFixed(3)} - abs(v_w.xz);
    float edge = smoothstep(0.0, ${EDGE.toFixed(3)}, min(e.x, e.y));
    col = mix(u_haze, col, edge * (1.0 - far) * (1.0 - mist));
    o = vec4(col * u_alpha, u_alpha);
  }`;

  // The shadows, one texel per grid cell: a ray from each cell towards the sun, soft at the edges
  const SHADOW_VERTEX = `#version 300 es
  void main() {
    vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
    gl_Position = vec4(p, 0.0, 1.0);
  }`;
  const SHADOW_FRAGMENT = `#version 300 es
  precision highp float;
  uniform highp sampler2D u_h;
  uniform vec3 u_sun;
  uniform float u_n, u_k, u_cell;
  out vec4 o;
  void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    vec2 d = u_sun.xz;
    float l = length(d);
    if (u_sun.y <= 0.0) { o = vec4(0.0); return; }
    if (l < 1e-4 || u_k < 1e-3) { o = vec4(1.0); return; }
    d /= l;
    float rise = u_sun.y / l;
    float h0 = texelFetch(u_h, p, 0).r * u_k + 2.0 * u_k;
    float s = 1.0;
    float t = 0.75;
    for (int i = 0; i < 160; i++) {
      vec2 q = vec2(p) + 0.5 + d * t;
      if (q.x < 0.0 || q.y < 0.0 || q.x >= u_n || q.y >= u_n) break;
      float h = texelFetch(u_h, ivec2(q), 0).r * u_k;
      float ray = h0 + t * u_cell * rise;
      s = min(s, clamp(0.5 + ${SOFT.toFixed(1)} * (ray - h) / (t * u_cell), 0.0, 1.0));
      if (s <= 0.0) break;
      t += 0.6 + t * 0.03;
    }
    o = vec4(s);
  }`;

  const program = (gl, vs, fs) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, source]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const stage = root.querySelector('.kodza-relief-map__stage');
    if (!stage || !window.DecompressionStream) return; // the peaks stay a list
    terrain().then((grid) => {
      if (!signal.aborted) start(root, signal, stage, grid, pace, still, word);
    }, () => {});
  }

  function start(root, signal, stage, grid, pace, still, word) {
    const { n: N, low: LOW, metres: METRES } = BLOCK;
    const canvas = document.createElement('canvas');
    canvas.className = 'kodza-relief-map__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
    const main = gl && program(gl, VERTEX, FRAGMENT);
    const cast = main && program(gl, SHADOW_VERTEX, SHADOW_FRAGMENT);
    if (!cast) return; // no WebGL2: the peaks stay a list
    stage.prepend(canvas);

    // The time of a place: its minutes past midnight now, and the instant of any minute of today
    let zone = null;
    try {
      if (root.dataset.tz) zone = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23', timeZone: root.dataset.tz });
    } catch {
      // an unknown time zone: the visitor's own
    }
    const minutesNow = () => {
      const now = new Date();
      if (!zone) return now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
      const p = Object.fromEntries(zone.formatToParts(now).map((part) => [part.type, +part.value]));
      return p.hour * 60 + p.minute + p.second / 60;
    };
    const instantOf = (minute) => new Date(Date.now() + (minute - minutesNow()) * 60000);
    const midLat = (BLOCK.north + BLOCK.south) / 2;
    const midLon = (BLOCK.west + BLOCK.east) / 2;
    const sunAt = (minute) => {
      const [e, north, up] = sunFrom(instantOf(minute), midLat, midLon);
      return [e, up, -north];
    };
    const hhmm = (minute) => {
      const m = ((Math.round(minute) % 1440) + 1440) % 1440;
      return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    };

    // The clock under the map: the sun's hour on a track that shows today's day and night
    const clock = document.createElement('div');
    clock.className = 'kodza-relief-map__clock';
    const label = document.createElement('label');
    label.className = 'kodza-relief-map__sun';
    const range = document.createElement('input');
    range.type = 'range';
    range.className = 'kodza-relief-map__range';
    range.min = '0';
    range.max = '1435';
    range.step = '5';
    label.append(word('sun'), range);
    const hour = document.createElement('output');
    hour.className = 'kodza-relief-map__hour';
    const nowButton = document.createElement('button');
    nowButton.type = 'button';
    nowButton.className = 'kodza-relief-map__now';
    nowButton.textContent = word('now');
    clock.append(label, hour, nowButton);
    stage.after(clock);
    const daylight = () => {
      let dawn = -1;
      let dusk = -1;
      for (let m = 0, was = sunAt(0)[1] > 0; m <= 1440; m += 10) {
        const up = sunAt(m)[1] > 0;
        if (up && !was && dawn < 0) dawn = m;
        if (!up && was) dusk = m;
        was = up;
      }
      if (dawn < 0) dawn = sunAt(0)[1] > 0 ? 0 : 1440;
      if (dusk < 0) dusk = dawn ? dawn : 1440;
      range.style.setProperty('--kz-relief-map-dawn', `${((dawn / 1440) * 100).toFixed(2)}%`);
      range.style.setProperty('--kz-relief-map-dusk', `${((dusk / 1440) * 100).toFixed(2)}%`);
    };
    daylight();

    let draw = () => {};
    let minute = minutesNow();
    let follow = true;
    let sweep = null; // the sun running to a minute: { from, to, start, length }
    const setMinute = (m) => {
      minute = m;
      const text = hhmm(m);
      range.value = String(Math.round((((m % 1440) + 1440) % 1440) / 5) * 5);
      range.setAttribute('aria-valuetext', text);
      if (hour.value !== text) hour.value = text;
    };
    const setFollow = (on) => {
      follow = on;
      nowButton.setAttribute('aria-pressed', String(on));
    };
    setMinute(still ? minute : minute - SWEEP_FROM);
    setFollow(true);
    let timer = 0;
    const tick = () => {
      daylight();
      if (follow && !sweep) {
        setMinute(minutesNow());
        draw(true);
      }
      timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    };
    timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    signal.addEventListener('abort', () => clearTimeout(timer));

    // The buffers: one vertex per grid cell, the mirrored margin included
    const verts = [];
    const index = [];
    const margin = Math.round(N * SPREAD);
    const side = N + 2 * margin;
    for (let r = -margin; r < N + margin; r++) for (let c = -margin; c < N + margin; c++) verts.push(c, r);
    for (let r = 0; r < side - 1; r++) {
      for (let c = 0; c < side - 1; c++) {
        const i = r * side + c;
        index.push(i, i + side, i + 1, i + 1, i + side, i + side + 1);
      }
    }
    const count = index.length;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    const aV = gl.getAttribLocation(main, 'a_v');
    gl.enableVertexAttribArray(aV);
    gl.vertexAttribPointer(aV, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW);
    const empty = gl.createVertexArray();

    const heights = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, heights);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, N, N, 0, gl.RED, gl.FLOAT, grid);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const shadows = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, shadows);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shadows, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const uniforms = (p, names) => Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(p, name)]));
    const u = uniforms(main, ['u_h', 'u_mvp', 'u_n', 'u_low', 'u_k', 'u_shadow', 'u_sun', 'u_moon', 'u_ink', 'u_lit', 'u_shade', 'u_haze', 'u_eye', 'u_fog', 'u_day', 'u_lines', 'u_alpha']);
    const us = uniforms(cast, ['u_h', 'u_sun', 'u_n', 'u_k', 'u_cell']);
    const moonDir = (() => {
      const v = [-0.82, 0.62, 0.34];
      const l = Math.hypot(...v);
      return v.map((x) => x / l);
    })();

    // The look, read from the CSS: again on a resize and when the colour scheme changes
    let look = null;
    const readLook = () => {
      const css = getComputedStyle(root);
      const paint = getComputedStyle(canvas);
      const num = (name, fallback) => {
        const v = parseFloat(css.getPropertyValue(name));
        return Number.isFinite(v) ? v : fallback;
      };
      look = {
        ink: rgbOf(paint.color),
        lit: rgbOf(paint.borderTopColor),
        shade: rgbOf(paint.borderBottomColor),
        haze: rgbOf(paint.outlineColor),
        lines: clamp(num('--kz-relief-map-lines', 0.3), 0, 1),
        relief: Math.max(num('--kz-relief-map-relief', 1.15), 0),
      };
    };

    // The peaks: on the highest cell around their point
    const unit = 2 / METRES; // world units per metre across the slab
    const mercator = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * rad) / 2));
    const heightAt = (c, r) => grid[clamp(Math.round(r), 0, N - 1) * N + clamp(Math.round(c), 0, N - 1)];
    const peaks = [...root.querySelectorAll('.kodza-relief-map__mark')].map((el) => {
      const lat = parseFloat(el.dataset.lat);
      const lon = parseFloat(el.dataset.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      let c = ((lon - BLOCK.west) / (BLOCK.east - BLOCK.west)) * N - 0.5;
      let r = ((mercator(BLOCK.north) - mercator(lat)) / (mercator(BLOCK.north) - mercator(BLOCK.south))) * N - 0.5;
      if (c < 0 || r < 0 || c > N - 1 || r > N - 1) return null;
      let best = -Infinity;
      let top = [c, r];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const h = heightAt(c + dc, r + dr);
          if (h > best) {
            best = h;
            top = [Math.round(c + dc), Math.round(r + dr)];
          }
        }
      }
      [c, r] = top;
      return { el, x: -1 + (2 * c) / (N - 1), z: -1 + (2 * r) / (N - 1), h: best };
    }).filter(Boolean);
    let highest = LOW;
    let crest = [0, 0, 0];
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] > highest) {
        highest = grid[i];
        crest = [-1 + (2 * (i % N)) / (N - 1), highest, -1 + (2 * Math.floor(i / N)) / (N - 1)];
      }
    }
    // The summit the camera turns around: the first peak, or the highest point of the grid
    const summit = peaks[0] ? [peaks[0].x, peaks[0].h, peaks[0].z] : crest;
    // A ridge between a peak and the eye hides its label
    const hidden = (p, eye, k) => {
      const dir = eye.map((v, i) => v - p[i]);
      const l = Math.hypot(...dir);
      const top = (highest - LOW) * k;
      for (let s = 0.03; s < l; s += 0.03) {
        const x = p[0] + (dir[0] / l) * s;
        const y = p[1] + (dir[1] / l) * s;
        const z = p[2] + (dir[2] / l) * s;
        if (y > top || Math.abs(x) > 1 || Math.abs(z) > 1) return false;
        if ((heightAt(((x + 1) / 2) * (N - 1), ((z + 1) / 2) * (N - 1)) - LOW) * k > y + 0.004) return true;
      }
      return false;
    };

    let width = 0;
    let height = 0;
    let dpr = 1;
    let aim = AIM;
    let avoid = [];
    // What the section writes over the terrain: no label goes under it, and the summit sits in the
    // middle of what is left beside it
    const content = root.querySelector('.kodza-relief-map__content');
    const caption = root.querySelector('.kodza-relief-map__caption');
    const layout = () => {
      const box = stage.getBoundingClientRect();
      const scale = box.width / width || 1;
      avoid = [content, clock, caption].filter(Boolean).map((el) => {
        const r = el.getBoundingClientRect();
        return [(r.left - box.left) / scale - 8, (r.top - box.top) / scale - 8, (r.right - box.left) / scale + 8, (r.bottom - box.top) / scale + 8];
      }).filter((r) => r[2] > 0 && r[0] < width && r[3] > 0 && r[1] < height);
      // Text over the sky: the summit beside it. The text above the terrain (one column): centred, lower
      const over = content && avoid[0] && avoid[0][3] > height * 0.2;
      aim = over ? [clamp((avoid[0][2] + width) / 2 / width, 0.5, AIM[0]), AIM[1]] : [0.5, 0.5];
    };
    const resize = () => {
      width = stage.offsetWidth;
      height = stage.offsetHeight;
      if (!width || !height) return false;
      dpr = Math.min(window.devicePixelRatio || 1, DPR_MAX);
      const w = Math.round(width * dpr);
      const h = Math.round(height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      readLook();
      peaks.forEach((p) => {
        p.w = p.el.offsetWidth;
        p.hgt = p.el.offsetHeight;
      });
      layout();
      return true;
    };

    const view = { yaw: 0, pitch: PITCH, distance: DISTANCE, sway: 0 };
    let rise = still ? 1 : 0;
    let fade = still ? 1 : 0;
    let castFor = '';
    let last = '';
    draw = (force) => {
      if (!width || gl.isContextLost()) return;
      const k = unit * look.relief * rise;
      const sun = sunAt(minute);
      const sunKey = `${minute.toFixed(2)}|${k.toFixed(5)}`;
      const yaw = YAW + view.yaw + SWAY * Math.sin(view.sway);
      const state = `${sunKey}|${yaw.toFixed(5)}|${view.pitch.toFixed(5)}|${view.distance.toFixed(4)}|${fade.toFixed(3)}|${width}x${height}|${aim}`;
      if (!force && state === last) return;
      last = state;
      if (force || sunKey !== castFor) {
        castFor = sunKey;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.viewport(0, 0, N, N);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.useProgram(cast);
        gl.bindVertexArray(empty);
        gl.uniform1i(us.u_h, 0);
        gl.uniform3fv(us.u_sun, sun);
        gl.uniform1f(us.u_n, N);
        gl.uniform1f(us.u_k, look.relief * rise);
        gl.uniform1f(us.u_cell, METRES / N);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      // The camera on an orbit around the summit, the lens shifted to set it where the section
      // leaves room for it
      const aspect = width / height;
      const fovy = FOV * rad;
      const target = [summit[0], (summit[1] - LOW) * k, summit[2]];
      const eye = [
        target[0] + view.distance * Math.cos(view.pitch) * Math.sin(yaw),
        target[1] + view.distance * Math.sin(view.pitch),
        target[2] + view.distance * Math.cos(view.pitch) * Math.cos(yaw),
      ];
      const lens = perspective(fovy, aspect, 0.02, 12);
      lens[8] = -(aim[0] * 2 - 1);
      lens[9] = -(1 - aim[1] * 2);
      const mvp = multiply(lens, lookAt(eye, target));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(main);
      gl.bindVertexArray(vao);
      gl.uniform1i(u.u_h, 0);
      gl.uniform1i(u.u_shadow, 1);
      gl.uniformMatrix4fv(u.u_mvp, false, mvp);
      gl.uniform1f(u.u_n, N);
      gl.uniform1f(u.u_low, LOW);
      gl.uniform1f(u.u_k, k);
      gl.uniform3fv(u.u_sun, sun);
      gl.uniform3fv(u.u_moon, moonDir);
      gl.uniform3fv(u.u_ink, look.ink);
      gl.uniform3fv(u.u_lit, look.lit);
      gl.uniform3fv(u.u_shade, look.shade);
      gl.uniform3fv(u.u_haze, look.haze);
      gl.uniform3fv(u.u_eye, eye);
      gl.uniform2f(u.u_fog, view.distance + HAZE_FROM, view.distance + HAZE_TO);
      gl.uniform1f(u.u_day, clamp((sun[1] + 0.1) / 0.16, 0, 1) ** 2 * (3 - 2 * clamp((sun[1] + 0.1) / 0.16, 0, 1)));
      gl.uniform1f(u.u_lines, look.lines);
      gl.uniform1f(u.u_alpha, fade);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.DEPTH_TEST);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
      // The labels on their summits, once the relief is up. In the order of the markup: a label that
      // would cover one before it, or the section's text, waits until the view has turned
      const taken = avoid.slice();
      peaks.forEach((p) => {
        const pos = [p.x, (p.h - LOW) * k, p.z];
        const c = [0, 1, 2, 3].map((i) => mvp[i] * pos[0] + mvp[4 + i] * pos[1] + mvp[8 + i] * pos[2] + mvp[12 + i]);
        const x = (c[0] / c[3] * 0.5 + 0.5) * width;
        const y = (0.5 - c[1] / c[3] * 0.5) * height;
        p.el.style.setProperty('--kz-relief-map-x', `${x.toFixed(1)}px`);
        p.el.style.setProperty('--kz-relief-map-y', `${y.toFixed(1)}px`);
        const box = [x - p.w / 2 - 6, y - STEM - p.hgt - 6, x + p.w / 2 + 6, y + 4];
        const inside = c[3] > 0 && box[0] > 0 && box[2] < width && box[1] > 0 && y < height;
        const free = !taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1]);
        const on = rise > 0.9 && inside && free && !hidden(pos, eye, k);
        if (on) taken.push(box);
        p.el.classList.toggle('is-on', on);
      });
    };

    // wait → enter → rest, user while dragged or keyed; still without motion
    let mode = still ? 'still' : 'wait';
    let enterStart = 0;
    let resumeAt = 0;
    const spin = { yaw: 0, pitch: 0 };
    let raf = 0;
    let visible = false;
    let prev = 0;
    const startSweep = (to, length) => {
      if (still || !length) {
        sweep = null;
        setMinute(to);
        draw();
        return;
      }
      sweep = { from: minute, to, start: performance.now() / 1000, length };
      run();
    };

    const frame = (time) => {
      raf = 0;
      const now = time / 1000;
      const dt = prev ? Math.min(now - prev, 0.05) : 0;
      prev = now;
      if (enterStart && rise < 1) {
        const t = clamp((now - enterStart) / (RISE * pace), 0, 1);
        rise = ease(t);
        fade = clamp(t * 4, 0, 1);
        if (mode === 'enter') {
          view.pitch = mix(PITCH_TOP, PITCH, rise);
          view.distance = mix(DISTANCE_TOP, DISTANCE, rise);
          view.yaw = -YAW_ENTER * (1 - rise);
        }
        if (t >= SWEEP_AT && follow && !sweep && minute < minutesNow() - 1) startSweep(minutesNow(), SWEEP * pace);
        if (t >= 1 && mode === 'enter') mode = 'rest';
      }
      if (sweep) {
        const t = clamp((now - sweep.start) / sweep.length, 0, 1);
        setMinute(mix(sweep.from, follow ? minutesNow() : sweep.to, ease(t)));
        if (t >= 1) sweep = null;
      }
      if (mode === 'rest') {
        view.sway += (dt / (SWAY_PERIOD * pace)) * Math.PI * 2;
      } else if (mode === 'user' && !dragging) {
        view.yaw = clamp(view.yaw + spin.yaw * dt, -YAW_SPAN, YAW_SPAN);
        view.pitch = clamp(view.pitch + spin.pitch * dt, PITCH_MIN, PITCH_MAX);
        const f = Math.exp(-FRICTION * dt);
        spin.yaw *= f;
        spin.pitch *= f;
        if (Math.abs(spin.yaw) < 1e-4) spin.yaw = 0;
        if (Math.abs(spin.pitch) < 1e-4) spin.pitch = 0;
        if (now >= resumeAt && !spin.yaw && !spin.pitch) mode = rise < 1 ? 'enter-done' : 'rest';
      }
      if (mode === 'enter-done' && rise >= 1) mode = 'rest';
      draw();
      if (visible && !document.hidden && (mode !== 'still' || sweep)) raf = requestAnimationFrame(frame);
    };
    const run = () => {
      if (!raf && visible && !document.hidden && (mode !== 'still' || sweep)) {
        prev = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    const pause = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    // The sun by hand: the slider, then Now to follow the real time again
    range.addEventListener('input', () => {
      sweep = null;
      setFollow(false);
      setMinute(+range.value);
      draw();
    }, { signal });
    nowButton.addEventListener('click', () => {
      if (follow) return;
      setFollow(true);
      const to = minutesNow();
      startSweep(to, Math.min(SUN_TWEEN + Math.abs(to - minute) / 1440, 1.6) * pace);
    }, { signal });

    // Dragged: the map turns under the pointer; let go, it keeps turning and slows down
    let dragging = false;
    let pointer = null;
    const scaleOf = () => stage.getBoundingClientRect().width / (stage.offsetWidth || 1) || 1;
    const takeOver = () => {
      if (mode === 'still') return;
      if (mode === 'enter') {
        view.pitch = PITCH;
        view.distance = DISTANCE;
      }
      view.yaw = clamp(view.yaw + SWAY * Math.sin(view.sway), -YAW_SPAN, YAW_SPAN);
      view.sway = 0;
      mode = 'user';
      resumeAt = performance.now() / 1000 + RESUME;
      run();
    };
    stage.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || !width) return;
      takeOver();
      dragging = true;
      spin.yaw = 0;
      spin.pitch = 0;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, t: event.timeStamp, scale: scaleOf() };
      stage.setPointerCapture?.(event.pointerId);
      stage.classList.add('is-grabbing');
    }, { signal });
    stage.addEventListener('pointermove', (event) => {
      if (!dragging || event.pointerId !== pointer.id) return;
      const dx = ((event.clientX - pointer.x) / pointer.scale / width) * Math.PI;
      const dy = ((event.clientY - pointer.y) / pointer.scale / width) * Math.PI * 0.6;
      const dt = Math.max((event.timeStamp - pointer.t) / 1000, 0.008);
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.t = event.timeStamp;
      view.yaw = clamp(view.yaw - dx, -YAW_SPAN, YAW_SPAN);
      view.pitch = clamp(view.pitch + dy, PITCH_MIN, PITCH_MAX);
      spin.yaw = spin.yaw * 0.6 + (-dx / dt) * 0.4;
      spin.pitch = spin.pitch * 0.6 + (dy / dt) * 0.4;
      if (mode === 'still') draw();
    }, { signal });
    const release = (event) => {
      if (!dragging || event.pointerId !== pointer.id) return;
      dragging = false;
      stage.classList.remove('is-grabbing');
      if (event.timeStamp - pointer.t > 80) {
        spin.yaw = 0;
        spin.pitch = 0;
      }
      resumeAt = performance.now() / 1000 + RESUME;
    };
    stage.addEventListener('pointerup', release, { signal });
    stage.addEventListener('pointercancel', release, { signal });

    stage.addEventListener('keydown', (event) => {
      const turn = { ArrowLeft: [-KEY_TURN, 0], ArrowRight: [KEY_TURN, 0], ArrowUp: [0, KEY_TILT], ArrowDown: [0, -KEY_TILT] }[event.key];
      if (!turn || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      if (mode === 'still') {
        view.yaw = clamp(view.yaw + turn[0], -YAW_SPAN, YAW_SPAN);
        view.pitch = clamp(view.pitch + turn[1], PITCH_MIN, PITCH_MAX);
        draw();
        return;
      }
      takeOver();
      // An impulse that, slowed by the friction, turns the map by exactly that much
      spin.yaw += turn[0] * FRICTION;
      spin.pitch += turn[1] * FRICTION;
    }, { signal });

    const fail = () => {
      pause();
      mode = 'still';
      sweep = null;
      canvas.remove();
      clock.remove();
      root.classList.remove('is-live');
      stage.removeAttribute('tabindex');
      stage.removeAttribute('role');
      stage.removeAttribute('aria-label');
    };
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      fail();
    }, { signal });

    root.classList.add('is-live');
    stage.tabIndex = 0;
    stage.setAttribute('role', 'group');
    stage.setAttribute('aria-label', word('stage'));
    if (!still) {
      view.pitch = PITCH_TOP;
      view.distance = DISTANCE_TOP;
      view.yaw = -YAW_ENTER;
    }
    if (resize()) draw(true);

    const sizes = new ResizeObserver(() => {
      if (resize()) draw(true);
    });
    sizes.observe(stage);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) return pause();
      if (mode === 'wait') {
        mode = 'enter';
        enterStart = performance.now() / 1000;
        prev = 0;
      }
      run();
    }, { rootMargin: '80px 0px' });
    seen.observe(stage);
    const dark = window.matchMedia('(prefers-color-scheme: dark)');
    dark.addEventListener('change', () => {
      readLook();
      draw(true);
    }, { signal });
    document.addEventListener('visibilitychange', () => (document.hidden ? pause() : run()), { signal });
    signal.addEventListener('abort', () => {
      pause();
      sizes.disconnect();
      seen.disconnect();
      draw = () => {};
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.width = 0;
      canvas.height = 0;
      canvas.remove();
      clock.remove();
    });
  }

  // The terrain: the Mont Blanc massif, 192 x 192 heights from north-west to south-east, 4 m apart
  // in altitude (EU-DEM by way of Mapzen's Terrarium tiles, zoom 12). Each height is written as its
  // difference from a guess made from its west, north and north-west neighbours, zigzagged to a
  // positive number, in 7-bit bytes (low bits first, the high bit saying that another follows),
  // deflated, then base64. Another place takes another grid with the same recipe, and its BLOCK.
  const BLOCK = { west: 6.767578125, east: 6.943359375, north: 45.89000815866183, south: 45.76752296214988, low: 988, step: 4, n: 192, metres: 13635.06 };
  const TERRAIN = [
    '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',
    'm8Xs5f8L',
  ].join('');
  let decoded = null; // decoded once, for every map on the page
  const terrain = () => decoded ||= (async () => {
    const bytes = Uint8Array.from(atob(TERRAIN), (ch) => ch.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const raw = new Uint8Array(await new Response(stream).arrayBuffer());
    const { n, low, step } = BLOCK;
    const v = new Int32Array(n * n);
    let i = 0;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        let z = 0;
        let shift = 0;
        let b;
        do {
          b = raw[i++];
          z += (b & 127) * 2 ** shift;
          shift += 7;
        } while (b & 128);
        const a = x ? v[y * n + x - 1] : (y ? v[(y - 1) * n + x] : 0);
        const up = y ? v[(y - 1) * n + x] : a;
        const corner = x && y ? v[(y - 1) * n + x - 1] : a;
        const guess = Math.max(Math.min(a, up), Math.min(Math.max(a, up), a + up - corner));
        v[y * n + x] = guess + (z % 2 ? -(z + 1) / 2 : z / 2);
      }
    }
    const metres = new Float32Array(n * n);
    for (let k = 0; k < n * n; k++) metres[k] = low + v[k] * step;
    return metres;
  })();

  // Kodza lifecycle, the same in every component: `kodza:init` starts the instances inside
  // event.detail.root (the whole page by default), `kodza:destroy` stops them and puts their
  // markup back. For themes and apps that swap content without a page load. Each running root
  // keeps its markup as written under KODZA, shared by every Kodza script on the page: a Kodza
  // component inside another one is saved as written, not half-started, and stopped with it. Two
  // components on one root (a reveal on a stat card) both start, and stop together.
  const KODZA = Symbol.for('kodza');
  const RUNNING = Symbol.for(`kodza ${SELECTOR}`); // a root this component runs on, for every copy of this script
  const instances = new WeakMap();
  const find = (scope = document) => [scope, ...scope.querySelectorAll(SELECTOR)].filter((el) => el.matches?.(SELECTOR));
  const attrsOf = (el) => [...el.attributes].map((a) => [a.name, a.value]);
  const put = (el, saved) => {
    [...el.attributes].forEach((a) => el.removeAttribute(a.name));
    saved.attrs.forEach(([name, value]) => el.setAttribute(name, value));
    el.innerHTML = saved.html;
  };
  // The markup inside a root as written: Kodza components already running in it give back their own
  const written = (root) => {
    const all = [...root.querySelectorAll('*')];
    if (!all.some((el) => el[KODZA])) return root.innerHTML;
    const copy = root.cloneNode(true);
    const twins = copy.querySelectorAll('*');
    let last = null;
    all.forEach((el, i) => {
      if (!el[KODZA] || last?.contains(el)) return;
      last = el;
      put(twins[i], el[KODZA]);
    });
    return copy.innerHTML;
  };
  const init = (scope) => find(scope).forEach((root) => {
    // Already running, maybe from another copy of this script. Marked is-ready with no Kodza component
    // running on it, a root is a copy of a started one (a cloned slide): it is left as it is
    if (root[RUNNING] || (root.classList.contains('is-ready') && !root[KODZA])) return;
    // Rendered by React (data-kodza-manual): React starts it, with an init aimed at that markup once
    // it has hydrated it. Any earlier start would change markup React has not taken over yet
    const owner = root.closest('[data-kodza-manual]');
    if (owner && !(scope && owner.contains(scope))) return;
    const controller = new AbortController();
    // Another Kodza component already running on this root: its markup as written is kept, and the
    // two stop together
    const before = root[KODZA];
    const saved = { html: before ? before.html : written(root), attrs: before ? before.attrs : attrsOf(root), stop: () => destroy(root) };
    if (before) before.above = saved;
    instances.set(root, { controller, saved, before });
    root[KODZA] = saved;
    root[RUNNING] = true;
    mount(root, controller.signal);
    root.classList.add('is-ready');
  });
  const destroy = (scope) => find(scope).forEach((root) => {
    const instance = instances.get(root);
    if (!instance) return;
    instances.delete(root);
    instance.saved.above?.stop(); // a Kodza component started after it on the same root stops first
    // The Kodza components running inside it stop first: once its markup is put back, their own
    // script could not find them any more
    root.querySelectorAll('*').forEach((el) => el[KODZA]?.stop());
    instance.controller.abort();
    delete root[RUNNING];
    // Started on top of another one: that one stops next, and puts the markup back
    if (instance.before) {
      delete instance.before.above;
      root[KODZA] = instance.before;
      return instance.before.stop();
    }
    delete root[KODZA];
    put(root, instance.saved);
  });
  document.addEventListener('kodza:init', (event) => init(event.detail?.root));
  document.addEventListener('kodza:destroy', (event) => destroy(event.detail?.root));
  init();
  // Loaded in <head>, the script runs before the markup exists: once more when it is parsed
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init(), { once: true });
})();
