// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Phone Fan
// A gallery of app screens fanned out like cards in a hand, drawn in WebGL2: the phone in front faces you,
// the others turn their screens towards it, further back and a little lower. Drag them, flick them,
// click one, scroll sideways or use the arrows: the fan slides round, leans with the gesture and comes
// to rest on a phone, and that phone's caption rolls in under the stage, the old one leaving the way the
// fan goes. It loops: the phone that leaves one end comes back by the other, out of sight. No library
// and no model file: the shells are rounded boxes traced pixel by pixel, the screens are the pictures of
// the markup, the ones a screen reader reads. The tunable numbers are the constants below; the look is in
// the --kz-phone-fan-* variables. Without WebGL2 the same phones sit flat in a row that scrolls sideways.
(() => {
  const SELECTOR = '[data-kodza-phone-fan]';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // The stage is 2 high at the front phone (from -1 to 1)
  const CAMERA = 4.5;           // the camera's distance
  const SIZE = 0.84;            // a phone's half height, the stage's half height being 1
  const SPREAD = 0.31;          // the step between two phones, as a share of the stage's width over its height…
  const SPREAD_MIN = 0.5;       // …at least this…
  const SPREAD_MAX = 0.86;      // …and at most this
  const DEPTH = 0.55;           // how far back a phone sits, one step from the front
  const LIFT = 0.12;            // how far the front phone comes towards you
  const TURN = 0.42;            // rad of yaw one step from the front: its screen turned to the middle
  const ROLL = 0.035;           // rad of roll per step: the fan opens
  const DROP = 0.045;           // how much lower a phone sits, by the square of its steps
  const PITCH = -0.04;          // rad: all leaned back a hair
  const LEAN = 0.075;           // rad of lean per phone a second of the gesture's speed…
  const LEAN_MAX = 0.3;         // …at most
  const EASE = 6.5;             // how fast the fan reaches the phone asked
  const FLICK = 0.22;           // s of momentum a flick carries on
  const CLICK = 6;              // px a press may move and still be a click
  const WHEEL_REST = 140;       // ms without a sideways wheel tick before the fan comes to rest
  const ENTER = 1.25;           // s, each phone's part of the deal, once the stage is in view
  const DEAL = 0.16;            // s between two rings of the deal, from the middle out
  const RISE = 0.24;            // how far below its place a phone starts the deal
  const SCREEN_ON = [0.3, 0.85]; // the part of a phone's deal where its screen lights up
  const SHADOW = 0.5;           // the contact shadow under each phone, 0 to 1
  const CAPTION_IN = 600;       // ms into the deal before the first caption rolls in
  const TITLE_STEP = 110;       // ms between two lines of the title
  const DPR_MAX = 2;
  const GLIDE = 'cubic-bezier(0.6, 0, 0.1, 1)';
  const SOFT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const LEAVE = 'cubic-bezier(0.55, 0, 0.75, 0)';

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const out = (t) => 1 - (1 - t) ** 3;

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const q = (s) => root.querySelector(s);
    const head = q('.kodza-phone-fan__head');
    const stage = q('.kodza-phone-fan__stage');
    const row = q('.kodza-phone-fan__phones');
    const items = [...root.querySelectorAll('.kodza-phone-fan__phone')];
    const media = items.map((li) => li.querySelector('.kodza-phone-fan__screen'));
    const n = items.length;

    // The title rises out of its masks, line after line, the lead after it
    let shown = false;
    const show = () => {
      if (shown) return;
      shown = true;
      root.classList.add('is-shown');
      if (still) return;
      const animate = (el, keyframes, delay, duration, easing = GLIDE) => {
        el?.animate(keyframes, { duration: duration * pace, delay: delay * pace, easing, fill: 'backwards' });
      };
      [...root.querySelectorAll('.kodza-phone-fan__rise')].forEach((el, i) => {
        animate(el, [{ transform: 'translateY(105%)' }, { transform: 'none' }], i ? 110 + (i - 1) * TITLE_STEP : 0, i ? 1170 : 1000);
      });
      animate(q('.kodza-phone-fan__lead'), [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], 520, 900, SOFT);
    };
    if (still) root.classList.add('is-still');
    if (head) {
      const heard = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        show();
        heard.disconnect();
      }, { threshold: 0.25 });
      heard.observe(head);
      signal.addEventListener('abort', () => heard.disconnect());
    } else {
      show();
    }
    if (!stage || !row || !n || media.some((m) => !m)) return;
    root.style.setProperty('--kz-phone-fan-count', n);
    const wrap = (v) => ((v % n) + n) % n;
    const offset = (v) => wrap(v + n / 2) - n / 2; // the shortest way round, from -n/2 to n/2
    const pad = (v) => String(v).padStart(2, '0');

    // The counter: the old number rolls out the way the fan goes, the new one comes in behind it
    const counter = q('.kodza-phone-fan__count-now');
    const thumb = q('.kodza-phone-fan__thumb');
    if (counter) counter.textContent = '';
    const count = (i, dir) => {
      if (!counter) return;
      const old = [...counter.children];
      const next = document.createElement('span');
      next.textContent = pad(i + 1);
      counter.append(next);
      if (still || !dir) return old.forEach((el) => el.remove());
      old.forEach((el) => {
        el.getAnimations().forEach((a) => a.cancel());
        el.animate([{ transform: 'none' }, { transform: `translateY(${-105 * dir}%)` }], { duration: 380 * pace, easing: LEAVE, fill: 'forwards' })
          .finished.then(() => el.remove(), () => {});
      });
      next.animate([{ transform: `translateY(${105 * dir}%)` }, { transform: 'none' }], { duration: 700 * pace, delay: 90 * pace, easing: GLIDE, fill: 'backwards' });
    };
    const along = (at) => thumb?.style.setProperty('--kz-phone-fan-at', at.toFixed(4));

    // The captions share one cell: the one that leaves rolls out the way the fan goes, the new one comes
    // in from the other side, its index and its name out of their masks, its text after them
    const masked = (li) => [...li.querySelectorAll('.kodza-phone-fan__in')];
    const textOf = (li) => li.querySelector('.kodza-phone-fan__text');
    const cancel = (li) => [...masked(li), textOf(li)].forEach((el) => el?.getAnimations().forEach((a) => a.cancel()));
    const enter = (li, dir, delay) => {
      li.classList.remove('is-leaving');
      cancel(li);
      masked(li).forEach((el, k) => {
        el.animate([{ transform: `translateY(${105 * dir}%)` }, { transform: 'none' }], { duration: 850 * pace, delay: (delay + 100 + k * 80) * pace, easing: GLIDE, fill: 'backwards' });
      });
      textOf(li)?.animate([{ opacity: 0, transform: `translateY(${12 * dir}px)` }, { opacity: 1, transform: 'none' }], { duration: 800 * pace, delay: (delay + 300) * pace, easing: SOFT, fill: 'backwards' });
    };
    const leave = (li, dir) => {
      cancel(li);
      li.classList.add('is-leaving');
      const moves = masked(li).map((el) => el.animate([{ transform: 'none' }, { transform: `translateY(${-105 * dir}%)` }], { duration: 420 * pace, easing: LEAVE, fill: 'forwards' }));
      const text = textOf(li)?.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${-10 * dir}px)` }], { duration: 260 * pace, easing: 'ease', fill: 'forwards' });
      if (text) moves.push(text);
      Promise.all(moves.map((a) => a.finished)).then(() => {
        li.classList.remove('is-leaving');
        moves.forEach((a) => a.cancel());
      }, () => {});
    };
    let current = -1;
    let animated = false; // the captions roll only once the phones are live and dealt
    const caption = (i, dir) => {
      if (i === current) return;
      const old = items[current];
      current = i;
      count(i, old ? dir : 0);
      items.forEach((li, k) => li.classList.toggle('is-current', k === i));
      if (!animated || still || !old) return;
      leave(old, dir);
      enter(items[i], dir, 0);
    };

    const canvas = document.createElement('canvas');
    canvas.className = 'kodza-phone-fan__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    let dead = false;
    let phones = createPhones(canvas, { camera: CAMERA, view: 1, shine: '--kz-phone-fan-shine', fail: () => fail() });
    const fail = () => {
      dead = true;
      phones = null;
      canvas.remove();
      root.classList.remove('is-live', 'is-dealt');
      items.forEach((li) => cancel(li));
      flat();
    };
    let screens = [];
    let list = [];
    if (phones) {
      stage.prepend(canvas);
      screens = media.map((m) => phones.screen(m));
      list = screens.map((screen) => ({ yaw: 0, pitch: PITCH, roll: 0, x: 0, y: 0, z: 0, scale: SIZE, on: 0, alpha: 0, shadow: 0, screen }));
      root.classList.add('is-live');
    }
    const live = () => !!phones && !dead;

    // The fan: `at` is where it stands (phone 0 in front at 0, phone 1 at 1, and on round the loop),
    // `goal` the phone it comes to rest on, `speed` its smoothed speed, in phones a second
    let at = 0;
    let goal = 0;
    let speed = 0;
    let last = 0;
    let drag = null;
    let wheeling = false;
    let wheelTimer = 0;
    const spread = () => clamp((canvas.offsetWidth / (canvas.offsetHeight || 1)) * SPREAD, SPREAD_MIN, SPREAD_MAX);
    const unit = () => (spread() * canvas.offsetHeight) / 2; // CSS px from one phone to the next

    let mode = still ? 'still' : 'wait'; // wait → live, or still
    let since = still ? Infinity : 0; // s since the deal started
    let dealStart = 0;
    const pose = () => {
      const s = spread();
      const lean = still ? 0 : clamp(-speed * LEAN, -LEAN_MAX, LEAN_MAX);
      const reach = Math.min(n / 2, 3);
      list.forEach((phone, i) => {
        const d = offset(i - at);
        const ad = Math.abs(d);
        const e = mode === 'still' ? 1 : out(clamp((since - DEAL * Math.round(ad) * pace) / (ENTER * pace), 0, 1));
        phone.x = d * s * e;
        phone.y = -d * d * DROP * e - RISE * (1 - e);
        phone.z = -(ad ** 0.9) * DEPTH + LIFT * Math.max(0, 1 - ad) ** 2;
        phone.yaw = (-TURN * d * e) / (0.4 + 0.6 * ad) + lean;
        phone.roll = -d * ROLL * e + lean * 0.3;
        phone.pitch = PITCH;
        phone.alpha = (1 - smooth(reach - 0.6, reach, ad)) * smooth(0, 0.3, e);
        phone.on = smooth(SCREEN_ON[0], SCREEN_ON[1], e);
        phone.shadow = SHADOW * phone.alpha;
      });
    };

    let visible = false;
    let raf = 0;
    let prev = 0;
    const frame = (time) => {
      raf = 0;
      if (!live()) return;
      const now = time / 1000;
      const dt = prev ? Math.min(now - prev, 0.05) : 0;
      prev = now;
      if (mode === 'live') since = now - dealStart;
      if (!drag && !wheeling) {
        at = mode === 'still' ? goal : at + (goal - at) * (1 - Math.exp((-EASE * dt) / pace));
        if (Math.abs(goal - at) < 1e-4) at = goal;
      }
      const raw = dt ? (at - last) / dt : 0;
      last = at;
      speed = mode === 'still' ? 0 : speed + (raw - speed) * (1 - Math.exp(-12 * dt));
      if (at === goal && Math.abs(speed) < 2e-3) speed = 0;
      // At rest, back round the loop: the numbers never grow
      if (at === goal && !drag && (at < 0 || at >= n)) {
        const turns = Math.floor(at / n) * n;
        at -= turns;
        goal -= turns;
        last = at;
      }
      const i = wrap(Math.round(at));
      if (i !== current) caption(i, Math.sign(offset(i - current)) || 1);
      along(wrap(at));
      pose();
      if (screens.some((s) => !s.ready)) screens.forEach((s) => s.upload());
      phones.draw(list);
      const dealing = mode === 'live' && since < (ENTER + DEAL * Math.ceil(n / 2)) * pace;
      const moving = mode !== 'still' && (dealing || drag || wheeling || at !== goal || speed !== 0);
      if (moving && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const run = () => {
      if (!raf && visible && mode !== 'wait' && live() && !document.hidden) {
        prev = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    const pause = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    // Without WebGL the flat row scrolls: the arrows, the keys and the counter follow it
    const stepOf = () => (n > 1 ? items[1].offsetLeft - items[0].offsetLeft : row.clientWidth) || 1;
    const flat = () => {
      const where = clamp(row.scrollLeft / stepOf(), 0, n - 1);
      along(where);
      const i = Math.round(where);
      if (i !== current) caption(i, Math.sign(i - current) || 1);
    };
    const go = (step) => {
      if (live()) {
        if (mode === 'wait') return;
        goal = Math.round(goal) + step;
        return run();
      }
      row.scrollBy({ left: step * stepOf(), behavior: still ? 'auto' : 'smooth' });
    };
    const goTo = (i) => {
      if (live()) return go(offset(i - Math.round(goal)));
      row.scrollTo({ left: i * stepOf(), behavior: still ? 'auto' : 'smooth' });
    };
    row.addEventListener('scroll', () => live() || flat(), { passive: true, signal });

    // A click goes to the phone under it, the frontmost one where two overlap
    const inside = (quad, x, y) => {
      let sign = 0;
      for (let k = 0; k < 4; k++) {
        const [ax, ay] = quad[k];
        const [bx, by] = quad[(k + 1) % 4];
        const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
        if (cross && sign && Math.sign(cross) !== sign) return false;
        sign ||= Math.sign(cross);
      }
      return true;
    };
    const pick = (x, y) => {
      let best = -1;
      let near = Infinity;
      list.forEach((phone, i) => {
        if (phone.alpha < 0.5) return;
        const quad = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => phones.project(phone, u * PHONE.width, v, PHONE.depth));
        const depth = quad.reduce((sum, c) => sum + c[2], 0) / 4;
        if (depth < near && inside(quad, x, y)) {
          near = depth;
          best = i;
        }
      });
      return best;
    };

    canvas.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || mode === 'wait' || !live()) return;
      const box = canvas.getBoundingClientRect();
      drag = { id: event.pointerId, from: event.clientX, x: event.clientX, k: box.width / canvas.offsetWidth || 1 };
      canvas.setPointerCapture(event.pointerId);
      root.classList.add('is-dragging');
      run();
    }, { signal });
    canvas.addEventListener('pointermove', (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      at -= (event.clientX - drag.x) / drag.k / unit();
      drag.x = event.clientX;
      run();
    }, { signal });
    const release = (event, cancelled) => {
      if (!drag || event.pointerId !== drag.id) return;
      const moved = Math.abs(event.clientX - drag.from) / drag.k;
      const k = drag.k;
      drag = null;
      root.classList.remove('is-dragging');
      if (!cancelled && moved < CLICK) {
        const box = canvas.getBoundingClientRect();
        const i = pick((event.clientX - box.left) / k, (event.clientY - box.top) / k);
        goal = Math.round(at);
        if (i >= 0) goal += offset(i - goal);
      } else {
        goal = Math.round(at + clamp(speed * FLICK, -n, n));
      }
      run();
    };
    canvas.addEventListener('pointerup', (event) => release(event, false), { signal });
    canvas.addEventListener('pointercancel', (event) => release(event, true), { signal });
    // A sideways wheel (a trackpad swipe) moves it by hand, then lets it come to rest
    stage.addEventListener('wheel', (event) => {
      if (!live() || mode === 'wait' || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      wheeling = true;
      at += event.deltaX / unit();
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => {
        wheeling = false;
        goal = Math.round(at + clamp(speed * FLICK * 0.5, -1, 1));
        run();
      }, WHEEL_REST);
      run();
    }, { passive: false, signal });
    stage.addEventListener('keydown', (event) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (step) go(step);
      else if (event.key === 'Home') goTo(0);
      else if (event.key === 'End') goTo(n - 1);
      else return;
      event.preventDefault();
    }, { signal });
    root.querySelectorAll('.kodza-phone-fan__arrow').forEach((button) => {
      button.addEventListener('click', () => go(Math.sign(parseFloat(button.dataset.step)) || 1), { signal });
    });

    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      fail();
    }, { signal });
    media.forEach((m, i) => m.addEventListener('load', () => {
      screens[i]?.upload();
      run();
    }, { signal }));
    screens.forEach((s) => s.upload());
    caption(0, 0);
    along(0);
    if (!live()) flat();
    const resize = () => {
      if (!live()) return flat();
      phones.size(canvas.offsetWidth, canvas.offsetHeight);
      if (mode !== 'wait') {
        prev = 0;
        pause();
        if (visible) frame(performance.now());
      }
    };
    resize();
    const sizes = new ResizeObserver(resize);
    sizes.observe(stage);
    // It deals once a quarter of its stage is in view: from the middle out, the first caption after
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) return pause();
      if (mode === 'wait' && entry.intersectionRatio >= 0.25 && live()) {
        mode = 'live';
        dealStart = performance.now() / 1000;
        animated = true;
        root.classList.add('is-dealt');
        enter(items[current], 1, CAPTION_IN);
      }
      run();
    }, { threshold: [0, 0.25] });
    seen.observe(stage);
    if (mode === 'still') root.classList.add('is-dealt');
    const dark = window.matchMedia('(prefers-color-scheme: dark)');
    dark.addEventListener('change', () => {
      phones?.read();
      prev = 0;
      if (visible && live() && mode !== 'wait') frame(performance.now());
    }, { signal });
    document.addEventListener('visibilitychange', () => (document.hidden ? pause() : run()), { signal });
    signal.addEventListener('abort', () => {
      pause();
      clearTimeout(wheelTimer);
      sizes.disconnect();
      seen.disconnect();
      dead = true;
      phones?.destroy();
    });
  }

  // The phone engine, the same in every Kodza phone: phones in one WebGL2 canvas, each a pose, a size
  // and a screen, traced by a ray through every pixel of its box. The world is centred on the canvas,
  // its half height `view` at z = 0, seen from `camera` away on the z axis.
  const PHONE = {
    width: 0.4863,     // half width, its half height being 1: the screen's 780 x 1688 picture
    depth: 0.05,       // half thickness
    corner: 0.15,      // the radius of its corners, seen from the front
    edge: 0.03,        // the radius of its edges, where the glass meets the metal
    bezel: 0.045,      // the black border around the screen
    hole: [0.91, 0.022], // the front camera: its height and radius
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
  // Ry(yaw) · Rx(pitch) · Rz(roll), by columns as GLSL reads them
  const rotation = (yaw, pitch, roll) => {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cx = Math.cos(pitch);
    const sx = Math.sin(pitch);
    const cz = Math.cos(roll);
    const sz = Math.sin(roll);
    return [
      cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz,
      -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz,
      sy * cx, -sx, cy * cx,
    ];
  };

  const f = (n) => n.toFixed(4);
  const VERTEX = `#version 300 es
  void main() {
    vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  }`;
  const FRAGMENT = `#version 300 es
  precision highp float;
  uniform vec2 u_view, u_fit, u_fit2;
  uniform vec4 u_shade, u_focus;
  uniform float u_tan, u_pix, u_cam, u_part, u_scale, u_on, u_ready, u_shine, u_alpha, u_shadow, u_texh, u_slide, u_dim;
  uniform mat3 u_rot;
  uniform vec3 u_pos, u_body;
  uniform sampler2D u_tex, u_tex2;
  out vec4 color;
  const float W = ${f(PHONE.width)}, D = ${f(PHONE.depth)}, R = ${f(PHONE.corner)}, E = ${f(PHONE.edge)};
  const float WS = ${f(PHONE.width - PHONE.bezel)}, HS = ${f(1 - PHONE.bezel)}, RS = ${f(PHONE.corner - PHONE.bezel)};
  const vec2 HOLE = vec2(${f(PHONE.hole[0])}, ${f(PHONE.hole[1])});

  float rrect(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
  float rbox(vec3 p, vec3 b, float r) {
    vec3 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
  }
  // The shell, then the two buttons on its right edge
  float map(vec3 p) {
    vec2 w = vec2(rrect(p.xy, vec2(W, 1.0) - E, R - E), abs(p.z) - D + E);
    float d = length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - E;
    d = min(d, rbox(p - vec3(W, 0.52, 0.0), vec3(0.012, 0.12, 0.016), 0.008));
    return min(d, rbox(p - vec3(W, 0.22, 0.0), vec3(0.012, 0.07, 0.016), 0.008));
  }
  vec3 normalAt(vec3 p) {
    const vec2 k = vec2(1.0, -1.0) * 0.0004;
    return normalize(k.xyy * map(p + k.xyy) + k.yyx * map(p + k.yyx) + k.yxy * map(p + k.yxy) + k.xxx * map(p + k.xxx));
  }
  // The studio, in grey only: floor to ceiling, a light above, a tall strip on each side, and
  // behind the camera a window whose two panes sweep the glass as the phone turns
  float studio(vec3 d) {
    float s = mix(0.03, 0.38, smoothstep(-0.5, 0.9, d.y));
    s += smoothstep(0.78, 0.95, d.y) * 1.4;
    s += exp(-pow((d.x + 0.72) / 0.13, 2.0)) * smoothstep(-0.3, 0.4, d.y) * 1.6;
    s += exp(-pow((d.x - 0.8) / 0.09, 2.0)) * smoothstep(-0.2, 0.5, d.y) * 0.6;
    float pane = d.x * 0.86 + d.y * 0.5;
    float win = exp(-pow((pane + 0.62) / 0.035, 2.0)) * 5.0 + exp(-pow((pane + 0.2) / 0.02, 2.0)) * 2.5;
    return s + win * smoothstep(0.0, 0.4, d.z);
  }
  vec3 shoulder(vec3 c) {
    vec3 soft = 0.8 + 0.2 * (1.0 - exp(-(c - 0.8) / 0.2));
    return mix(c, soft, step(vec3(0.8), c));
  }

  void main() {
    vec2 ndc = gl_FragCoord.xy / u_view * 2.0 - 1.0;
    // The first pass: its shadow on the floor, under its foot
    if (u_part < 0.5) {
      vec2 sq = (ndc - u_shade.xy) / u_shade.zw;
      color = vec4(0.0, 0.0, 0.0, u_shadow * pow(max(1.0 - dot(sq, sq), 0.0), 1.5) * u_alpha);
      return;
    }
    float aspect = u_view.x / u_view.y;
    vec3 rd = normalize(vec3(ndc.x * aspect * u_tan, ndc.y * u_tan, -1.0));
    mat3 back = transpose(u_rot);
    vec3 o = back * (vec3(0.0, 0.0, u_cam) - u_pos) / u_scale;
    vec3 r = back * rd;

    color = vec4(0.0);
    vec3 b = vec3(W + 0.03, 1.01, D + 0.01) + u_pix * (u_cam - u_pos.z) / u_scale * 3.0;
    vec3 t0 = (-b - o) / r;
    vec3 t1 = (b - o) / r;
    vec3 tn = min(t0, t1);
    vec3 tf = max(t0, t1);
    float near = max(max(tn.x, tn.y), max(tn.z, 0.0));
    float far = min(min(tf.x, tf.y), tf.z);
    if (far <= near) return;
    float t = near;
    float best = 1e9;
    float bestT = t;
    bool hit = false;
    for (int i = 0; i < 96; i++) {
      float d = map(o + r * t);
      float pw = u_pix * t;
      if (d / pw < best) {
        best = d / pw;
        bestT = t;
      }
      if (d < pw * 0.2) {
        hit = true;
        break;
      }
      if (t > far) break;
      t += d;
    }
    float cover = hit ? 1.0 : clamp(1.0 - best, 0.0, 1.0);
    if (cover <= 0.0) return;
    vec3 p = o + r * bestT;
    vec3 n = normalAt(p);
    vec3 nw = u_rot * n;
    float facing = max(dot(nw, -rd), 0.0);
    float fres = 0.04 + 0.96 * pow(1.0 - facing, 5.0);
    float env = studio(reflect(rd, nw)) * u_shine;
    float diff = max(dot(nw, normalize(vec3(-0.45, 0.65, 0.6))), 0.0);

    vec3 metal = u_body * (0.25 + 0.75 * diff) + env * mix(0.16, 0.85, fres);
    vec3 matte = u_body * (0.35 + 0.65 * diff) + env * fres * 0.35;

    // The glass: the screen under it, the bezel black, the front camera a dot
    float aa = u_pix * bestT * 1.5 / max(facing, 0.3);
    float inside = 1.0 - smoothstep(-aa, aa, rrect(p.xy, vec2(WS, HS), RS));
    float sx = p.x / WS * 0.5 + 0.5;
    float sy = (HS - p.y) / (2.0 * HS);
    float lod = log2(max(u_pix * bestT * u_texh / (2.0 * HS) / sqrt(max(facing, 0.05)), 1e-4));
    vec3 shot = pow(textureLod(u_tex, vec2((sx + 0.3 * u_slide - 0.5) * u_fit.x + 0.5, sy * u_fit.y), lod).rgb, vec3(2.2));
    // A screen pushed in from the right over the one it replaces, which slides back a third and darkens
    if (u_slide > 0.0) {
      float edge = sx - (1.0 - u_slide);
      float ew = aa / (2.0 * WS);
      shot *= (1.0 - 0.38 * u_slide) * (1.0 - 0.3 * smoothstep(-0.07, 0.0, edge) * min(u_slide * 8.0, 1.0));
      vec3 next = pow(textureLod(u_tex2, vec2((edge - 0.5) * u_fit2.x + 0.5, sy * u_fit2.y), lod).rgb, vec3(2.2));
      shot = mix(shot, next, smoothstep(-ew, ew, edge));
    }
    // focus: the box a caption talks about stays lit, its corners rounded, and the rest of the glass dims
    if (u_dim > 0.0) {
      float r = min(min(u_focus.z, u_focus.w), 0.06);
      vec2 q = abs(vec2(sx - u_focus.x, (sy - u_focus.y) * HS / WS)) - u_focus.zw + r;
      float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
      shot *= 1.0 - u_dim * smoothstep(0.0, 0.006, d);
    }
    vec3 lit = mix(vec3(0.006), shot, u_on * u_ready);
    float hole = 1.0 - smoothstep(-aa, aa, length(p.xy - vec2(0.0, HOLE.x)) - HOLE.y);
    vec3 under = mix(vec3(0.006), mix(lit, vec3(0.002), hole), inside);
    vec3 glass = under * (1.0 - fres) + env * fres;

    vec3 col = mix(metal, matte, smoothstep(0.96, 0.995, -n.z));
    col = mix(col, glass, smoothstep(0.96, 0.995, n.z));
    color = vec4(pow(shoulder(col), vec3(1.0 / 2.2)), 1.0) * cover * u_alpha;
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

  const createPhones = (canvas, { camera, view, shine: shineVar, fail }) => {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    const program = gl && compile(gl);
    if (!program) return null;
    gl.useProgram(program);
    const u = Object.fromEntries(['u_view', 'u_fit', 'u_shade', 'u_tan', 'u_pix', 'u_cam', 'u_part', 'u_scale', 'u_on', 'u_ready', 'u_shine', 'u_alpha', 'u_shadow', 'u_texh', 'u_slide', 'u_fit2', 'u_tex2', 'u_focus', 'u_dim', 'u_rot', 'u_pos', 'u_body', 'u_tex']
      .map((n) => [n, gl.getUniformLocation(program, n)]));
    gl.bindVertexArray(gl.createVertexArray());
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const tan = view / camera;
    let cw = 0;
    let ch = 0;
    let look = { body: [0.01, 0.01, 0.01], shine: 1 };
    const screens = [];

    // A point of a phone, in its own units (half height 1), to CSS pixels in the canvas and its depth
    const world = (phone, m, x, y, z) => [
      (m[0] * x + m[3] * y + m[6] * z) * phone.scale + phone.x,
      (m[1] * x + m[4] * y + m[7] * z) * phone.scale + phone.y,
      (m[2] * x + m[5] * y + m[8] * z) * phone.scale + phone.z,
    ];
    const toCanvas = ([wx, wy, wz]) => {
      const depth = camera - wz;
      const aspect = cw / ch;
      return [((wx / (depth * tan * aspect) + 1) / 2) * cw, ((1 - wy / (depth * tan)) / 2) * ch, depth];
    };
    const project = (phone, x, y, z) => toCanvas(world(phone, rotation(phone.yaw, phone.pitch, phone.roll || 0), x, y, z));

    // A screen: the picture or the video of the markup, cover, held by its top
    const screen = (media) => {
      const video = media instanceof HTMLVideoElement ? media : null;
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      const s = {
        texture,
        ready: 0,
        height: 1,
        fit: [1, 1],
        time: -1,
        stale: () => !!video && video.currentTime !== s.time,
        upload: () => {
          const w = video ? video.videoWidth : media.naturalWidth;
          const h = video ? video.videoHeight : media.naturalHeight;
          if (gl.isContextLost() || !w || !h || (video && video.readyState < 2)) return;
          gl.bindTexture(gl.TEXTURE_2D, texture);
          try {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, media);
          } catch {
            fail(); // a picture from another site without CORS: the flat phone shows it instead
            return;
          }
          gl.generateMipmap(gl.TEXTURE_2D);
          const ratio = w / h;
          const room = (PHONE.width - PHONE.bezel) / (1 - PHONE.bezel);
          s.fit = ratio > room ? [room / ratio, 1] : [1, ratio / room];
          s.height = h;
          s.ready = 1;
          s.time = video ? video.currentTime : 0;
        },
      };
      screens.push(s);
      return s;
    };

    // The look, read from the CSS: the shell's colour is the canvas's, its shine a variable
    const read = () => {
      const shine = parseFloat(getComputedStyle(canvas).getPropertyValue(shineVar));
      look = {
        body: rgbOf(getComputedStyle(canvas).color).map((c) => c ** 2.2),
        shine: Number.isFinite(shine) ? shine : 1,
      };
    };
    const size = (w, h) => {
      if (!w || !h) return false;
      cw = w;
      ch = h;
      const dpr = Math.min(window.devicePixelRatio || 1, DPR_MAX);
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      read();
      return true;
    };

    // Only the box a phone covers is traced: its eight corners on the canvas, in device pixels
    const clip = (phone, m) => {
      const k = canvas.width / cw;
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (let i = 0; i < 8; i++) {
        const [x, y, depth] = toCanvas(world(phone, m, (i & 1 ? 1 : -1) * (PHONE.width + 0.03), (i & 2 ? 1 : -1) * 1.01, (i & 4 ? 1 : -1) * (PHONE.depth + 0.02)));
        if (depth < 0.05) return [0, 0, canvas.width, canvas.height];
        x0 = Math.min(x0, x * k);
        y0 = Math.min(y0, y * k);
        x1 = Math.max(x1, x * k);
        y1 = Math.max(y1, y * k);
      }
      x0 = clamp(Math.floor(x0) - 3, 0, canvas.width);
      y0 = clamp(Math.floor(y0) - 3, 0, canvas.height);
      x1 = clamp(Math.ceil(x1) + 3, 0, canvas.width);
      y1 = clamp(Math.ceil(y1) + 3, 0, canvas.height);
      return [x0, canvas.height - y1, x1 - x0, y1 - y0];
    };
    const draw = (list) => {
      if (!cw || gl.isContextLost()) return;
      gl.disable(gl.SCISSOR_TEST);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.SCISSOR_TEST);
      gl.uniform2f(u.u_view, canvas.width, canvas.height);
      gl.uniform1f(u.u_tan, tan);
      gl.uniform1f(u.u_pix, (2 * tan) / canvas.height);
      gl.uniform1f(u.u_cam, camera);
      gl.uniform1f(u.u_shine, look.shine);
      gl.uniform3fv(u.u_body, look.body);
      gl.uniform1i(u.u_tex, 0);
      gl.uniform1i(u.u_tex2, 1);
      gl.activeTexture(gl.TEXTURE0);
      const aspect = cw / ch;
      const sorted = list.filter((p) => p.alpha > 0).sort((a, b) => a.z - b.z);
      const poses = new Map(sorted.map((p) => [p, rotation(p.yaw, p.pitch, p.roll || 0)]));
      // The shadows first, so that no phone is darkened by another's
      gl.uniform1f(u.u_part, 0);
      sorted.forEach((p) => {
        if (!(p.shadow > 0)) return;
        const m = poses.get(p);
        const [bx, by, bz] = world(p, m, 0, -1, 0);
        const depth = camera - bz;
        if (depth < 0.05) return;
        const shade = [bx / (depth * tan * aspect), by / (depth * tan), (0.5 * p.scale) / (depth * tan * aspect), (0.035 * p.scale) / (depth * tan)];
        const x0 = clamp(Math.floor(((shade[0] - shade[2] + 1) / 2) * canvas.width), 0, canvas.width);
        const x1 = clamp(Math.ceil(((shade[0] + shade[2] + 1) / 2) * canvas.width), 0, canvas.width);
        const y0 = clamp(Math.floor(((shade[1] - shade[3] + 1) / 2) * canvas.height), 0, canvas.height);
        const y1 = clamp(Math.ceil(((shade[1] + shade[3] + 1) / 2) * canvas.height), 0, canvas.height);
        if (x1 <= x0 || y1 <= y0) return;
        gl.scissor(x0, y0, x1 - x0, y1 - y0);
        gl.uniform4fv(u.u_shade, shade);
        gl.uniform1f(u.u_shadow, p.shadow);
        gl.uniform1f(u.u_alpha, p.alpha);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
      gl.uniform1f(u.u_part, 1);
      sorted.forEach((p) => {
        const m = poses.get(p);
        const [x, y, w, h] = clip(p, m);
        if (w <= 0 || h <= 0) return;
        gl.scissor(x, y, w, h);
        const s = p.screen || { texture: null, ready: 0, fit: [1, 1], height: 1 };
        gl.bindTexture(gl.TEXTURE_2D, s.texture);
        // `over`: the screen pushed in over `screen`, `slide` of the way (0 to 1)
        const o = p.over && p.slide > 0 ? p.over : null;
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, o ? o.texture : s.texture);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1f(u.u_slide, o ? clamp(p.slide, 0, 1) * o.ready : 0);
        // `focus`: the lit box on the glass, [x, y] of its centre (0 to 1) then its half width and half
        // height in screen widths; `dim`: how much the rest of the glass darkens, 0 to 1
        gl.uniform4fv(u.u_focus, p.focus || [0, 0, 0, 0]);
        gl.uniform1f(u.u_dim, p.dim || 0);
        gl.uniform2fv(u.u_fit2, o ? o.fit : s.fit);
        gl.uniformMatrix3fv(u.u_rot, false, m);
        gl.uniform3f(u.u_pos, p.x, p.y, p.z);
        gl.uniform1f(u.u_scale, p.scale);
        gl.uniform1f(u.u_alpha, p.alpha);
        gl.uniform1f(u.u_on, p.on);
        gl.uniform1f(u.u_ready, s.ready);
        gl.uniform2fv(u.u_fit, s.fit);
        gl.uniform1f(u.u_texh, s.height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
    };
    const destroy = () => {
      screens.forEach((s) => gl.deleteTexture(s.texture));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.width = 0;
      canvas.height = 0;
      canvas.remove();
    };
    return { screen, size, read, draw, project, destroy };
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
