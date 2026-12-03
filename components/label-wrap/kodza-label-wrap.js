// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Label Wrap
// A product label written in HTML, wrapped around a jar, a can or a bottle (data-shape). With
// html-in-canvas (Chrome 157+), the browser draws the label itself into WebGL, onto an object of
// revolution lit like a studio shot: it spins in when it comes into view, follows a drag (with
// inertia) and the arrow keys, and turns to face the name while it is typed, in its own field or
// in any field named by data-inputs (a product page's own). The name shrinks to fit its panel.
// The object is only redrawn when something moves or changes, never in a loop at rest. Elsewhere,
// and with reduced motion or --kz-motion-scale: 0, the label lies flat and still follows the field.
// Settings: the --kz-label-wrap-* variables in component.css, the words below (data-text-<key> on
// the root), the constants under them.
(() => {
  const SELECTOR = '[data-kodza-label-wrap]';
  const WORDS = {
    stage: 'Product preview, turned with the arrow keys', // the object's name for screen readers
  };
  const SHAPES = { jar: 0.75, can: 1, bottle: 0.6 }; // how much of the way round each label goes
  const TILT = 0.2; // rad the top leans toward the eye: the camera looks down a little
  const DEPTH = 1400; // px from the eye to the object: lower is more perspective
  const SEGMENTS = 144; // slices around the object
  const ENTRANCE = 2000; // ms of the spin in, times the site's pace
  const START = -1.25 * Math.PI; // where the spin in starts, rad from the name
  const KEY_STEP = Math.PI / 6; // rad per arrow key
  const EASE = 700; // ms to turn by a key or toward the name, times the pace
  const FRICTION = 3.2; // how fast a flung object slows down, per second, divided by the pace
  const NAME_MIN = 0.42; // the smallest the name gets to fit, of its size; past it, an ellipsis
  const PIXEL_CAP = 4.5e6; // canvas pixels at most, the device ratio drops below it
  const PATIENCE = 1500; // ms to wait for the browser's first paint of the label, then it stays flat
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const supported = () => typeof HTMLCanvasElement.prototype.requestPaint === 'function'
    && typeof window.WebGL2RenderingContext === 'function'
    && typeof WebGL2RenderingContext.prototype.texElementSubImage2D === 'function';
  // A view transition photographs the page, and Chrome 158 crashes when the photo holds a canvas
  // drawn from the DOM, in this document or in a page framing it: the label stays flat meanwhile
  const transition = () => {
    for (let win = window; ; win = win.parent) {
      try {
        if (win.document.activeViewTransition) return win.document.activeViewTransition;
      } catch {
        return null;
      }
      if (win === win.parent) return null;
    }
  };
  const colorOf = (value) => {
    const probe = document.createElement('canvas').getContext('2d');
    probe.fillStyle = '#fff';
    probe.fillStyle = value;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  };
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const easeOut = (q) => 1 - (1 - q) ** 3;
  const easeInOut = (q) => (q < 0.5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2);

  // The half outline of each object, from the middle of its base up, as runs of [radius, height]
  // points with one material each (0 glaze, 1 metal, 2 glass, 3 wax, 4 wick). The label goes on the
  // straight outer wall, from `band` up the label's height
  const arc = (cx, cy, r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
  const bezier = (p0, p1, p2, p3, n) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]);
  });
  const PROFILES = {
    // An open candle jar in dark glaze, the wax a little below its rim
    jar(R, Lh) {
      const m = 0.26 * R;
      const t = 0.075 * R;
      const c = 0.12 * R;
      const h = Lh + 2 * m;
      const wax = h - 0.2 * R;
      const wick = 0.022 * R;
      return {
        band: m,
        top: h,
        runs: [
          { mat: 0, pts: [[0, 0], ...arc(R - c, c, c, -Math.PI / 2, 0, 6), [R, h - t / 2], ...arc(R - t / 2, h - t / 2, t / 2, 0, Math.PI, 8).slice(1), [R - t, wax]] },
          {
            mat: 3,
            pts: Array.from({ length: 9 }, (_, i) => {
              const r = R - t - ((R - t - wick) * i) / 8;
              const k = r / (R - t);
              return [r, wax - 0.03 * R * (1 - k * k)];
            }),
          },
          { mat: 4, pts: [[wick, wax - 0.03 * R], [wick, wax + 0.07 * R], [wick * 0.6, wax + 0.095 * R], [0, wax + 0.1 * R]] },
        ],
      };
    },
    // A drink can in brushed metal: a foot, a sleeve all the way round, a neck and a rolled seam
    can(R, Lh) {
      const foot = 0.22 * R;
      const lip = 0.04 * R;
      const wall = foot + Lh + 2 * lip;
      const seam = wall + 0.27 * R;
      const bead = 0.035 * R;
      const neck = [0.84 * R + bead * Math.cos(-Math.PI / 3), seam + bead * Math.sin(-Math.PI / 3)];
      return {
        band: foot + lip,
        top: seam + bead,
        runs: [
          {
            mat: 1,
            pts: [
              [0, 0.08 * R], [0.6 * R, 0.05 * R], [0.74 * R, 0], ...arc(0.78 * R, foot, foot, -Math.PI / 2, 0, 6), [R, wall],
              ...bezier([R, wall], [R, wall + 0.1 * R], [0.86 * R, wall + 0.12 * R], neck, 10).slice(1),
              ...arc(0.84 * R, seam, bead, -Math.PI / 3, Math.PI, 10).slice(1), [0.795 * R, seam - 0.07 * R],
            ],
          },
          { mat: 1, pts: [[0.795 * R, seam - 0.07 * R], [0.4 * R, seam - 0.07 * R], [0, seam - 0.07 * R]] },
        ],
      };
    },
    // A bottle in dark glass, its shoulder rolling into the neck, a metal cap
    bottle(R, Lh) {
      const c = 0.2 * R;
      const band = 0.3 * R;
      const ws = band + Lh + 0.24 * R;
      const neck = 0.34 * R;
      const cap = 0.375 * R;
      return {
        band,
        top: ws + 2.04 * R,
        runs: [
          {
            mat: 2,
            pts: [
              [0, 0.05 * R], ...arc(R - c, c, c, -Math.PI / 2, 0, 6), [R, ws],
              ...bezier([R, ws], [R, ws + 0.62 * R], [neck, ws + 0.42 * R], [neck, ws + 1.05 * R], 16).slice(1), [neck, ws + 1.55 * R],
            ],
          },
          { mat: 1, pts: [[neck, ws + 1.5 * R], [cap, ws + 1.5 * R], [cap, ws + 2 * R], ...arc(cap - 0.04 * R, ws + 2 * R, 0.04 * R, 0, Math.PI / 2, 4).slice(1), [0, ws + 2.04 * R]] },
        ],
      };
    },
  };
  // The outline turned around its axis: per vertex its angle, radius, height, the outline's normal
  // and its material
  const lathe = (runs) => {
    const verts = [];
    const index = [];
    const edge = (a, b) => {
      const dr = b[0] - a[0];
      const dy = b[1] - a[1];
      const length = Math.hypot(dr, dy) || 1;
      return [dy / length, -dr / length];
    };
    runs.forEach(({ mat, pts }) => {
      const first = verts.length / 6;
      pts.forEach((p, i) => {
        const before = i > 0 ? edge(pts[i - 1], p) : [0, 0];
        const after = i < pts.length - 1 ? edge(p, pts[i + 1]) : [0, 0];
        const length = Math.hypot(before[0] + after[0], before[1] + after[1]) || 1;
        const n = [(before[0] + after[0]) / length, (before[1] + after[1]) / length];
        for (let j = 0; j <= SEGMENTS; j++) verts.push(-Math.PI + (2 * Math.PI * j) / SEGMENTS, p[0], p[1], n[0], n[1], mat);
      });
      for (let i = 0; i < pts.length - 1; i++) {
        for (let j = 0; j < SEGMENTS; j++) {
          const a = first + i * (SEGMENTS + 1) + j;
          const b = a + SEGMENTS + 1;
          index.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    });
    return { verts: new Float32Array(verts), index: new Uint16Array(index) };
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const stage = root.querySelector('.kodza-label-wrap__stage');
    const label = stage?.querySelector('.kodza-label-wrap__label');
    if (!label) return;
    const slot = label.querySelector('[data-kodza-label-wrap-slot]');
    const fallback = slot ? slot.textContent : '';
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    let outside = [];
    try {
      outside = root.dataset.inputs ? [...document.querySelectorAll(root.dataset.inputs)] : [];
    } catch {
      outside = [];
    }
    const inputs = [...new Set([...root.querySelectorAll('[data-kodza-label-wrap-input]'), ...outside])];
    const kind = SHAPES[root.dataset.shape] ? root.dataset.shape : 'jar';
    const cover = SHAPES[kind];

    let gpu = null;
    let held = false; // the label is inside the canvas
    let failed = false;
    let ready = false; // the label has reached the texture since it went in
    let patience = 0;
    let shape = null; // the object built for the label's size
    let view = null; // what the draw needs: sizes, scale, colours
    let spin = 0;
    let vel = 0;
    let motion = null; // a timed turn: the spin in, a key, toward the name
    let drag = null;
    let entered = false;
    let raf = 0;
    let then = 0;
    let seen = null;

    // The name shrinks to fit its panel, down to NAME_MIN of its size; past that, an ellipsis
    const fit = () => {
      if (!slot) return;
      slot.style.fontSize = '';
      const room = slot.clientWidth;
      const need = slot.scrollWidth;
      if (!room || need <= room) return;
      const size = parseFloat(getComputedStyle(slot).fontSize);
      let ratio = room / need;
      for (let pass = 0; pass < 4 && ratio > NAME_MIN; pass += 1) {
        slot.style.fontSize = `${size * Math.max(NAME_MIN, ratio)}px`;
        if (slot.scrollWidth <= slot.clientWidth) return;
        ratio *= 0.97;
      }
      slot.style.fontSize = `${size * NAME_MIN}px`;
    };
    // The angle that brings the name to the front
    const home = () => {
      if (!slot || !shape) return 0;
      const u = (slot.offsetLeft + slot.offsetWidth / 2) / shape.lw;
      return -(u - 0.5) * 2 * Math.PI * cover;
    };
    const nearest = (to) => to + 2 * Math.PI * Math.round((spin - to) / (2 * Math.PI));
    const zoom = () => (stage.offsetWidth ? stage.getBoundingClientRect().width / stage.offsetWidth : 1) || 1;

    const render = () => {
      if (!held || !ready || !view) return;
      gpu.engine.draw({ ...view, spin });
    };
    const tick = (now) => {
      raf = 0;
      if (transition()) return pause();
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      let busy = false;
      if (motion) {
        const q = clamp((now - motion.t0) / motion.duration, 0, 1);
        spin = motion.from + (motion.to - motion.from) * motion.curve(q);
        if (q < 1) busy = true;
        else motion = null;
      } else if (!drag && Math.abs(vel) > 0.03) {
        spin += vel * dt;
        vel *= Math.exp((-FRICTION / pace) * dt);
        busy = true;
      } else if (!drag) {
        vel = 0;
      }
      render();
      if (busy) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (raf || !held || !ready) return;
      then = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const turnTo = (to, duration, curve) => {
      vel = 0;
      motion = { from: spin, to, t0: performance.now(), duration: duration * pace, curve };
      wake();
    };
    // Any hand on the object ends the spin in, or keeps it from starting
    const take = () => {
      entered = true;
      seen?.disconnect();
    };
    const face = () => {
      if (!held || !ready || drag) return;
      take();
      const to = nearest(home());
      if (Math.abs(to - (motion ? motion.to : spin)) > 0.01) turnTo(to, EASE * 1.2, easeOut);
    };

    // The object's size follows the label's, its scale the stage's
    const measure = () => {
      if (!held) return;
      const { canvas } = gpu;
      const sw = stage.clientWidth;
      const sh = stage.clientHeight;
      const lw = label.offsetWidth;
      const lh = label.offsetHeight;
      if (!sw || !sh || !lw || !lh) return;
      if (!shape || shape.lw !== lw || shape.lh !== lh) {
        const R = lw / (2 * Math.PI * cover);
        const profile = PROFILES[kind](R, lh);
        const mesh = lathe(profile.runs);
        gpu.engine.mesh(mesh.verts, mesh.index);
        shape = { lw, lh, R, ...profile, center: profile.top / 2 };
      }
      // The label is drawn at its full width: the canvas is never narrower than it
      const W = Math.max(sw, lw);
      const H = Math.max(sh, lh);
      const ratio = Math.min((window.devicePixelRatio || 1) * zoom(), 2, Math.sqrt(PIXEL_CAP / (W * H)));
      canvas.width = Math.round(W * ratio);
      canvas.height = Math.round(H * ratio);
      canvas.style.cssText = `left: ${(sw - W) / 2}px; width: ${W}px; height: ${H}px;`;
      // Fitted to the stage from the outline seen all the way round, a little above the middle
      const c = Math.cos(TILT);
      const s = Math.sin(TILT);
      const bounds = (scale) => {
        let x = 0;
        let lo = Infinity;
        let hi = -Infinity;
        shape.runs.forEach(({ pts }) => pts.forEach(([r, y]) => {
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * 2 * Math.PI;
            const y0 = y - shape.center;
            const z0 = r * Math.cos(a);
            const w = (DEPTH - (y0 * s + z0 * c) * scale) / DEPTH;
            x = Math.max(x, Math.abs(r * Math.sin(a) * scale) / w);
            const py = ((y0 * c - z0 * s) * scale) / w;
            lo = Math.min(lo, py);
            hi = Math.max(hi, py);
          }
        }));
        return { width: 2 * x, lo, hi };
      };
      const one = bounds(1);
      const scale = Math.min(1, (0.8 * sw) / one.width, (0.78 * sh) / (one.hi - one.lo));
      const { lo, hi } = bounds(scale);
      const css = getComputedStyle(root);
      const strength = parseFloat(css.getPropertyValue('--kz-label-wrap-shadow'));
      view = {
        size: [W, H],
        scale,
        lift: 0.05 - (lo + hi) / H,
        center: shape.center,
        band: [cover, shape.band, lh, shape.R],
        body: colorOf(css.getPropertyValue('--kz-label-wrap-body')),
        metal: colorOf(css.getPropertyValue('--kz-label-wrap-metal')),
        wax: colorOf(css.getPropertyValue('--kz-label-wrap-wax')),
        shadow: Number.isFinite(strength) ? clamp(strength, 0, 1) : 0.34,
        uv: view?.uv || [1, 1],
        ratio,
      };
      canvas.requestPaint();
    };

    const build = () => {
      if (still || !supported()) return;
      const canvas = document.createElement('canvas');
      canvas.className = 'kodza-label-wrap__canvas';
      canvas.setAttribute('layoutsubtree', '');
      canvas.setAttribute('content', 'drawable');
      const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true });
      const engine = gl && wrapEngine(gl);
      if (engine) gpu = { canvas, engine };
    };
    // The label goes into the canvas, out of any page transition: the photo never holds the canvas
    const hold = () => {
      if (held || failed || !gpu || signal.aborted) return;
      const running = transition();
      if (running) return void running.finished.finally(() => requestAnimationFrame(hold));
      held = true;
      ready = false;
      root.classList.add('is-drawn');
      label.setAttribute('drawable', '');
      gpu.canvas.append(label);
      stage.append(gpu.canvas);
      stage.tabIndex = 0;
      stage.setAttribute('role', 'group');
      stage.setAttribute('aria-label', word('stage'));
      fit();
      measure();
      if (!entered) spin = START + home();
      patience = setTimeout(() => !ready && fail(), PATIENCE);
      // Put back in a canvas it already went through, the label may not paint again on its own
      requestAnimationFrame(() => held && !ready && gpu?.canvas.requestPaint());
    };
    // The flat label again, the turn kept for when it goes back in
    const release = () => {
      clearTimeout(patience);
      if (!held) return;
      held = false;
      ready = false;
      cancelAnimationFrame(raf);
      raf = 0;
      if (motion) spin = motion.to;
      motion = null;
      drag = null;
      vel = 0;
      label.removeAttribute('drawable');
      stage.prepend(label);
      gpu.canvas.remove();
      root.classList.remove('is-drawn');
      stage.classList.remove('is-grabbing');
      fit();
    };
    const pause = () => {
      release();
      requestAnimationFrame(hold);
    };
    // No paint from the browser, a refused upload, a lost context: the label stays flat for good
    const fail = () => {
      failed = true;
      release();
      seen?.disconnect();
      ['tabindex', 'role', 'aria-label'].forEach((name) => stage.removeAttribute(name));
      gpu?.engine.lose();
      gpu = null;
    };
    // The spin in, once the label is on the object and the object in view
    const arrive = () => {
      seen?.disconnect();
      seen = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seen.disconnect();
        if (entered) return;
        entered = true;
        turnTo(home(), ENTRANCE, easeInOut);
      }, { threshold: 0.35 });
      seen.observe(stage);
    };

    const write = (value, from) => {
      inputs.forEach((input) => {
        if (input !== from && input.value !== value) input.value = value;
      });
      const text = value.trim() || fallback;
      if (slot && slot.textContent !== text) {
        slot.textContent = text;
        fit();
        if (held) gpu.canvas.requestPaint();
      }
      face();
    };
    inputs.forEach((input) => {
      input.addEventListener('input', () => write(input.value, input), { signal });
    });

    build();
    hold();
    if (!held) fit();
    const typed = inputs.find((input) => input.value);
    if (typed) write(typed.value, typed);

    root.addEventListener('paint', (event) => {
      if (!held || event.target !== gpu.canvas || !view) return;
      try {
        const lw = label.offsetWidth;
        const lh = label.offsetHeight;
        const texture = [Math.ceil(lw * view.ratio) + 2, Math.ceil(lh * view.ratio) + 2];
        gpu.engine.upload(label, texture[0], texture[1]);
        gpu.canvas.updateElementGeometry?.(label, { canvasTransform: new DOMMatrix() });
        view.uv = [(lw * view.ratio) / texture[0], (lh * view.ratio) / texture[1]];
      } catch {
        fail();
        return;
      }
      if (transition()) return pause();
      if (!ready) {
        ready = true;
        clearTimeout(patience);
        if (!entered) arrive();
      }
      render();
    }, { signal, capture: true });
    root.addEventListener('webglcontextlost', (event) => {
      if (!gpu || event.target !== gpu.canvas) return;
      event.preventDefault();
      fail();
    }, { signal, capture: true });
    // A page transition here or in a page framing this one: flat now, back on the object after it
    for (let win = window; ; win = win.parent) {
      try {
        win.document.addEventListener('kodza:page-transition', pause, { signal });
        win.addEventListener('pageswap', pause, { signal });
      } catch {
        break;
      }
      if (win === win.parent) break;
    }

    stage.addEventListener('pointerdown', (event) => {
      if (!held || !ready || event.button !== 0) return;
      take();
      motion = null;
      vel = 0;
      drag = { id: event.pointerId, x: event.clientX, t: event.timeStamp };
      stage.setPointerCapture(event.pointerId);
      stage.classList.add('is-grabbing');
    }, { signal });
    stage.addEventListener('pointermove', (event) => {
      if (!drag || event.pointerId !== drag.id || !view) return;
      // The front of the object follows the pointer
      const reach = shape.R * view.scale * (DEPTH / (DEPTH - shape.R * view.scale)) * zoom();
      const turn = (event.clientX - drag.x) / reach;
      const dt = Math.max(1, event.timeStamp - drag.t) / 1000;
      vel = 0.75 * (turn / dt) + 0.25 * vel;
      spin += turn;
      drag.x = event.clientX;
      drag.t = event.timeStamp;
      wake();
    }, { signal });
    const letGo = (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      if (event.timeStamp - drag.t > 90) vel = 0;
      vel = clamp(vel, -14, 14);
      drag = null;
      stage.classList.remove('is-grabbing');
      wake();
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((type) => stage.addEventListener(type, letGo, { signal }));
    stage.addEventListener('keydown', (event) => {
      if (!held || !ready || drag) return;
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (step) {
        event.preventDefault();
        take();
        turnTo((motion ? motion.to : spin) + step * KEY_STEP, EASE, easeOut);
      } else if (event.key === 'Home') {
        event.preventDefault();
        take();
        turnTo(nearest(home()), EASE, easeOut);
      }
    }, { signal });
    // Played again on demand (a thumbnail, a demo button)
    root.addEventListener('kodza:replay', () => {
      if (!held || !ready || drag) return;
      take();
      spin = START + home();
      turnTo(home(), ENTRANCE, easeInOut);
    }, { signal });

    const resized = new ResizeObserver(() => {
      if (!held) return fit();
      fit();
      measure();
      render();
    });
    resized.observe(stage);
    document.fonts?.ready.then(() => {
      if (signal.aborted) return;
      fit();
      if (held) gpu.canvas.requestPaint();
    });

    signal.addEventListener('abort', () => {
      cancelAnimationFrame(raf);
      clearTimeout(patience);
      resized.disconnect();
      seen?.disconnect();
      if (gpu) gpu.engine.lose();
      gpu = null;
    });
  }

  // The object: the outline turned around its axis, seen from a little above in perspective, lit
  // by a studio (a tall softbox on the left, a strip on the right, a light above) whose reflections
  // slide on the glaze, the glass and the metal. The label is the texture of its straight wall,
  // matte paper whose edges turn away from the light. A soft shadow on the ground goes first.
  function wrapEngine(gl) {
    const VERTEX = `#version 300 es
      precision highp float;
      in float a_theta;
      in vec4 a_prof;
      in float a_mat;
      uniform vec2 u_size;
      uniform vec4 u_floor;
      uniform float u_scale, u_spin, u_tilt, u_depth, u_center, u_lift;
      uniform bool u_ground;
      out vec3 v_pos, v_normal, v_tangent;
      out vec2 v_prof, v_floor;
      out float v_theta;
      flat out int v_mat;
      vec3 tilt(vec3 p) {
        float c = cos(u_tilt), s = sin(u_tilt);
        return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
      }
      void main() {
        vec3 p, n, t;
        if (u_ground) {
          vec2 xz = mix(u_floor.xz, u_floor.yw, a_prof.xy);
          p = vec3(xz.x, -u_center, xz.y);
          n = vec3(0.0, 1.0, 0.0);
          t = vec3(1.0, 0.0, 0.0);
          v_floor = xz;
        } else {
          float a = a_theta + u_spin;
          float sa = sin(a), ca = cos(a);
          p = vec3(a_prof.x * sa, a_prof.y - u_center, a_prof.x * ca);
          n = vec3(a_prof.z * sa, a_prof.w, a_prof.z * ca);
          t = vec3(ca, 0.0, -sa);
          v_floor = vec2(0.0);
        }
        vec3 q = tilt(p) * u_scale;
        v_pos = q;
        v_normal = tilt(n);
        v_tangent = tilt(t);
        v_prof = a_prof.xy;
        v_theta = a_theta;
        v_mat = int(a_mat + 0.5);
        float w = (u_depth - q.z) / u_depth;
        gl_Position = vec4(q.x * 2.0 / u_size.x, q.y * 2.0 / u_size.y + u_lift * w, -q.z / 4000.0 * w, w);
      }`;
    const FRAGMENT = `#version 300 es
      precision highp float;
      in vec3 v_pos, v_normal, v_tangent;
      in vec2 v_prof, v_floor;
      in float v_theta;
      flat in int v_mat;
      uniform sampler2D u_label;
      uniform vec2 u_uv;
      uniform vec4 u_band;
      uniform vec3 u_body, u_metal, u_wax;
      uniform float u_depth, u_shadow;
      uniform bool u_ground;
      out vec4 color;
      const float PI = 3.14159265;
      const vec3 LIGHT = vec3(-0.5, 0.6, 0.62);
      float studio(vec3 r) {
        float key = smoothstep(0.26, 0.05, abs(r.x + 0.5)) * smoothstep(-0.95, -0.3, r.y) * smoothstep(-0.25, 0.25, r.z);
        float rim = smoothstep(0.08, 0.02, abs(r.x - 0.8)) * smoothstep(-0.9, -0.1, r.y);
        float top = smoothstep(0.45, 0.95, r.y);
        return key + 0.8 * rim + 0.45 * top;
      }
      float hash(float n) {
        return fract(sin(n * 12.9898) * 43758.5453);
      }
      void main() {
        float R = u_band.w;
        if (u_ground) {
          vec2 p = v_floor / R;
          float contact = exp(-pow(max(length(p) - 0.9, 0.0) / 0.14, 2.0));
          vec2 d = (p - vec2(0.45, -0.55)) / vec2(1.45, 1.1);
          float drop = 0.55 * exp(-2.4 * dot(d, d));
          color = vec4(0.0, 0.0, 0.0, u_shadow * (1.0 - (1.0 - contact) * (1.0 - drop)));
          return;
        }
        vec3 N = normalize(v_normal);
        vec3 V = normalize(vec3(0.0, 0.0, u_depth) - v_pos);
        if (dot(N, V) < 0.0) N = -N;
        vec3 L = normalize(LIGHT);
        vec3 H = normalize(L + V);
        float wrap = clamp((dot(N, L) + 0.35) / 1.35, 0.0, 1.0);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fres = pow(1.0 - ndv, 5.0);
        float env = studio(reflect(-V, N));
        float nh = max(dot(N, H), 0.0);
        float r = v_prof.x, y = v_prof.y;
        float ao = mix(0.5, 1.0, smoothstep(0.0, 0.3 * R, y));
        vec3 col;
        if (v_mat == 1) {
          vec3 T = normalize(v_tangent);
          float th = dot(T, H);
          float streak = pow(sqrt(max(1.0 - th * th, 0.0)), 90.0);
          float grain = 0.94 + 0.06 * hash(floor((v_theta + PI) * R * 0.9));
          vec3 F = mix(u_metal, vec3(1.0), fres);
          col = (u_metal * (0.16 + 0.32 * wrap) + F * (0.5 * env + 0.55 * streak)) * grain;
        } else if (v_mat == 3) {
          float edge = smoothstep(0.0, 0.25 * R, R - 0.075 * R - r);
          col = u_wax * (0.42 + 0.62 * wrap) * mix(0.62, 1.0, edge);
        } else if (v_mat == 4) {
          col = vec3(0.06 + 0.06 * wrap);
        } else {
          float gloss = v_mat == 2 ? 1.0 : 0.8;
          float F = 0.045 + 0.955 * fres;
          col = u_body * (0.3 + 0.85 * wrap) + vec3(env * F * 4.5 * gloss + pow(nh, 160.0) * 0.6 * gloss);
        }
        col *= ao;
        float u = 0.5 + v_theta / (2.0 * PI * u_band.x);
        float v = (u_band.y + u_band.z - y) / u_band.z;
        vec2 fw = fwidth(vec2(u, v)) + 1e-5;
        float inside = clamp(min(u, 1.0 - u) / fw.x + 0.5, 0.0, 1.0) * clamp(min(v, 1.0 - v) / fw.y + 0.5, 0.0, 1.0);
        vec4 paper = texture(u_label, clamp(vec2(u, v), 0.0, 1.0) * u_uv) * inside * step(0.995 * R, r);
        float lit = (0.5 + 0.62 * wrap) * (0.6 + 0.4 * sqrt(ndv));
        vec3 sheen = vec3(0.05 * pow(nh, 14.0) + 0.05 * env * (0.04 + 0.96 * fres));
        col = col * (1.0 - paper.a) + (paper.rgb * lit + sheen * paper.a) * ao;
        color = vec4(min(col, vec3(1.0)), 1.0);
      }`;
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
    ['a_theta', 'a_prof', 'a_mat'].forEach((name, i) => gl.bindAttribLocation(program, i, name));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    const where = {};
    ['u_size', 'u_floor', 'u_scale', 'u_spin', 'u_tilt', 'u_depth', 'u_center', 'u_lift', 'u_ground', 'u_label', 'u_uv',
      'u_band', 'u_body', 'u_metal', 'u_wax', 'u_shadow'].forEach((name) => {
      where[name] = gl.getUniformLocation(program, name);
    });

    const vao = gl.createVertexArray();
    const vertexBuffer = gl.createBuffer();
    const indexBuffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 1, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 4);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 24, 20);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    let count = 0;

    const floor = gl.createVertexArray();
    gl.bindVertexArray(floor);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 16, 0);
    gl.bindVertexArray(null);

    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const anisotropic = gl.getExtension('EXT_texture_filter_anisotropic');

    return {
      mesh(verts, index) {
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
        gl.bindVertexArray(null);
        count = index.length;
      },
      // The browser draws the element at the top left of the texture, at the canvas's pixel ratio
      upload(el, width, height) {
        while (gl.getError() !== gl.NO_ERROR);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, el);
        if (gl.getError() !== gl.NO_ERROR) throw new Error('upload');
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (anisotropic) {
          const most = gl.getParameter(anisotropic.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
          gl.texParameterf(gl.TEXTURE_2D, anisotropic.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, most));
        }
      },
      draw(v) {
        const R = v.band[3];
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.clearColor(0, 0, 0, 0);
        gl.clearDepth(1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(where.u_label, 0);
        Object.entries({
          u_size: v.size, u_floor: [-2.2 * R, 2.8 * R, -2.8 * R, 1.6 * R], u_scale: v.scale, u_spin: v.spin, u_tilt: TILT,
          u_depth: DEPTH, u_center: v.center, u_lift: v.lift, u_uv: v.uv, u_band: v.band, u_body: v.body, u_metal: v.metal,
          u_wax: v.wax, u_shadow: v.shadow,
        }).forEach(([name, value]) => {
          const list = [].concat(value);
          if (where[name]) gl[`uniform${list.length}fv`](where[name], list);
        });
        gl.disable(gl.DEPTH_TEST);
        gl.depthMask(false);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1i(where.u_ground, 1);
        gl.bindVertexArray(floor);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disable(gl.BLEND);
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(true);
        gl.depthFunc(gl.LESS);
        gl.uniform1i(where.u_ground, 0);
        gl.bindVertexArray(vao);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
        gl.bindVertexArray(null);
      },
      lose() {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      },
    };
  }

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
