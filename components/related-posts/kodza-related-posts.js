// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Related Posts
// A list of related posts with a group of three pictures beside it. Pointing at a title, or
// tabbing to it, swaps the three pictures one after the other, each wiped in from the side you
// are heading to (from below going down the list, from above going up), while the number on the
// big picture rolls. The group opens the first time it comes into view, once its pictures are
// ready. On touch screens and in narrow columns (--kz-related-posts-inline) it steps aside: every
// row shows its first picture. Pictures are fetched when the list comes near the screen.
// Settings: the --kz-related-posts-* variables in the CSS, data-images on each row, and the
// timings below.
(() => {
  const SELECTOR = '.kodza-related-posts';
  const ROW = '.kodza-related-posts__row';
  const WIPE = 700; // ms, one picture wiping in
  const STAGGER = 70; // ms between the pictures of a group
  const PUSH = 28; // % the new picture travels inside its frame as it comes in
  const BACK = 18; // % the old one moves the other way underneath
  const ZOOM = 1.12; // the new picture starts this much larger
  const ROLL = 520; // ms, the number rolling
  const LEAVE = 120; // ms of grace before the list lets go, when the pointer crosses a gap

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const wipeEase = 'cubic-bezier(0.33, 1, 0.68, 1)';
  // Where an element is right now, even mid-animation, to start its next move from there
  const now = (el) => getComputedStyle(el).transform;
  const pad = (n) => String(n).padStart(2, '0');
  const make = (tag, className) => Object.assign(document.createElement(tag), { className });
  const picture = (src) => Object.assign(document.createElement('img'), { src, alt: '', decoding: 'async' });
  const ready = (img) => (img.complete ? Promise.resolve() : img.decode().catch(() => {}));
  const imagesOf = (row) => (row.dataset.images || '').split(',').map((src) => src.trim()).filter(Boolean).slice(0, 3);

  // Old number up, new number from below (or the other way round going up the list)
  const roll = (el, text, dir, pace) => {
    const old = el.lastElementChild;
    if (old?.textContent === text) return;
    const next = Object.assign(document.createElement('span'), { textContent: text });
    el.append(next);
    if (!old) return;
    if (!dir || reduceMotion || !pace) return [...el.children].slice(0, -1).forEach((child) => child.remove());
    const timing = { duration: ROLL * pace, easing: ease };
    const from = now(old);
    old.getAnimations().forEach((a) => a.cancel());
    old.animate([{ transform: from }, { transform: `translateY(${-110 * dir}%)` }], { ...timing, fill: 'forwards' })
      .finished.then(() => old.remove(), () => {});
    next.animate([{ transform: `translateY(${110 * dir}%)` }, { transform: 'none' }], timing);
  };

  // One instance. Everything it starts is tied to `signal`, so kodza:destroy stops it all
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace;
    const rows = [...root.querySelectorAll(ROW)].filter((row) => imagesOf(row).length);
    const body = root.querySelector('.kodza-related-posts__body');
    if (!rows.length || !body) return;
    const lists = rows.map(imagesOf);
    const size = Math.min(...lists.map((list) => list.length));

    rows.forEach((row, i) => {
      const thumb = make('span', 'kodza-related-posts__thumb');
      thumb.append(Object.assign(picture(lists[i][0]), { loading: 'lazy' }));
      row.prepend(thumb);
    });

    const panel = make('div', 'kodza-related-posts__panel');
    panel.setAttribute('aria-hidden', 'true');
    panel.dataset.frames = size;
    const reels = [];
    for (let k = 0; k < size; k++) {
      const frame = make('span', 'kodza-related-posts__frame');
      frame.style.setProperty('--kz-related-posts-i', k);
      const reel = make('span', 'kodza-related-posts__reel');
      frame.append(reel);
      panel.append(frame);
      reels.push(reel);
    }
    const chip = make('span', 'kodza-related-posts__chip');
    const count = make('span', 'kodza-related-posts__count');
    chip.append(count, Object.assign(make('span', 'kodza-related-posts__total'), { textContent: `/ ${pad(rows.length)}` }));
    panel.firstElementChild.append(chip);
    body.append(panel);

    let shown = -1;
    let opened = false;
    let shut = 0;

    // Every picture of the group changes; going down the list the wave rises from below, going up
    // it falls from above, the big picture always first
    const swap = (index, dir) => {
      const side = dir || 1;
      const hidden = side > 0 ? 'inset(100% 0 0 0)' : 'inset(0 0 100% 0)';
      const order = side > 0 ? [0, 2, 1] : [0, 1, 2];
      const slides = reels.map((reel, k) => {
        const slide = make('span', 'kodza-related-posts__slide');
        const img = picture(lists[index][k]);
        slide.append(img);
        const below = [...reel.children];
        reel.append(slide);
        return { slide, img, below };
      });
      shown = index;
      roll(count, pad(index + 1), dir, pace);
      const clear = ({ below }) => below.forEach((el) => el.remove());
      if (still || !dir || !opened) return slides.forEach(clear);
      slides.forEach(({ slide }) => { slide.style.clipPath = hidden; });
      Promise.all(slides.map(({ img }) => ready(img))).then(() => {
        if (signal.aborted) return;
        slides.forEach((item, k) => {
          const { slide, img, below } = item;
          if (!slide.isConnected) return;
          const timing = { duration: WIPE * pace, easing: wipeEase, delay: order.indexOf(k) * STAGGER * pace, fill: 'backwards' };
          slide.style.clipPath = '';
          slide.animate([{ clipPath: hidden }, { clipPath: 'inset(0 0 0 0)' }], timing).finished.then(() => clear(item), () => {});
          img.animate([{ transform: `translateY(${PUSH * side}%) scale(${ZOOM})` }, { transform: 'none' }], timing);
          below.forEach((el) => {
            const pic = el.firstElementChild;
            const from = now(pic);
            pic.getAnimations().forEach((a) => a.cancel());
            pic.animate([{ transform: from }, { transform: `translateY(${-BACK * side}%)` }], { ...timing, fill: 'forwards' });
          });
        });
      });
    };

    const show = (row) => {
      clearTimeout(shut);
      const index = rows.indexOf(row);
      if (index < 0 || root.classList.contains('is-inline')) return;
      rows.forEach((r) => r.classList.toggle('is-current', r === row));
      root.classList.add('is-active');
      if (index !== shown) swap(index, Math.sign(index - shown));
    };
    const hide = () => {
      clearTimeout(shut);
      root.classList.remove('is-active');
    };

    rows[0].classList.add('is-current');
    swap(0, 0);

    // The first time the group comes into view, it opens once its pictures are ready
    const opening = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      opening.disconnect();
      const first = reels.map((reel) => reel.lastElementChild.firstElementChild);
      Promise.all(first.map(ready)).then(() => {
        if (signal.aborted) return;
        opened = true;
        panel.classList.add('is-open');
      });
    }, { threshold: 0.3 });
    opening.observe(panel);

    // Every picture of the list, fetched once the list comes near the screen
    const warm = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      warm.disconnect();
      new Set(lists.flat()).forEach((src) => { new Image().src = src; });
    }, { rootMargin: '300px 0px' });
    warm.observe(root);

    const layout = () => {
      const limit = parseFloat(getComputedStyle(root).getPropertyValue('--kz-related-posts-inline')) || 720;
      const inline = !canHover.matches || root.offsetWidth < limit;
      root.classList.toggle('is-inline', inline);
      if (inline) hide();
    };
    const resize = new ResizeObserver(layout);
    resize.observe(root);
    canHover.addEventListener('change', layout, { signal });
    layout();

    root.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const row = event.target.closest(ROW);
      if (row && rows.includes(row)) return show(row);
      if (!root.classList.contains('is-active')) return;
      clearTimeout(shut);
      shut = setTimeout(hide, LEAVE);
    }, { signal });
    root.addEventListener('pointerleave', hide, { signal });
    root.addEventListener('focusin', (event) => {
      const row = event.target.closest(ROW);
      if (!row) return hide();
      if (row.matches(':focus-visible')) show(row);
    }, { signal });
    root.addEventListener('focusout', (event) => {
      if (!root.contains(event.relatedTarget)) hide();
    }, { signal });

    signal.addEventListener('abort', () => {
      resize.disconnect();
      opening.disconnect();
      warm.disconnect();
      clearTimeout(shut);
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
