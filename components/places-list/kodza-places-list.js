// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Places List
// Follows the reading: the place crossing the middle of the screen turns to ink and its line rises
// out of its mask. Writes each place's local time (its data-tz) and keeps it to the minute; the
// minute that changes rolls in from below. The tunable numbers are right under SELECTOR, the look
// in the --kz-places-list-* variables of the CSS.
(() => {
  const SELECTOR = '.kodza-places-list';
  // The reading line, as a share of the screen's height from its top
  const MIDDLE = 0.5;
  const ROLL = 450; // ms, a new minute rolling in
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
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const items = [...root.querySelectorAll('.kodza-places-list__item')];

    // Each place's local time, after its address
    const clocks = [];
    items.forEach((item) => {
      const meta = item.querySelector('.kodza-places-list__meta');
      let format = null;
      try {
        if (item.dataset.tz) format = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: item.dataset.tz });
      } catch {
        // an unknown time zone: the place stays, without a time
      }
      if (!meta || !format) return;
      const time = document.createElement('time');
      time.className = 'kodza-places-list__time';
      meta.append(' ', time); // read as "12 quai de Southampton 14:32"
      clocks.push([format, time]);
    });
    let timer = 0;
    const tick = () => {
      const now = new Date();
      clocks.forEach(([format, time]) => {
        const parts = Object.fromEntries(format.formatToParts(now).map((part) => [part.type, part.value]));
        const text = `${parts.hour}:${parts.minute}`;
        if (time.textContent === text) return;
        const first = !time.textContent;
        time.textContent = text;
        time.dateTime = text;
        if (!first && !still) {
          time.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: ROLL * pace, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
        }
      });
      timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    };
    if (clocks.length) tick();
    signal.addEventListener('abort', () => clearTimeout(timer));

    if (still || !items.length) return; // every place in ink, every line shown

    // The place crossing the middle of the screen; between two places, or past the list, none.
    // Measured on scroll rather than observed: an observer's margins follow the top window, so in
    // a frame (a preview, an embed) its middle would not be the frame's.
    let frameId = 0;
    const read = () => {
      frameId = 0;
      const line = window.innerHeight * MIDDLE;
      const current = items.find((item) => {
        const box = item.getBoundingClientRect();
        return box.top <= line && box.bottom > line;
      });
      items.forEach((item) => item.classList.toggle('is-current', item === current));
    };
    const ask = () => {
      if (!frameId) frameId = requestAnimationFrame(read);
    };
    // Captured on the document: a theme that scrolls inside a wrapper is read too
    document.addEventListener('scroll', ask, { capture: true, passive: true, signal });
    window.addEventListener('resize', ask, { signal });
    read();
    root.classList.add('is-reading');
    // Transitions only once the first state is drawn, so nothing slides in on load
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-live')));
    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(frame);
      root.classList.remove('is-reading', 'is-live');
      items.forEach((item) => item.classList.remove('is-current'));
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
