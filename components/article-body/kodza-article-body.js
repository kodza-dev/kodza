// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Article Body
// The body of a blog post, styled in one block on the content WordPress already writes. The CSS
// does the reading column, the type and the numbered captions; the script opens each picture
// from its mask the first time it scrolls into view (and again on "kodza:replay"), once the
// image has loaded. Settings: the --kz-article-body-* variables in the CSS, the constants below.
(() => {
  const SELECTOR = '.kodza-article-body';
  const OPEN = 1200; // ms, the mask opening from the top
  const SETTLE = 1800; // ms, the picture settling from its zoom while the mask opens
  const ZOOM = 1.14; // the picture's scale when the mask starts opening
  const CAPTION_AT = 480; // ms after the mask starts, the caption rises
  const CAPTION_RISE = 800; // ms
  const ENTER = 0.12; // share of the screen height under a picture's top when it opens (12 %: a little above the bottom)
  const GLIDE = 'cubic-bezier(0.6, 0, 0.1, 1)';
  const SOFT = 'cubic-bezier(0.25, 1, 0.5, 1)';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // A picture of the article's own: a figure with no class or WordPress's image block, not inside
  // another Kodza component (a gallery, a slider), which moves its own pictures
  const ownFigures = (root) => [...root.querySelectorAll('figure')].filter((figure) => {
    const kind = figure.getAttribute('class') || '';
    if (kind && !kind.startsWith('wp-block-image')) return false;
    return figure.parentElement.closest('[class*="kodza-"]') === root && figure.querySelector('img');
  });

  const loaded = (img, signal) => {
    // A lazy picture behind a closed mask may never load (the browser waits to see it, the mask
    // waits for the picture): once the figure is on screen, it loads now
    if (!img.complete && img.loading === 'lazy') img.loading = 'eager';
    if (img.complete) return Promise.resolve();
    return new Promise((resolve) => {
      // Both listeners go once either fires: a remount must find the picture as it found it
      const done = () => {
        img.removeEventListener('load', done);
        img.removeEventListener('error', done);
        resolve();
      };
      img.addEventListener('load', done, { signal });
      img.addEventListener('error', done, { signal });
    }).then(() => img.decode?.().catch(() => {}));
  };

  // One instance. Everything it starts is tied to `signal`, so kodza:destroy stops it all
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    if (still || !('IntersectionObserver' in window)) return;

    // Each picture goes into a mask of its own (a <picture> goes in whole); kodza:destroy puts the
    // markup back as written
    const masks = ownFigures(root).map((figure) => {
      const img = figure.querySelector('img');
      const target = img.parentElement.tagName === 'PICTURE' ? img.parentElement : img;
      const mask = document.createElement('span');
      mask.className = 'kodza-article-body__mask';
      target.before(mask);
      mask.append(target);
      return { mask, img, caption: figure.querySelector('figcaption'), figure };
    });
    if (!masks.length) return;

    const running = new Set();
    const animate = (el, keyframes, options) => {
      const animation = el.animate(keyframes, { fill: 'backwards', ...options });
      running.add(animation);
      animation.finished.then(() => running.delete(animation), () => running.delete(animation));
    };
    const radiusOf = (mask) => getComputedStyle(mask).borderTopLeftRadius;
    const open = (item) => {
      const { mask, img, caption } = item;
      item.opening = true;
      loaded(img, signal).then(() => requestAnimationFrame(() => {
        if (signal.aborted || !item.opening) return;
        const round = radiusOf(mask);
        animate(mask, [
          { clipPath: `inset(0 0 100% 0 round ${round})` },
          { clipPath: `inset(0 0 0% 0 round ${round})` },
        ], { duration: OPEN * pace, easing: GLIDE });
        animate(img, [{ transform: `scale(${ZOOM})` }, { transform: 'none' }], { duration: SETTLE * pace, easing: SOFT });
        if (caption) {
          animate(caption, [
            { opacity: 0, transform: 'translateY(10px)' },
            { opacity: 1, transform: 'none' },
          ], { duration: CAPTION_RISE * pace, delay: CAPTION_AT * pace, easing: SOFT });
        }
        mask.classList.remove('is-waiting'); // same frame: the animations hold the closed state
      }));
    };

    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      const item = masks.find((m) => m.figure === entry.target);
      if (!item || item.opening) return;
      if (entry.isIntersecting) {
        io.unobserve(entry.target);
        open(item);
      } else if (entry.boundingClientRect.bottom < 0) {
        // Already scrolled past (a reload halfway down the page): it is simply there
        io.unobserve(entry.target);
        item.opening = true;
        item.mask.classList.remove('is-waiting');
      }
    }), { rootMargin: `0px 0px ${-ENTER * 100}% 0px` });

    const wait = () => masks.forEach((item) => {
      item.opening = false;
      item.mask.classList.add('is-waiting');
      io.observe(item.figure);
    });
    wait();

    root.addEventListener('kodza:replay', () => {
      running.forEach((animation) => animation.cancel());
      running.clear();
      masks.forEach((item) => io.unobserve(item.figure));
      wait();
    }, { signal });

    signal.addEventListener('abort', () => {
      io.disconnect();
      running.forEach((animation) => animation.cancel());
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
