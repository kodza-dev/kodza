// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Table of Contents
// Builds the list from the headings of the article next to it (data-target, or the nearest
// article / main / .entry-content), gives them ids if they have none, and follows the reading:
// current section, progress ring and percentage, time left, "Back to top". The head folds the
// list away (folded from the start on small screens, where the head names the current section).
// The words are below; each can be set per list with data-text-<name> (data-text-left="…"),
// {n} is filled in.
(() => {
  const SELECTOR = '.kodza-toc';
  const WORDS = {
    done: 'All read', // next to the ring, once the article is read
    left: '{n} min left', // and while it is not
  };
  const format = (words, values) => words.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const small = window.matchMedia('(max-width: 900px)');
  const slug = (text) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
  const WORDS_PER_MINUTE = 220;

  // One instance. Everything it starts is tied to `signal`, so kodza:destroy stops it all
  function mount(root, signal) {
    const list = root.querySelector('.kodza-toc__list');
    const head = root.querySelector('.kodza-toc__head');
    const current = root.querySelector('.kodza-toc__current');
    const percent = root.querySelector('.kodza-toc__percent');
    const left = root.querySelector('.kodza-toc__left');
    const top = root.querySelector('.kodza-toc__top');
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const words = { done: word('done'), left: word('left') };
    const selector = root.dataset.target || 'article, main, .entry-content';
    // The closest article around (or beside) the summary
    let scope = root.parentElement;
    while (scope && !scope.querySelector(selector)) scope = scope.parentElement;
    const article = scope?.querySelector(selector);
    if (!list || !article) return;
    const headings = [...article.querySelectorAll(root.dataset.headings || 'h2, h3')];
    if (!headings.length) return;
    const minutes = Math.max(1, Math.round(article.textContent.trim().split(/\s+/).length / WORDS_PER_MINUTE));
    const offset = () => parseFloat(getComputedStyle(root).getPropertyValue('--kz-toc-offset')) || 0;
    // The pace is read when it scrolls: read at mount, the style it computes would turn the
    // summary's first state (folded on a phone) into a transition
    const goTo = (y) => window.scrollTo({ top: y, behavior: reduceMotion || !paceOf(root) ? 'auto' : 'smooth' });

    let number = 0;
    const named = []; // the headings given an id here, which lose it again on abort
    const links = headings.map((heading) => {
      if (!heading.id) {
        let id = slug(heading.textContent);
        for (let n = 2; document.getElementById(id); n++) id = `${slug(heading.textContent)}-${n}`;
        heading.id = id;
        named.push(heading);
      }
      const sub = heading.tagName === 'H3';
      const item = document.createElement('li');
      item.className = `kodza-toc__item${sub ? ' kodza-toc__item--sub' : ''}`;
      const link = document.createElement('a');
      link.className = 'kodza-toc__link';
      link.href = `#${heading.id}`;
      if (!sub) {
        const num = document.createElement('span');
        num.className = 'kodza-toc__num';
        num.setAttribute('aria-hidden', 'true');
        num.textContent = String(++number).padStart(2, '0');
        link.append(num);
      }
      link.append(heading.textContent);
      link.addEventListener('click', (event) => {
        event.preventDefault();
        goTo(heading.getBoundingClientRect().top + window.scrollY - offset());
        history.replaceState(null, '', `#${heading.id}`);
        if (small.matches) fold(true);
      }, { signal });
      item.append(link);
      return link;
    });
    signal.addEventListener('abort', () => named.forEach((heading) => heading.removeAttribute('id')));

    const fill = document.createElement('span');
    const marker = document.createElement('span');
    fill.className = 'kodza-toc__fill';
    marker.className = 'kodza-toc__marker';
    fill.setAttribute('aria-hidden', 'true');
    marker.setAttribute('aria-hidden', 'true');
    list.replaceChildren(fill, marker, ...links.map((link) => link.parentElement));

    const fold = (on) => {
      root.classList.toggle('is-folded', on);
      head?.setAttribute('aria-expanded', String(!on));
    };
    head?.addEventListener('click', () => fold(!root.classList.contains('is-folded')), { signal });
    top?.addEventListener('click', () => goTo(article.getBoundingClientRect().top + window.scrollY - offset()), { signal });

    let active = -2;
    const update = () => {
      // The section being read: the last heading above the top third of the screen. At the foot of
      // a page the last headings may never get that far up: over the last 70% of a screen of
      // scroll, the line slides down, reaching the bottom of the screen as the page ends
      const third = innerHeight * 0.3;
      const line = third + Math.max(0, innerHeight * 0.7 - (document.documentElement.scrollHeight - innerHeight - scrollY));
      let index = -1;
      headings.forEach((heading, i) => {
        if (heading.getBoundingClientRect().top <= line) index = i;
      });
      const box = article.getBoundingClientRect();
      const read = Math.min(1, Math.max(0, (third - box.top) / Math.max(1, box.height - innerHeight * 0.5)));
      root.style.setProperty('--kz-toc-read', read.toFixed(4));
      if (percent) percent.textContent = `${Math.round(read * 100)}%`;
      if (left) left.textContent = read > 0.98 ? words.done : format(words.left, { n: Math.max(1, Math.ceil(minutes * (1 - read))) });
      root.classList.toggle('is-in', read > 0.08);
      if (index === active) return;
      active = index;
      links.forEach((link, i) => link.setAttribute('aria-current', String(i === index)));
      const link = links[index];
      if (current) current.textContent = link ? link.lastChild.textContent : '';
      root.style.setProperty('--kz-toc-on', link ? 1 : 0);
      if (link) {
        root.style.setProperty('--kz-toc-y', `${link.parentElement.offsetTop}px`);
        root.style.setProperty('--kz-toc-h', link.parentElement.offsetHeight);
      }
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
      active = -2;
      update();
    }, { signal });
    small.addEventListener?.('change', (event) => fold(event.matches), { signal });

    fold(small.matches);
    update();
    requestAnimationFrame(() => !signal.aborted && root.classList.add('is-live'));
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
