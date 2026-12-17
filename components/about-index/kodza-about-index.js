// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — About Index
// Builds the index from the h2 of each part, gives them ids if they have none, follows the reading
// (the part being read is the last one whose top has passed the top third of the screen) and
// slides the dash to it. Rows rise from their masks and the rest of each part comes up as it is
// scrolled to. The timings are below, the look is in the --kz-about-index-* variables.
(() => {
  const SELECTOR = '.kodza-about-index';

  // Timings, in milliseconds (times the site's pace)
  const RISE = 700; // a row rising from its mask
  const STAGGER = 70; // between two rows, or two blocks of a part
  const SHOW = 800; // a block of text coming up
  const SEEN = '0px 0px -12% 0px'; // a part plays once it is this far into the screen
  const READ = 0.3; // the part being read has passed this share of the screen's height

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const slug = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'part';

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const ms = (value) => value * pace;
    const nav = root.querySelector('.kodza-about-index__nav');
    const list = root.querySelector('.kodza-about-index__links');
    const parts = [...root.querySelectorAll('.kodza-about-index__part')]
      .map((part) => ({ part, heading: part.querySelector('h2, h3') }))
      .filter(({ heading }) => heading);
    if (!list || !parts.length) return;

    // The index: one link per part, named after its heading
    const named = []; // the headings given an id here, which lose it again on abort
    const bar = () => getComputedStyle(root.querySelector('.kodza-about-index__inner')).getPropertyValue('--kz-about-index-bar').trim() === '1';
    const goTo = ({ part, heading }) => {
      const offset = bar() ? nav.offsetHeight + 16 : parseFloat(getComputedStyle(root).getPropertyValue('--kz-about-index-top')) || 0;
      window.scrollTo({ top: part.getBoundingClientRect().top + window.scrollY - offset, behavior: still || !paceOf(root) ? 'auto' : 'smooth' });
      history.replaceState(null, '', `#${heading.id}`);
    };
    const links = parts.map((entry) => {
      const { heading } = entry;
      if (!heading.id) {
        let id = slug(heading.textContent);
        for (let n = 2; document.getElementById(id); n++) id = `${slug(heading.textContent)}-${n}`;
        heading.id = id;
        named.push(heading);
      }
      const item = document.createElement('li');
      item.className = 'kodza-about-index__entry';
      const link = document.createElement('a');
      link.className = 'kodza-about-index__link';
      link.href = `#${heading.id}`;
      link.textContent = heading.textContent.trim();
      link.addEventListener('click', (event) => {
        event.preventDefault();
        goTo(entry);
      }, { signal });
      item.append(link);
      return link;
    });
    const marker = document.createElement('span');
    marker.className = 'kodza-about-index__marker';
    marker.setAttribute('aria-hidden', 'true');
    list.replaceChildren(marker, ...links.map((link) => link.parentElement));
    signal.addEventListener('abort', () => named.forEach((heading) => heading.removeAttribute('id')));

    // The part being read: the last one whose top has passed the top third of the screen. At the
    // foot of the page the last parts may never get that far up: over the last 70% of a screen of
    // scroll, the line slides down, reaching the bottom of the screen as the page ends
    let active = -1;
    const place = () => {
      const link = links[active];
      if (!link) return;
      root.style.setProperty('--kz-about-index-on', 1);
      if (bar()) {
        root.style.setProperty('--kz-about-index-x', `${link.offsetLeft}px`);
        root.style.setProperty('--kz-about-index-y', '0px');
        root.style.setProperty('--kz-about-index-w', link.offsetWidth);
        // The line of links scrolls to keep the current one in view, without moving the page
        const left = link.offsetLeft - (list.clientWidth - link.offsetWidth) / 2;
        list.scrollTo({ left: Math.max(0, left), behavior: still || !root.classList.contains('is-live') ? 'auto' : 'smooth' });
      } else {
        root.style.setProperty('--kz-about-index-x', '0px');
        root.style.setProperty('--kz-about-index-w', 12);
        root.style.setProperty('--kz-about-index-y', `${link.offsetTop + link.offsetHeight / 2 - 0.75}px`);
      }
    };
    const update = () => {
      const line = innerHeight * READ + Math.max(0, innerHeight * (1 - READ) - (document.documentElement.scrollHeight - innerHeight - scrollY));
      let index = 0;
      parts.forEach(({ part }, i) => {
        if (part.getBoundingClientRect().top <= line) index = i;
      });
      if (index === active) return;
      active = index;
      links.forEach((link, i) => (i === index ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current')));
      place();
    };
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        if (signal.aborted) return;
        ticking = false;
        update();
      });
    }, { passive: true, signal });
    window.addEventListener('resize', () => {
      update();
      place();
    }, { signal });
    update();
    Promise.resolve(document.fonts?.ready).then(() => !signal.aborted && place());
    requestAnimationFrame(() => !signal.aborted && root.classList.add('is-live'));

    // The parts come up as they are scrolled to: rows from their masks, the rest of the text a
    // little lower down
    if (still) return;
    const blocks = parts.map(({ part }) => [...part.children].filter((child) => !child.matches('h2, h3')));
    const waiting = [];
    blocks.flat().forEach((block) => {
      if (block.matches('.kodza-about-index__rows')) {
        [...block.children].forEach((row) => {
          row.classList.add('is-masked');
          waiting.push(row);
        });
      } else {
        block.classList.add('is-waiting');
        waiting.push(block);
      }
    });
    const running = [];
    const show = (part, now) => {
      let step = 0;
      [...part.querySelectorAll('.is-waiting, .is-masked')].forEach((el) => {
        const delay = now ? 0 : ms(step++ * STAGGER);
        if (el.classList.contains('is-masked')) {
          const done = () => el.classList.remove('is-masked');
          if (now) return done();
          const rises = [...el.children].map((child) => child.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: ms(RISE), delay, easing: ease, fill: 'backwards' }));
          running.push(...rises);
          Promise.all(rises.map((a) => a.finished)).then(done, () => {});
        } else {
          el.classList.remove('is-waiting');
          if (now) return;
          running.push(el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: ms(SHOW), delay, easing: ease, fill: 'backwards' }));
        }
      });
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const above = entry.boundingClientRect.bottom < (entry.rootBounds?.top ?? 0);
        if (!entry.isIntersecting && !above) return;
        io.unobserve(entry.target);
        show(entry.target, above);
      });
    }, { rootMargin: SEEN });
    parts.forEach(({ part }) => io.observe(part));
    signal.addEventListener('abort', () => {
      io.disconnect();
      running.forEach((animation) => animation.cancel());
      waiting.forEach((el) => el.classList.remove('is-waiting', 'is-masked'));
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
