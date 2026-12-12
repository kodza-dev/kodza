// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Hero Avalanche
// Drops 3D baubles, gifts, candy canes and stars on the hero, in native WebGL 2: they pile up
// under the title and the pointer pushes them around. "Drop more" adds a handful, "Clean up"
// opens the floor and a new avalanche comes down.
// Settings: the --kz-hero-avalanche-* variables in the CSS, data-palette="classic" on the root
// for red, green and gold (ink only without it), data-seed="7" for the same avalanche on every
// load (any whole number: try a few and keep the pile that suits your text), and the constants
// below.
(() => {
  const SELECTOR = '.kodza-hero-avalanche';
  const FILL = 1.75; // how full the first avalanche is (18 to 60 objects, by the size of the section)
  const MORE = 8; // objects per "Drop more"
  const LIMIT = 96; // most objects at once
  const GRAVITY = 26; // scene units per second squared: the section is 10 units tall
  const PUSH = 0.85; // radius of the pointer's push, in scene units
  const SHADOW_MAP = 2048; // px, the shadows the objects cast on each other
  const LABEL_ROLL = 450; // ms, the button's word rolling to the next one
  // One deal: what falls, and how often. Dealt again, shuffled, when it runs out
  const MIX = ['bauble', 'bauble', 'bauble', 'bauble', 'bauble', 'gift', 'gift', 'gift', 'gift', 'gift', 'cane', 'cane', 'star', 'star'];
  // Text the script writes; override with data-text-full on the root
  const WORDS = {
    full: 'That is enough.', // the button, once the pile is full
  };
  const GLIDE = 'cubic-bezier(0.6, 0, 0.1, 1)'; // slow start, long settle
  const SOFT = 'cubic-bezier(0.25, 1, 0.5, 1)';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const q = (s) => root.querySelector(s);
    const drop = q('.kodza-hero-avalanche__drop');
    const clear = q('.kodza-hero-avalanche__clear');
    const label = drop && drop.querySelector('.kodza-hero-avalanche__label');
    const word = label ? label.textContent : '';
    const full = root.dataset.textFull || WORDS.full;
    let engine = null;
    let canvas = null;
    let inView = true;
    let said = word;
    let running = [];
    const stop = () => { running.forEach((a) => a.cancel()); running = []; };
    // The entrance, at the site's pace
    const animate = (el, keyframes, options) => {
      if (el) running.push(el.animate(keyframes, { easing: GLIDE, fill: 'backwards', ...options, duration: options.duration * pace, delay: (options.delay || 0) * pace }));
    };
    const rise = (el, delay, duration) => animate(el, [{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration, delay });

    // Without WebGL 2 the hero stays a hero: the title, the text, and no button that does nothing
    const flat = () => {
      const lost = engine;
      engine = null;
      if (lost) lost.stop();
      if (canvas) canvas.remove();
      root.classList.add('is-flat');
    };
    const start = () => {
      canvas = document.createElement('canvas');
      canvas.className = 'kodza-hero-avalanche__canvas';
      canvas.setAttribute('aria-hidden', 'true');
      const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
      if (!gl) return flat();
      root.append(canvas);
      canvas.addEventListener('webglcontextlost', flat, { signal });
      try {
        engine = createEngine(root, canvas, gl, signal, pace, still);
        engine.show(inView);
      } catch {
        flat();
      }
    };

    // The button's word rolls: the old one leaves by the top, the new one comes from below,
    // and the pill slides to its new width
    const say = (text) => {
      if (!label || text === said) return;
      said = text;
      const old = drop.querySelector('.kodza-hero-avalanche__label--out');
      if (old) old.remove();
      if (still) { label.textContent = text; return; }
      const before = drop.offsetWidth;
      const ghost = label.cloneNode(true);
      ghost.classList.add('kodza-hero-avalanche__label--out');
      ghost.setAttribute('aria-hidden', 'true');
      label.textContent = text;
      drop.append(ghost);
      const after = drop.offsetWidth;
      const travel = drop.offsetHeight * 0.75;
      const options = { duration: LABEL_ROLL * pace, easing: GLIDE };
      drop.animate([{ width: `${before}px` }, { width: `${after}px` }], options);
      label.animate([{ transform: `translateY(${travel}px)` }, { transform: 'none' }], options);
      const gone = () => ghost.remove();
      ghost.animate([{ transform: 'none' }, { transform: `translateY(-${travel}px)` }], options).finished.then(gone, gone);
    };
    const ready = () => {
      say(word);
      if (drop) drop.removeAttribute('aria-disabled');
    };

    const play = () => {
      if (signal.aborted) return;
      stop();
      root.classList.add('is-shown');
      if (!still) {
        rise(q('.kodza-hero-avalanche__eyebrow .kodza-hero-avalanche__rise'), 0, 1000);
        root.querySelectorAll('.kodza-hero-avalanche__line .kodza-hero-avalanche__rise').forEach((line, i) => rise(line, 110 + i * 125, 1170));
        [q('.kodza-hero-avalanche__lead'), q('.kodza-hero-avalanche__actions')].forEach((el, i) => {
          animate(el, [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 700 + i * 110, easing: SOFT });
        });
      }
      if (!engine && !root.classList.contains('is-flat')) start();
      if (engine) engine.restart();
      ready();
    };

    if (drop) {
      drop.addEventListener('click', () => {
        if (!engine || !engine.more()) return;
        say(full);
        drop.setAttribute('aria-disabled', 'true');
      }, { signal });
    }
    if (clear) {
      clear.addEventListener('click', () => {
        if (!engine) return;
        engine.clear();
        ready();
      }, { signal });
    }

    if (still) root.classList.add('is-shown');
    root.addEventListener('kodza:replay', play, { signal });
    signal.addEventListener('abort', stop);
    const entrance = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      entrance.disconnect();
      play();
    }, { rootMargin: '0px 0px -15% 0px' });
    // Off screen, the pile sleeps
    const seen = new IntersectionObserver((entries) => {
      inView = entries[entries.length - 1].isIntersecting;
      if (engine) engine.show(inView);
    });
    seen.observe(root);
    const palette = new MutationObserver(() => { if (engine) engine.redraw(); });
    palette.observe(root, { attributes: true, attributeFilter: ['data-palette'] });
    signal.addEventListener('abort', () => { entrance.disconnect(); seen.disconnect(); palette.disconnect(); });
    Promise.resolve(document.fonts && document.fonts.ready).then(() => { if (!signal.aborted) entrance.observe(root); });
  }

  // The scene of one instance: the pile, its WebGL context and its loop. Each object is a
  // handful of spheres held in shape by shape matching, which piles, rolls and tumbles
  // convincingly without a rigid-body solver
  function createEngine(root, canvas, gl, signal, pace, still) {
    const TYPES = shapes();

    const FOV = 14 * D2R, VH = 10, DIST = (VH / 2) / Math.tan(FOV / 2);
    const LDIR = norm([-0.35, 0.55, 0.76]);
    let W = 16, DEPTH = 2.8, SS = 1;

    const MAXB = LIMIT, MAXP = MAXB * 62;
    const X = new Float32Array(MAXP * 3), PREV = new Float32Array(MAXP * 3), VEL = new Float32Array(MAXP * 3), LOC = new Float32Array(MAXP * 3);
    const RAD = new Float32Array(MAXP), PMASS = new Float32Array(MAXP), MU = new Float32Array(MAXP);
    const PBODY = new Int16Array(MAXP), MAIN = new Uint8Array(MAXP);
    let nP = 0, bodies = [], floorOpen = false;
    const GRAV = GRAVITY, ITERS = 4, VMAX = 42, DT = 1 / 120;
    const ptr = { x: 0, y: 0, r: 0, target: 0 };

    // The meshes are shared by every instance; their buffers belong to one WebGL context
    const vaos = new Map();
    const vaoOf = (t) => {
      if (vaos.has(t)) return vaos.get(t);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, t.verts, gl.STATIC_DRAW);
      const st = 36;
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, st, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, st, 12);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, st, 24);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, st, 32);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, t.index, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      vaos.set(t, vao);
      return vao;
    };

    function addBody(t, s, pos, q, vel, ang, matIdx) {
      if (bodies.length >= MAXB || nP + t.parts.length > MAXP) return;
      const b = { t, s, vao: vaoOf(t), start: nP, count: t.parts.length, q: q.slice(), c: pos.slice(), w: 1 / (t.mass * s * s * s), bound: t.bound * s, mat: matIdx, ns: [0, 0, 0], touching: false, model: new Float32Array(16) };
      qmat(q);
      const bi = bodies.length;
      t.parts.forEach((p, k) => {
        const i = nP + k, lx = p[0] * s, ly = p[1] * s, lz = p[2] * s;
        LOC[i * 3] = lx; LOC[i * 3 + 1] = ly; LOC[i * 3 + 2] = lz;
        const rx = Rm[0] * lx + Rm[1] * ly + Rm[2] * lz, ry = Rm[3] * lx + Rm[4] * ly + Rm[5] * lz, rz = Rm[6] * lx + Rm[7] * ly + Rm[8] * lz;
        X[i * 3] = PREV[i * 3] = pos[0] + rx; X[i * 3 + 1] = PREV[i * 3 + 1] = pos[1] + ry; X[i * 3 + 2] = PREV[i * 3 + 2] = pos[2] + rz;
        VEL[i * 3] = vel[0] + ang[1] * rz - ang[2] * ry;
        VEL[i * 3 + 1] = vel[1] + ang[2] * rx - ang[0] * rz;
        VEL[i * 3 + 2] = vel[2] + ang[0] * ry - ang[1] * rx;
        RAD[i] = p[3] * s; PMASS[i] = (p[3] * s) ** 3; PBODY[i] = bi;
        MAIN[i] = t.ball && k === 0 ? 1 : 0;
        MU[i] = MAIN[i] ? 0.05 : 0.5;
      });
      nP += t.parts.length;
      bodies.push(b);
    }

    // Every avalanche is new, unless the root carries data-seed: the same number then deals
    // the same objects, from the same places, each time the section fills
    let rnd = Math.random;
    const rand = (a, b) => a + rnd() * (b - a);
    const deck = [];
    let turn;
    function deal() {
      const seed = parseInt(root.dataset.seed, 10);
      rnd = Math.random;
      if (Number.isFinite(seed)) {
        let a = seed >>> 0;
        rnd = () => {
          a = (a + 0x6d2b79f5) | 0;
          let t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }
      deck.length = 0;
      turn = { bauble: Math.floor(rand(0, 12)), gift: Math.floor(rand(0, 12)), cane: Math.floor(rand(0, 12)), star: Math.floor(rand(0, 12)) };
    }
    deal();
    function fill() { deal(); spawn(baseCount()); }
    function spawn(n) {
      for (let k = 0; k < n; k++) {
        if (!deck.length) {
          deck.push(...MIX);
          for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
        }
        const kind = deck.pop();
        let t, s;
        if (kind === 'bauble') { t = TYPES.bauble; s = (0.38 + 0.62 * rnd() ** 1.5) * SS; }
        else if (kind === 'gift') { t = [TYPES.giftA, TYPES.giftB, TYPES.giftC][Math.floor(rnd() * 3)]; s = rand(0.6, 0.98) * SS; }
        else if (kind === 'cane') { t = TYPES.cane; s = rand(1, 1.3) * SS; }
        else { t = TYPES.star; s = rand(0.78, 1.05) * SS; }
        const b = t.bound * s;
        const edge = Math.min(b, W / 2 - 0.1), lean = W > 11 ? 1 - rnd() ** 1.9 : rnd();
        const x = -W / 2 + edge + (W - 2 * edge) * lean;
        const y = VH / 2 + 1.6 + k * 0.42 + rand(0, 0.5);
        const z = b >= DEPTH / 2 ? DEPTH / 2 : rand(b, DEPTH - b);
        const q = norm([rand(-1, 1), rand(-1, 1), rand(-1, 1)]);
        addBody(t, s, [x, y, z], qAxis(q, rand(0, Math.PI * 2)), [rand(-1.2, 1.2), -rand(2, 6), 0], [rand(-3, 3), rand(-3, 3), rand(-3, 3)], turn[kind]++);
      }
    }

    function shapeMatch(b) {
      const s = b.start, e = s + b.count;
      let cx = 0, cy = 0, cz = 0, M = 0;
      for (let i = s; i < e; i++) { const m = PMASS[i]; cx += m * X[i * 3]; cy += m * X[i * 3 + 1]; cz += m * X[i * 3 + 2]; M += m; }
      cx /= M; cy /= M; cz /= M;
      let a00 = 0, a01 = 0, a02 = 0, a10 = 0, a11 = 0, a12 = 0, a20 = 0, a21 = 0, a22 = 0;
      for (let i = s; i < e; i++) {
        const m = PMASS[i], dx = X[i * 3] - cx, dy = X[i * 3 + 1] - cy, dz = X[i * 3 + 2] - cz, qx = LOC[i * 3], qy = LOC[i * 3 + 1], qz = LOC[i * 3 + 2];
        a00 += m * dx * qx; a01 += m * dx * qy; a02 += m * dx * qz;
        a10 += m * dy * qx; a11 += m * dy * qy; a12 += m * dy * qz;
        a20 += m * dz * qx; a21 += m * dz * qy; a22 += m * dz * qz;
      }
      let q = b.q;
      for (let it = 0; it < 5; it++) {
        qmat(q);
        const ox = (Rm[3] * a20 - Rm[6] * a10) + (Rm[4] * a21 - Rm[7] * a11) + (Rm[5] * a22 - Rm[8] * a12);
        const oy = (Rm[6] * a00 - Rm[0] * a20) + (Rm[7] * a01 - Rm[1] * a21) + (Rm[8] * a02 - Rm[2] * a22);
        const oz = (Rm[0] * a10 - Rm[3] * a00) + (Rm[1] * a11 - Rm[4] * a01) + (Rm[2] * a12 - Rm[5] * a02);
        const den = Math.abs(Rm[0] * a00 + Rm[3] * a10 + Rm[6] * a20 + Rm[1] * a01 + Rm[4] * a11 + Rm[7] * a21 + Rm[2] * a02 + Rm[5] * a12 + Rm[8] * a22) + 1e-9;
        const wx = ox / den, wy = oy / den, wz = oz / den, w = Math.hypot(wx, wy, wz);
        if (w < 1e-7) break;
        q = qMul(qAxis([wx / w, wy / w, wz / w], w), q);
        const l = Math.hypot(q[0], q[1], q[2], q[3]);
        q = [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
      }
      b.q = q;
      b.c[0] = cx; b.c[1] = cy; b.c[2] = cz;
      place(b);
    }

    function place(b) {
      qmat(b.q);
      for (let i = b.start, e = b.start + b.count; i < e; i++) {
        const qx = LOC[i * 3], qy = LOC[i * 3 + 1], qz = LOC[i * 3 + 2];
        X[i * 3] = b.c[0] + Rm[0] * qx + Rm[1] * qy + Rm[2] * qz;
        X[i * 3 + 1] = b.c[1] + Rm[3] * qx + Rm[4] * qy + Rm[5] * qz;
        X[i * 3 + 2] = b.c[2] + Rm[6] * qx + Rm[7] * qy + Rm[8] * qz;
      }
    }

    function friction(i, j, nx, ny, nz, pen, si, sj, mu) {
      let rx = X[i * 3] - PREV[i * 3], ry = X[i * 3 + 1] - PREV[i * 3 + 1], rz = X[i * 3 + 2] - PREV[i * 3 + 2];
      if (j >= 0) { rx -= X[j * 3] - PREV[j * 3]; ry -= X[j * 3 + 1] - PREV[j * 3 + 1]; rz -= X[j * 3 + 2] - PREV[j * 3 + 2]; }
      const rn = rx * nx + ry * ny + rz * nz;
      rx -= nx * rn; ry -= ny * rn; rz -= nz * rn;
      const tl = Math.hypot(rx, ry, rz);
      if (tl < 1e-9) return;
      const f = tl < mu * pen ? 1 : Math.min(1, 0.8 * mu * pen / tl);
      X[i * 3] -= rx * f * si; X[i * 3 + 1] -= ry * f * si; X[i * 3 + 2] -= rz * f * si;
      if (j >= 0) { X[j * 3] += rx * f * sj; X[j * 3 + 1] += ry * f * sj; X[j * 3 + 2] += rz * f * sj; }
    }

    function contact(i, nx, ny, nz) {
      if (!MAIN[i]) return;
      const b = bodies[PBODY[i]];
      b.ns[0] += nx; b.ns[1] += ny; b.ns[2] += nz; b.touching = true;
    }

    function collideBodies(A, B, last) {
      const si = A.w / (A.w + B.w), sj = B.w / (A.w + B.w);
      const ae = A.start + A.count, be = B.start + B.count;
      for (let i = A.start; i < ae; i++) {
        const xi = X[i * 3], yi = X[i * 3 + 1], zi = X[i * 3 + 2], ri = RAD[i];
        const reach = ri + B.bound + 0.3;
        const ex = xi - B.c[0], ey = yi - B.c[1], ez = zi - B.c[2];
        if (ex * ex + ey * ey + ez * ez > reach * reach) continue;
        for (let j = B.start; j < be; j++) {
          const dx = X[i * 3] - X[j * 3], dy = X[i * 3 + 1] - X[j * 3 + 1], dz = X[i * 3 + 2] - X[j * 3 + 2];
          const rr = ri + RAD[j], d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= rr * rr) continue;
          const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d, nz = dz / d, pen = rr - d;
          X[i * 3] += nx * pen * si; X[i * 3 + 1] += ny * pen * si; X[i * 3 + 2] += nz * pen * si;
          X[j * 3] -= nx * pen * sj; X[j * 3 + 1] -= ny * pen * sj; X[j * 3 + 2] -= nz * pen * sj;
          friction(i, j, nx, ny, nz, pen, si, sj, Math.min(MU[i], MU[j]));
          if (last) { contact(i, nx, ny, nz); contact(j, -nx, -ny, -nz); }
        }
      }
    }

    function step(dt) {
      for (let i = 0; i < nP; i++) {
        VEL[i * 3 + 1] -= GRAV * dt;
        PREV[i * 3] = X[i * 3]; PREV[i * 3 + 1] = X[i * 3 + 1]; PREV[i * 3 + 2] = X[i * 3 + 2];
        X[i * 3] += VEL[i * 3] * dt; X[i * 3 + 1] += VEL[i * 3 + 1] * dt; X[i * 3 + 2] += VEL[i * 3 + 2] * dt;
      }
      for (const b of bodies) { b.c[0] += (X[b.start * 3] - PREV[b.start * 3]); b.c[1] += (X[b.start * 3 + 1] - PREV[b.start * 3 + 1]); b.c[2] += (X[b.start * 3 + 2] - PREV[b.start * 3 + 2]); }
      const floorY = -VH / 2, wx = W / 2, pz = DEPTH / 2;
      for (let it = 0; it < ITERS; it++) {
        const last = it === ITERS - 1;
        if (last) for (const b of bodies) { b.ns[0] = b.ns[1] = b.ns[2] = 0; b.touching = false; }
        for (let a = 0; a < bodies.length; a++) {
          const A = bodies[a];
          for (let c = a + 1; c < bodies.length; c++) {
            const B = bodies[c];
            const dx = A.c[0] - B.c[0], dy = A.c[1] - B.c[1], dz = A.c[2] - B.c[2], rr = A.bound + B.bound + 0.3;
            if (dx * dx + dy * dy + dz * dz > rr * rr) continue;
            collideBodies(A, B, last);
          }
        }
        for (let i = 0; i < nP; i++) {
          const r = RAD[i], mu = MU[i];
          if (!floorOpen && X[i * 3 + 1] - r < floorY) {
            const pen = floorY - (X[i * 3 + 1] - r);
            X[i * 3 + 1] += pen;
            friction(i, -1, 0, 1, 0, pen, 1, 0, mu);
            if (last) contact(i, 0, 1, 0);
          }
          if (X[i * 3] - r < -wx) { const pen = -wx - (X[i * 3] - r); X[i * 3] += pen; friction(i, -1, 1, 0, 0, pen, 1, 0, mu * 0.5); if (last) contact(i, 1, 0, 0); }
          if (X[i * 3] + r > wx) { const pen = X[i * 3] + r - wx; X[i * 3] -= pen; friction(i, -1, -1, 0, 0, pen, 1, 0, mu * 0.5); if (last) contact(i, -1, 0, 0); }
          if (X[i * 3 + 2] - r < 0) { const pen = r - X[i * 3 + 2]; X[i * 3 + 2] += pen; friction(i, -1, 0, 0, 1, pen, 1, 0, mu * 0.4); }
          if (X[i * 3 + 2] + r > DEPTH) { const pen = X[i * 3 + 2] + r - DEPTH; X[i * 3 + 2] -= pen; friction(i, -1, 0, 0, -1, pen, 1, 0, mu * 0.4); }
          if (ptr.r > 0.01) {
            const dx = X[i * 3] - ptr.x, dy = X[i * 3 + 1] - ptr.y, dz = X[i * 3 + 2] - pz, rr = r + ptr.r, d2 = dx * dx + dy * dy + dz * dz;
            if (d2 < rr * rr) {
              const d = Math.sqrt(d2) || 1e-6, pen = (rr - d) * 0.5;
              X[i * 3] += dx / d * pen; X[i * 3 + 1] += dy / d * pen; X[i * 3 + 2] += dz / d * pen * 0.4;
            }
          }
        }
        for (const b of bodies) shapeMatch(b);
      }
      let top = 0;
      for (const b of bodies) {
        if (b.t.ball && b.touching) {
          const i = b.start;
          const n = norm(b.ns);
          const d = [X[i * 3] - PREV[i * 3], X[i * 3 + 1] - PREV[i * 3 + 1], X[i * 3 + 2] - PREV[i * 3 + 2]];
          const dn = dot(d, n), t = [d[0] - n[0] * dn, d[1] - n[1] * dn, d[2] - n[2] * dn];
          const ax = cross(n, t), al = Math.hypot(ax[0], ax[1], ax[2]);
          if (al > 1e-7) {
            b.q = qMul(qAxis([ax[0] / al, ax[1] / al, ax[2] / al], al / RAD[i]), b.q);
            const l = Math.hypot(b.q[0], b.q[1], b.q[2], b.q[3]);
            b.q = [b.q[0] / l, b.q[1] / l, b.q[2] / l, b.q[3] / l];
            const keep = [X[i * 3 + 3], X[i * 3 + 4], X[i * 3 + 5]];
            place(b);
            PREV[i * 3 + 3] += X[i * 3 + 3] - keep[0]; PREV[i * 3 + 4] += X[i * 3 + 4] - keep[1]; PREV[i * 3 + 5] += X[i * 3 + 5] - keep[2];
          }
        }
        let mx = 0;
        for (let i = b.start, e = b.start + b.count; i < e; i++) {
          let vx = (X[i * 3] - PREV[i * 3]) / dt, vy = (X[i * 3 + 1] - PREV[i * 3 + 1]) / dt, vz = (X[i * 3 + 2] - PREV[i * 3 + 2]) / dt;
          const sp = Math.hypot(vx, vy, vz);
          if (sp > VMAX) { const k = VMAX / sp; vx *= k; vy *= k; vz *= k; }
          VEL[i * 3] = vx; VEL[i * 3 + 1] = vy; VEL[i * 3 + 2] = vz;
          if (sp > mx) mx = sp;
        }
        const f = mx < 0.12 ? 0.8 : (b.t.ball && b.touching ? 0.991 : 0.9985);
        for (let i = b.start * 3, e = (b.start + b.count) * 3; i < e; i++) VEL[i] *= f;
        if (mx > top) top = mx;
      }
      return top;
    }

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const program = (vs, fs) => {
      const p = gl.createProgram();
      gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(p, 0, 'aPos'); gl.bindAttribLocation(p, 1, 'aNrm'); gl.bindAttribLocation(p, 2, 'aUV'); gl.bindAttribLocation(p, 3, 'aPart');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, name); }
      return { p, u };
    };

    const VS_FULL = `#version 300 es
out vec2 vUV;
void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUV = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

    const depthProg = program(`#version 300 es
layout(location=0) in vec3 aPos;
uniform mat4 uLightVP, uModel;
void main(){ gl_Position = uLightVP * uModel * vec4(aPos, 1.0); }`, `#version 300 es
precision mediump float;
void main(){}`);

    const maskProg = program(VS_FULL, `#version 300 es
precision highp float;
uniform highp sampler2D uDepth;
uniform mat4 uInvL;
uniform float uLz;
in vec2 vUV; out vec4 o;
void main(){
    float d = texture(uDepth, vUV).r;
    float r = 0.0, g = 0.0;
    if (d > 0.0005) {
      vec4 wp = uInvL * vec4(vUV * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
      r = 1.0;
      g = exp(-max(wp.z, 0.0) / uLz * 1.5);
    }
    o = vec4(r, g, 0.0, 1.0);
}`);

    const blurProg = program(VS_FULL, `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uStep;
in vec2 vUV; out vec4 o;
void main(){
    vec2 acc = vec2(0.0), wsum = vec2(0.0);
    for (int i = -12; i <= 12; i++) {
      float f = float(i);
      vec2 w = vec2(exp(-0.5 * f * f * 0.0625), exp(-0.5 * f * f * 0.9));
      acc += texture(uTex, vUV + uStep * f).rg * w;
      wsum += w;
    }
    o = vec4(acc / wsum, 0.0, 1.0);
}`);

    const wallProg = program(VS_FULL, `#version 300 es
precision highp float;
uniform mat4 uInvVP, uLightVP;
uniform sampler2D uMask;
uniform vec2 uK;
in vec2 vUV; out vec4 o;
void main(){
    vec2 ndc = vUV * 2.0 - 1.0;
    vec4 p0 = uInvVP * vec4(ndc, -1.0, 1.0); p0 /= p0.w;
    vec4 p1 = uInvVP * vec4(ndc, 1.0, 1.0); p1 /= p1.w;
    vec3 wp = mix(p0.xyz, p1.xyz, p0.z / (p0.z - p1.z));
    vec4 lp = uLightVP * vec4(wp, 1.0);
    vec2 m = texture(uMask, lp.xy * 0.5 + 0.5).rg;
    float a = 1.0 - (1.0 - uK.x * m.r) * (1.0 - uK.y * m.g);
    float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    a = clamp(a + (n - 0.5) / 255.0, 0.0, 1.0);
    o = vec4(0.0, 0.0, 0.0, a);
}`);

    const mainProg = program(`#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNrm;
layout(location=2) in vec2 aUV;
layout(location=3) in float aPart;
uniform mat4 uVP, uModel;
out vec3 vPos; out vec3 vNrm; out vec2 vUV; out float vPart;
void main(){
    vec4 wp = uModel * vec4(aPos, 1.0);
    vPos = wp.xyz; vNrm = mat3(uModel) * aNrm; vUV = aUV; vPart = aPart;
    gl_Position = uVP * wp;
}`, `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vPos; in vec3 vNrm; in vec2 vUV; in float vPart;
uniform vec3 uCam, uL, uPage;
uniform vec3 uCol[3];
uniform vec2 uRM[3];
uniform int uStripe, uOccN;
uniform mat4 uLightVP;
uniform sampler2DShadow uShadow;
uniform vec2 uShadowR;
uniform vec4 uOcc[14];
out vec4 o;

float rect(vec3 d, vec3 c, vec3 tx, vec3 ty, vec2 hs, float soft){
    float k = dot(d, c);
    if (k <= 0.001) return 0.0;
    vec3 p = d / k;
    vec2 q = abs(vec2(dot(p, tx), dot(p, ty)));
    vec2 e = 1.0 - smoothstep(hs - soft, hs + soft, q);
    return e.x * e.y * smoothstep(0.0, 0.25, k);
}

vec3 env(vec3 d, float rough, float sh){
    float soft = mix(0.02, 0.5, rough);
    float gain = mix(1.0, 0.1, rough);
    vec3 studio = mix(vec3(0.05), vec3(0.42), smoothstep(-0.5, 0.9, d.y));
    vec3 col = mix(studio, uPage, smoothstep(0.25, -0.5, d.z));
    vec3 c = uL;
    vec3 tx = normalize(cross(vec3(0.0, 1.0, 0.0), c));
    vec3 ty = cross(c, tx);
    col += vec3(11.0) * gain * mix(0.2, 1.0, sh) * rect(d, c, tx, ty, vec2(0.44, 0.3), soft);
    c = normalize(vec3(0.86, 0.12, 0.5));
    tx = normalize(cross(vec3(0.0, 1.0, 0.0), c)); ty = cross(c, tx);
    col += vec3(4.5) * gain * rect(d, c, tx, ty, vec2(0.07, 0.62), soft);
    c = normalize(vec3(0.2, 1.0, 0.3));
    tx = vec3(1.0, 0.0, 0.0); ty = normalize(cross(c, tx));
    col += vec3(3.0) * gain * rect(d, c, tx, ty, vec2(0.75, 0.11), soft);
    return col;
}

float shadow(vec3 wp, vec3 n){
    vec4 lp = uLightVP * vec4(wp + n * 0.035, 1.0);
    vec3 s = lp.xyz * 0.5 + 0.5;
    float ig = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float a0 = ig * 6.2831853, sum = 0.0;
    for (int i = 0; i < 14; i++) {
      float r = sqrt((float(i) + 0.5) / 14.0), a = a0 + float(i) * 2.3999632;
      sum += texture(uShadow, vec3(s.xy + vec2(cos(a), sin(a)) * r * uShadowR, s.z - 0.0012));
    }
    return sum / 14.0;
}

float occlusion(vec3 wp, vec3 n){
    float ao = 1.0;
    for (int i = 0; i < 14; i++) {
      if (i >= uOccN) break;
      vec4 s = uOcc[i];
      vec3 d = s.xyz - wp;
      float l2 = dot(d, d);
      float c = max(dot(n, d) * inversesqrt(l2), 0.0);
      ao *= 1.0 - c * clamp(s.w * s.w / l2, 0.0, 1.0) * 0.7;
    }
    ao *= 1.0 - 0.4 * exp(-max(wp.z, 0.0) * 1.6) * (0.5 - 0.5 * n.z);
    return ao;
}

vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

void main(){
    vec3 n = normalize(vNrm), v = normalize(uCam - vPos);
    int p = int(vPart + 0.5);
    vec3 base = uCol[p];
    vec2 rm = uRM[p];
    if (p == 0 && uStripe > 0) {
      float m = 0.0;
      int k = 2;
      if (uStripe == 1) {
        float x = vUV.x * 1.55 + vUV.y, t = abs(fract(x) - 0.5) * 2.0, w = fwidth(x) * 2.0;
        m = smoothstep(0.5 - w, 0.5 + w, t); k = 1;
      } else if (uStripe == 2) {
        float w = fwidth(vUV.y), b = abs(abs(vUV.y - 0.5) - 0.07);
        m = 1.0 - smoothstep(0.013 - w, 0.013 + w, b);
      } else if (uStripe == 3) {
        float w = fwidth(vUV.x) * 2.6 + fwidth(vUV.y) * 2.6;
        m = 1.0 - smoothstep(0.17 - w, 0.17 + w, length(fract(vUV * 2.6) - 0.5));
      } else {
        float x = (vUV.x + vUV.y) * 2.4, t = abs(fract(x) - 0.5) * 2.0, w = fwidth(x) * 2.0;
        m = smoothstep(0.62 - w, 0.62 + w, t);
      }
      base = mix(base, uCol[k], m);
      rm = mix(rm, uRM[k], m);
    }
    float rough = rm.x, metal = rm.y;
    float sh = shadow(vPos, n);
    float ao = occlusion(vPos, n);
    float ndl = max(dot(n, uL), 0.0);
    vec3 amb = mix(vec3(0.15), vec3(0.52), n.y * 0.5 + 0.5) + uPage * 0.26 * max(-n.z, 0.0);
    vec3 diff = base * (1.0 - metal) * (amb * ao + vec3(1.45) * ndl * sh);
    vec3 F0 = mix(vec3(0.04), base, metal);
    float nv = max(dot(n, v), 0.0);
    vec3 F = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(1.0 - nv, 5.0);
    vec3 spec = env(reflect(-v, n), rough, sh) * F * mix(0.3, 1.0, ao);
    vec3 c = aces(diff + spec);
    o = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
}`);

    const SM = SHADOW_MAP, MM = 1024;
    const depthTex = (size) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, size, size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
      gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      return { t, fb };
    };
    const colorTex = (size) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, fb };
    };
    const near = depthTex(SM), far = depthTex(MM), maskA = colorTex(MM), maskB = colorTex(MM);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const sCmp = gl.createSampler();
    gl.samplerParameteri(sCmp, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.samplerParameteri(sCmp, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.samplerParameteri(sCmp, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.samplerParameteri(sCmp, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    gl.samplerParameteri(sCmp, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(sCmp, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const sRaw = gl.createSampler();
    gl.samplerParameteri(sRaw, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.samplerParameteri(sRaw, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.samplerParameteri(sRaw, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(sRaw, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const emptyVao = gl.createVertexArray();

    let VP, invVP, lightVP, invLightVP, extX = 1, extY = 1;
    const CAM = [0, 0, DIST];

    // The page behind the canvas: its colour lights the objects from below, and a dark page
    // needs denser shadows to show any. Read from the first painted background above the
    // section, or guessed from the ink when nothing is painted (a transparent frame)
    let page = [0.86, 0.86, 0.845];
    let shade = [0.26, 0.44];
    const luma = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    function readTone() {
      let rgb = null;
      for (let el = root; el && !rgb; el = el.parentElement) {
        const c = rgbOf(getComputedStyle(el).backgroundColor);
        if (c[3] > 0.5) rgb = c;
      }
      if (!rgb) rgb = luma(rgbOf(getComputedStyle(root).color)) < 0.5 ? [0.949, 0.949, 0.941] : [0.039, 0.039, 0.039];
      const t = Math.max(0, Math.min(1, (luma(rgb) - 0.04) / 0.91));
      page = [linear(rgb[0]), linear(rgb[1]), linear(rgb[2])];
      shade = [0.6 + (0.26 - 0.6) * t, 0.7 + (0.44 - 0.7) * t];
    }

    function fit() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = root.clientWidth, h = root.clientHeight;
      if (!w || !h) return false;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      W = VH * w / h;
      SS = Math.max(0.6, Math.min(1, W / 14));
      DEPTH = 2.8 * SS;
      const P = m4.perspective(FOV, w / h, DIST - DEPTH - 6, DIST + 4);
      VP = m4.mul(P, m4.lookAt(CAM, [0, 0, 0], [0, 1, 0]));
      invVP = m4.invert(VP);
      const ctr = [0, 0, DEPTH / 2];
      const LV = m4.lookAt([ctr[0] + LDIR[0] * 30, ctr[1] + LDIR[1] * 30, ctr[2] + LDIR[2] * 30], ctr, [0, 1, 0]);
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (const x of [-W / 2 - 1.5, W / 2 + 1.5]) for (const y of [-VH / 2 - 1.5, VH / 2 + 4.5]) for (const z of [-0.2, DEPTH + 0.6]) {
        const p = m4.point(LV, [x, y, z]);
        for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
      }
      lightVP = m4.mul(m4.ortho(lo[0], hi[0], lo[1], hi[1], -hi[2] - 1, -lo[2] + 1), LV);
      invLightVP = m4.invert(lightVP);
      extX = hi[0] - lo[0]; extY = hi[1] - lo[1];
      readTone();
      return true;
    }

    const occ = new Float32Array(14 * 4), near14 = [];

    function drawBodies(prog) {
      for (const b of bodies) {
        gl.uniformMatrix4fv(prog.u.uModel, false, b.model);
        gl.bindVertexArray(b.vao);
        gl.drawElements(gl.TRIANGLES, b.t.count, gl.UNSIGNED_SHORT, 0);
      }
    }

    function draw() {
      if (!VP) return;
      bodies.forEach((b) => {
        qmat(b.q);
        const m = b.model, s = b.s;
        m[0] = Rm[0] * s; m[1] = Rm[3] * s; m[2] = Rm[6] * s; m[3] = 0;
        m[4] = Rm[1] * s; m[5] = Rm[4] * s; m[6] = Rm[7] * s; m[7] = 0;
        m[8] = Rm[2] * s; m[9] = Rm[5] * s; m[10] = Rm[8] * s; m[11] = 0;
        m[12] = b.c[0]; m[13] = b.c[1]; m[14] = b.c[2]; m[15] = 1;
      });

      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
      gl.useProgram(depthProg.p);
      gl.uniformMatrix4fv(depthProg.u.uLightVP, false, lightVP);

      gl.bindFramebuffer(gl.FRAMEBUFFER, near.fb); gl.viewport(0, 0, SM, SM);
      gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.LESS);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
      drawBodies(depthProg);
      gl.disable(gl.POLYGON_OFFSET_FILL);

      gl.bindFramebuffer(gl.FRAMEBUFFER, far.fb); gl.viewport(0, 0, MM, MM);
      gl.clearDepth(0); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.GREATER);
      gl.disable(gl.CULL_FACE);
      drawBodies(depthProg);
      gl.clearDepth(1); gl.depthFunc(gl.LESS);

      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(emptyVao);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, far.t); gl.bindSampler(1, sRaw);
      gl.bindFramebuffer(gl.FRAMEBUFFER, maskA.fb);
      gl.useProgram(maskProg.p);
      gl.uniform1i(maskProg.u.uDepth, 1);
      gl.uniformMatrix4fv(maskProg.u.uInvL, false, invLightVP);
      gl.uniform1f(maskProg.u.uLz, LDIR[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      const spacing = 0.13 * SS;
      gl.useProgram(blurProg.p);
      gl.uniform1i(blurProg.u.uTex, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, maskB.fb); gl.bindTexture(gl.TEXTURE_2D, maskA.t);
      gl.uniform2f(blurProg.u.uStep, spacing / extX, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, maskA.fb); gl.bindTexture(gl.TEXTURE_2D, maskB.t);
      gl.uniform2f(blurProg.u.uStep, 0, spacing / extY);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(wallProg.p);
      gl.bindTexture(gl.TEXTURE_2D, maskA.t);
      gl.uniform1i(wallProg.u.uMask, 0);
      gl.uniformMatrix4fv(wallProg.u.uInvVP, false, invVP);
      gl.uniformMatrix4fv(wallProg.u.uLightVP, false, lightVP);
      gl.uniform2f(wallProg.u.uK, shade[0], shade[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND);

      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
      gl.useProgram(mainProg.p);
      const u = mainProg.u;
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, near.t); gl.bindSampler(2, sCmp);
      gl.uniform1i(u.uShadow, 2);
      gl.uniformMatrix4fv(u.uVP, false, VP);
      gl.uniformMatrix4fv(u.uLightVP, false, lightVP);
      gl.uniform3fv(u.uCam, CAM); gl.uniform3fv(u.uL, LDIR); gl.uniform3fv(u.uPage, page);
      gl.uniform2f(u.uShadowR, 0.055 / extX, 0.055 / extY);
      const pal = PAL[root.dataset.palette] || PAL.mono;
      bodies.forEach((b) => {
        const list = pal[b.t.kind], mt = list[b.mat % list.length];
        gl.uniformMatrix4fv(u.uModel, false, b.model);
        gl.uniform3fv(u.uCol, mt.col); gl.uniform2fv(u.uRM, mt.rm);
        gl.uniform1i(u.uStripe, mt.stripe);
        near14.length = 0;
        for (const o of bodies) {
          if (o === b || !o.t.occ) continue;
          const dx = o.c[0] - b.c[0], dy = o.c[1] - b.c[1], dz = o.c[2] - b.c[2], reach = b.bound + o.bound * 2.2;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < reach * reach) near14.push([d2 / (o.bound * o.bound), o]);
        }
        near14.sort((p, q) => p[0] - q[0]);
        const nOcc = Math.min(14, near14.length);
        for (let i = 0; i < nOcc; i++) {
          const o = near14[i][1];
          occ[i * 4] = o.c[0]; occ[i * 4 + 1] = o.c[1]; occ[i * 4 + 2] = o.c[2]; occ[i * 4 + 3] = o.t.occ * o.s;
        }
        gl.uniform4fv(u.uOcc, occ); gl.uniform1i(u.uOccN, nOcc);
        gl.bindVertexArray(b.vao);
        gl.drawElements(gl.TRIANGLES, b.t.count, gl.UNSIGNED_SHORT, 0);
      });
      gl.bindVertexArray(null);
      gl.activeTexture(gl.TEXTURE0);
    }

    const baseCount = () => Math.max(18, Math.min(60, Math.round(W * DEPTH * FILL / (1.8 * SS * SS * SS))));
    // A slow site gets a slow fall, a fast one more steps per frame, up to a point
    const cap = Math.min(6, Math.ceil(3 / pace));
    let running = false, visible = true, armed = false, cleaning = false;
    let lastT = 0, acc = 0, calm = 0, speed = 1, settling = 0, busy = false;
    function reset() { nP = 0; bodies = []; }

    function frame(t) {
      if (!running || signal.aborted) return;
      if (!visible) { running = false; return; }
      const el = Math.min((t - lastT) / 1000, 1 / 30);
      lastT = t; acc += el / pace;
      ptr.r += (ptr.target - ptr.r) * 0.2;
      let top = 0, n = 0;
      while (acc >= DT && n < cap) { top = Math.max(top, step(DT)); acc -= DT; n++; }
      if (n === cap) acc = 0;
      if (n) speed = top;
      if (cleaning && bodies.every((b) => b.c[1] < -VH / 2 - 1.5)) { cleaning = false; floorOpen = false; reset(); fill(); }
      draw();
      // Once nothing moves, the loop stops until a pointer or a button wakes it
      calm = speed < 0.14 && Math.abs(ptr.target - ptr.r) < 0.01 && !cleaning ? calm + 1 : 0;
      if (calm > 50) { running = false; return; }
      requestAnimationFrame(frame);
    }

    // No motion asked: the pile is computed out of sight, a few milliseconds per frame, and
    // shown once it has landed
    function settle() {
      const run = ++settling;
      let left = 900, quiet = 0;
      busy = true;
      const chunk = () => {
        if (run !== settling || signal.aborted) return;
        const until = performance.now() + 8;
        while (left > 0 && quiet < 50 && performance.now() < until) { quiet = step(DT) < 0.14 ? quiet + 1 : 0; left--; }
        if (left > 0 && quiet < 50) { requestAnimationFrame(chunk); return; }
        busy = false;
        draw();
      };
      chunk();
    }

    function go() {
      calm = 0; speed = 1;
      if (still) { settle(); return; }
      if (running || !visible) return;
      readTone();
      running = true; lastT = performance.now(); acc = 0;
      requestAnimationFrame(frame);
    }

    function restart() {
      settling++; cleaning = false; floorOpen = false; armed = true;
      reset();
      if (!fit()) return;
      fill();
      go();
    }

    // True when the pile is full and nothing was added
    function more() {
      if (cleaning) return false;
      if (bodies.length > LIMIT - MORE) return true;
      spawn(MORE);
      go();
      return false;
    }

    function clear() {
      if (cleaning) return;
      if (still) { reset(); fill(); settle(); return; }
      cleaning = true; floorOpen = true;
      for (let i = 0; i < nP; i++) VEL[i * 3 + 1] -= 1;
      go();
    }

    const ro = new ResizeObserver(() => {
      if (!fit()) return;
      if (armed && !bodies.length) fill();
      if (!busy) draw();
      go();
    });
    ro.observe(root);

    if (!still) {
      const aim = (e) => {
        const r = root.getBoundingClientRect(), k = (DIST - DEPTH / 2) / DIST;
        ptr.x = ((e.clientX - r.left) / r.width - 0.5) * W * k;
        ptr.y = (0.5 - (e.clientY - r.top) / r.height) * VH * k;
        ptr.target = PUSH * SS;
        go();
      };
      const rest = () => { ptr.target = 0; go(); };
      root.addEventListener('pointermove', aim, { signal });
      root.addEventListener('pointerdown', aim, { signal });
      root.addEventListener('pointerleave', rest, { signal });
      root.addEventListener('pointercancel', rest, { signal });
      // A finger leaves no hover behind: its push ends with the touch
      root.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') rest(); }, { signal });
    }

    const stop = () => {
      running = false; settling++;
      ro.disconnect();
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    };
    signal.addEventListener('abort', stop);

    return {
      restart, more, clear, stop,
      show(on) { visible = on; if (on && armed && !still) go(); },
      redraw() { readTone(); if (!busy) draw(); },
    };
  }

  // Any CSS colour as [r, g, b, a], 0 to 1, read back from a pixel
  let PIXEL = null;
  const COLOURS = new Map();
  const rgbOf = (css) => {
    if (COLOURS.has(css)) return COLOURS.get(css);
    PIXEL = PIXEL || document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    PIXEL.clearRect(0, 0, 1, 1);
    PIXEL.fillStyle = '#000';
    PIXEL.fillStyle = css;
    PIXEL.fillRect(0, 0, 1, 1);
    const d = PIXEL.getImageData(0, 0, 1, 1).data;
    const rgba = [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255];
    COLOURS.set(css, rgba);
    return rgba;
  };

  const D2R = Math.PI / 180;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  const m4 = {
    mul(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
      return o;
    },
    perspective(fovy, aspect, n, f) {
      const t = 1 / Math.tan(fovy / 2), o = new Float32Array(16);
      o[0] = t / aspect; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
      return o;
    },
    ortho(l, r, b, t, n, f) {
      const o = new Float32Array(16);
      o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n);
      o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1;
      return o;
    },
    lookAt(eye, center, up) {
      const z = norm(sub(eye, center)), x = norm(cross(up, z)), y = cross(z, x);
      return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
    },
    invert(m) {
      const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3], a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
      const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11], a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
      const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
      const b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
      const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
      const b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
      const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
      const o = new Float32Array(16);
      o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d;
      o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
      o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d;
      o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
      o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d;
      o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
      o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d;
      o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d;
      return o;
    },
    point(m, p) {
      const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
      return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, (m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]) / w];
    }
  };

  const qMul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
  ];
  const qAxis = (axis, angle) => { const s = Math.sin(angle / 2); return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)]; };
  const Rm = new Float64Array(9);
  const qmat = (q) => {
    const x = q[0], y = q[1], z = q[2], w = q[3];
    Rm[0] = 1 - 2 * (y * y + z * z); Rm[1] = 2 * (x * y - z * w); Rm[2] = 2 * (x * z + y * w);
    Rm[3] = 2 * (x * y + z * w); Rm[4] = 1 - 2 * (x * x + z * z); Rm[5] = 2 * (y * z - x * w);
    Rm[6] = 2 * (x * z - y * w); Rm[7] = 2 * (y * z + x * w); Rm[8] = 1 - 2 * (x * x + y * y);
  };

  class Mesh {
    constructor() { this.v = []; this.i = []; this.n = 0; }
    vert(p, nr, u, v, part) { this.v.push(p[0], p[1], p[2], nr[0], nr[1], nr[2], u, v, part); return this.n++; }
    tri(a, b, c) {
      const v = this.v, A = a * 9, B = b * 9, C = c * 9;
      const e1 = [v[B] - v[A], v[B + 1] - v[A + 1], v[B + 2] - v[A + 2]];
      const e2 = [v[C] - v[A], v[C + 1] - v[A + 1], v[C + 2] - v[A + 2]];
      const cr = cross(e1, e2);
      const nr = [v[A + 3] + v[B + 3] + v[C + 3], v[A + 4] + v[B + 4] + v[C + 4], v[A + 5] + v[B + 5] + v[C + 5]];
      if (dot(cr, nr) < 0) this.i.push(a, c, b); else this.i.push(a, b, c);
    }
    quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
    shift(d) { for (let k = 0; k < this.v.length; k += 9) { this.v[k] -= d[0]; this.v[k + 1] -= d[1]; this.v[k + 2] -= d[2]; } }
  }

  function sphere(m, c, R, seg, rings, part) {
    const base = m.n;
    for (let j = 0; j <= rings; j++) {
      const la = -Math.PI / 2 + Math.PI * j / rings, cl = Math.cos(la), sl = Math.sin(la);
      for (let i = 0; i <= seg; i++) {
        const lo = 2 * Math.PI * i / seg, n = [cl * Math.cos(lo), sl, cl * Math.sin(lo)];
        m.vert([c[0] + R * n[0], c[1] + R * n[1], c[2] + R * n[2]], n, i / seg, j / rings, part);
      }
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const a = base + j * (seg + 1) + i;
      m.quad(a, a + 1, a + seg + 2, a + seg + 1);
    }
  }

  function lathe(m, prof, seg, part) {
    for (let k = 0; k < prof.length - 1; k++) {
      const [r0, y0] = prof[k], [r1, y1] = prof[k + 1];
      const len = Math.hypot(r1 - r0, y1 - y0), nr = (y1 - y0) / len, ny = -(r1 - r0) / len;
      const base = m.n;
      for (let i = 0; i <= seg; i++) {
        const a = 2 * Math.PI * i / seg, ca = Math.cos(a), sa = Math.sin(a), n = [nr * ca, ny, nr * sa];
        m.vert([r0 * ca, y0, r0 * sa], n, 0, 0, part);
        m.vert([r1 * ca, y1, r1 * sa], n, 0, 0, part);
      }
      for (let i = 0; i < seg; i++) { const a = base + i * 2; m.quad(a, a + 1, a + 3, a + 2); }
    }
  }

  function torus(m, R, a, b, su, sv, part, xf) {
    const base = m.n;
    for (let u = 0; u <= su; u++) {
      const au = 2 * Math.PI * u / su, cu = Math.cos(au), sU = Math.sin(au);
      for (let v = 0; v <= sv; v++) {
        const av = 2 * Math.PI * v / sv, cv = Math.cos(av), sV = Math.sin(av);
        let p = [(R + a * cv) * cu, (R + a * cv) * sU, b * sV];
        let n = norm([b * cv * cu, b * cv * sU, a * sV]);
        if (xf) [p, n] = xf(p, n);
        m.vert(p, n, 0, 0, part);
      }
    }
    for (let u = 0; u < su; u++) for (let v = 0; v < sv; v++) {
      const k = base + u * (sv + 1) + v;
      m.quad(k, k + 1, k + sv + 2, k + sv + 1);
    }
  }

  function rbox(m, h, r, part, off) {
    const t30 = Math.tan(30 * D2R), t15 = Math.tan(15 * D2R);
    const list = (hh) => { const k = hh - r; return [-hh, -k - r * t30, -k - r * t15, -k, k, k + r * t15, k + r * t30, hh]; };
    for (let ax = 0; ax < 3; ax++) {
      const bx = (ax + 1) % 3, cx = (ax + 2) % 3, lb = list(h[bx]), lc = list(h[cx]);
      for (const sg of [-1, 1]) {
        const base = m.n;
        for (const u of lb) for (const w of lc) {
          const P = [0, 0, 0];
          P[ax] = sg * h[ax]; P[bx] = u; P[cx] = w;
          const inner = P.map((x, k) => Math.max(-(h[k] - r), Math.min(h[k] - r, x)));
          const d = norm(sub(P, inner));
          m.vert([inner[0] + r * d[0] + off[0], inner[1] + r * d[1] + off[1], inner[2] + r * d[2] + off[2]], d, u, w, part);
        }
        for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { const a = base + i * 8 + j; m.quad(a, a + 1, a + 9, a + 8); }
      }
    }
  }

  function band(m, hA, hB, r, w, iA, iB, iW, part) {
    const pts = [];
    for (const [sa, sb, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) {
      for (let k = 0; k <= 8; k++) {
        const a = (a0 + 90 * k / 8) * D2R, n = [Math.cos(a), Math.sin(a)];
        pts.push({ p: [sa * (hA - r) + r * n[0], sb * (hB - r) + r * n[1]], n });
      }
    }
    const N = pts.length;
    let base = m.n;
    for (let k = 0; k <= N; k++) {
      const q = pts[k % N];
      for (const s of [-1, 1]) {
        const P = [0, 0, 0], Nn = [0, 0, 0];
        P[iA] = q.p[0]; P[iB] = q.p[1]; P[iW] = s * w; Nn[iA] = q.n[0]; Nn[iB] = q.n[1];
        m.vert(P, Nn, 0, 0, part);
      }
    }
    for (let k = 0; k < N; k++) { const a = base + k * 2; m.quad(a, a + 1, a + 3, a + 2); }
    for (const s of [-1, 1]) {
      base = m.n;
      for (let k = 0; k <= N; k++) {
        const q = pts[k % N], Nn = [0, 0, 0];
        Nn[iW] = s;
        const P = [0, 0, 0], Q = [0, 0, 0];
        P[iA] = q.p[0]; P[iB] = q.p[1]; P[iW] = s * w;
        Q[iA] = q.p[0] - q.n[0] * 0.06; Q[iB] = q.p[1] - q.n[1] * 0.06; Q[iW] = s * w;
        m.vert(P, Nn, 0, 0, part);
        m.vert(Q, Nn, 0, 0, part);
      }
      for (let k = 0; k < N; k++) { const a = base + k * 2; m.quad(a, a + 1, a + 3, a + 2); }
    }
  }

  function tube(m, path, rt, seg, part) {
    const rings = [];
    const cap = (s, sign) => {
      const list = [];
      for (let k = 6; k >= 1; k--) {
        const al = (90 * k / 6) * D2R;
        list.push({ c: [s.p[0] + sign * s.t[0] * rt * Math.sin(al), s.p[1] + sign * s.t[1] * rt * Math.sin(al), 0], t: s.t, rad: rt * Math.cos(al), tilt: sign * Math.sin(al), cosA: Math.cos(al), u: s.u + sign * rt * Math.sin(al) });
      }
      return list;
    };
    rings.push(...cap(path[0], -1));
    for (const s of path) rings.push({ c: [s.p[0], s.p[1], 0], t: s.t, rad: rt, tilt: 0, cosA: 1, u: s.u });
    rings.push(...cap(path[path.length - 1], 1).reverse());
    const base = m.n;
    for (const g of rings) {
      const n1 = [-g.t[1], g.t[0], 0];
      for (let i = 0; i <= seg; i++) {
        const ph = 2 * Math.PI * i / seg, c = Math.cos(ph), s = Math.sin(ph);
        const rad = [c * n1[0], c * n1[1], s];
        const n = norm([g.cosA * rad[0] + g.tilt * g.t[0], g.cosA * rad[1] + g.tilt * g.t[1], g.cosA * rad[2]]);
        m.vert([g.c[0] + g.rad * rad[0], g.c[1] + g.rad * rad[1], g.rad * rad[2]], n, g.u, i / seg, part);
      }
    }
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < seg; i++) {
      const a = base + k * (seg + 1) + i;
      m.quad(a, a + 1, a + seg + 2, a + seg + 1);
    }
  }

  function buildBauble() {
    const m = new Mesh();
    sphere(m, [0, 0, 0], 1, 64, 40, 0);
    lathe(m, [[0.2, 0.95], [0.2, 1.09], [0.165, 1.125], [0, 1.125]], 40, 1);
    torus(m, 0.1, 0.02, 0.02, 32, 12, 1, (p, n) => [[p[0], p[1] + 1.2, p[2]], n]);
    return { mesh: m, parts: [[0, 0, 0, 1], [0, 1.14, 0, 0.2]], density: 0.4, ball: true, occ: 1 };
  }

  function buildGift(h) {
    const m = new Mesh(), f = 0.93, hm = h.map((x) => x * f), r = 0.1, e = 0.014, w = 0.15;
    rbox(m, hm, r, 0, [0, 0, 0]);
    band(m, hm[1] + e, hm[2] + e, r + e, w, 1, 2, 0, 1);
    band(m, hm[0] + e, hm[1] + e, r + e, w, 0, 1, 2, 1);
    for (const sg of [-1, 1]) {
      const an = sg * 22 * D2R, ca = Math.cos(an), sa = Math.sin(an);
      torus(m, 0.17, 0.02, 0.105, 40, 12, 1, (p, n) => {
        const x = p[0] * 1.35, y = p[1] * 0.85, nx = n[0] / 1.35, ny = n[1] / 0.85;
        return [
          [x * ca - y * sa + sg * 0.215, x * sa + y * ca + hm[1] + 0.15, p[2]],
          norm([nx * ca - ny * sa, nx * sa + ny * ca, n[2]])
        ];
      });
    }
    rbox(m, [0.08, 0.07, 0.12], 0.05, 1, [0, hm[1] + 0.07, 0]);
    const rho = 0.3, parts = [];
    const cnt = h.map((x) => Math.max(2, Math.round(x / 0.25)));
    const pos = (k, i) => -(h[k] - rho) + 2 * (h[k] - rho) * i / (cnt[k] - 1);
    for (let i = 0; i < cnt[0]; i++) for (let j = 0; j < cnt[1]; j++) for (let k = 0; k < cnt[2]; k++) {
      if (i > 0 && i < cnt[0] - 1 && j > 0 && j < cnt[1] - 1 && k > 0 && k < cnt[2] - 1) continue;
      parts.push([pos(0, i), pos(1, j), pos(2, k), rho]);
    }
    parts.push([0, h[1] + 0.13, 0, 0.26]);
    return { mesh: m, parts, density: 0.75, ball: false, occ: (h[0] + h[1] + h[2]) / 3 };
  }

  function buildCane() {
    const m = new Mesh(), path = [];
    path.push({ p: [0, -1], t: [0, 1], u: 0 });
    path.push({ p: [0, 0.42], t: [0, 1], u: 1.42 });
    for (let k = 1; k <= 22; k++) {
      const th = Math.PI * (1 - k / 22);
      path.push({ p: [0.3 + 0.3 * Math.cos(th), 0.42 + 0.3 * Math.sin(th)], t: [Math.sin(th), -Math.cos(th)], u: 1.42 + 0.3 * (Math.PI - th) });
    }
    path.push({ p: [0.6, 0.2], t: [0, -1], u: 1.42 + 0.3 * Math.PI + 0.22 });
    tube(m, path, 0.115, 28, 0);
    const parts = [];
    for (let y = -1; y <= 0.43; y += 0.2028) parts.push([0, y, 0, 0.135]);
    for (let k = 1; k <= 5; k++) { const th = Math.PI * (1 - k / 5); parts.push([0.3 + 0.3 * Math.cos(th), 0.42 + 0.3 * Math.sin(th), 0, 0.135]); }
    parts.push([0.6, 0.2, 0, 0.135]);
    return { mesh: m, parts, density: 1.4, ball: false, occ: 0 };
  }

  function buildStar() {
    const m = new Mesh(), pts = [], th = 0.3;
    for (let k = 0; k < 10; k++) {
      const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.42 : 1;
      pts.push([r * Math.cos(a), r * Math.sin(a), 0]);
    }
    for (const sg of [1, -1]) {
      const apex = [0, 0, sg * th];
      for (let k = 0; k < 10; k++) {
        const p = pts[k], q = pts[(k + 1) % 10];
        let n = norm(cross(sub(p, apex), sub(q, apex)));
        if (n[2] * sg < 0) n = [-n[0], -n[1], -n[2]];
        m.tri(m.vert(apex, n, 0, 0, 0), m.vert(p, n, 0, 0, 0), m.vert(q, n, 0, 0, 0));
      }
    }
    const parts = [[0, 0, 0, 0.34]];
    for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + k * 2 * Math.PI / 5; parts.push([0.72 * Math.cos(a), 0.72 * Math.sin(a), 0, 0.17]); }
    return { mesh: m, parts, density: 1.1, ball: false, occ: 0.4 };
  }

  function finish(kind, t) {
    let M = 0; const c = [0, 0, 0];
    for (const p of t.parts) { const w = p[3] ** 3; M += w; c[0] += w * p[0]; c[1] += w * p[1]; c[2] += w * p[2]; }
    c[0] /= M; c[1] /= M; c[2] /= M;
    for (const p of t.parts) { p[0] -= c[0]; p[1] -= c[1]; p[2] -= c[2]; }
    t.mesh.shift(c);
    t.bound = Math.max(...t.parts.map((p) => Math.hypot(p[0], p[1], p[2]) + p[3]));
    t.mass = M * t.density;
    t.kind = kind;
    t.verts = new Float32Array(t.mesh.v);
    t.index = new Uint16Array(t.mesh.i);
    t.count = t.index.length;
    t.mesh = null;
    return t;
  }

  // Built once, on the first instance that needs them
  let SHAPES = null;
  const shapes = () => SHAPES || (SHAPES = {
    bauble: finish('bauble', buildBauble()),
    giftA: finish('gift', buildGift([1, 1, 1])),
    giftB: finish('gift', buildGift([1.05, 0.62, 1.05])),
    giftC: finish('gift', buildGift([1.2, 0.72, 0.76])),
    cane: finish('cane', buildCane()),
    star: finish('star', buildStar()),
  });

  const C = {
    white: [0.84, 0.84, 0.83], black: [0.012, 0.012, 0.013], chrome: [0.95, 0.95, 0.95],
    graphite: [0.1, 0.1, 0.105], silver: [0.62, 0.62, 0.62],
    red: [0.5, 0.01, 0.024], green: [0.012, 0.15, 0.065], gold: [1, 0.7, 0.27], snow: [0.86, 0.85, 0.82]
  };
  const mat = (c0, r0, m0, c1, r1, m1, c2, r2, m2, stripe) => ({
    col: new Float32Array([...c0, ...c1, ...c2]), rm: new Float32Array([r0, m0, r1, m1, r2, m2]), stripe
  });
  const PAL = {
    mono: {
      bauble: [
        mat(C.white, 0.2, 0, C.chrome, 0.16, 1, C.chrome, 0.1, 1, 0),
        mat(C.black, 0.05, 0, C.chrome, 0.16, 1, C.chrome, 0.1, 1, 0),
        mat(C.chrome, 0.03, 1, C.chrome, 0.16, 1, C.chrome, 0.1, 1, 0),
        mat(C.graphite, 0.42, 0, C.chrome, 0.16, 1, C.chrome, 0.08, 1, 2),
        mat(C.black, 0.05, 0, C.chrome, 0.16, 1, C.chrome, 0.1, 1, 0),
        mat(C.silver, 0.3, 1, C.chrome, 0.16, 1, C.chrome, 0.1, 1, 0)
      ],
      gift: [
        mat(C.white, 0.62, 0, C.black, 0.28, 0, C.black, 0.62, 0, 0),
        mat(C.black, 0.5, 0, C.white, 0.3, 0, C.white, 0.5, 0, 3),
        mat(C.graphite, 0.55, 0, C.chrome, 0.2, 1, C.silver, 0.55, 0, 4),
        mat(C.white, 0.62, 0, C.chrome, 0.18, 1, C.black, 0.62, 0, 3)
      ],
      cane: [mat(C.white, 0.12, 0, C.black, 0.12, 0, C.black, 0.1, 0, 1)],
      star: [mat(C.chrome, 0.07, 1, C.chrome, 0.1, 1, C.chrome, 0.1, 1, 0), mat(C.white, 0.16, 0, C.white, 0.1, 0, C.white, 0.1, 0, 0)]
    },
    classic: {
      bauble: [
        mat(C.red, 0.06, 0, C.gold, 0.18, 1, C.gold, 0.12, 1, 0),
        mat(C.green, 0.06, 0, C.gold, 0.18, 1, C.gold, 0.12, 1, 0),
        mat(C.gold, 0.1, 1, C.gold, 0.18, 1, C.gold, 0.12, 1, 0),
        mat(C.red, 0.4, 0, C.gold, 0.18, 1, C.gold, 0.1, 1, 2),
        mat(C.snow, 0.08, 0, C.gold, 0.18, 1, C.red, 0.1, 0, 2),
        mat(C.green, 0.36, 0, C.gold, 0.18, 1, C.gold, 0.1, 1, 2)
      ],
      gift: [
        mat(C.red, 0.55, 0, C.gold, 0.22, 1, C.snow, 0.55, 0, 0),
        mat(C.green, 0.55, 0, C.red, 0.3, 0, C.snow, 0.55, 0, 3),
        mat(C.snow, 0.6, 0, C.red, 0.3, 0, C.red, 0.6, 0, 4),
        mat(C.red, 0.55, 0, C.snow, 0.3, 0, C.snow, 0.55, 0, 3)
      ],
      cane: [mat(C.snow, 0.12, 0, C.red, 0.12, 0, C.red, 0.1, 0, 1)],
      star: [mat(C.gold, 0.1, 1, C.gold, 0.1, 1, C.gold, 0.1, 1, 0)]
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
