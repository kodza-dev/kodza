// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Section Arch
// The section comes in through a doorway: a narrow arch on its top edge widens to the screen's
// edges, then lowers into a flat edge once the section's top has come up to TO. Scroll back up and
// the doorway comes back. A last section the page can't bring up that far (a footer) is flat at
// the bottom of the page. The edge follows the scroll with a little give (GLIDE), and the script
// writes how far up the arch is, 1 to 0, in --kz-section-arch-k on the section. Reduced motion, or
// the site's pace at 0: the arch stays up. The figures you can tune are the constants below; the
// colours and the height are in the CSS.
(() => {
  const SELECTOR = '.kodza-section-arch';
  const DOOR = 0.13; // the doorway's half-width at first, as a share of the section's width…
  const DOOR_MIN = 64; // …never narrower than this, in px
  const OPEN = 0.6; // the share of the way spent widening the doorway to the edges…
  const SPREAD = 1.25; // …and past them by this much, so its feet leave through the screen's edges instead of thinning to a notch
  const LOWER = 0.2; // the share of the way after which the arch starts to lower
  const FROM = 1; // the arch is all up while the section's top is below this share of the screen…
  const TO = 0.2; // …and flat once its top is above this one
  const GLIDE = 0.16; // how much of the way the edge catches up with the scroll each frame
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
  const soft = (t) => t * t * (3 - 2 * t);
  // The arch at k (1 all up, 0 flat) in a box W by D. The doorway widens first while it keeps its
  // height, so its top goes from round to a dome wider than the section, cut by its edges; then
  // the dome lowers, as an ellipse, into the flat edge. Its straight sides shorten as it widens: a round top never stands higher than D
  const shape = (k, W, D) => {
    const t = 1 - k;
    const cx = W / 2;
    const narrow = Math.max(DOOR_MIN, W * DOOR);
    const r = narrow + (cx * SPREAD - narrow) * soft(clamp01(t / OPEN));
    const h = D * (1 - soft(clamp01((t - LOWER) / (1 - LOWER))));
    const rise = Math.min(r, h); // the round top's height…
    const base = D - (h - rise); // …standing on sides this high
    const f = (n) => n.toFixed(1);
    return `M0 ${D} L${f(cx - r)} ${D} L${f(cx - r)} ${f(base)} A${f(r)} ${Math.max(rise, 0.01).toFixed(2)} 0 0 1 ${f(cx + r)} ${f(base)} L${f(cx + r)} ${D} L${W} ${D} Z`;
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
    let target = 1; // how far up the edge should be where the page is now, 1 to 0…
    let shown = 1; // …and how far up it is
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
      root.style.setProperty('--kz-section-arch-k', shown.toFixed(4));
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
