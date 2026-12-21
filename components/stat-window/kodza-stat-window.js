// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Stat Window
// Big figures in columns, each with a photo waiting below it. The script puts a copy of each
// column's face (label, figure, words) inside its photo, so the light copy is cut by the same
// edge as the photo: the figure turns light exactly where the photo has risen. With a mouse, the
// column under the pointer opens and the one before closes through the top; with the keyboard, a
// link or button inside a column opens it; on a touch screen, a tap opens a column, and when the
// columns are stacked, the one in the middle of the screen opens as you scroll. Reduced motion,
// or the site's pace at 0: the photos switch without moving. The figures you can tune are the
// constants below; the colours and sizes are in the CSS.
(() => {
  const SELECTOR = '.kodza-stat-window';
  const OPEN = 620; // ms for a photo to rise into its column, or to leave it
  const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const ZOOM = 1.12; // how close the photo starts; it settles to 1 as it rises
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover)');
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const BELOW = 'inset(100% 0% 0% 0%)';
  const SHOWN = 'inset(0% 0% 0% 0%)';
  const ABOVE = 'inset(0% 0% 100% 0%)';

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, running animations are cancelled on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const cols = [...root.querySelectorAll(`${SELECTOR}__col`)]
      .map((el) => {
        const face = el.querySelector(`${SELECTOR}__face`);
        const photo = el.querySelector(`${SELECTOR}__photo`);
        const img = photo?.querySelector('img');
        if (!face || !photo || !img) return null;
        const copy = face.cloneNode(true);
        photo.append(copy);
        photo.setAttribute('aria-hidden', 'true');
        photo.inert = true;
        return { el, photo, img };
      })
      .filter(Boolean);
    if (!cols.length) return;
    const pace = paceOf(root);
    const still = reduceMotion || !pace;
    let active = null;

    const go = (col, to) => {
      col.photo.getAnimations().forEach((a) => a.cancel());
      col.img.getAnimations().forEach((a) => a.cancel());
      const rest = to === SHOWN ? SHOWN : BELOW;
      const zoom = to === SHOWN ? 'scale(1)' : `scale(${ZOOM})`;
      if (still) {
        col.photo.style.clipPath = rest;
        col.img.style.transform = zoom;
        return;
      }
      // Start from where the photo is now, so a quick pass over the row never jumps
      const fromClip = getComputedStyle(col.photo).clipPath;
      const fromZoom = getComputedStyle(col.img).transform;
      const timing = { duration: OPEN * pace, easing: EASE };
      col.photo.style.clipPath = rest;
      col.img.style.transform = zoom;
      const leaving = to === ABOVE && fromClip !== BELOW;
      col.photo.animate([{ clipPath: fromClip }, { clipPath: leaving ? ABOVE : rest }], timing);
      col.img.animate([{ transform: fromZoom }, { transform: to === SHOWN ? 'scale(1)' : 'scale(1.06)' }], timing);
    };
    const open = (col) => {
      if (active === col) return;
      if (active) go(active, ABOVE);
      active = col;
      if (col) go(col, SHOWN);
    };
    signal.addEventListener('abort', () =>
      cols.forEach((c) => [c.photo, c.img].forEach((el) => el.getAnimations().forEach((a) => a.cancel()))),
    );

    cols.forEach((col) => {
      col.el.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && open(col), { signal });
      col.el.addEventListener('pointerup', (e) => e.pointerType !== 'mouse' && open(col), { signal });
      col.el.addEventListener('focusin', () => open(col), { signal });
    });
    root.addEventListener(
      'pointerleave',
      (e) => e.pointerType === 'mouse' && !root.contains(document.activeElement) && open(null),
      { signal },
    );
    root.addEventListener('focusout', (e) => !root.contains(e.relatedTarget) && open(null), { signal });

    // On a touch screen with the columns stacked, the one across the middle of the screen opens
    const pick = () => {
      if (canHover.matches || cols.length < 2 || cols[1].el.offsetTop === cols[0].el.offsetTop) return;
      const mid = window.innerHeight / 2;
      const hit = cols.find((c) => {
        const box = c.el.getBoundingClientRect();
        return box.top <= mid && box.bottom > mid;
      });
      open(hit || null);
    };
    window.addEventListener('scroll', pick, { passive: true, signal });
    window.addEventListener('resize', pick, { passive: true, signal });
    pick();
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
