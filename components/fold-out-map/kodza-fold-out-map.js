// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Fold-Out Map
// An address that unfolds. The cover opens like an accordion, the name of the place runs across
// the paper, the printed half drops and the map is there, with a pin on your door. Same way back,
// even halfway through.
// Settings: the constants below for the timing, the --kz-fold-out-map-* variables for the look,
// data-place for the name on the paper, --x and --y on the pin for its place on your picture (%).
// The picture is the only thing to bring: an export of any map, with the credit it asks for.
(() => {
  const SELECTOR = '.kodza-fold-out-map';

  // The words the script writes: data-text-cover on the root changes it
  const WORDS = { cover: 'Fold-out map' };

  // Seconds: the accordion, then the half that drops and when it starts, then the pin
  const SPREAD = 1.0;
  const DROP = 0.82;
  const DROP_AT = 1.0;
  const PIN = 0.42;
  // How far it opens under the pointer, in seconds of the opening
  const PEEK = 0.27;
  // How much the panels zigzag on the way, in degrees
  const LEAN = 40;
  // The distance of the eye, in px: close for the accordion, further for the drop
  const NEAR = 1700;
  const FAR = 3400;
  // Where the light comes from: x, y, z
  const LIGHT = [-0.4, -0.34, 0.85];

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  // The scale a parent gives an element (offsetWidth is rounded, so close to 1 is 1)
  const scaleOf = (el, r) => { const s = r.width / el.offsetWidth; return Math.abs(s - 1) < 0.01 ? 1 : s; };

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (t) => t * t * t * (t * (6 * t - 15) + 10);
  const out = (t) => 1 - (1 - t) ** 4;
  const rad = Math.PI / 180;

  // 4 x 4 matrices, the column order of matrix3d()
  const mul = (a, b) => {
    const m = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      m[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3];
    }
    return m;
  };
  const chain = (...all) => all.reduce(mul);
  const move = (x, y = 0, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const turnX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
  const turnY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
  const lens = (x, y, d) => chain(move(x, y), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -1 / d, 0, 0, 0, 1], move(-x, -y));
  const point = (m, x, y) => {
    const w = m[3] * x + m[7] * y + m[15];
    return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w];
  };
  const flat = (m) => m.every((v, i) => Math.abs(v - (i % 5 ? 0 : 1)) < 1e-7 || i === 12 || i === 13);

  const el = (name, parent) => {
    const node = document.createElement('div');
    node.className = name.split(' ').map((n) => 'kodza-fold-out-map__' + n).join(' ');
    if (parent) parent.append(node);
    return node;
  };

  function mount(root, signal) {
    const $ = (name) => root.querySelector('.kodza-fold-out-map__' + name);
    const duo = $('duo'), sheet = $('sheet'), map = $('map'), pin = $('pin'), details = $('details'), button = $('button');
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const listen = (node, type, fn, more) => node.addEventListener(type, fn, { signal, ...more });

    let g, facets = [], cast, creases, light;
    let clock = 0, rate = 0, want = 0, last = 0, frame = 0, hovering = false;
    let follow = null, grown = 0, pace = 1;
    const total = () => (g.stacked ? DROP * 1.94 : DROP_AT + DROP) + PIN;

    // The light on a panel, from the way it faces
    function shade(node, normal, print, extra = 0) {
      const lum = (normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2]) / LIGHT[2] - 1;
      const dark = clamp((lum < 0 ? -lum * (print ? 0.72 : 0.5) : 0) + extra, 0, 0.8);
      const lit = print && lum > 0 ? clamp(lum * 0.42, 0, 0.26) : 0;
      node.style.background = lit ? `rgba(255,255,255,${lit.toFixed(4)})` : `rgba(0,0,0,${dark.toFixed(4)})`;
    }

    function tint(node, col, row, cols) {
      const c = 'rgba(0,0,0,var(--kz-fold-out-map-crease))', h = 'rgba(0,0,0,calc(var(--kz-fold-out-map-crease) * 1.4))';
      const layers = [];
      if (cols > 1) layers.push(`linear-gradient(${col % 2 ? 90 : 270}deg, transparent 30%, ${c})`);
      if (col > 0) layers.push(`linear-gradient(90deg, ${h} 1px, transparent 1px)`);
      if (row > 0) layers.push(`linear-gradient(${h} 1px, transparent 1px)`, `linear-gradient(${c}, transparent 38%)`);
      node.style.backgroundImage = layers.join(',');
    }

    // The panels, cut to the width of the page: 4 x 2 on a wide one, 1 x 3 on a phone
    function build() {
      facets.forEach((f) => f.node.remove());
      cast?.remove(); creases?.remove();
      facets = [];
      const cw = duo.clientWidth, layout = getComputedStyle(duo), stacked = layout.gridTemplateColumns.split(' ').length === 1;
      const side = stacked ? 0 : details.offsetWidth, gap = stacked ? 0 : parseFloat(layout.columnGap) || 0;
      const cols = stacked ? 1 : 4, rows = stacked ? 3 : 2;
      const W = stacked ? cw : Math.floor((cw - side - gap) / 4) * 4;
      const h = stacked ? Math.round(Math.min(W * 0.56, 280)) : Math.round((W * 680) / 1800);
      g = { stacked, side, gap, cols, rows, W, h, w: W / cols, cw, H: h * rows };
      root.style.setProperty('--map-w', W + 'px');
      root.style.setProperty('--map-h', g.H + 'px');
      root.style.setProperty('--map-row', h + 'px');

      const iw = map.naturalWidth || map.width, ih = map.naturalHeight || map.height;
      const s = Math.max(W / iw, g.H / ih), px = parseFloat(pin.style.getPropertyValue('--x')) / 100, py = parseFloat(pin.style.getPropertyValue('--y')) / 100;
      const roomX = iw * s - W, roomY = ih * s - g.H;
      const ox = roomX > 1 ? clamp((px * iw * s - W * 0.36) / roomX) : 0.5, oy = roomY > 1 ? clamp((py * ih * s - g.H * 0.5) / roomY) : 0.5;
      const fit = `${(ox * 100).toFixed(2)}% ${(oy * 100).toFixed(2)}%`;
      map.style.objectPosition = fit;
      pin.style.setProperty('--px', ((px * iw * s - ox * roomX) / W) * 100);
      pin.style.setProperty('--py', ((py * ih * s - oy * roomY) / g.H) * 100);

      cast = el('cast'); sheet.prepend(cast);
      creases = el('creases'); map.after(creases);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const seg = el('fold', creases);
        Object.assign(seg.style, { inset: 'auto', left: c * g.w + 'px', top: r * h + 'px', width: g.w + 'px', height: h + 'px' });
        tint(seg, c, r, cols);
      }

      const lapped = (c) => (c > 0 ? 1 : 0);
      const add = (kind, row, col, z) => {
        const node = el('facet' + (kind === 'back' ? ' facet--back' : ''));
        const lap = lapped(col);
        node.setAttribute('aria-hidden', 'true');
        Object.assign(node.style, { width: g.w + lap + 'px', height: h + 'px', zIndex: z });
        const f = { kind, row, col, lap, node };
        if (kind === 'map') {
          const img = map.cloneNode();
          img.className = 'kodza-fold-out-map__piece'; img.alt = ''; img.removeAttribute('style');
          Object.assign(img.style, { width: W + 'px', height: g.H + 'px', left: -col * g.w + lap + 'px', top: -row * h + 'px', objectPosition: fit });
          node.append(img);
          const fold = el('fold', node); fold.style.left = lap + 'px';
          tint(fold, col, row, cols);
        } else {
          const print = el('print', node);
          const t = el('word', print); t.textContent = root.dataset.place || '';
          f.word = t;
          const lead = row === 1 && col === 0;
          if (lead) { const small = el('small', print); small.textContent = word('cover'); }
          if (lead) node.classList.add('kodza-fold-out-map__facet--cover');
        }
        f.light = el('light', node);
        facets.push(f); sheet.append(node);
      };
      for (let c = 0; c < cols; c++) {
        add('map', 0, c, 1);
        for (let r = 1; r < rows; r++) { add('map', r, c, 2 * r); add('back', r, c, 20 + r * 10 - c); }
      }
      const words = facets.filter((f) => f.word);
      words[0].word.style.fontSize = '100px';
      const size = (100 * (W - (stacked && W < 500 ? 28 : 44))) / words[0].word.offsetWidth;
      const fs = Math.min(size, h * (stacked ? 0.9 : 1.04));
      words.forEach((f) => {
        f.word.style.fontSize = fs + 'px';
        f.word.style.left = 12 - f.col * g.w + f.lap + 'px';
        f.word.style.bottom = fs * 0.075 + 14 + 'px';
      });
      draw();
    }

    // Where every fold is at a moment of the clock
    function pose(t) {
      const { w, h, cols, stacked } = g;
      const folds = [];
      let a = 0, b = 0, d1, d2 = 1;
      if (stacked) {
        d1 = smooth(clamp(t / DROP)); d2 = smooth(clamp((t - DROP * 0.94) / DROP));
        folds.push(d1 * 180, d2 * 180);
      } else {
        const p = smooth(clamp(t / SPREAD));
        a = LEAN * Math.sin(Math.PI * p) * rad; b = 180 * (1 - p) * rad;
        d1 = smooth(clamp((t - DROP_AT) / DROP));
        folds.push(d1 * 180);
      }
      const cells = []; let x = 0, z = 0;
      for (let c = 0; c < cols; c++) {
        const ang = c % 2 ? b : -a;
        cells.push({ m: mul(move(x, 0, z), turnY(ang)), ang, x, z });
        x += w * Math.cos(ang); z -= w * Math.sin(ang);
      }
      const reach = Math.max(w, x, cells[cols - 1].x);
      return { cells, reach, folds, a, d1, d2 };
    }

    function draw() {
      const { W, w, h, cw, rows, stacked, side, gap } = g;
      const t = Math.min(clock, total() - PIN);
      const p = pose(t);
      const span = stacked ? W : p.reach + gap + side;
      const x = stacked ? 0 : (cw - span) / 2;
      const open = clock >= total() - PIN - 1e-4;
      const eye = lens(cw / 2, h * (stacked ? 1 + smooth(clamp((t / DROP - 0.8) / 0.4)) : 1), stacked || t > DROP_AT ? FAR : NEAR);
      const base = move(x);

      const hinge = (k) => {
        let m = base;
        for (let i = 1; i < k; i++) m = chain(m, move(0, i * h), turnX((180 - p.folds[i - 1]) * rad), move(0, -i * h));
        return m;
      };

      let right = p.d1 ? x + W : x + w, bottom = h;
      facets.forEach((f) => {
        const cell = p.cells[f.col];
        let frame = base, tilt = 0;
        if (f.row) {
          frame = hinge(f.row);
          const y = f.row * h, back = f.kind === 'back';
          const deg = p.folds[f.row - 1], turn = back ? -deg : 180 - deg;
          let before = 0;
          for (let i = 1; i < f.row; i++) before += 180 - p.folds[i - 1];
          tilt = (before + turn) * rad;
          frame = chain(frame, move(0, y), turnX(turn * rad), move(0, back ? -h : 0));
        }
        const local = mul(frame, cell.m);
        let m = mul(eye, local);
        if (f.row === 1 && p.d1 === 0) right = Math.max(right, point(m, w, 0)[0], point(m, w, h)[0]);
        if (f.kind === 'map' && f.row) bottom = Math.max(bottom, point(m, 0, h)[1]);
        m = mul(m, move(-f.lap));
        const hidden = (f.kind === 'map' && f.row === 0 && p.d1 === 0) || (f.kind === 'map' && f.row && p.folds[f.row - 1] < 60)
          || (f.kind === 'back' && p.folds[f.row - 1] > 120) || (f.row === 2 && p.d1 < 0.3)
          || (clock === 0 && f.col > 0);
        f.node.style.visibility = hidden ? 'hidden' : 'visible';
        if (hidden) return;
        const level = flat(m);
        if (f.col === 2) f.node.style.clipPath = p.d1 || t > 0.24 ? '' : `inset(0 0 0 ${Math.min(1, (0.24 - t) / 0.06).toFixed(3)}px)`;
        f.node.style.transform = level ? `translate(${m[12]}px, ${m[13]}px)` : `matrix3d(${m.map((v) => +v.toFixed(8)).join(',')})`;
        const c = Math.cos(tilt), s = Math.sin(tilt), n0 = Math.sin(cell.ang), n2 = Math.cos(cell.ang);
        let extra = 0;
        if (f.kind === 'map' && f.row < rows - 1) {
          const d = p.folds[f.row] / 180;
          extra = d < 1 ? 0.42 * (1 - d) ** 1.6 : 0;
        }
        shade(f.light, [n0, -s * n2, c * n2], f.kind === 'back', extra);
        if (f.node.classList.contains('kodza-fold-out-map__facet--cover')) {
          const k = clamp(1 - (stacked ? p.d1 * 12 : clock / 0.42));
          f.node.style.boxShadow = k ? [1, 2, 3, 4].map((i) => `${i * k}px ${i * k}px 0 ${i % 2 ? 'var(--kz-fold-out-map-bg)' : 'var(--kz-fold-out-map-line)'}`).join(',') : 'none';
        }
      });

      const full = g.H;
      bottom = Math.min(bottom, full);
      if (open) bottom = full;
      const width = stacked ? W : p.d1 ? W : Math.min(right - x, Math.max(w, p.reach));
      Object.assign(cast.style, { left: x + 6 + 'px', width: width - 12 + 'px', height: bottom - 6 + 'px' });
      root.style.setProperty('--map-now', bottom + 'px');
      if (stacked) details.style.transform = '';
      else {
        const at = Math.max(Math.min(right, x + W), x + w) + gap;
        details.style.transform = open ? '' : `translateX(${at - (cw - side)}px)`;
      }

      const q = clamp((clock - (total() - PIN)) / PIN);
      root.style.setProperty('--pin-dot', out(clamp(q / 0.55)));
      root.style.setProperty('--pin-tag', out(clamp((q - 0.25) / 0.75)));
      root.classList.toggle('has-pin', q > 0);
      root.classList.toggle('is-open', open);
      cast.style.visibility = 'visible';

      grown = clamp((bottom - h) / (full - h));
      if (follow) scrollTo({ top: spot(), behavior: 'instant' });
    }

    // The page goes along with the paper: a map that opens out of the screen is brought into it, and
    // closing gives the place back. Stacked, one that closes above the screen leaves the button under the finger
    const spot = () => follow.from + (follow.to - follow.from) * clamp((grown - follow.at) / (follow.end - follow.at));
    function aim() {
      if (follow?.end && Math.abs(scrollY - spot()) < 2) return;
      follow = null;
      if (Math.abs(want - grown) < 0.01) return;
      const box = duo.getBoundingClientRect(), k = scaleOf(duo, box), top = box.top, over = top - 24;
      const by = want
        ? over < 0 ? over : Math.max(0, Math.min(top + g.H * k + 40 - innerHeight, over))
        : g.stacked ? -Math.min((g.H - g.h) * k, Math.max(0, -over)) : 0;
      follow = { from: scrollY, to: Math.max(0, scrollY + by), at: grown, end: want };
    }

    function tick(now) {
      const dt = Math.min(0.034, (now - last) / 1000 || 0.016) / pace;
      last = now;
      const goal = want ? total() : hovering ? PEEK : 0;
      const gentle = !want && clock <= PEEK + 1e-3;
      const speed = Math.sign(goal - clock) * (gentle ? 0.8 : want ? 1 : 1.12);
      rate += (speed - rate) * (1 - Math.exp(-dt / 0.09));
      const next = clock + rate * dt;
      const landed = goal === clock || (goal > clock ? next >= goal : next <= goal && rate < 0);
      clock = landed ? goal : clamp(next, 0, total());
      draw();
      if (landed) { rate = 0; frame = 0; if (!want) follow = null; return; }
      frame = requestAnimationFrame(tick);
    }
    const calm = () => { pace = paceOf(root); return reduceMotion || !pace; };
    const run = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };

    function toggle() {
      want = want ? 0 : 1;
      hovering = false;
      button.setAttribute('aria-expanded', String(!!want));
      if (calm()) {
        aim();
        clock = want ? total() : 0;
        draw();
        if (!want) follow = null;
        if (pace) duo.animate({ opacity: [0, 1] }, { duration: 180 * pace, easing: 'ease-out' });
        return;
      }
      aim();
      run();
    }

    listen(button, 'click', toggle);
    listen(sheet, 'click', (e) => { if (e.target.closest('.kodza-fold-out-map__facet--cover')) toggle(); });
    listen(sheet, 'pointerover', (e) => {
      if (e.pointerType !== 'mouse' || want || clock > PEEK || calm() || !e.target.closest('.kodza-fold-out-map__facet--cover')) return;
      hovering = true; run();
    });
    listen(sheet, 'pointerleave', () => { if (hovering) { hovering = false; run(); } });
    const release = () => { follow = null; };
    listen(window, 'wheel', release, { passive: true });
    listen(window, 'touchmove', release, { passive: true });
    listen(window, 'keydown', (e) => { if (/^(Arrow|Page|Home|End)/.test(e.key)) release(); });

    let seen = 0;
    const rebuild = () => {
      seen = duo.clientWidth;
      if (!seen) return;
      cancelAnimationFrame(frame);
      frame = 0; rate = 0; follow = null;
      root.classList.remove('is-open');
      build();
      clock = want ? total() : 0;
      draw();
    };
    rebuild();
    const watch = new ResizeObserver(() => { if (duo.clientWidth !== seen) rebuild(); });
    watch.observe(duo);
    if (!map.naturalWidth) listen(map, 'load', rebuild, { once: true });
    if (document.fonts?.status === 'loading') document.fonts.ready.then(() => { if (!signal.aborted) rebuild(); });
    signal.addEventListener('abort', () => { watch.disconnect(); cancelAnimationFrame(frame); });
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
