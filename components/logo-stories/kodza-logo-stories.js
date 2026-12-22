// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Logo Stories
// A wall of client logos that answers. The rules slide apart, one logo gets the room and tells its
// story: a quote, a figure, a photo, a link. The others squeeze aside, and the wall keeps its
// height. Same way back, even halfway through.
// Settings: the constants below for the timing, the --kz-logo-stories-* variables for the look.
// A logo with a __room gets the plus and opens. A logo without one stays a logo.
(() => {
  const SELECTOR = '.kodza-logo-stories';

  // Milliseconds: a story that opens, then the ink that fills a logo under the pointer
  const DURATION = 1100;
  const INK = 380;
  // The columns of the wall, from a width of the wall in px
  const COLUMNS = [[960, 4], [560, 3], [0, 2]];
  // The smallest height of an open story beside its photo, in px
  const ROOM_MIN = 392;
  // How much of an open story the window may cut before the page scrolls to it, in px
  const HIDDEN = 64;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const out = (k) => 1 - Math.pow(1 - clamp(k), 4);
  // cubic-bezier(0.76, 0, 0.24, 1), solved by bisection
  const glide = (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let a = 0, b = 1, t = 0.5;
    for (let i = 0; i < 18; i++) {
      t = (a + b) / 2;
      const u = 1 - t, at = 3 * u * u * t * 0.76 + 3 * u * t * t * 0.24 + t * t * t;
      if (at < x) a = t; else b = t;
    }
    return 3 * (1 - t) * t * t + t * t * t;
  };
  const make = (cls) => { const n = document.createElement('span'); n.className = 'kodza-logo-stories__' + cls; return n; };

  function mount(root, signal) {
    const cells = [...root.children].map((el, i) => {
      const room = el.querySelector('.kodza-logo-stories__room');
      const c = { el, i, logo: el.querySelector('.kodza-logo-stories__logo'), room, t: 0, v: 0, goal: 0, ink: 0 };
      if (!room) return c;
      c.scene = room.querySelector('.kodza-logo-stories__scene');
      c.photo = room.querySelector('.kodza-logo-stories__photo');
      c.img = c.photo.querySelector('img');
      c.text = room.querySelector('.kodza-logo-stories__text');
      c.quote = room.querySelector('.kodza-logo-stories__quote');
      c.words = c.quote.textContent.trim().split(/\s+/);
      c.button = el.querySelector('.kodza-logo-stories__button');
      c.twin = c.logo.cloneNode(true);
      c.twin.setAttribute('aria-hidden', 'true');
      room.append(c.twin);
      c.mark = make('mark');
      c.chip = make('chip');
      c.bars = [make('bars'), make('bars')];
      c.mark.append(c.chip, ...c.bars);
      c.mark.setAttribute('aria-hidden', 'true');
      el.append(c.mark);
      room.inert = true;
      c.img.decode().catch(() => {});
      return c;
    });
    const stories = cells.filter((c) => c.room);
    let W = 0, H = 0, unit = 1, rest = [], open = null, frame = 0, last = 0, pointer = null, hot = null, focused = null, follow = null;
    root.classList.add('is-live');

    const wrap = (node) => { const m = make('mask'), r = make('rise'); r.append(...node.childNodes); m.append(r); node.append(m); return r; };
    for (const c of stories) c.fixed = [...c.text.querySelectorAll('.kodza-logo-stories__who, .kodza-logo-stories__figure, .kodza-logo-stories__note, .kodza-logo-stories__link')].map(wrap);

    const breakLines = (c) => {
      c.quote.textContent = '';
      const spans = c.words.map((w, i) => { const s = document.createElement('span'); s.textContent = w; c.quote.append(s, i < c.words.length - 1 ? ' ' : ''); return s; });
      const lines = [];
      let top = null;
      for (const s of spans) { if (s.offsetTop !== top) { top = s.offsetTop; lines.push([]); } lines.at(-1).push(s.textContent); }
      c.quote.textContent = '';
      c.rise = lines.map((words, i) => { const m = make('mask'), r = make('rise'); r.textContent = words.join(' '); m.append(r); c.quote.append(m, i < lines.length - 1 ? ' ' : ''); return r; }).concat(c.fixed);
    };

    const measure = () => {
      W = root.clientWidth;
      if (!W) return;
      unit = 1 / (window.devicePixelRatio || 1);
      const cols = COLUMNS.find(([min]) => W >= min)[1], rows = Math.ceil(cells.length / cols);
      const alone = cols === 2;
      const thin = alone ? W / 2 : clamp(W * 0.12, 108, 170), wide = alone ? W : W - thin * (cols - 1);
      const side = wide >= 560;
      root.classList.toggle('is-small', !side);
      const low = alone ? 64 : 80;
      const textW = side ? Math.round(wide * 0.58) : wide, band = Math.round(clamp(wide * 0.46, 150, 220));
      let tall = 0;
      for (const c of stories) {
        c.text.style.cssText = `width:${textW}px`;
        breakLines(c);
        tall = Math.max(tall, c.text.offsetHeight + (side ? 0 : band));
      }
      tall = Math.ceil(side ? Math.max(tall, ROOM_MIN) : tall);
      H = tall + low * (rows - 1);
      root.style.height = H + 2 + 'px';
      const at = (i) => [i % cols, Math.floor(i / cols)];
      rest = cells.map((c, i) => { const [x, y] = at(i); return [x * W / cols, y * H / rows, W / cols, H / rows]; });
      for (const c of stories) {
        const [cx, cy] = at(c.i);
        c.plan = cells.map((_, i) => {
          const [x, y] = at(i);
          const ry = y * low + (y > cy ? tall - low : 0), rh = y === cy ? tall : low;
          if (alone) return y === cy ? [(x - cx) * (x > cx ? W : W / 2), ry, x === cx ? W : W / 2, rh] : [x * W / 2, ry, W / 2, rh];
          return [x * thin + (x > cx ? wide - thin : 0), ry, x === cx ? wide : thin, rh];
        });
        // The text stays where the logo was, so the logo never crosses the photo.
        const first = side ? cx < cols / 2 : cy < rows / 2;
        const [, , w, h] = c.plan[c.i];
        c.way = side ? [first ? 1 : -1, 0] : [0, first ? 1 : -1];
        c.scene.style.width = w + 2 + 'px';
        c.scene.style.height = h + 2 + 'px';
        const textH = side ? h : h - band;
        c.text.style.cssText = `width:${textW}px;height:${textH}px;left:${side && !first ? w - textW : 0}px;top:${side || first ? 0 : band}px`;
        c.photo.style.cssText = side ? `top:0;height:100%;width:${w - textW + (first ? 2 : 0)}px;left:${first ? textW : 0}px` : `left:0;width:100%;height:${band + (first ? 2 : 0)}px;top:${first ? textH : 0}px`;
        const pad = parseFloat(getComputedStyle(c.text).paddingLeft);
        c.home = [(side && !first ? w - textW : 0) + pad, (side || first ? 0 : band) + pad];
      }
      for (const c of cells) {
        const lw = c.logo.offsetWidth, lh = c.logo.offsetHeight;
        // Where the logo and its mark sit in a box: [left, top, scale, mark right, mark top].
        const sit = ([, , w, h]) => {
          const k = Math.min(1, (w - 44) / lw, (h - 40) / lh);
          const inset = clamp(Math.min(w * 0.13, h * 0.17), 11, 20);
          return [(w - lw * k) / 2, (h - lh * k) / 2, k, inset, inset];
        };
        c.sit = sit(rest[c.i]);
        c.sits = stories.map((s) => s === c ? [...c.home, 1, 36, 36] : sit(s.plan[c.i]));
      }
      paint();
    };

    const snap = (v) => Math.round(v / unit) * unit;
    const paint = () => {
      let sum = 0;
      for (const c of stories) sum += c.k = glide(clamp(c.t * 1.15));
      sum = Math.max(1, sum);
      for (const c of cells) {
        const r = rest[c.i], box = [...r], sit = [...c.sit];
        // One weight moves the rules, the logos and the marks: nothing catches up with anything.
        stories.forEach((s, n) => {
          const k = s.k / sum;
          for (let i = 0; i < 4; i++) box[i] += (s.plan[c.i][i] - r[i]) * k;
          for (let i = 0; i < 5; i++) sit[i] += (c.sits[n][i] - c.sit[i]) * k;
        });
        c.now = box;
        const [x, y, w, h] = box, [left, top, k, mx, my] = sit;
        const X = snap(x) - 1, Y = snap(y) - 1, R = snap(x + w), B = snap(y + h);
        c.el.style.transform = `translate(${X}px,${Y}px)`;
        c.el.style.width = R - X + 'px';
        c.el.style.height = B - Y + 'px';
        const place = `translate(${x + left - X}px,${y + top - Y}px) scale(${k})`;
        c.logo.style.transform = place;
        if (!c.room) continue;
        const t = c.t, lit = t > 0 || c.ink > 0;
        c.el.classList.toggle('is-lit', lit);
        const turn = `rotate(${135 * c.k + 90 * c.ink * (1 - c.k)}deg)`, chip = out((t - 0.45) / 0.4);
        c.mark.style.transform = `translate(${R - X - mx}px,${my}px)`;
        for (const b of c.bars) b.style.transform = turn;
        const cover = clamp(t / 0.4), told = cover < 0.5 ? 4 * cover ** 3 : 1 - (2 - 2 * cover) ** 3 / 2;
        const fill = 1 - (1 - told) * (1 - c.ink);
        const edge = (1 - fill) * (B - Y);
        c.bars[1].style.clipPath = `inset(${clamp(edge - my + 18, 0, 36)}px 0 0 0)`;
        c.chip.style.transform = `scale(${chip})`;
        if (!lit) continue;
        const p = c.plan[c.i];
        c.room.style.clipPath = `inset(${edge}px 0 0 0)`;
        c.scene.style.transform = `translate(${p[0] - 1 - X}px,${p[1] - 1 - Y}px)`;
        c.twin.style.transform = place;
        c.photo.style.clipPath = `inset(${100 * (1 - told)}% 0 0 0)`;
        const far = 1 - glide(clamp(t * 1.02));
        c.img.style.transform = `translate(${-c.way[0] * 9 * far}%,${-c.way[1] * 9 * far}%) scale(${1 + 0.18 * far})`;
        const wide = clamp((w / p[2] - 0.93) / 0.065);
        c.rise.forEach((n, i) => { n.style.transform = `translateY(${112 * (1 - wide * out((t - 0.56 - i * 0.022) / 0.3))}%)`; });
      }
    };

    const inside = (b, [x, y]) => x >= b[0] && y >= b[1] && x < b[0] + b[2] && y < b[1] + b[3];
    const look = () => {
      if (!pointer) return null;
      // Mid-move, a logo takes the ink only if the pointer is on it now and still will be at the end.
      return stories.find((c) => inside(c.now, pointer) && inside(open ? open.plan[c.i] : rest[c.i], pointer)) || null;
    };
    const step = (dt) => {
      const pace = paceOf(root), calm = reduceMotion || pace === 0;
      let busy = false;
      hot = look();
      for (const c of stories) {
        if (c.t !== c.goal) {
          const dir = c.goal > c.t ? 1 : -1;
          if (calm) { c.t = c.goal; c.v = 0; } else {
            if ((c.t === 0 || c.t === 1) && c.v === 0) c.v = dir;
            c.v += (dir - c.v) * (1 - Math.exp(-dt / (70 * pace)));
            c.t = clamp(c.t + c.v * dt / (DURATION * pace));
            if (c.t === c.goal) c.v = 0;
            busy = busy || c.t !== c.goal;
          }
        }
        // An open story keeps the ink it was given, so the two fills never cross.
        const want = c === open ? c.ink : c === hot || c === focused ? 1 : 0;
        c.ink += (want - c.ink) * (calm ? 1 : 1 - Math.exp((-dt * 4.5) / (INK * pace)));
        if (Math.abs(want - c.ink) < 0.004) c.ink = want; else busy = true;
      }
      paint();
      if (follow) {
        const { c, from, by, k } = follow;
        scrollTo({ top: from + by * clamp((c.k - k) / (1 - k || 1)), behavior: 'instant' });
        if (c.t === 1) drop();
      }
      return busy || look() !== hot;
    };
    const loop = (now) => { const dt = Math.min(40, now - last || 16); last = now; frame = step(dt) ? requestAnimationFrame(loop) : 0; };
    const run = () => { if (!frame) { last = 0; frame = requestAnimationFrame((n) => { last = n - 16; loop(n); }); } };

    // The page follows on the clock of the story, so both read as one movement.
    const reveal = (c) => {
      const p = c.plan[c.i], box = root.getBoundingClientRect(), k = box.width / root.offsetWidth || 1;
      const top = box.top + p[1] * k, bottom = top + p[3] * k, gap = 16;
      if (top > -HIDDEN && bottom < innerHeight + HIDDEN) return;
      const by = bottom - top + gap * 2 > innerHeight || top < gap ? top - gap : bottom - innerHeight + gap;
      follow = { c, from: scrollY, by, k: c.k };
    };
    const drop = () => { follow = null; };
    const show = (c) => {
      if (c === open) return;
      open = c;
      drop();
      // The wall moves under a still pointer: wait for it to move again.
      pointer = null;
      for (const s of stories) {
        const on = s === c;
        s.goal = on ? 1 : 0;
        s.room.inert = !on;
        s.el.classList.toggle('is-open', on);
        s.button.setAttribute('aria-expanded', on);
      }
      if (c) reveal(c);
      run();
    };

    for (const c of stories) c.button.addEventListener('click', () => show(c === open ? null : c), { signal });
    root.addEventListener('pointermove', (ev) => {
      if (ev.pointerType !== 'mouse') return;
      const b = root.getBoundingClientRect(), k = b.width / root.offsetWidth || 1;
      pointer = [(ev.clientX - b.left) / k - 1, (ev.clientY - b.top) / k - 1];
      if (look() !== hot) run();
    }, { signal });
    root.addEventListener('pointerleave', () => { pointer = null; run(); }, { signal });
    for (const type of ['wheel', 'touchmove']) addEventListener(type, drop, { signal, passive: true });
    root.addEventListener('focusin', (ev) => { focused = stories.find((c) => c.button === ev.target && ev.target.matches(':focus-visible')) || null; run(); }, { signal });
    root.addEventListener('focusout', () => { focused = null; run(); }, { signal });
    root.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && open) {
        const { button, room } = open;
        ev.preventDefault();
        if (room.contains(document.activeElement)) button.focus();
        show(null);
        return;
      }
      const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
      const from = stories.findIndex((c) => c.button === ev.target);
      if (!dir || from < 0) return;
      ev.preventDefault();
      const next = stories[(from + dir + stories.length) % stories.length];
      next.button.focus({ preventScroll: !!open });
      if (open) show(next);
    }, { signal });

    const watch = new ResizeObserver(() => { if (root.clientWidth !== W) measure(); });
    measure();
    watch.observe(root);
    // A logo in an img has no size before it loads
    for (const c of cells) {
      const img = c.logo.querySelector('img');
      if (img && !img.complete) img.addEventListener('load', measure, { signal, once: true });
    }
    if (document.fonts?.status === 'loading') document.fonts.ready.then(() => { if (!signal.aborted) measure(); });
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
