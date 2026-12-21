// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Section Scallop
// The section comes in under an awning: a row of half-circles on its top edge flattens, all
// together, into a straight edge once the section's top has come up to TO. Scroll back up and the
// bumps round out again. A last section the page can't bring up that far (a footer) is flat at the
// bottom of the page. The edge follows the scroll with a little give (GLIDE), and the script writes
// how round the bumps are, 1 to 0, in --kz-section-scallop-k on the section. Reduced motion, or the
// site's pace at 0: the bumps stay round. The figures you can tune are the constants below; the
// colours and the depth are in the CSS.
(() => {
  const SELECTOR = '.kodza-section-scallop';
  const ROUND = 2; // each bump is this many times as wide as it is deep: 2 draws exact half-circles
  const MIN_BUMPS = 4; // never fewer bumps than this across the section, however narrow
  const FROM = 1; // the bumps are all round while the section's top is below this share of the screen…
  const TO = 0.2; // …and flat once its top is above this one
  const GLIDE = 0.16; // how much of the way the edge catches up with the scroll each frame
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // The row at k (1 round, 0 flat) in a box W by D: a whole number of bumps fills the width
  // exactly, each one half an ellipse whose height goes from D to nothing
  const shape = (k, W, D) => {
    const n = Math.max(MIN_BUMPS, Math.round(W / (ROUND * D)));
    const rx = W / n / 2;
    const ry = Math.max(D * k, 0.01).toFixed(2);
    let d = `M0 ${D}`;
    for (let i = 1; i <= n; i++) d += ` A${rx.toFixed(2)} ${ry} 0 0 1 ${(i * 2 * rx).toFixed(2)} ${D}`;
    return `${d} Z`;
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, the observer and the frame stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const edge = root.querySelector(`${SELECTOR}__edge`);
    const path = edge?.querySelector('path');
    if (!path) return;
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    let W = 0;
    let D = 0;
    let target = 1; // how round the bumps should be where the page is now, 1 to 0…
    let shown = 1; // …and how round they are
    let frame = 0;
    let last = 0;
    // The edge is drawn in its own pixels, measured again whenever the section changes size
    const layout = () => {
      W = edge.clientWidth;
      D = edge.clientHeight;
      edge.setAttribute('viewBox', `0 0 ${W} ${D}`);
    };
    const render = () => {
      if (!W || !D) return;
      path.setAttribute('d', shape(shown, W, D));
      root.style.setProperty('--kz-section-scallop-k', shown.toFixed(4));
    };
    const resized = new ResizeObserver(() => {
      layout();
      render();
    });
    resized.observe(root);
    signal.addEventListener('abort', () => resized.disconnect());
    layout();
    if (still) {
      render();
      return;
    }
    const measure = () => {
      const screen = window.innerHeight;
      const top = root.getBoundingClientRect().top;
      // Where its top stops once the page can't scroll any further: lower than TO, it lands there
      const page = document.documentElement;
      const end = top + window.scrollY - (page.scrollHeight - page.clientHeight);
      const span = Math.max(screen * FROM - Math.max(screen * TO, end), 1);
      const p = Math.min(Math.max((screen * FROM - top) / span, 0), 1);
      target = 1 - p * p * (3 - 2 * p); // it starts and ends softly
    };
    // The edge catches up GLIDE of the way each 60th of a second (more slowly at a slower pace)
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
    // The page above can still move once its images and fonts are in
    if (document.readyState !== 'complete') window.addEventListener('load', follow, { once: true, signal });
    document.fonts?.ready.then(() => signal.aborted || follow());
    signal.addEventListener('abort', () => cancelAnimationFrame(frame));
    // On load, the edge is already where the page puts it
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
