// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — True Size
// One button puts the products of a range at the same scale, side by side, and back. The move is a
// single value from 0 (the photos) to 1 (true size), so a click halfway turns it around.
// Settings: data-height on each product and on the person, the variables of the CSS, the constants below.
(() => {
  const SELECTOR = '.kodza-true-size';
  const DURATION = 1300; // ms, one way
  const MEASURES_FROM = 0.74; // when the heights and the person's line start to show, 0 to 1
  const HEADROOM = 46; // px kept above the tallest, for its height
  const AIR = 10; // px between two products on a phone
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const mix = (a, b, w) => a + (b - a) * w;
  const part = (t, from, to) => clamp((t - from) / (to - from), 0, 1);
  const out = (t) => 1 - Math.pow(1 - t, 4);
  const glide = (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let low = 0, high = 1, u = x;
    for (let i = 0; i < 22; i++) {
      u = (low + high) / 2;
      const at = 3 * (1 - u) * (1 - u) * u * 0.7 + 3 * (1 - u) * u * u * 0.2 + u * u * u;
      if (at < x) low = u; else high = u;
    }
    return 3 * (1 - u) * u * u + u * u * u;
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace;
    const range = root.querySelector('.kodza-true-size__range');
    const toggle = root.querySelector('.kodza-true-size__toggle');
    const person = root.querySelector('.kodza-true-size__person');
    const personSize = person ? parseFloat(person.dataset.height) : 0;
    const items = [...range.querySelectorAll('.kodza-true-size__item')].map((item) => {
      const [wall, line] = ['wall', 'line'].map((name) => {
        const el = document.createElement('li');
        el.className = `kodza-true-size__${name}`;
        el.setAttribute('aria-hidden', 'true');
        return el;
      });
      range.prepend(wall, line);
      const height = item.querySelector('.kodza-true-size__height');
      const link = item.querySelector('.kodza-true-size__link');
      return {
        item, wall, line, link, height,
        stage: item.querySelector('.kodza-true-size__stage'),
        photo: item.querySelector('.kodza-true-size__photo'),
        label: item.querySelector('.kodza-true-size__label'),
        lines: [...item.querySelectorAll('.kodza-true-size__name, .kodza-true-size__price')],
        size: parseFloat(item.dataset.height || height.textContent),
      };
    });

    let t = 0, speed = 0, goal = 0, frame = 0, last = 0, plan = null;

    const fitToggle = () => {
      const words = toggle.children;
      words[goal].removeAttribute('aria-hidden');
      words[1 - goal].setAttribute('aria-hidden', 'true');
      toggle.style.setProperty('--kz-true-size-toggle', `${words[goal].offsetWidth}px`);
    };

    function settle() {
      range.classList.remove('is-live');
      range.style.height = '';
      for (const it of items) {
        for (const el of [it.wall, it.line, it.link, it.stage, it.photo, it.label, it.height, it.height.firstElementChild, ...it.lines]) el.removeAttribute('style');
      }
      if (person) {
        person.removeAttribute('style');
        person.firstElementChild.firstElementChild.removeAttribute('style');
      }
    }

    function measure() {
      settle();
      const base = range.getBoundingClientRect();
      const zoom = base.width / range.offsetWidth || 1;
      const floor = parseFloat(getComputedStyle(range).getPropertyValue('--kz-true-size-floor'));
      const radius = parseFloat(getComputedStyle(items[0].stage).borderTopLeftRadius) || 0;
      const box = (el) => {
        const r = el.getBoundingClientRect();
        return { x: (r.left - base.left) / zoom, y: (r.top - base.top) / zoom, w: r.width / zoom, h: r.height / zoom };
      };
      const width = base.width / zoom, height = base.height / zoom;
      const cards = items.map((it) => ({ it, stage: box(it.stage), label: box(it.label), photo: box(it.photo) }));
      const labelRoom = cards[0].label.y + cards[0].label.h - cards[0].stage.y - cards[0].stage.h;
      const wall = height - labelRoom;
      const oneRow = cards.every((c) => Math.abs(c.stage.y - cards[0].stage.y) < 2);
      for (const c of cards) {
        const nw = c.it.photo.naturalWidth || c.it.photo.getAttribute('width');
        const nh = c.it.photo.naturalHeight || c.it.photo.getAttribute('height');
        c.ratio = nw && nh ? nw / nh : 1;
        c.rest = Math.min(c.photo.h, c.photo.w / c.ratio);
        c.wide = c.it.size * c.ratio;
        // At rest the browser paints the picture on whole pixels: start from those.
        const edge = (value, from) => (Math.round(from + value * zoom) - from) / zoom;
        const middle = c.photo.x + c.photo.w / 2, foot = c.photo.y + c.photo.h;
        const x = edge(middle - (c.rest * c.ratio) / 2, base.left), y = edge(foot - c.rest, base.top);
        c.pic = { x, w: edge(middle + (c.rest * c.ratio) / 2, base.left) - x, sink: edge(foot, base.top) - foot };
        c.rest = edge(foot, base.top) - y;
      }
      const tallest = Math.max(personSize, ...cards.map((c) => c.it.size));
      let scale = (wall - floor - HEADROOM) / tallest;
      const order = [...cards].sort((a, b) => a.stage.x - b.stage.x || a.stage.y - b.stage.y);
      if (oneRow) {
        scale = Math.min(scale, ...cards.map((c) => (c.stage.w * 0.94) / c.wide));
        order.forEach((c, i) => {
          const from = i ? (order[i - 1].stage.x + order[i - 1].stage.w + c.stage.x) / 2 : 0;
          const to = i < order.length - 1 ? (c.stage.x + c.stage.w + order[i + 1].stage.x) / 2 : width;
          Object.assign(c, { from: Math.round(from), to: Math.round(to), center: c.pic.x + c.pic.w / 2, labelX: c.label.x, labelW: c.label.w });
        });
      } else {
        const least = Math.min(56, width / order.length);
        const slots = (s) => order.map((c) => Math.max(least, c.wide * s + AIR));
        while (slots(scale).reduce((a, b) => a + b, 0) > width && scale > 0.01) scale *= 0.985;
        const sizes = slots(scale);
        const spare = (width - sizes.reduce((a, b) => a + b, 0)) / order.length;
        let x = 0;
        order.forEach((c, i) => {
          const w = sizes[i] + spare;
          Object.assign(c, { from: Math.round(x), to: Math.round(x + w), center: x + w / 2, labelX: x, labelW: w });
          x += w;
        });
      }
      const same = (a, b) => Math.abs(a - b) < 2;
      const rows = [...new Set(cards.map((c) => Math.round(c.stage.y)))].map((y) => cards.filter((c) => same(c.stage.y, y)));
      rows.forEach((row, r) => row.forEach((c, i) => {
        const above = rows[r - 1], below = rows[r + 1];
        const top = above ? Math.round((above[0].stage.y + above[0].stage.h + c.stage.y) / 2) : 0;
        const bottom = below ? Math.round((c.stage.y + c.stage.h + below[0].stage.y) / 2) : wall;
        const x = i ? Math.round((row[i - 1].stage.x + row[i - 1].stage.w + c.stage.x) / 2) : 0;
        const right = i < row.length - 1 ? Math.round((c.stage.x + c.stage.w + row[i + 1].stage.x) / 2) : width;
        c.wall = { x, y: top, right, bottom };
        c.corners = [!above && !i, !above && i === row.length - 1, !below && i === row.length - 1, !below && !i];
      }));
      order.forEach((c) => {
        c.real = c.it.size * scale;
        c.markW = c.it.height.offsetWidth;
      });
      plan = { cards, wall, height, floor, radius, scale, oneRow, labelRoom, labelGap: cards[0].label.y - cards[0].stage.y - cards[0].stage.h };
    }

    function paint() {
      if (t <= 0) { settle(); return; }
      const { cards, wall, height, floor, radius, scale, oneRow, labelRoom, labelGap } = plan;
      const w = glide(part(t, 0, 0.86));
      const slide = oneRow ? w : glide(part(t, 0, 0.72));
      const drop = oneRow ? w : glide(part(t, 0.16, 0.86));
      const close = oneRow ? w : glide(part(t, 0, 0.5));
      const shown = out(part(t, MEASURES_FROM, 1));
      range.classList.add('is-live');
      range.style.height = `${height}px`;
      for (const c of cards) {
        const { it, stage } = c;
        const x = mix(stage.x, c.from, slide), right = mix(stage.x + stage.w, c.to, slide);
        const ground = mix(stage.y + stage.h - floor, wall - floor, drop);
        const left = mix(stage.x, c.wall.x, close), top = mix(stage.y, c.wall.y, close);
        const end = mix(stage.x + stage.w, c.wall.right, close), under = mix(stage.y + stage.h, c.wall.bottom, close);
        it.wall.style.left = `${left}px`;
        it.wall.style.top = `${top}px`;
        it.wall.style.width = `${end - left}px`;
        it.wall.style.height = `${under - top}px`;
        it.wall.style.borderRadius = c.corners.map((outer) => `${outer ? radius : radius * (1 - close)}px`).join(' ');
        it.line.style.left = `${left}px`;
        it.line.style.width = `${end - left}px`;
        it.line.style.top = `${ground}px`;
        it.link.style.left = `${x}px`;
        it.link.style.top = '0';
        it.link.style.width = `${right - x}px`;
        it.link.style.height = `${height}px`;
        it.stage.style.height = `${ground + floor}px`;
        const center = mix(c.pic.x + c.pic.w / 2, c.center, slide);
        const size = c.rest * Math.pow(c.real / c.rest, w);
        it.photo.style.objectFit = 'fill';
        it.photo.style.width = `${c.pic.w}px`;
        it.photo.style.height = `${c.rest}px`;
        it.photo.style.left = `${center - x - c.pic.w / 2}px`;
        it.photo.style.bottom = `${floor - c.pic.sink}px`;
        it.photo.style.transform = `scale(${size / c.rest})`;
        it.height.style.visibility = shown > 0 ? 'visible' : 'hidden';
        it.height.style.left = `${Math.round(c.center - c.markW / 2) - x}px`;
        it.height.style.bottom = `${Math.round(floor + c.real + 8)}px`;
        it.height.firstElementChild.style.transform = `translateY(${(1 - shown) * 110}%)`;
        it.label.style.position = 'absolute';
        it.label.style.margin = '0';
        it.label.style.top = `${(w > 0.5 ? wall : stage.y + stage.h) + labelGap}px`;
        if (oneRow) {
          it.label.style.left = `${c.label.x - x}px`;
          it.label.style.width = `${c.label.w}px`;
        } else {
          const arrived = w > 0.5;
          it.label.style.left = `${(arrived ? c.labelX : c.label.x) - x}px`;
          it.label.style.width = arrived ? `${c.labelW}px` : `${c.label.w}px`;
          it.label.style.textAlign = arrived ? 'center' : '';
          it.lines.forEach((line) => { line.style.marginInline = arrived ? 'auto' : ''; });
          const away = arrived ? 1 - out(part(t, 0.66, 0.96)) : glide(part(t, 0, 0.34));
          it.lines.forEach((line) => { line.style.transform = `translateY(${away * 210}%)`; });
        }
      }
      if (person) {
        person.style.visibility = shown > 0 ? 'visible' : 'hidden';
        person.style.top = `${Math.round(wall - floor - personSize * scale)}px`;
        person.style.setProperty('--kz-true-size-drawn', shown);
        person.firstElementChild.firstElementChild.style.transform = `translateY(${(1 - shown) * 110}%)`;
      }
    }

    function step(dt) {
      const want = goal ? 1 : -1;
      speed += (want - speed) * (1 - Math.exp(-dt / (70 * pace)));
      t = clamp(t + (speed * dt) / (DURATION * pace), 0, 1);
      if (t === goal) speed = 0;
      paint();
      return t !== goal;
    }
    function tick(now) {
      const dt = Math.min(40, now - last);
      last = now;
      frame = step(dt) ? requestAnimationFrame(tick) : 0;
    }
    function go(next) {
      goal = next;
      root.classList.toggle('is-true', Boolean(goal));
      fitToggle();
      if (t === 0) measure();
      if (still) {
        cancelAnimationFrame(frame);
        frame = speed = 0;
        t = goal;
        paint();
        return;
      }
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }

    toggle.addEventListener('click', () => go(goal ? 0 : 1), { signal });
    items.forEach((it) => it.photo.addEventListener('load', () => {
      if (t > 0) { measure(); paint(); }
    }, { signal }));
    let seen = range.offsetWidth;
    const watcher = new ResizeObserver(() => {
      if (range.offsetWidth === seen) return;
      seen = range.offsetWidth;
      fitToggle();
      if (t > 0) { measure(); paint(); }
    });
    watcher.observe(range);
    fitToggle();
    document.fonts?.ready.then(() => { if (!signal.aborted) fitToggle(); });

    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
    });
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
