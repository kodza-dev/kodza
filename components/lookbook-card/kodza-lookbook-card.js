// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Lookbook Card
// The photo makes room for its spec sheet: it opens on hover, on keyboard focus and on a tap (a
// second tap, or a tap elsewhere, closes it), and Escape puts the photo back. The motion is all in
// the CSS (the --kz-lookbook-card-* variables); the script only says when the card is open.
(() => {
  const SELECTOR = '[data-kodza-lookbook-card]';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): 0 moves nothing, like
  // reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }), so kodza:destroy stops it all.
  function mount(root, signal) {
    const still = reduceMotion || !paceOf(root);
    if (still) root.classList.add('is-still');
    let open = false;
    let hovered = false;
    let dismissed = false; // closed with Escape: hover and focus leave it closed until the next visit
    let pointer = 'mouse'; // the kind of pointer that pressed last
    let outside = null; // listens for a tap elsewhere while a tap holds it open

    const set = (to) => {
      if (to === open) return;
      open = to;
      root.classList.toggle('is-open', to);
      if (!to) {
        outside?.abort();
        outside = null;
      }
    };
    const focusedByKeyboard = () => {
      const active = document.activeElement;
      return root.contains(active) && active.matches(':focus-visible');
    };

    // A long text makes the sheet taller than its share: the photo then pulls up as far as the text needs
    const sheet = root.querySelector('.kodza-lookbook-card__sheet');
    if (sheet && 'ResizeObserver' in window) {
      const fit = new ResizeObserver(() => root.style.setProperty('--kz-lookbook-card-cut', `${sheet.offsetHeight}px`));
      fit.observe(sheet);
      signal.addEventListener('abort', () => fit.disconnect(), { once: true });
    }

    root.addEventListener('pointerdown', (event) => { pointer = event.pointerType; }, { signal });

    root.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse') return;
      hovered = true;
      if (!dismissed) set(true);
    }, { signal });
    root.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'mouse') return;
      hovered = false;
      dismissed = false;
      if (!focusedByKeyboard()) set(false);
    }, { signal });

    root.addEventListener('focusin', () => {
      if (focusedByKeyboard() && !dismissed) set(true);
    }, { signal });
    root.addEventListener('focusout', (event) => {
      if (root.contains(event.relatedTarget) || hovered) return;
      dismissed = false;
      set(false);
    }, { signal });

    // A tap opens and closes it. On a closed card, a tap on a link inside opens it first
    root.addEventListener('click', (event) => {
      if (pointer === 'mouse' || event.detail === 0) return;
      if (!open) {
        if (event.target.closest('a, button')) event.preventDefault();
        set(true);
        outside = new AbortController();
        document.addEventListener('pointerdown', (tap) => {
          if (!root.contains(tap.target)) set(false);
        }, { signal: outside.signal });
        return;
      }
      if (!event.target.closest('a, button, input, select, textarea, label')) set(false);
    }, { signal });

    root.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !open) return;
      event.preventDefault();
      dismissed = true;
      set(false);
    }, { signal });

    signal.addEventListener('abort', () => outside?.abort(), { once: true });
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
