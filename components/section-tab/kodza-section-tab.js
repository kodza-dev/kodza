// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Section Tab
// The section comes up like a folder: a tab on its top edge, over the start of the content,
// carries the section's label (its __eyebrow). As the section's top comes up to TO the tab
// flattens and the label comes down to its place over the title; scroll back up and the tab rises
// with the label. A last section the page can't bring up that far (a footer) is flat at the bottom
// of the page. The tab is as wide as its label, follows the scroll with a little give (GLIDE), and
// the script writes how far up it is, 1 to 0, in --kz-section-tab-k on the section. Reduced
// motion, or the site's pace at 0: the tab stays up with the label in it. The figures you can tune
// are the constants below; the colours and the height are in the CSS.
(() => {
  const SELECTOR = '.kodza-section-tab';
  const ROOM = 18; // the room on each side of the label in the tab, in px…
  const FLAT_MIN = 120; // …and the tab's top never narrower than this
  const FROM = 1; // the tab is all up while the section's top is below this share of the screen…
  const TO = 0.2; // …and flat once its top is above this one
  const GLIDE = 0.16; // how much of the way the edge catches up with the scroll each frame
  const DROP_START = 0.55; // the label leaves the tab once it is this far up…
  const DROP_END = 0.1; // …and is back in its place by this point
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
  const soft = (t) => t * t * (3 - 2 * t);
  // The tab of kodza.dev's folders, drawn 300 by 61: two soft slopes 52 wide, a flat top between
  const TAB = 'C14,60 19,56 23,46 L33,15 C36,6 42,0 52,0 L248,0 C258,0 264,6 267,15 L277,46 C281,56 286,60 300,60';
  // The tab at k (1 all up, 0 flat), starting at x0 and `width` wide, in a box W by D: the slopes
  // keep their shape at the tab's height, the flat top takes the rest, and every point comes down
  // to the edge as k goes to 0
  const shape = (k, W, D, x0, width) => {
    const s = D / 61;
    const tab = TAB.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => {
      const px = x <= 150 ? x0 + x * s : x0 + width - (300 - x) * s;
      return px.toFixed(1) + ',' + (D - (60 - y) * s * k).toFixed(2);
    });
    return `M0 ${D} L${x0.toFixed(1)} ${D} ${tab} L${W} ${D} Z`;
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, the observer and the frame stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const edge = root.querySelector(`${SELECTOR}__edge`);
    const path = edge?.querySelector('path');
    const inner = root.querySelector(`${SELECTOR}__inner`);
    const label = root.querySelector(`${SELECTOR}__eyebrow`);
    if (!path || !inner) return;
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    let W = 0;
    let D = 0;
    let x0 = 0; // where the tab starts: the content's left edge…
    let width = 0; // …and how wide it is
    let travel = null; // the label's way from its place into the tab
    let target = 1; // how far up the tab should be where the page is now, 1 to 0…
    let shown = 1; // …and how far up it is
    let frame = 0;
    let last = 0;
    // Everything in the section's own pixels, measured again whenever it changes size. The label
    // is measured at its place (offsets ignore its transform), its text alone for the tab's width
    const layout = () => {
      W = edge.clientWidth;
      D = edge.clientHeight;
      edge.setAttribute('viewBox', `0 0 ${W} ${D}`);
      x0 = inner.offsetLeft;
      const s = D / 61;
      let text = 0;
      if (label) {
        const range = document.createRange();
        range.selectNodeContents(label);
        const box = root.getBoundingClientRect();
        const zoom = box.width / root.offsetWidth || 1; // a parent scaled by `transform`
        text = range.getBoundingClientRect().width / zoom;
        travel = {
          x: x0 + Math.max(FLAT_MIN, text + 2 * ROOM) / 2 + 52 * s - text / 2 - label.offsetLeft,
          top: label.offsetTop,
          height: label.offsetHeight,
        };
      }
      width = Math.min(Math.max(FLAT_MIN, text + 2 * ROOM) + 104 * s, W - 2 * x0);
    };
    const render = () => {
      if (!W || !D) return;
      path.setAttribute('d', shape(shown, W, D, x0, width));
      root.style.setProperty('--kz-section-tab-k', shown.toFixed(4));
      if (!travel) return;
      // The label rides in the middle of the tab while the tab is high enough to hold it, then
      // comes down to its place as the tab goes flat
      const ride = soft(clamp01((shown - DROP_END) / (DROP_START - DROP_END)));
      const y = 1 - (D * shown) / 2 - travel.height / 2 - travel.top;
      label.style.transform = ride > 0 ? `translate(${(travel.x * ride).toFixed(2)}px, ${(y * ride).toFixed(2)}px)` : '';
    };
    const resized = new ResizeObserver(() => {
      layout();
      render();
    });
    resized.observe(root);
    signal.addEventListener('abort', () => {
      resized.disconnect();
      label?.style.removeProperty('transform');
    });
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
