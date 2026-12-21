// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Slit Word
// One giant word cut into STRIPS horizontal strips. While the section is pinned and its track
// scrolls by, the strips, pushed apart to the left and right by SHIFT of the width, slide back one
// after the other from the top down until the word is whole. The word is sized to fill the column
// (and no more than HEIGHT of the screen), and the strips are cut on the letters' own outline, so
// every band carries ink. The strips follow the scroll with a little give (GLIDE). Reduced motion,
// or the site's pace at 0: nothing is pinned and the word stands whole. The figures you can tune
// are the constants below; the colours and the length of the pass are in the CSS.
(() => {
  const SELECTOR = '.kodza-slit-word';
  const STRIPS = 7; // how many strips the word is cut into
  const SHIFT = 0.16; // how far the strips start apart, as a share of the word's width
  const HEIGHT = 0.56; // the tallest the letters get, as a share of the screen
  const START = 0.06; // the share of the pass scrolled before the first strip moves…
  const FINISH = 0.86; // …and by which the last one is home
  const OVERLAP = 0.55; // how long each strip takes, as a share of that stretch: they overlap
  const GLIDE = 0.16; // how much of the way the strips catch up with the scroll each frame
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const clamp01 = (v) => Math.min(Math.max(v, 0), 1);
  const smooth = (t) => t * t * (3 - 2 * t);
  const cased = (text, mode) =>
    mode === 'uppercase' ? text.toUpperCase() : mode === 'lowercase' ? text.toLowerCase() : text;

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, the observer and the frame stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const track = root.querySelector(`${SELECTOR}__track`);
    const stage = root.querySelector(`${SELECTOR}__stage`);
    const word = root.querySelector(`${SELECTOR}__word`);
    if (!track || !stage || !word) return;
    const text = word.textContent.trim();
    if (!text) return;
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const base = SELECTOR.slice(1);

    // Readers get the word once, from a hidden label; the strips are for the eye
    const label = document.createElement('span');
    label.className = `${base}__label`;
    label.textContent = text;
    const strips = Array.from({ length: Math.max(STRIPS, 1) }, () => {
      const strip = document.createElement('span');
      strip.className = `${base}__strip`;
      strip.setAttribute('aria-hidden', 'true');
      strip.textContent = text;
      return strip;
    });
    word.replaceChildren(label, ...strips);
    if (!still) root.classList.add('is-live');

    const ctx = document.createElement('canvas').getContext('2d');
    let shift = 0;
    // Fit the word to the column, then cut each strip on its share of the ink, top to bottom
    const layout = () => {
      const look = getComputedStyle(strips[0]);
      word.style.fontSize = '100px';
      const wide = strips[0].offsetWidth;
      const room = word.clientWidth;
      if (!wide || !room) return;
      ctx.font = `${look.fontStyle} ${look.fontWeight} 100px ${look.fontFamily}`;
      const ink = ctx.measureText(cased(text, look.textTransform));
      const tall = (ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent) / 100 || 0.72;
      const size = Math.min((100 * room) / wide, (stage.clientHeight * HEIGHT) / tall);
      word.style.fontSize = `${size.toFixed(2)}px`;
      const m = ctx.measureText(cased(text, look.textTransform));
      const k = size / 100;
      const baseline = (size - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) * k) / 2 + m.fontBoundingBoxAscent * k;
      const top = baseline - m.actualBoundingBoxAscent * k;
      const height = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * k;
      word.style.height = `${height.toFixed(2)}px`;
      const n = strips.length;
      strips.forEach((strip, i) => {
        // Half a pixel shared at each cut, so no hairline shows between two strips at rest
        const from = i === 0 ? 0 : top + (height * i) / n - 0.5;
        const to = i === n - 1 ? size : top + (height * (i + 1)) / n + 0.5;
        strip.style.top = `${(-top).toFixed(2)}px`;
        strip.style.clipPath = `inset(${from.toFixed(2)}px -50% ${(size - to).toFixed(2)}px -50%)`;
      });
      shift = room * SHIFT;
    };
    // Each strip comes home over OVERLAP of the stretch, starting a little after the one above it
    const render = (p) => {
      const q = clamp01((p - START) / (FINISH - START));
      const n = strips.length;
      const lag = n > 1 ? (1 - OVERLAP) / (n - 1) : 0;
      strips.forEach((strip, i) => {
        const e = smooth(clamp01((q - i * lag) / OVERLAP));
        const side = i % 2 ? 1 : -1;
        strip.style.transform = e < 1 ? `translateX(${(side * shift * (1 - e)).toFixed(2)}px)` : '';
      });
    };

    let target = 1; // how far through the pass the page is, 0 to 1…
    let shown = 1; // …and how far the strips are
    let frame = 0;
    let last = 0;
    const resized = new ResizeObserver(() => {
      layout();
      render(shown);
    });
    resized.observe(stage);
    signal.addEventListener('abort', () => resized.disconnect());
    document.fonts?.ready.then(() => {
      if (signal.aborted) return;
      layout();
      render(shown);
    });
    layout();
    if (still) {
      render(1);
      return;
    }
    const measure = () => {
      const box = track.getBoundingClientRect();
      target = clamp01(-box.top / Math.max(box.height - stage.clientHeight, 1));
    };
    // The strips catch up GLIDE of the way each 60th of a second (more slowly at a slower pace)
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
    // On load, the strips are already where the page puts them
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
