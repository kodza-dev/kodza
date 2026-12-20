// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Reading Badge
// Finds the article (data-target, or the closest article / main / .entry-content) and its title
// (data-title, or the h1 above it), then shows a pill in the bottom corner once the title has gone
// by: a ring that fills as you read, the percentage rolling digit by digit, and the title. It folds
// back and drops away a little after the last line, and again when the title comes back. A click
// goes back up to the title; from the keyboard, the focus lands on it. The look is in the
// --kz-reading-badge-* variables (component.css), the timings and thresholds just below.
(() => {
  const SELECTOR = '[data-kodza-reading-badge]';
  // The button's name, set with data-text-label and data-text-top on the root
  const WORDS = {
    label: '{title}, back to top',
    top: 'Back to top', // when the article has no title
  };
  const ROLL = 420; // ms, a digit rolling on to the next one (times pace)
  const FLY = 520; // ms, the arrow taking off on a click (times pace)
  const LONG = 1.2; // the article must be this many screens tall for the badge to show
  const STAY = 0.35; // screens of scroll past the last line before the badge leaves
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const button = root.querySelector('.kodza-reading-badge__button');
    const percent = root.querySelector('.kodza-reading-badge__percent');
    const slot = root.querySelector('.kodza-reading-badge__title');
    const arrow = root.querySelector('.kodza-reading-badge__arrow');
    if (!button || !percent) return;
    const selector = root.dataset.target || 'article, main, .entry-content';
    // The article around the badge, or the closest one beside it
    let article = root.closest(selector);
    for (let scope = root.parentElement; !article && scope; scope = scope.parentElement) article = scope.querySelector(selector);
    if (!article) return;
    // Its title: the first h1 met going up from the article, as long as it does not come after it
    let heading = null;
    for (let scope = article; !heading && scope; scope = scope.parentElement) heading = scope.querySelector('h1');
    if (heading && !article.contains(heading) && article.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING) heading = null;
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: the ring follows, nothing rolls or flies
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];

    const title = (root.dataset.title || heading?.textContent || '').replace(/\s+/g, ' ').trim();
    if (slot) slot.textContent = title;
    root.classList.toggle('is-untitled', !title);
    button.setAttribute('aria-label', title ? word('label').replace('{title}', title) : word('top'));

    // The percentage: hundreds, tens and ones, each a window on a strip of 0–9 twice, then the sign
    percent.textContent = '';
    const digits = [0, 1, 2].map(() => {
      const win = document.createElement('span');
      win.className = 'kodza-reading-badge__digit';
      const strip = document.createElement('span');
      strip.className = 'kodza-reading-badge__strip';
      for (let i = 0; i < 20; i += 1) {
        const figure = document.createElement('span');
        figure.textContent = String(i % 10);
        strip.append(figure);
      }
      win.append(strip);
      percent.append(win);
      return { win, strip, at: 0, anim: null };
    });
    const sign = document.createElement('span');
    sign.className = 'kodza-reading-badge__sign';
    sign.textContent = '%';
    percent.append(sign);

    const place = (digit, k) => {
      digit.anim?.cancel();
      digit.anim = null;
      digit.at = k;
      digit.strip.style.transform = `translateY(${-k * 5}%)`;
    };
    // Rolls a digit on to `to` in the direction of the scroll: up, the next figure comes from below;
    // down, from above. Caught mid-roll, it leaves from where it is
    const roll = (digit, to, up) => {
      if (digit.at % 10 === to) return;
      let from = digit.at;
      if (digit.anim) {
        const matrix = new DOMMatrixReadOnly(getComputedStyle(digit.strip).transform);
        from = -matrix.m42 / (digit.strip.offsetHeight / 20);
        digit.anim.cancel();
      }
      from = up ? from % 10 : (from % 10) + 10;
      const end = up ? (to >= from ? to : to + 10) : (to + 10 <= from ? to + 10 : to);
      digit.at = end;
      digit.strip.style.transform = `translateY(${-end * 5}%)`;
      const anim = digit.strip.animate(
        [{ transform: `translateY(${-from * 5}%)` }, { transform: `translateY(${-end * 5}%)` }],
        { duration: ROLL * pace, easing: EASE },
      );
      digit.anim = anim;
      anim.finished.then(() => { if (digit.anim === anim) digit.anim = null; }, () => {});
    };
    // A digit that comes in or goes (9% to 10%, 99% to 100%) opens or closes its window, in step with the roll
    const show = (win, on, glide) => {
      if (win.classList.contains('is-off') !== on) return;
      const from = win.offsetWidth;
      win.classList.toggle('is-off', !on);
      if (glide) win.animate([{ width: `${from}px` }, { width: `${win.offsetWidth}px` }], { duration: ROLL * pace, easing: EASE });
    };
    let value = -1;
    const write = (n) => {
      if (n === value) return;
      const up = n > value;
      const jump = value < 0 || still || !root.classList.contains('is-shown');
      value = n;
      show(digits[0].win, n >= 100, !jump);
      show(digits[1].win, n >= 10, !jump);
      [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10].forEach((figure, i) => (jump ? place(digits[i], figure) : roll(digits[i], figure, up)));
    };

    // The geometry, in page pixels: measured once, then again when the article or the page changes size
    let geo = null;
    let queued = 0;
    let filled = '';
    const update = () => {
      queued = 0;
      if (!geo) return;
      const y = window.scrollY;
      const progress = clamp((y - geo.start) / (geo.end - geo.start), 0, 1);
      const fill = progress.toFixed(4);
      if (fill !== filled) root.style.setProperty('--kz-reading-badge-value', (filled = fill));
      const shown = geo.long && y > geo.from && y < geo.end + window.innerHeight * STAY;
      if (shown !== root.classList.contains('is-shown')) root.classList.toggle('is-shown', shown);
      write(Math.floor(progress * 100));
    };
    const measure = () => {
      const box = article.getBoundingClientRect();
      const top = box.top + window.scrollY;
      const titleBox = heading?.getBoundingClientRect();
      // The count starts at the title, which often sits above the article (a header outside it): the
      // pill comes in with the title and the lead already counted, and moves from the first pixel
      const start = titleBox ? Math.min(top, titleBox.top + window.scrollY) : top;
      const end = Math.max(start + 1, top + box.height - window.innerHeight);
      // It shows once the title has gone above the screen, or the top of the article without one
      const from = titleBox ? titleBox.bottom + window.scrollY : top;
      geo = { start, end, from: Math.min(from, end), long: box.height > window.innerHeight * LONG };
      update();
    };
    const queue = () => {
      if (!queued) queued = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', queue, { passive: true, signal });
    window.addEventListener('resize', measure, { signal });
    const observer = new ResizeObserver(measure);
    observer.observe(article);
    observer.observe(document.documentElement);
    measure();

    // Back to the title: the top of the page when the title sits in its first screen, else the
    // title a quarter of the way down. From the keyboard, the focus follows
    let tabbable = false;
    button.addEventListener('click', (event) => {
      const target = heading || article;
      const at = target.getBoundingClientRect().top + window.scrollY;
      const top = at < window.innerHeight * 0.75 ? 0 : Math.max(0, at - window.innerHeight * 0.25);
      window.scrollTo({ top, behavior: still ? 'instant' : 'smooth' });
      if (!still && arrow) {
        arrow.animate([
          { transform: 'none', opacity: 1, easing: 'cubic-bezier(0.55, 0, 1, 0.45)' },
          { transform: 'translateY(-140%)', opacity: 0, offset: 0.42 },
          { transform: 'translateY(140%)', opacity: 0, offset: 0.43, easing: EASE },
          { transform: 'none', opacity: 1 },
        ], { duration: FLY * pace });
      }
      if (event.detail === 0 && heading) {
        if (!heading.hasAttribute('tabindex')) {
          heading.setAttribute('tabindex', '-1');
          tabbable = true;
        }
        heading.focus({ preventScroll: true });
      }
    }, { signal });

    signal.addEventListener('abort', () => {
      observer.disconnect();
      cancelAnimationFrame(queued);
      digits.forEach((digit) => digit.anim?.cancel());
      if (tabbable) heading.removeAttribute('tabindex');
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
