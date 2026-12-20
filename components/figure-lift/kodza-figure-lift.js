// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Figure Lift
// The figure a sentence ends on flies, as you scroll, to where the next section shows it big: a
// copy of it is drawn between the two places, its position and size following the scroll.
// When the flight starts and ends is set just below; the look is in the --kz-figure-lift-*
// variables of component.css.
(() => {
  const SELECTOR = '[data-kodza-figure-lift]';
  // The flight starts when the figure in the sentence has risen to this height of the screen
  // (0 is the top, 1 the bottom)…
  const START = 0.6;
  // …and it lands when the big figure reaches this one
  const END = 0.32;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const clamp = (value) => Math.min(1, Math.max(0, value));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const source = root.querySelector('.kodza-figure-lift__source');
    const figure = root.querySelector('.kodza-figure-lift__figure');
    root.querySelectorAll('.kodza-figure-lift__bar').forEach((bar, i) => bar.style.setProperty('--kz-figure-lift-i', i));
    if (!source || !figure || still) {
      root.classList.add('is-landed');
      return;
    }

    const flyer = document.createElement('span');
    flyer.className = 'kodza-figure-lift__flyer';
    flyer.setAttribute('aria-hidden', 'true');
    flyer.textContent = figure.textContent.trim();
    root.append(flyer);

    let from;
    let to;
    let start = 0;
    let end = 1;
    let frame = 0;

    // Positions inside the root, in its own pixels: a parent scaled by a transform does not shift them
    const measure = () => {
      const box = root.getBoundingClientRect();
      const scale = box.width / root.offsetWidth || 1;
      const a = source.getBoundingClientRect();
      const b = figure.getBoundingClientRect();
      from = { x: (a.left - box.left) / scale, y: (a.top - box.top) / scale, size: a.height / b.height };
      to = { x: (b.left - box.left) / scale, y: (b.top - box.top) / scale };
      start = a.top + window.scrollY - window.innerHeight * START;
      // A page that ends right after the big figure may not scroll that far: it lands at the bottom then
      const bottom = document.documentElement.scrollHeight - window.innerHeight;
      end = Math.max(start + 1, Math.min(b.top + window.scrollY - window.innerHeight * END, bottom));
    };

    const draw = () => {
      frame = 0;
      const p = clamp((window.scrollY - start) / (end - start));
      const e = ease(p);
      root.classList.toggle('is-lifted', p > 0);
      root.classList.toggle('is-live', p > 0 && p < 1);
      root.classList.toggle('is-landed', p >= 1);
      const x = from.x + (to.x - from.x) * e;
      const y = from.y + (to.y - from.y) * e;
      const size = from.size + (1 - from.size) * e;
      flyer.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${size.toFixed(4)})`;
    };

    const refresh = () => {
      measure();
      draw();
    };

    refresh();
    window.addEventListener('scroll', () => {
      if (!frame) frame = requestAnimationFrame(draw);
    }, { passive: true, signal });
    window.addEventListener('resize', refresh, { signal });
    const resize = new ResizeObserver(refresh);
    resize.observe(root);
    document.fonts?.ready.then(() => {
      if (!signal.aborted) refresh();
    });
    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      flyer.remove();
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
