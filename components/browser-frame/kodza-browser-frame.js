// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Browser Frame
// Scrolls the capture inside the frame on hover or focus, at a steady pace: the duration comes from
// the capture's height, so a long page takes longer than a short one. Leaving sends it back up
// quickly. The thin marker on the right follows the page. Speeds and curves are the constants
// below; data-speed on a frame sets its own (px per second).
(() => {
  const SELECTOR = '.kodza-browser-frame';
  const SPEED = 320; // px per second down the page, in a window
  const PHONE_SPEED = 380; // the same, in --phone (a phone page is longer)
  const RETURN_SPEED = 2600; // px per second back to the top
  const EASE_DOWN = 'cubic-bezier(0.45, 0, 0.55, 1)'; // eases in and out of the steady part
  const EASE_UP = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const MARKER_MIN = 24; // px, the shortest the scroll marker gets
  const MARKER_INSET = 16; // px, the track's top and bottom insets together

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const screen = root.querySelector('.kodza-browser-frame__screen');
    const page = root.querySelector('.kodza-browser-frame__page');
    const track = root.querySelector('.kodza-browser-frame__track');
    const thumb = root.querySelector('.kodza-browser-frame__thumb');
    if (!screen || !page) return;

    const pace = paceOf(root);
    // The still path: nothing scrolls by itself, the screen is scrolled by hand
    if (reduceMotion || !pace) {
      screen.style.overflowY = 'auto';
      screen.style.overscrollBehavior = 'contain';
      return;
    }

    const speed = parseFloat(root.dataset.speed) || (root.classList.contains('kodza-browser-frame--phone') ? PHONE_SPEED : SPEED);
    let anim = null;
    let raf = 0;

    const offset = () => new DOMMatrixReadOnly(getComputedStyle(page).transform).m42;
    const span = () => Math.max(0, page.offsetTop + page.offsetHeight - screen.clientHeight);

    const sync = () => {
      raf = 0;
      if (thumb && track) {
        const room = track.clientHeight || Math.max(0, screen.clientHeight - MARKER_INSET);
        const size = Math.max(MARKER_MIN, (screen.clientHeight / Math.max(1, page.offsetHeight)) * room);
        const done = span() ? -offset() / span() : 0;
        thumb.style.height = `${size}px`;
        thumb.style.transform = `translateY(${done * (room - size)}px)`;
      }
      if (anim && anim.playState === 'running') raf = requestAnimationFrame(sync);
    };

    const go = (target, pxPerSecond, easing) => {
      const from = offset();
      anim?.cancel();
      page.style.transform = `translateY(${target}px)`;
      const distance = Math.abs(target - from);
      if (distance < 1) {
        if (target === 0) root.classList.remove('is-moving');
        sync();
        return;
      }
      root.classList.add('is-moving');
      anim = page.animate(
        [{ transform: `translateY(${from}px)` }, { transform: `translateY(${target}px)` }],
        { duration: (distance / pxPerSecond) * 1000 * pace, easing }
      );
      const own = anim;
      own.finished.then(() => {
        if (own !== anim) return;
        if (target === 0) root.classList.remove('is-moving');
        sync();
      }, () => {});
      if (!raf) raf = requestAnimationFrame(sync);
    };

    const down = () => go(-span(), speed, EASE_DOWN);
    const up = () => go(0, RETURN_SPEED, EASE_UP);

    // A tap opens the link: the page only scrolls for a mouse or a pen
    root.addEventListener('pointerenter', (event) => { if (event.pointerType !== 'touch') down(); }, { signal });
    root.addEventListener('pointerleave', (event) => { if (event.pointerType !== 'touch' && !root.matches(':focus-visible')) up(); }, { signal });
    root.addEventListener('focus', () => { if (root.matches(':focus-visible')) down(); }, { signal });
    root.addEventListener('blur', () => { if (!root.matches(':hover')) up(); }, { signal });
    page.addEventListener('load', sync, { signal });
    sync();

    signal.addEventListener('abort', () => {
      anim?.cancel();
      cancelAnimationFrame(raf);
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
