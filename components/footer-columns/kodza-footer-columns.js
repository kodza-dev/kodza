// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Footer Columns
// The script writes the year of the ©, and Back to top goes up smoothly (at once when motion is
// reduced). From the keyboard the focus goes up with it: the next Tab starts at the top of the
// page instead of coming back down to the footer. Without the script, #top still goes up.
// --legal: the notice folds after --kz-footer-columns-notice-lines lines; Read the full notice
// opens it at its real height (Web Animations) and keeps aria-expanded in step. The timings are
// the constants under SELECTOR. Without the script, the notice stays unfolded.
(() => {
  const SELECTOR = '.kodza-footer-columns';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const UNFOLD_MS = 640; // the notice opening to its real height
  const FOLD_MS = 480; // and folding back to its first lines
  const UNFOLD_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const FOLD_EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

  let uid = 0;

  // --legal: the notice folds after its first lines, and Read the full notice unfolds it
  function notice(box, still, pace, signal) {
    const fine = box.querySelector('.kodza-footer-columns__fine');
    const more = box.querySelector('.kodza-footer-columns__more');
    if (!fine || !more) return;
    fine.id = fine.id || `kodza-footer-columns-notice-${++uid}`;
    more.setAttribute('aria-controls', fine.id);
    box.classList.add('is-foldable');
    const measure = () => box.classList.toggle('is-short', !box.classList.contains('is-open') && fine.scrollHeight <= fine.clientHeight + 2);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    signal.addEventListener('abort', () => observer.disconnect());

    more.addEventListener('click', () => {
      const opening = more.getAttribute('aria-expanded') !== 'true';
      fine.getAnimations().forEach((animation) => animation.cancel());
      box.classList.remove('is-closing');
      const from = fine.offsetHeight;
      more.setAttribute('aria-expanded', String(opening));
      if (opening) {
        box.classList.add('is-open');
        if (still) return;
        fine.animate([{ height: `${from}px` }, { height: `${fine.offsetHeight}px` }], { duration: UNFOLD_MS * pace, easing: UNFOLD_EASE });
        return;
      }
      // Folding: measure the folded height, but stay open (no fade, no cap) until the end
      box.classList.remove('is-open');
      const to = fine.offsetHeight;
      box.classList.add('is-open');
      const top = box.getBoundingClientRect().top;
      if (top < 0) window.scrollBy({ top: top - 24, behavior: still ? 'auto' : 'smooth' });
      if (still) return box.classList.remove('is-open');
      box.classList.add('is-closing');
      fine.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: FOLD_MS * pace, easing: FOLD_EASE }).onfinish = () => !signal.aborted && box.classList.remove('is-open', 'is-closing');
    }, { signal });
  }

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal`, so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    root.querySelectorAll('.kodza-footer-columns__notice').forEach((box) => notice(box, reduceMotion || !pace, pace, signal));
    root.querySelectorAll('.kodza-footer-columns__year').forEach((year) => {
      year.textContent = String(new Date().getFullYear());
    });

    root.querySelectorAll('.kodza-footer-columns__top').forEach((top) => {
      top.addEventListener('click', (event) => {
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: reduceMotion || !pace ? 'auto' : 'smooth' });
        if (event.detail !== 0) return; // a click with the mouse leaves the focus where it is
        // From the keyboard: the first thing on the page you can reach takes the focus
        const first = [...document.querySelectorAll(FOCUSABLE)].find((el) => !root.contains(el) && el.getClientRects().length && el.checkVisibility?.({ visibilityProperty: true }) !== false);
        first?.focus({ preventScroll: true });
      }, { signal });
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
