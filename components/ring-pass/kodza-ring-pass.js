// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Ring Pass
// A pinned chapter that rings pass through. While its track scrolls by, ink and paper rings are
// born one after another at the bottom centre of the screen and grow at the same pace, so their
// bands keep one width; the last one is ink, fills the screen by END and carries on as the next
// section. A copy of the text in the ring colour is cut to the ink rings, so every letter turns at
// a ring's edge. The rings follow the scroll with a little give (GLIDE). Reduced motion, or the
// site's pace at 0: nothing is pinned and the rings stay halfway. The figures you can tune are the
// constants below; the colours and the length of the pass are in the CSS.
(() => {
  const SELECTOR = '.kodza-ring-pass';
  const RINGS = 9; // how many rings pass (made odd if it is not, so the last one is ink)
  const STEP = 0.07; // the share of the pass between two rings being born
  const END = 0.9; // the share of the pass at which the last ring fills the screen
  const SEED = 0.11; // the first ring's size at the start, as a share of the screen's smaller side
  const HOLD = 0.5; // where the rings stay with no motion: halfway
  const GLIDE = 0.16; // how much of the way the rings catch up with the scroll each frame
  const SVGNS = 'http://www.w3.org/2000/svg';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, the observer and the frame stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const track = root.querySelector(`${SELECTOR}__track`);
    const stage = root.querySelector(`${SELECTOR}__stage`);
    const svg = root.querySelector(`${SELECTOR}__rings`);
    const copy = root.querySelector(`${SELECTOR}__copy`);
    if (!track || !stage || !svg || !copy) return;
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const count = RINGS | 1;
    const circles = Array.from({ length: count }, () => svg.appendChild(document.createElementNS(SVGNS, 'circle')));
    // The twin text, for the eye only: readers get the first copy
    const twin = copy.cloneNode(true);
    twin.classList.add(`${SELECTOR.slice(1)}__copy--twin`);
    twin.setAttribute('aria-hidden', 'true');
    twin.inert = true;
    stage.append(twin);
    if (!still) root.classList.add('is-live');

    let geo = null;
    let target = HOLD; // how far through the pass the page is, 0 to 1…
    let shown = HOLD; // …and how far the rings are
    let frame = 0;
    let last = 0;
    // The rings are drawn in the stage's own pixels, measured again whenever it changes size
    const layout = () => {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const far = Math.hypot(W / 2, H) + 2; // past the stage's top corners
      const seed = Math.min(W, H) * SEED;
      geo = { cx: W / 2, cy: H, seed, speed: (far - seed) / (END - (count - 1) * STEP) };
      circles.forEach((c) => {
        c.setAttribute('cx', geo.cx);
        c.setAttribute('cy', geo.cy);
      });
    };
    // Every ring has the same speed and starts STEP later than the one before. A point lies in an
    // ink band when an odd number of rings covers it, so the twin is cut to all of them, even-odd
    const render = () => {
      if (!geo) return;
      const { cx, cy, seed, speed } = geo;
      let cut = '';
      circles.forEach((c, i) => {
        const r = Math.max(0, seed + speed * (shown - i * STEP));
        c.setAttribute('r', r.toFixed(1));
        if (r > 0) cut += `M${(cx - r).toFixed(1)} ${cy}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`;
      });
      twin.style.clipPath = cut ? `path(evenodd, '${cut}')` : 'inset(0 0 100% 0)';
    };
    const resized = new ResizeObserver(() => {
      layout();
      render();
    });
    resized.observe(stage);
    signal.addEventListener('abort', () => resized.disconnect());
    layout();
    if (still) {
      render();
      return;
    }
    const measure = () => {
      const box = track.getBoundingClientRect();
      target = Math.min(Math.max(-box.top / Math.max(box.height - stage.clientHeight, 1), 0), 1);
    };
    // The rings catch up GLIDE of the way each 60th of a second (more slowly at a slower pace)
    const tick = (now) => {
      const dt = last ? Math.min(now - last, 64) : 1000 / 60;
      last = now;
      shown += (target - shown) * (1 - (1 - GLIDE) ** (dt / (1000 / 60) / pace));
      if (Math.abs(target - shown) < 0.0005) {
        shown = target;
        frame = 0;
        last = 0;
      } else frame = requestAnimationFrame(tick);
      render();
    };
    const follow = () => {
      measure();
      if (!frame) frame = requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', follow, { passive: true, signal });
    window.addEventListener('resize', follow, { passive: true, signal });
    if (document.readyState !== 'complete') window.addEventListener('load', follow, { once: true, signal });
    document.fonts?.ready.then(() => signal.aborted || follow());
    signal.addEventListener('abort', () => cancelAnimationFrame(frame));
    // On load, the rings are already where the page puts them
    measure();
    shown = target;
    render();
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
