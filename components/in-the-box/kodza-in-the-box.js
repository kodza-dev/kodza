// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — In the Box
// Lays the objects out twice, in the box and flat around it, from their size in centimetres, and
// moves them from one to the other on the button.
// Settings: data-box on the root (the inside of the box, width then height). On each object,
// data-size (width, height), data-at (its centre, counted from the centre of the box), data-round
// (the corners of its place in the foam), data-side (left or right of the box, once out) and
// data-row, to share a line with another one. The look and the pace are the CSS variables.
(() => {
  const SELECTOR = '[data-kodza-in-the-box]';
  const WIDE = 1080; // px: from this width the objects lie on both sides of the box, under it otherwise
  const MAX_SCALE = 16; // px for one centimetre, at most
  const AIR = 0.047; // between the box and the objects, in widths of the table
  const PEEK = 4.4; // cm of the lid left in view under an open box, on a wide table
  const GAP = 28; // px between two objects of a line, and between two lines
  const ZOOM = 1.24; // the shut box, on a wide table
  const RESIZE = 950; // ms: the height of the table, when it changes
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const numbers = (text) => (text || '').trim().split(/[\s,]+/).map(Number);
  const vars = (el, values) => Object.entries(values).forEach(([name, value]) => el.style.setProperty(`--${name}`, value));
  const px = (value) => `${value.toFixed(2)}px`;

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const part = (name) => root.querySelector(`.kodza-in-the-box__${name}`);
    const [table, tray, lid, toggle] = ['table', 'tray', 'lid', 'toggle'].map(part);
    if (!table || !tray || !lid || !toggle) return;
    const words = [...toggle.querySelectorAll('.kodza-in-the-box__word')];
    const [boxW, boxH] = numbers(root.dataset.box);
    const lidW = boxW + 0.4;
    const lidH = boxH + 0.4;

    const items = [...root.querySelectorAll('.kodza-in-the-box__item')].map((el, i) => {
      const [w, h] = numbers(el.dataset.size);
      const [x, y] = numbers(el.dataset.at);
      const cut = document.createElement('span');
      cut.className = 'kodza-in-the-box__cut';
      vars(cut, { w, h, x, y, round: parseFloat(el.dataset.round) || 0 });
      tray.append(cut);
      vars(el, { w, h, i });
      return { el, w, h, x, y, name: el.querySelector('.kodza-in-the-box__name'), side: el.dataset.side === 'right' ? 'right' : 'left', row: parseInt(el.dataset.row, 10) };
    });
    if (!items.length) return;
    vars(root, { last: items.length - 1 });
    vars(tray, { w: boxW, h: boxH });
    vars(lid, { w: lidW, h: lidH });
    root.querySelectorAll('.kodza-in-the-box__note').forEach((note) => {
      const [x, y] = numbers(note.dataset.at);
      vars(note, { x, y });
    });

    // The lines of each side, on a wide table: a new line for each object, unless data-row says which
    const lines = { left: [], right: [] };
    items.forEach((item) => {
      const side = lines[item.side];
      const row = item.row > 0 ? item.row - 1 : side.length;
      while (side.length <= row) side.push([]);
      side[row].push(item);
    });

    const cell = (item, cm) => Math.max(item.w * cm, item.label);
    const breadth = (line, cm) => line.reduce((sum, item) => sum + cell(item, cm), 0) + Math.max(0, line.length - 1) * GAP;
    const widest = (side, cm) => Math.max(0, ...side.map((line) => breadth(line, cm)));
    const tallest = (line, cm) => Math.max(0, ...line.map((item) => item.h)) * cm;
    const drop = (line, x, bottom, cm, gap) => line.reduce((left, item) => {
      item.out = [left, bottom - item.h * cm];
      return left + cell(item, cm) + gap;
    }, x);

    function wideTable(width, label) {
      // The scale at which the left side, the box, the right side and the air between them fill the table
      const needs = (scale) => widest(lines.left, scale) + widest(lines.right, scale) + boxW * scale + 2 * AIR * width;
      let [cm, tooBig] = [1, MAX_SCALE];
      if (needs(MAX_SCALE) <= width) cm = MAX_SCALE;
      while (tooBig - cm > 0.01) {
        const middle = (cm + tooBig) / 2;
        if (needs(middle) <= width) cm = middle;
        else tooBig = middle;
      }
      const [left, right] = [widest(lines.left, cm), widest(lines.right, cm)];
      const rows = Math.max(lines.left.length, lines.right.length);
      let bottom = 0;
      for (let n = 0; n < rows; n += 1) {
        const pair = [lines.left[n] || [], lines.right[n] || []];
        bottom += Math.max(...pair.map((line) => tallest(line, cm)));
        drop(pair[0], 0, bottom, cm, GAP);
        drop(pair[1], width - right, bottom, cm, GAP);
        bottom += label + GAP;
      }
      const content = Math.max(bottom - GAP, boxH * cm);
      const cy = content / 2;
      const height = Math.max(content, cy + (boxH / 2) * cm) + 34 + PEEK * cm;
      return { cm, cx: left + (width - left - right) / 2, cy, shut: height, full: height, zoom: ZOOM, lift: height / 2 - cy - 6, lid: [0, height - PEEK * cm + (lidH * cm) / 2 - cy] };
    }

    function narrowTable(width, label) {
      const cm = Math.min(width / lidW, 12);
      const span = lidW * cm;
      const x = (width - span) / 2;
      // Each object on the first line with room for it. The first line of the right side goes
      // above the box, everything else under it.
      const fill = (list) => list.reduce((all, item) => {
        const line = all.find((one) => breadth([...one, item], cm) <= span);
        if (line) line.push(item);
        else all.push([item]);
        return all;
      }, []);
      const share = (line, bottom) => drop(line, x, bottom, cm, line.length > 1 ? (span - breadth(line, cm)) / (line.length - 1) + GAP : 0);
      const [above = [], ...rest] = fill(lines.right.flat());
      const under = fill([...lines.left.flat(), ...rest.flat()]);
      const top = above.length ? tallest(above, cm) + label + GAP : 0;
      share(above, tallest(above, cm));
      const cy = top + (lidH / 2) * cm;
      let bottom = cy + (lidH / 2) * cm + GAP;
      under.forEach((line) => {
        bottom += tallest(line, cm);
        share(line, bottom);
        bottom += label + GAP;
      });
      return { cm, cx: width / 2, cy, shut: lidH * cm + 56 /* room for the shadow */, full: bottom - GAP, zoom: 1, lift: (lidH / 2) * cm + 8 - cy, lid: [width + 48, 0] };
    }

    let open = false;
    let place;
    let sizing;
    const resize = (move) => {
      const from = table.offsetHeight;
      const to = open ? place.full : place.shut;
      sizing?.cancel();
      table.style.height = px(to);
      if (!move || still || Math.abs(from - to) < 1) return;
      const delay = open ? 100 : root.classList.contains('is-quick') ? 0 : 350;
      sizing = table.animate([{ height: px(from) }, { height: px(to) }], { duration: RESIZE * pace, delay: delay * pace, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'backwards' });
    };

    function layout() {
      const width = table.clientWidth;
      if (!width) return;
      items.forEach((item) => { item.label = item.name ? item.name.offsetWidth : 0; });
      const { name } = items[0];
      const label = name ? name.offsetHeight + parseFloat(getComputedStyle(name).marginTop) : 0;
      place = width >= WIDE ? wideTable(width, label) : narrowTable(width, label);
      const { cm, cx, cy } = place;
      root.classList.add('is-still');
      vars(table, { cm: px(cm), cx: px(cx), cy: px(cy), zoom: place.zoom, lift: px(place.lift), 'lid-x': px(place.lid[0]), 'lid-y': px(place.lid[1]) });
      items.forEach(({ el, w, h, x, y, out }) => vars(el, {
        'in-x': px(cx + (x - w / 2) * cm),
        'in-y': px(cy + (y - h / 2) * cm),
        'out-x': px(out[0]),
        'out-y': px(out[1]),
      }));
      resize(false);
      root.offsetWidth; // the new places are taken before the transitions come back
      root.classList.remove('is-still');
    }

    function set(next) {
      // Clicked while things still move: no waiting for the lid or for the others, all turn back at once
      root.classList.toggle('is-quick', table.getAnimations({ subtree: true }).some((one) => one.playState === 'running'));
      open = next;
      root.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      words.forEach((word, n) => {
        if (n === Number(open)) word.removeAttribute('aria-hidden');
        else word.setAttribute('aria-hidden', 'true');
      });
      resize(true);
    }

    root.classList.add('is-ready');
    toggle.setAttribute('aria-expanded', 'false');
    layout();
    toggle.addEventListener('click', () => set(!open), { signal });

    let width = table.clientWidth;
    const watch = new ResizeObserver(() => {
      if (table.clientWidth === width) return;
      width = table.clientWidth;
      layout();
    });
    watch.observe(table);
    document.fonts?.ready.then(() => { if (!signal.aborted) layout(); });
    signal.addEventListener('abort', () => {
      watch.disconnect();
      sizing?.cancel();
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
