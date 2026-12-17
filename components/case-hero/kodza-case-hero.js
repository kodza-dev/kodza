// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Case Hero
// Plays the entrance once the section is in view, its picture decoded and the fonts in: the back
// link and the project name rise out of their masks, the cover opens from the top edge down, the
// intro follows, then the hairline of the facts draws itself column by column and each term and
// value comes up as its stretch of line arrives. "kodza:replay" plays it again. The timings are
// the constants below.
(() => {
  const SELECTOR = '.kodza-case-hero';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const GLIDE = 'cubic-bezier(0.6, 0, 0.1, 1)'; // slow start, long settle
  const SOFT = 'cubic-bezier(0.25, 1, 0.5, 1)';
  const DRAW = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const LINE_STEP = 125; // ms between two lines of the name
  const COVER_AT = 260; // ms: the cover starts opening
  const LEAD_AT = 560; // ms: the intro comes up
  const FACTS_AT = 700; // ms: the first column of the hairline starts drawing
  const FACT_STEP = 110; // ms between two columns
  const FACT_DRAW = 900; // ms for one column of hairline
  // Older browsers cannot animate a ::before from script: the hairline is then simply there
  const canDraw = typeof KeyframeEffect !== 'undefined' && 'pseudoElement' in KeyframeEffect.prototype;

  const decoded = (root) => Promise.all([...root.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    if (reduceMotion || !pace) return root.classList.add('is-shown');
    const q = (s) => root.querySelector(s);
    const all = (s) => [...root.querySelectorAll(s)];
    let running = [];
    const stop = () => {
      running.forEach((a) => a.cancel());
      running = [];
    };
    const animate = (el, keyframes, options) => {
      if (el) running.push(el.animate(keyframes, { easing: GLIDE, fill: 'backwards', ...options, duration: options.duration * pace, delay: (options.delay || 0) * pace }));
    };
    const rise = (el, delay, duration) => animate(el, [{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration, delay });
    const come = (el, delay, distance, duration = 900) => animate(el, [{ opacity: 0, transform: `translateY(${distance}px)` }, { opacity: 1, transform: 'none' }], { duration, delay, easing: SOFT });

    const play = async () => {
      await decoded(root);
      if (signal.aborted) return;
      stop();
      root.classList.add('is-shown');
      come(q('.kodza-case-hero__back'), 0, 10, 700);
      come(q('.kodza-case-hero__index'), 80, 10, 700);
      all('.kodza-case-hero__title .kodza-case-hero__rise').forEach((line, i) => rise(line, 110 + i * LINE_STEP, 1170));
      animate(q('.kodza-case-hero__curtain'), [{ transform: 'translateY(-100%)' }, { transform: 'none' }], { duration: 1350, delay: COVER_AT });
      animate(q('.kodza-case-hero__hold'), [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 1350, delay: COVER_AT });
      animate(q('.kodza-case-hero__frame img'), [{ transform: 'scale(1.2)' }, { transform: 'none' }], { duration: 2000, delay: COVER_AT, easing: SOFT });
      come(q('.kodza-case-hero__lead'), LEAD_AT, 20);
      come(q('.kodza-case-hero__caption'), COVER_AT + 900, 8, 700);
      // Facts that wrap onto a second row (two by two on a phone) start again from the left
      const facts = all('.kodza-case-hero__fact');
      let row = 0;
      let col = 0;
      facts.forEach((fact, i) => {
        if (i && fact.offsetTop !== facts[i - 1].offsetTop) {
          row += 1;
          col = 0;
        }
        const at = FACTS_AT + (col + row * 2) * FACT_STEP;
        col += 1;
        if (canDraw) {
          running.push(fact.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], {
            pseudoElement: '::before', easing: DRAW, fill: 'backwards', duration: FACT_DRAW * pace, delay: at * pace,
          }));
        }
        come(fact.querySelector('dt'), at + 180, 12, 800);
        come(fact.querySelector('dd'), at + 260, 12, 800);
      });
    };
    root.addEventListener('kodza:replay', play, { signal });
    signal.addEventListener('abort', stop);

    const io = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      io.disconnect();
      play();
    }, { rootMargin: '0px 0px -15% 0px' });
    signal.addEventListener('abort', () => io.disconnect());
    Promise.all([document.fonts?.ready, decoded(root)]).then(() => {
      if (!signal.aborted) io.observe(root);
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
