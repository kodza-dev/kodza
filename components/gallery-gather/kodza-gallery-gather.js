// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Gallery Gather
// Nine pictures in the order of a three by three grid. While the section is pinned and its track
// scrolls by, the fifth, full screen at first, shrinks into the middle cell and gets its corners,
// while the four pictures beside it, then the four corners, slide in from the edges of the screen
// to their cells. The grid cells keep the screen's shape, so the middle picture shrinks without
// changing its crop. Everything follows the scroll with a little give (GLIDE). Reduced motion, the
// site's pace at 0, or not nine pictures: nothing is pinned and the grid stands as it ends. The
// figures you can tune are the constants below; the gaps, corners and colours are in the CSS.
(() => {
  const SELECTOR = '.kodza-gallery-gather';
  const SHRINK = [0.04, 0.7]; // the share of the pass over which the middle picture shrinks
  const SIDES = [0.18, 0.74]; // …the four pictures beside it come in
  const CORNERS = [0.32, 0.86]; // …and the four corners
  const TRAVEL = 0.35; // how far out the pictures start, as a share of the screen
  const ROOM = 56; // the space kept above and below the grid, in px, for the caption
  const GLIDE = 0.16; // how much of the way the pictures catch up with the scroll each frame
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
  const smooth = (t) => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;
  const span = (p, [a, b]) => smooth(clamp01((p - a) / (b - a)));

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, the observer and the frame stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const track = root.querySelector(`${SELECTOR}__track`);
    const stage = root.querySelector(`${SELECTOR}__stage`);
    const caption = root.querySelector(`${SELECTOR}__caption`);
    const figures = [...root.querySelectorAll(`${SELECTOR}__cell`)];
    if (!track || !stage || figures.length !== 9) return;
    const pace = paceOf(root);
    if (reduceMotion || !pace) return; // the still path: the grid, as the CSS lays it out

    const cells = figures.map((el, i) => ({ el, gx: (i % 3) - 1, gy: Math.floor(i / 3) - 1 }));
    const centre = cells[4];
    centre.el.classList.add('is-centre');
    root.classList.add('is-live');

    let geo = null;
    // Each cell is laid out at its final size, centred: the scroll only moves and scales it
    const layout = () => {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (!W || !H) return;
      const look = getComputedStyle(stage);
      const gap = parseFloat(look.columnGap) || 0;
      const edge = caption ? caption.offsetLeft : 16;
      const radius = parseFloat(getComputedStyle(cells[0].el).borderTopLeftRadius) || 0;
      const cw = Math.max(Math.min((W - 2 * edge - 2 * gap) / 3, ((H - 2 * ROOM - 2 * gap) / 3) * (W / H)), 1);
      const ch = (cw * H) / W;
      geo = { W, H, cw, ch, gap, radius, s: cw / W };
      cells.forEach((c) => {
        const w = c === centre ? W : cw;
        const h = c === centre ? H : ch;
        c.el.style.width = `${w.toFixed(2)}px`;
        c.el.style.height = `${h.toFixed(2)}px`;
        c.el.style.left = `${((W - w) / 2).toFixed(2)}px`;
        c.el.style.top = `${((H - h) / 2).toFixed(2)}px`;
      });
    };
    const render = (p) => {
      if (!geo) return;
      const { W, H, cw, ch, gap, radius, s } = geo;
      const e = span(p, SHRINK);
      const k = mix(1, s, e);
      centre.el.style.transform = k < 1 ? `scale(${k.toFixed(5)})` : '';
      // The corners are drawn before the scale, so they are drawn bigger to look right after it
      centre.el.style.borderRadius = `${(mix(0, radius, e) / k).toFixed(2)}px`;
      // The others sit one gap away from the middle picture as it is now, plus what is left of
      // their way in
      const hx = (k * W) / 2 + gap + cw / 2;
      const hy = (k * H) / 2 + gap + ch / 2;
      cells.forEach((c) => {
        if (c === centre) return;
        const f = span(p, c.gx && c.gy ? CORNERS : SIDES);
        const x = c.gx * (hx + W * TRAVEL * (1 - f));
        const y = c.gy * (hy + H * TRAVEL * (1 - f));
        c.el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
      });
    };

    let target = 0; // how far through the pass the page is, 0 to 1…
    let shown = 0; // …and how far the pictures are
    let frame = 0;
    let last = 0;
    const resized = new ResizeObserver(() => {
      layout();
      render(shown);
    });
    resized.observe(stage);
    signal.addEventListener('abort', () => resized.disconnect());
    const measure = () => {
      const box = track.getBoundingClientRect();
      target = clamp01(-box.top / Math.max(box.height - stage.clientHeight, 1));
    };
    // The pictures catch up GLIDE of the way each 60th of a second (more slowly at a slower pace)
    const tick = (now) => {
      const dt = last ? Math.min(now - last, 64) : 1000 / 60;
      last = now;
      shown += (target - shown) * (1 - (1 - GLIDE) ** (dt / (1000 / 60) / pace));
      if (Math.abs(target - shown) < 0.0005) {
        shown = target;
        frame = 0;
        last = 0;
      } else frame = requestAnimationFrame(tick);
      render(shown);
    };
    const follow = () => {
      measure();
      if (!frame) frame = requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', follow, { passive: true, signal });
    window.addEventListener('resize', follow, { passive: true, signal });
    if (document.readyState !== 'complete') window.addEventListener('load', follow, { once: true, signal });
    signal.addEventListener('abort', () => cancelAnimationFrame(frame));
    // On load, the pictures are already where the page puts them
    layout();
    measure();
    shown = target;
    render(shown);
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
