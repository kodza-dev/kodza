// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Stretch Letters
// The name at the end of the page stretches as you scroll through the root: it is cut across, where
// the strokes run straightest (data-cut on the root, CUT by default), the top goes up, the feet go
// down, and the thin band left at the cut is drawn out between them until only the stems fill the
// screen. Scroll back up and it closes. It follows the scroll with a little give (GLIDE), and the
// script writes how far it is stretched, 0 to 1, in --kz-stretch-letters-k on the root. Reduced
// motion, or the site's pace at 0: the name stays at rest. The figures you can tune are the
// constants below; the colours, the length of the scroll and the type are in the CSS.
(() => {
  const SELECTOR = '.kodza-stretch-letters';
  const CUT = 0.4; // where the name is cut, as a share of the height of its capitals from the top
  const START = 0.08; // the name starts to stretch once this share of the scroll is behind…
  const END = 0.92; // …and fills the screen at this one
  const OVER = 40; // how far past the screen edges the top and the feet go, in px
  const GLIDE = 0.16; // how much of the way the name catches up with the scroll each frame
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
  const soft = (t) => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, the observer and the frame stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const stage = root.querySelector(`${SELECTOR}__stage`);
    const name = root.querySelector(`${SELECTOR}__name`);
    if (!stage || !name) return;
    const text = name.textContent.trim();
    if (!text) return;
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const cutAt = clamp01(parseFloat(root.dataset.cut) || CUT);

    // Screen readers get the name once; the three slices are drawn for the eye only
    name.setAttribute('role', 'img');
    name.setAttribute('aria-label', text);
    name.textContent = '';
    const [top, mid, bot] = [0, 1, 2].map(() => {
      const slice = document.createElement('span');
      slice.className = `${SELECTOR.slice(1)}__slice`;
      slice.setAttribute('aria-hidden', 'true');
      slice.textContent = text;
      name.append(slice);
      return slice;
    });
    root.classList.add('is-set');

    const ctx = document.createElement('canvas').getContext('2d');
    let geo = null;
    let target = 0; // how far the name should be stretched where the page is now, 0 to 1…
    let shown = 0; // …and how far it is
    let frame = 0;
    let last = 0;
    // The size that sets the name across the column, then where its capitals start and end in
    // the line, measured in the font itself, so the cut falls at the same place in any font
    const layout = () => {
      const width = name.clientWidth;
      const H = stage.clientHeight;
      if (!width || !H) return;
      top.style.fontSize = '100px';
      const at100 = top.offsetWidth;
      if (!at100) return;
      const size = (100 * width) / at100;
      [top, mid, bot].forEach((slice) => { slice.style.fontSize = size + 'px'; });
      const style = getComputedStyle(top);
      ctx.font = `${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`;
      const m = ctx.measureText(style.textTransform === 'uppercase' ? text.toUpperCase() : text);
      const baseline = (size - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      const capTop = baseline - m.actualBoundingBoxAscent;
      const cap = m.actualBoundingBoxAscent + Math.max(m.actualBoundingBoxDescent, 0);
      const cut = capTop + cap * cutAt;
      [top, mid, bot].forEach((slice) => { slice.style.top = -capTop + 'px'; });
      top.style.clipPath = `inset(0 0 ${size - cut}px 0)`;
      // A band 2 px high across the cut, drawn out to fill the gap: the stems, with no seam
      mid.style.clipPath = `inset(${cut - 1}px 0 ${size - cut - 1}px 0)`;
      mid.style.transformOrigin = `0 ${cut - 1}px`;
      bot.style.clipPath = `inset(${cut}px 0 0 0)`;
      const pad = parseFloat(getComputedStyle(stage).paddingBottom) || 0;
      const from = H - pad - cap; // at rest, the name stands on the bottom of the stage…
      const to = -(cap * cutAt) - OVER; // …stretched, its top is out over the top of the screen…
      geo = { from, to, gap: H + OVER - to - cap }; // …and its feet out under the bottom
    };
    const render = () => {
      if (!geo) return;
      const T = mix(geo.from, geo.to, shown);
      const L = mix(0, geo.gap, shown);
      name.style.transform = `translateY(${T.toFixed(2)}px)`;
      mid.style.transform = `scaleY(${((L + 2) / 2).toFixed(3)})`;
      bot.style.transform = `translateY(${L.toFixed(2)}px)`;
      root.style.setProperty('--kz-stretch-letters-k', shown.toFixed(4));
    };
    const resized = new ResizeObserver(() => {
      layout();
      render();
    });
    resized.observe(root);
    signal.addEventListener('abort', () => resized.disconnect());
    document.fonts?.ready.then(() => {
      if (signal.aborted) return;
      layout();
      render();
    });
    layout();
    if (still) {
      render();
      return;
    }
    const measure = () => {
      const box = root.getBoundingClientRect();
      const run = Math.max(root.offsetHeight - stage.offsetHeight, 1);
      const scale = box.height / (root.offsetHeight || 1); // a parent scaled by transform
      const p = clamp01(-box.top / scale / run);
      target = soft(clamp01((p - START) / (END - START))); // it starts and ends softly
    };
    // The name catches up GLIDE of the way each 60th of a second (more slowly at a slower pace)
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
    signal.addEventListener('abort', () => cancelAnimationFrame(frame));
    // On load, the name is already where the page puts it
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
