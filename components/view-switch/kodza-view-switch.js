// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — View Switch
// Switches a list of projects between a grid and a list. Before the switch, the script measures
// every picture, name and year; after it, each picture starts from its old place and glides to
// its new one (FLIP), one after the other, while names and years roll out behind a mask and rise
// at their new place, and the list's height follows. The switch is a pair
// of real radio buttons: an ink copy of their labels, cut to the chosen one, slides between them.
// The glide is tuned with the constants below; data-remember="key" on the root keeps the
// visitor's choice from one visit to the next.
(() => {
  const SELECTOR = '.kodza-view-switch';
  const DURATION = 820; // ms, each item's glide
  const STAGGER = 30; // ms between one item and the next
  const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
  const WORDS_OUT = 0.3; // share of the glide the names and years take to roll out of sight
  const WORDS_IN = 0.66; // and when they start rising at their new place, once the pictures are nearly there
  const EASE_OUT = 'cubic-bezier(0.55, 0, 1, 0.45)';
  const EASE_IN = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const BLEED = 6; // px of room around the words, so descenders are never cut
  const STORE = 'kodza-view-switch:'; // prefix of the key kept in localStorage by data-remember

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  let copies = 0;

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const toggle = root.querySelector('.kodza-view-switch__toggle');
    const inputs = [...root.querySelectorAll('.kodza-view-switch__input')];
    const list = root.querySelector('.kodza-view-switch__list');
    if (!toggle || !inputs.length || !list) return;

    // The radios share a name only within this instance: a second copy on the page gets its own
    const name = inputs[0].name;
    if (name && [...document.getElementsByName(name)].some((input) => !root.contains(input))) {
      copies += 1;
      inputs.forEach((input) => { input.name = `${name}-${copies}`; });
    }

    const key = root.dataset.remember;
    const remembered = (() => {
      try { return key ? localStorage.getItem(STORE + key) : null; } catch { return null; }
    })();
    const kept = inputs.find((input) => input.value === remembered);
    if (kept) kept.checked = true;
    const chosen = () => inputs.find((input) => input.checked) || inputs[0];
    root.dataset.view = chosen().value;

    // The ink: a copy of the labels in the inverse colours, cut to the chosen option
    const ink = document.createElement('span');
    ink.className = 'kodza-view-switch__ink';
    ink.setAttribute('aria-hidden', 'true');
    inputs.forEach((input) => {
      const copy = document.createElement('span');
      copy.textContent = input.closest('.kodza-view-switch__option')?.textContent.trim() || input.value;
      ink.append(copy);
    });
    toggle.append(ink);
    const cut = () => {
      const option = chosen().closest('.kodza-view-switch__option');
      const left = option.offsetLeft;
      const right = toggle.offsetWidth - left - option.offsetWidth;
      const top = option.offsetTop;
      const bottom = toggle.offsetHeight - top - option.offsetHeight;
      const radius = getComputedStyle(option).borderTopLeftRadius;
      ink.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px round ${radius})`;
    };
    const cutNow = () => {
      ink.style.transition = 'none';
      cut();
      void ink.offsetWidth;
      ink.style.transition = '';
    };
    cutNow();
    const sizes = new ResizeObserver(cutNow);
    sizes.observe(toggle);

    let running = [];
    const parts = () => [...list.querySelectorAll('.kodza-view-switch__item')].map((item) => ({
      media: item.querySelector('.kodza-view-switch__media'),
      text: item.querySelector('.kodza-view-switch__text'),
      year: item.querySelector('.kodza-view-switch__year'),
    }));
    const rectOf = (el) => el?.getBoundingClientRect();

    const show = (view) => {
      if (view === root.dataset.view) return;
      try { if (key) localStorage.setItem(STORE + key, view); } catch { /* storage refused: the choice lasts this visit */ }
      if (still) {
        root.dataset.view = view;
        return;
      }
      running.forEach((animation) => animation.finish());
      running = [];

      // Before: where everything is now. A parent scaled by transform (a theme, a thumbnail)
      // multiplies screen pixels, so distances are divided by its scale
      const scale = list.getBoundingClientRect().width / list.offsetWidth || 1;
      const items = parts();
      const before = items.map((part) => ({ media: rectOf(part.media), text: rectOf(part.text), year: rectOf(part.year) }));
      const radiusBefore = parseFloat(getComputedStyle(items[0].media).borderTopLeftRadius) || 0;
      const height = list.offsetHeight;

      root.dataset.view = view;

      // After: where everything lands, all of it read before the first glide starts. A read
      // that follows an animate() makes the browser work every style out again, so reading and
      // starting part by part freezes the click on a long list
      const radiusAfter = parseFloat(getComputedStyle(items[0].media).borderTopLeftRadius) || 0;
      const after = items.map((part) => ({ media: rectOf(part.media), text: rectOf(part.text), year: rectOf(part.year) }));
      const next = list.offsetHeight;

      // Then each part starts from its old place and glides to its new one
      const duration = DURATION * pace;
      const stagger = STAGGER * pace;
      items.forEach((part, i) => {
        const was = before[i];
        const timing = { duration, delay: i * stagger, easing: EASE, fill: 'backwards' };
        const media = after[i].media;
        if (media?.width && was.media?.width) {
          const sx = was.media.width / media.width;
          const sy = was.media.height / media.height;
          const dx = (was.media.left - media.left) / scale;
          const dy = (was.media.top - media.top) / scale;
          running.push(part.media.animate([
            { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, borderRadius: `${radiusBefore / sx}px / ${radiusBefore / sy}px` },
            { transform: 'none', borderRadius: `${radiusAfter}px` },
          ], timing));
        }
        // Words don't fly over the pictures: they roll up behind a mask where they were, and
        // rise from below where they land, once the pictures are nearly there
        [part.text, part.year].forEach((el, j) => {
          const old = j ? was.year : was.text;
          const now = j ? after[i].year : after[i].text;
          if (!el || !now || !old) return;
          const dx = (old.left - now.left) / scale;
          const dy = (old.top - now.top) / scale;
          const out = old.height / scale + BLEED;
          const into = now.height / scale + BLEED;
          const open = `inset(-${BLEED}px)`;
          running.push(el.animate([
            { offset: 0, transform: `translate(${dx}px, ${dy}px)`, clipPath: open, easing: EASE_OUT },
            { offset: WORDS_OUT, transform: `translate(${dx}px, ${dy - out - BLEED}px)`, clipPath: `inset(${out}px -${BLEED}px -${BLEED}px)` },
            { offset: WORDS_OUT, transform: `translate(0px, ${into + BLEED}px)`, clipPath: `inset(-${BLEED}px -${BLEED}px ${into}px)` },
            { offset: WORDS_IN, transform: `translate(0px, ${into + BLEED}px)`, clipPath: `inset(-${BLEED}px -${BLEED}px ${into}px)`, easing: EASE_IN },
            { offset: 1, transform: 'translate(0px, 0px)', clipPath: open },
          ], { ...timing, easing: 'linear' }));
        });
      });
      // The list's height follows, so what comes after it moves with the items instead of jumping
      if (next !== height) {
        running.push(list.animate(
          [{ height: `${height}px` }, { height: `${next}px` }],
          { duration: duration + Math.max(0, items.length - 1) * stagger, easing: EASE },
        ));
      }
    };

    inputs.forEach((input) => input.addEventListener('change', () => {
      cut();
      show(input.value);
    }, { signal }));

    signal.addEventListener('abort', () => {
      sizes.disconnect();
      running.forEach((animation) => animation.cancel());
      running = [];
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
