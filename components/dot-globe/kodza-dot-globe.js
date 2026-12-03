// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Dot Globe
// A globe of dots in WebGL2, no library. The land comes from the small mask at the end of the
// file, the night side from the real sun at this minute. The globe turns from place to place, a
// ring of dots travelling on the ground, and follows a drag or the arrow keys. Places are the
// <li data-lat data-lon data-tz> of the markup; data-style on the root draws the land in dots (the
// default), dashes, halftone (the sun sets each dot's size) or pixels. The tunable numbers are the
// constants below; the look is in the --kz-dot-globe-* variables. Without WebGL2 the places stay a list.
(() => {
  const SELECTOR = '[data-kodza-dot-globe]';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  const SPHERE = 0.38;          // sphere radius / stage width (the CSS outline sits at inset 12%)
  const HOLD = 2;               // s on each place: reading time, not motion, so the pace leaves it
  const TRIP_MIN = 1.4;         // s, a short trip from one place to the next
  const TRIP_PER_RAD = 0.7;     // s added per radian of arc
  const TRIP_MAX = 3.6;         // s, the longest trip
  const REVEAL = 1.8;           // s, the land spreading from the first place on arrival
  const SWING = 1.2;            // rad the globe turns while it appears, fast at first
  const DRIFT = 0.08;           // rad/s the globe keeps turning while it holds on a place
  const TILT_MAX = 1.05;        // rad, the furthest the globe leans to a pole
  const RESUME = 3.5;           // s after a drag or a key before the tour goes on (waiting, not motion)
  const FRICTION = 4;           // how fast a flung globe slows down
  const KEY_TURN = Math.PI / 12; // a left or right arrow: 15°
  const KEY_TILT = Math.PI / 18; // an up or down arrow: 10°
  const PLACE_DOT = 2.4;        // a place's dot, times a land dot
  const DASH = 0.3;             // dashes: half a dash, times the gap between dots
  const HALFTONE = [0.4, 1.7];  // halftone: a dot's radius at night and in full sun, times the dot
  const PIXEL = 1.05;           // pixels: half a square's side, times the dot
  const STYLES = { dots: 0, dashes: 1, halftone: 2, pixels: 3 };
  const RING_DOTS = 48;         // dots in the ring around the place the globe looks at
  const RING_REST = 18;         // px, the ring's radius on a place
  const RING_MOVE = 34;         // px, at the middle of a trip
  const RING_ALPHA = 0.55;
  const LABEL_FRONT = 0.15;     // a label shows when its place faces you at least this much
  const DPR_MAX = 2;
  const WORDS = {
    stage: 'Globe: drag or use the arrow keys to turn it',
  };

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const toVec = (lat, lon) => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // Along the great circle from a to b; two opposite points go round by a side that is not a pole
  const slerp = (a, b, t) => {
    const d = clamp(dot3(a, b), -1, 1);
    if (d > 0.9999) return norm(a.map((v, i) => v + (b[i] - v) * t));
    let w = Math.acos(d);
    let c = b;
    if (d < -0.9999) {
      c = norm(cross(a, Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
      w = Math.PI / 2;
      t *= 2;
      if (t > 1) return slerp(c, b, t - 1);
    }
    const s = Math.sin(w);
    const ka = Math.sin((1 - t) * w) / s;
    const kb = Math.sin(t * w) / s;
    return norm([a[0] * ka + c[0] * kb, a[1] * ka + c[1] * kb, a[2] * ka + c[2] * kb]);
  };
  // Where the sun is overhead at that date: its declination and the longitude where it is noon
  const sunAt = (date) => {
    const day = (date - Date.UTC(date.getUTCFullYear(), 0, 0)) / 864e5;
    const lat = -23.44 * Math.cos((2 * Math.PI / 365) * (day + 10));
    const hours = date.getUTCHours() + date.getUTCMinutes() / 60;
    return toVec(lat * Math.PI / 180, -15 * (hours - 12) * Math.PI / 180);
  };
  // A CSS colour as linear 0–1 channels, whatever its syntax (color-mix, oklch…)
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

  const VERTEX = `#version 300 es
  in vec3 a_pos;
  in float a_kind;
  uniform mat3 u_rot;
  uniform vec2 u_view;
  uniform float u_radius, u_dot, u_gap, u_day, u_night, u_back, u_reveal, u_ring, u_style;
  uniform vec3 u_sun, u_origin;
  out float v_alpha, v_size, v_rad, v_half, v_square;
  out vec2 v_dir;
  void main() {
    vec3 p = u_rot * a_pos;
    vec2 s = u_view * 0.5 + vec2(p.x, -p.y) * u_radius;
    gl_Position = vec4(s.x / u_view.x * 2.0 - 1.0, 1.0 - s.y / u_view.y * 2.0, 0.0, 1.0);
    float front = smoothstep(-0.04, 0.16, p.z);
    float lit = mix(u_night, u_day, smoothstep(-0.1, 0.1, dot(a_pos, u_sun)));
    float alpha = mix(u_back, lit * (0.7 + 0.3 * p.z), front);
    float size = u_dot * mix(0.7, 0.55 + 0.45 * max(p.z, 0.0), front);
    float dash = 0.0;
    float square = 0.0;
    vec2 dir = vec2(1.0, 0.0);
    if (a_kind > 1.5) {
      alpha = u_ring * front;
      size = u_dot;
    } else if (a_kind > 0.5) {
      alpha = mix(u_back * 2.0, 1.0, front);
      size = u_dot * ${PLACE_DOT.toFixed(2)} * mix(0.6, 1.0, front);
    } else if (u_style > 2.5) {
      square = 1.0;
      size *= ${PIXEL.toFixed(2)};
    } else if (u_style > 1.5) {
      float sunlit = smoothstep(-0.25, 0.35, dot(a_pos, u_sun));
      alpha = mix(u_back, u_day * (0.75 + 0.25 * p.z), front);
      size *= mix(${HALFTONE[0].toFixed(2)}, ${HALFTONE[1].toFixed(2)}, sunlit);
    } else if (u_style > 0.5) {
      // Along the parallel, east, as it lies on screen: shorter towards the edge
      vec3 east = vec3(a_pos.z, 0.0, -a_pos.x);
      vec3 r = u_rot * (east / max(length(east), 1e-4));
      vec2 d = vec2(r.x, -r.y);
      float l = length(d);
      dir = l > 1e-4 ? d / l : dir;
      dash = u_gap * ${DASH.toFixed(2)} * l;
      size *= 0.8;
    }
    float far = acos(clamp(dot(a_pos, u_origin), -1.0, 1.0)) / 3.14159;
    alpha *= 1.0 - smoothstep(u_reveal * 1.2 - 0.12, u_reveal * 1.2, far);
    v_alpha = alpha;
    v_rad = max(size, 0.5);
    v_half = dash;
    v_square = square;
    v_dir = dir;
    v_size = 2.0 * (v_rad + dash) + 2.0;
    gl_PointSize = v_size;
  }`;
  const FRAGMENT = `#version 300 es
  precision mediump float;
  in float v_alpha, v_size, v_rad, v_half, v_square;
  in vec2 v_dir;
  uniform vec3 u_ink;
  out vec4 color;
  void main() {
    // Pixels from the centre; a dot is a dash of no length, a pixel a square
    vec2 q = (gl_PointCoord * 2.0 - 1.0) * v_size * 0.5;
    float along = dot(q, v_dir);
    float across = dot(q, vec2(-v_dir.y, v_dir.x));
    float d = v_square > 0.5 ? max(abs(q.x), abs(q.y)) : length(vec2(max(abs(along) - v_half, 0.0), across));
    float m = clamp(v_rad - d + 0.5, 0.0, 1.0);
    color = vec4(u_ink, 1.0) * v_alpha * m;
  }`;

  const compile = (gl) => {
    const shader = (type, source) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = shader(gl.VERTEX_SHADER, VERTEX);
    const fs = shader(gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vs || !fs) return null;
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
  };

  // The land as dots on rings of latitude, one gap apart facing you: a dot is land when three of
  // the nine points of its cell touch the mask
  const landDots = (step) => {
    if (!LAND) decode();
    const out = [];
    const rings = Math.round(Math.PI / step);
    for (let i = 0; i <= rings; i++) {
      const lat = Math.PI / 2 - (i * Math.PI) / rings;
      const deg = (lat * 180) / Math.PI;
      if (deg > 82 || deg < -60) continue;
      const count = Math.max(1, Math.round((2 * Math.PI * Math.cos(lat)) / step));
      const dLat = (90 / rings) * (2 / 3);
      const dLon = (360 / count) / 3;
      for (let j = 0; j < count; j++) {
        const lon = -180 + ((j + (i % 2) * 0.5) * 360) / count;
        let hits = 0;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) hits += landAt(lon + b * dLon, deg + a * dLat);
        if (hits >= 3) out.push(...toVec(lat, (lon * Math.PI) / 180), 0);
      }
    }
    return out;
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const style = STYLES[root.dataset.style] || 0;
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const stage = root.querySelector('.kodza-dot-globe__stage');
    const items = [...root.querySelectorAll('.kodza-dot-globe__place')];

    // Each place: its name, then its local time, kept to the minute
    const clocks = [];
    const places = [];
    items.forEach((el) => {
      const name = document.createElement('span');
      name.className = 'kodza-dot-globe__name';
      name.append(...el.childNodes);
      el.append(name);
      const lat = parseFloat(el.dataset.lat);
      const lon = parseFloat(el.dataset.lon);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        places.push({ el, vec: toVec((lat * Math.PI) / 180, (lon * Math.PI) / 180), left: false });
      }
      let format = null;
      try {
        if (el.dataset.tz) format = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: el.dataset.tz });
      } catch {
        // an unknown time zone: the place stays, without a time
      }
      if (!format) return;
      const time = document.createElement('time');
      time.className = 'kodza-dot-globe__time';
      el.append(' ', time); // read as "Osaka 17:07", not "Osaka17:07"
      clocks.push([format, time]);
    });
    let sun = sunAt(new Date());
    let draw = () => {};
    let timer = 0;
    const tick = () => {
      const now = new Date();
      clocks.forEach(([format, time]) => {
        const parts = Object.fromEntries(format.formatToParts(now).map((part) => [part.type, part.value]));
        const text = `${parts.hour}:${parts.minute}`;
        if (time.textContent === text) return;
        time.textContent = text;
        time.dateTime = text;
      });
      sun = sunAt(now);
      draw(true);
      timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    };
    tick();
    signal.addEventListener('abort', () => clearTimeout(timer));

    if (!stage || !places.length) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'kodza-dot-globe__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    const program = gl && compile(gl);
    if (!program) return; // no WebGL2: the places stay a list in the circle, with their times
    stage.prepend(canvas);

    const at = (name) => gl.getUniformLocation(program, name);
    const u = Object.fromEntries(['u_rot', 'u_view', 'u_radius', 'u_dot', 'u_gap', 'u_style', 'u_day', 'u_night', 'u_back', 'u_reveal', 'u_ring', 'u_sun', 'u_origin', 'u_ink'].map((n) => [n, at(n)]));
    const aPos = gl.getAttribLocation(program, 'a_pos');
    const aKind = gl.getAttribLocation(program, 'a_kind');
    const layout = (buffer) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(aKind);
      gl.vertexAttribPointer(aKind, 1, gl.FLOAT, false, 16, 12);
    };
    const globe = gl.createBuffer();
    const ringBuffer = gl.createBuffer();
    const ringData = new Float32Array(RING_DOTS * 4);
    let globeCount = 0;
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // The look, read from the CSS: again on a resize and every minute (a theme switched to dark)
    let look = null;
    const readLook = () => {
      const css = getComputedStyle(root);
      const num = (name, fallback) => {
        const v = parseFloat(css.getPropertyValue(name));
        return Number.isFinite(v) ? v : fallback;
      };
      look = {
        ink: rgbOf(getComputedStyle(canvas).color),
        gap: num('--kz-dot-globe-gap', 6.5),
        dot: num('--kz-dot-globe-dot', 1.25),
        day: num('--kz-dot-globe-day', 0.5),
        night: num('--kz-dot-globe-night', 0.2),
        back: num('--kz-dot-globe-back', 0.07),
      };
    };

    let width = 0;
    let radius = 0;
    let dpr = 1;
    let builtFor = '';
    const build = () => {
      const key = `${radius.toFixed(1)}|${look.gap}`;
      if (key === builtFor) return;
      builtFor = key;
      const data = landDots(look.gap / radius);
      places.forEach((p) => data.push(...p.vec, 1));
      globeCount = data.length / 4;
      gl.bindBuffer(gl.ARRAY_BUFFER, globe);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    };
    const resize = () => {
      width = stage.offsetWidth;
      if (!width) return false;
      radius = width * SPHERE;
      dpr = Math.min(window.devicePixelRatio || 1, DPR_MAX);
      const px = Math.round(width * dpr);
      if (canvas.width !== px) {
        canvas.width = px;
        canvas.height = px;
      }
      readLook();
      build();
      return true;
    };

    // The camera: the longitude and latitude facing you
    const cam = { lon: 0, lat: 0 };
    const camVec = () => toVec(cam.lat, cam.lon);
    const look2 = (v) => {
      cam.lat = clamp(Math.asin(clamp(v[1], -1, 1)), -TILT_MAX, TILT_MAX);
      cam.lon = Math.atan2(v[0], v[2]);
    };
    const rotation = () => {
      const cl = Math.cos(cam.lon);
      const sl = Math.sin(cam.lon);
      const ca = Math.cos(cam.lat);
      const sa = Math.sin(cam.lat);
      return [cl, -sa * sl, ca * sl, 0, ca, sa, -sl, -sa * cl, ca * cl]; // columns, as GLSL reads them
    };
    const project = (m, v) => [
      m[0] * v[0] + m[3] * v[1] + m[6] * v[2],
      m[1] * v[0] + m[4] * v[1] + m[7] * v[2],
      m[2] * v[0] + m[5] * v[1] + m[8] * v[2],
    ];

    const ring = { vec: places[0].vec, px: RING_REST, alpha: 0 };
    const setRing = () => {
      const f = ring.vec;
      const u1 = norm(cross(f, Math.abs(f[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0]));
      const u2 = cross(f, u1);
      const r = ring.px / radius;
      const c = Math.cos(r);
      const s = Math.sin(r);
      for (let k = 0; k < RING_DOTS; k++) {
        const a = (k / RING_DOTS) * Math.PI * 2;
        const ck = Math.cos(a) * s;
        const sk = Math.sin(a) * s;
        for (let i = 0; i < 3; i++) ringData[k * 4 + i] = c * f[i] + ck * u1[i] + sk * u2[i];
        ringData[k * 4 + 3] = 2;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, ringBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, ringData, gl.DYNAMIC_DRAW);
    };

    let reveal = still ? 1 : 0;
    let active = -1;
    let last = '';
    draw = (force) => {
      if (!radius || gl.isContextLost()) return;
      const m = rotation();
      const state = `${cam.lon.toFixed(5)}|${cam.lat.toFixed(5)}|${reveal.toFixed(3)}|${ring.px.toFixed(2)}|${ring.alpha.toFixed(3)}|${ring.vec.join()}`;
      if (!force && state === last) return;
      last = state;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniformMatrix3fv(u.u_rot, false, m);
      gl.uniform2f(u.u_view, canvas.width, canvas.height);
      gl.uniform1f(u.u_radius, radius * dpr);
      gl.uniform1f(u.u_dot, look.dot * dpr);
      gl.uniform1f(u.u_gap, look.gap * dpr);
      gl.uniform1f(u.u_style, style);
      gl.uniform1f(u.u_day, look.day);
      gl.uniform1f(u.u_night, look.night);
      gl.uniform1f(u.u_back, look.back);
      gl.uniform1f(u.u_reveal, reveal);
      gl.uniform3fv(u.u_sun, sun);
      gl.uniform3fv(u.u_origin, places[0].vec);
      gl.uniform3fv(u.u_ink, look.ink);
      gl.uniform1f(u.u_ring, ring.alpha * RING_ALPHA);
      layout(globe);
      gl.drawArrays(gl.POINTS, 0, globeCount);
      if (ring.alpha > 0.001) {
        setRing();
        layout(ringBuffer);
        gl.drawArrays(gl.POINTS, 0, RING_DOTS);
      }
      // The labels beside their dots, on the side facing the middle, gone round the back
      const half = width / 2;
      places.forEach((p, i) => {
        const q = project(m, p.vec);
        const far = Math.acos(clamp(dot3(p.vec, places[0].vec), -1, 1)) / Math.PI;
        p.el.style.setProperty('--kz-dot-globe-x', `${(half + q[0] * radius).toFixed(1)}px`);
        p.el.style.setProperty('--kz-dot-globe-y', `${(half - q[1] * radius).toFixed(1)}px`);
        if (q[0] > 0.2) p.left = true;
        else if (q[0] < -0.05) p.left = false;
        p.el.classList.toggle('is-left', p.left);
        p.el.classList.toggle('is-on', q[2] > LABEL_FRONT && far < reveal * 1.2 - 0.1);
        p.el.classList.toggle('is-active', i === active);
      });
    };

    // The tour: hold on a place, then a trip to the next one, the camera and the ring together
    const tour = { from: places[0].vec, to: places[0].vec, ringFrom: places[0].vec, index: 0, start: 0, length: 0, holdUntil: 0, drift: 0 };
    const drift = still ? 0 : DRIFT / pace;
    const plan = (now, fromVec, carried = 0) => {
      tour.drift = carried; // the turn it was already making, eased out over the trip
      const next = (tour.index + 1) % places.length;
      tour.from = fromVec;
      tour.ringFrom = ring.vec;
      tour.pxFrom = ring.px;
      tour.to = places[next].vec;
      tour.next = next;
      const arc = Math.acos(clamp(dot3(fromVec, tour.to), -1, 1));
      tour.start = now;
      tour.length = Math.min(TRIP_MIN + arc * TRIP_PER_RAD, TRIP_MAX) * pace;
    };

    let mode = still ? 'still' : 'wait'; // wait → enter → hold → trip, user while dragged or keyed
    let enterStart = 0;
    let resumeAt = 0;
    const spin = { lon: 0, lat: 0 };
    let raf = 0;
    let visible = false;
    let prev = 0;

    const frame = (time) => {
      raf = 0;
      const now = time / 1000;
      const dt = prev ? Math.min(now - prev, 0.05) : 0;
      prev = now;
      const shown = enterStart ? clamp((now - enterStart) / (REVEAL * pace), 0, 1) : 0;
      if (reveal < 1) {
        reveal = ease(shown);
        ring.alpha = clamp(shown * 2 - 1, 0, 1);
      }
      if (mode === 'enter') {
        // Turning from the first frame, fast then slower, and still turning when it settles
        look2(places[0].vec);
        cam.lon -= SWING * (1 - shown) ** 3 - drift * (now - enterStart);
        if (shown >= 1) {
          mode = 'hold';
          tour.holdUntil = now + HOLD;
        }
      } else if (mode === 'hold') {
        cam.lon += drift * dt;
        if (places.length > 1 && now >= tour.holdUntil) {
          mode = 'trip';
          plan(now, camVec(), drift);
        }
      } else if (mode === 'trip') {
        const t = clamp((now - tour.start) / tour.length, 0, 1);
        const e = ease(t);
        look2(slerp(tour.from, tour.to, e));
        cam.lon += tour.drift * tour.length * t * (1 - t) ** 2;
        ring.vec = slerp(tour.ringFrom, tour.to, e);
        ring.px = tour.pxFrom + (RING_REST - tour.pxFrom) * e + (RING_MOVE - RING_REST) * Math.sin(Math.PI * t);
        if (e > 0.12 && active === tour.index) active = -1;
        if (e > 0.88) active = tour.next;
        if (t >= 1) {
          tour.index = tour.next;
          ring.px = RING_REST;
          mode = 'hold';
          tour.holdUntil = now + HOLD;
        }
      } else if (mode === 'user') {
        if (!dragging) {
          cam.lon += spin.lon * dt;
          cam.lat = clamp(cam.lat + spin.lat * dt, -TILT_MAX, TILT_MAX);
          const k = Math.exp(-FRICTION * dt);
          spin.lon *= k;
          spin.lat *= k;
          if (Math.abs(spin.lon) < 1e-4) spin.lon = 0;
          if (Math.abs(spin.lat) < 1e-4) spin.lat = 0;
          if (now >= resumeAt && !spin.lon && !spin.lat) {
            mode = 'trip';
            plan(now, camVec());
          }
        }
      }
      draw();
      if (visible && mode !== 'still' && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const run = () => {
      if (!raf && visible && mode !== 'still' && !document.hidden) {
        prev = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    const pause = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    // Dragged: the ground under the pointer follows it; let go, it keeps turning and slows down
    let dragging = false;
    let pointer = null;
    const scaleOf = () => stage.getBoundingClientRect().width / (stage.offsetWidth || 1) || 1;
    const takeOver = () => {
      if (mode === 'still') return;
      mode = 'user';
      resumeAt = performance.now() / 1000 + RESUME;
      run();
    };
    stage.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || !radius) return;
      takeOver();
      dragging = true;
      spin.lon = 0;
      spin.lat = 0;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, t: event.timeStamp, scale: scaleOf() };
      stage.setPointerCapture?.(event.pointerId);
      stage.classList.add('is-grabbing');
    }, { signal });
    stage.addEventListener('pointermove', (event) => {
      if (!dragging || event.pointerId !== pointer.id) return;
      const dx = (event.clientX - pointer.x) / pointer.scale / radius;
      const dy = (event.clientY - pointer.y) / pointer.scale / radius;
      const dt = Math.max((event.timeStamp - pointer.t) / 1000, 0.008);
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.t = event.timeStamp;
      cam.lon -= dx;
      cam.lat = clamp(cam.lat + dy, -TILT_MAX, TILT_MAX);
      spin.lon = spin.lon * 0.6 + (-dx / dt) * 0.4;
      spin.lat = spin.lat * 0.6 + (dy / dt) * 0.4;
      if (mode === 'still') draw();
    }, { signal });
    const release = (event) => {
      if (!dragging || event.pointerId !== pointer.id) return;
      dragging = false;
      stage.classList.remove('is-grabbing');
      if (event.timeStamp - pointer.t > 80) {
        spin.lon = 0;
        spin.lat = 0;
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
        cam.lon += turn[0];
        cam.lat = clamp(cam.lat + turn[1], -TILT_MAX, TILT_MAX);
        draw();
        return;
      }
      takeOver();
      // An impulse that, slowed by the friction, turns the globe by exactly that much
      spin.lon += turn[0] * FRICTION;
      spin.lat += turn[1] * FRICTION;
    }, { signal });

    const fail = () => {
      pause();
      mode = 'still';
      canvas.remove();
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
    look2(places[0].vec);
    active = 0;
    if (still) ring.alpha = 1;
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
    const relook = () => {
      readLook();
      draw(true);
    };
    dark.addEventListener('change', relook, { signal });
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
    });
  }

  // The land, one cell per degree from 80 N down to 58 S (Natural Earth, public domain, by way of
  // world-atlas): 360 x 138 cells, west to east from 180 W, north to south. Written as runs that
  // alternate sea and land, sea first; each run is a number in base-64 digits, five bits a digit,
  // low bits first, the sixth bit saying that another digit follows.
  const MASK = [
    '0CXHvBePjCH0EBGFCCDRD1BgBHDBtCFoEDDCXKH0BhBEDCwCClEFBBFCHDBGCKJyBzCFfNjELEECCBNVnBtCHZZXICB5CCIC',
    'QBDKYlBrCEbZ9DIKBEEBFCDBDBEVjBrCDYmBEEOC8CQBDDFBDDJBEVhBqCENEIwBKIhBC1BFBOFGEQThBpCFMEBCB1BDBGLx',
    'BMfQFFDUOeBCtBHlBGB2ClBYEPDQCDBEGEEKNCBcqBObDE9CJEHBM1BGDHBDGCFGHQYsBWOCDKCFBtDMsCBGECCJKVvBbDCC',
    'ZCuDBDGBCvCJMJSwBUCGDcBrDBHExCBBLGDCKNRJaKDKFsEFCHEBpCCEENNLSIZLDLCuEKCHnCEDCBJHNLVCaMC9EQpCICEC',
    'GDRHxBMD-EPoCQGXGwBMEpEBDCJWRC0BQJXDwBNEmEGJbJBCKtBRJDClCNGjEFEmBEQtBPKBE6BBKDCGH1DSDoBCCCSqBPP4',
    'BEOFFBB0DRGlBCZtBLQ3BDLDBEF1DSHiBDcvBHS3BDKCBDH0DSHjCxBDWwBDCDJDBBD5DTFiCBCwBDXuBECEGnEBBNEnCwBC',
    'XuBDCHCrENCqCwBBXzBGCqEBBNCqClCBCzBDDsEBC5C8BDCEE0BuECC7CBB2BBDGGxBwECB9C7BGGyBuEDB9C8BDB6BhBBEC',
    'MD1CEB9CgC7BfDDBLF0CjD5BBD-BOCOJJE1CGB9C2BEB4BQDECMMID0CGE7C1B-BMGBBEDKNHEvCJE8C1B-BMJEDJEFEIFsC',
    'KB_CyBhCKHCFDBFCYDkCBHLC-CyBhCJICGBDDDYDiCCCCDMC_CwBiCJQBEDCXFgCHDLCgDvBjCIOCGCEXEhCBCEDJDhDuBmC',
    'BGKLBGCB5CFEGFiDtBmCBDNWBC0CGDEIjDrBmCSZ0CHBDHoDnBnCTY2CJEtDlBnCYFDM2CJCvDkBnCaEHDBD4CIBxDBCgBnC',
    'kE7DBBTBEGCnC6BCoC8DBBQNClC9BCnC7DDBOODjCvBBODlC-DBCNPCiCwBCOEBC_BgEBCMQBhCyBCPDBD8BhECCKzCyBCPC',
    'DK0BCB_DCCJyC0BCVJxBDCkEIOBBE9B1BDVJuBFBmEIICIC8B2BCULSEQBDuEJGEJE5B2BDSPOFPhDByBJFEOD2B1BERPMIN',
    'DCxEJBGKBEECByB2BDQQLKMDB0EOoC3BDNSKLNNCrELnC4BEKUJMOMCxEJjC5BDJWGSLLCyEJiC6BCHYGSLLC0EHiC7BBEcF',
    'SLMD1EEiC8BgBFSCCHlFCLE1B7BGCYFTBDGNBCB0EDHKCBBBuBiCZESBFELBCC4ECCBDEBKvBhCZDBBRCFBMB-EDBTvB_BbB',
    'CBRCXD5EBCTuB_BeCRCVBBD7EUvB8BfCSCOCGC8EZrBKFsBzBDMEkFZsBBNqBwBCCEKEkFb8BmByBCCCKFjFc9BkB0BCCCHH',
    'jFd7BkB2BFFJJB4Ee7BiB4BEGJCEDC2EhB5BhB6BEFJOByEkB2BhB7BEFHCDJDxEmB1Bf8BFEHCDKCCFqEqByBd-BEICDBBB',
    'EBBCDLnEsBwBd_BDNCBBMKHB-DuBvBbhCCQBPIDD_DuBvBbjCDdKHB8DtBwBakCGZJmEsBwBarCBCCBBECLBBDDClEsBwBbv',
    'CBEBWDkEqBxBbyHpBzBb7CBJBsEnBzBcIBxCGFBtElBzBdHCwCGFDsElBzBdHCrCDBHFEsEkBzBcGEqCMFEuEiBzBcEGqCOD',
    'FVBLBsDhBzBaGGoCYgBBvDe0BYIFpCYwEe1BWJFoCbuEe1BWJFlCfPB9Dd3BVIFjCiBQB8Dc4BWHFiClBrEZ7BWIEiClBqEY',
    '9BVJDiCnBpEX_BSMBkCnBoEX_BSxCnBoEX_BSxCnBoEWhCQyCoBmEWjCO0CmBnEWjCO0CmBnEVlCM2ClBnEUmCL3CKISoETn',
    'CJ4CJLCBOoESpCC_CDQBBOoEQjGNWBxDQlGKYBvDRlGKZBuDQoGCBCcDsDMsHDtDMtHCtDJyGDYCBBuDKxGDXDxDIzGBXDxD',
    'JpHExDIqHEyDIrHCzDJ-KJ_KIpEB3GGiLGID3KGjLGkLGlLBoe',
  ].join('');
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let LAND = null; // decoded once, for every globe on the page

  const landAt = (lon, lat) => {
    const r = Math.floor(80 - lat);
    if (r < 0 || r >= 138) return 0;
    return LAND[r * 360 + ((Math.floor(lon + 180) % 360) + 360) % 360];
  };

  const decode = () => {
    LAND = new Uint8Array(360 * 138);
    for (let i = 0, at = 0, on = 0; i < MASK.length; on ^= 1) {
      let v = 0;
      let shift = 0;
      let d;
      do {
        d = ABC.indexOf(MASK[i++]);
        v |= (d & 31) << shift;
        shift += 5;
      } while (d & 32);
      if (on) LAND.fill(1, at, at + v);
      at += v;
    }
  };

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
