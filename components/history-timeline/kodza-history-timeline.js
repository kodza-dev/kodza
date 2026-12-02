// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — History Timeline
// The history of a house on one rail. Written as a list of dated articles (a <time>, a title, a
// text, a picture if there is one), which stand one under the other without the script. The
// script shows one date at a time: the dates go on a rail with an ink dot that glides from one
// to the next, the chosen date is written large and its digits roll to the next one, and the
// text and the picture slide in from the side you are going to. A click on a date, the two
// buttons, the arrow keys, or a swipe on a touch screen.
// Settings: the --kz-history-timeline-* variables in the CSS, data-start on the root (the date
// shown first, "3" for the third), the words below (data-text-<key> on the root), the constants
// under them.
(() => {
  const SELECTOR = '.kodza-history-timeline';
  const WORDS = {
    prev: 'Previous date',
    next: 'Next date',
    dates: 'Dates',
    stop: '{date}, {title}', // a date of the rail, as a screen reader names it
    read: '{date}. {title}', // read out when the date changes
  };
  const SLIDE = 720; // ms, the picture pushed out of its frame by the next one
  const TEXT = 560; // ms, the text sliding in
  const SHIFT = 36; // px, how far the text slides
  const LEAVE = 0.4; // share of TEXT the old text takes to go: the new one starts once it is gone
  const GLIDE = 700; // ms, the rail sliding under the dot: the time of the dot's transition in the CSS
  const ROLL = 640; // ms, a digit of the large date rolling
  const STAGGER = 45; // ms between two digits
  const SWIPE = 48; // px, a finger moves that far to change the date
  const NARROW = 640; // px, under that width of the block the picture goes under the text
  const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const push = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const ARROWS = {
    prev: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3M7 4 3 8l4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    next: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers stop on its 'abort' event),
  // so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const list = root.querySelector('.kodza-history-timeline__list');
    const items = [...root.querySelectorAll('.kodza-history-timeline__item')];
    if (!list || !items.length) return;
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const make = maker('kodza-history-timeline');
    const entries = items.map((item) => ({
      item,
      date: (item.querySelector('.kodza-history-timeline__date')?.textContent || '').trim(),
      title: (item.querySelector('.kodza-history-timeline__title')?.textContent || '').trim(),
      texts: [...item.querySelectorAll('.kodza-history-timeline__body > :not(.kodza-history-timeline__date)')],
      picture: item.querySelector('.kodza-history-timeline__media > *'),
    }));
    const say = (key, entry) => word(key).replace('{date}', entry.date).replace('{title}', entry.title);
    root.classList.toggle('is-plain', !entries.some((entry) => entry.picture));
    root.classList.toggle('is-narrow', root.clientWidth < NARROW);
    root.style.setProperty('--kz-history-timeline-count', entries.length);

    // The stage: the large date over the list, whose entries now share one cell
    const stage = make('div', 'stage');
    const year = make('div', 'year', { 'aria-hidden': 'true' });
    list.before(stage);
    stage.append(year, list);

    // The rail: a line, the part of it already travelled, the dot, and a button per date
    const nav = make('div', 'nav');
    const rail = make('div', 'rail', { role: 'group', 'aria-label': word('dates') });
    const track = make('div', 'track');
    const line = make('span', 'line');
    const glide = make('span', 'glide');
    line.append(make('span', 'fill'));
    glide.append(make('span', 'dot'));
    track.append(line, glide);
    const stops = entries.map((entry, i) => {
      const stop = make('button', 'stop', { type: 'button', 'aria-label': say('stop', entry) }, entry.date);
      stop.addEventListener('click', () => go(i, true), { signal });
      track.append(stop);
      return stop;
    });
    rail.append(track);
    const arrows = make('div', 'arrows');
    const prev = make('button', 'arrow arrow--prev', { type: 'button', 'aria-label': word('prev') });
    const next = make('button', 'arrow arrow--next', { type: 'button', 'aria-label': word('next') });
    prev.innerHTML = ARROWS.prev;
    next.innerHTML = ARROWS.next;
    arrows.append(prev, next);
    nav.append(rail, arrows);
    const live = make('p', 'live', { 'aria-live': 'polite' });
    root.append(nav, live);

    let current = -1;
    let running = [];
    const keep = (animation) => {
      running.push(animation);
      return animation;
    };
    // A change in progress is dropped where it is: the next one starts from a clean state
    const settle = () => {
      running.forEach((animation) => animation.cancel());
      running = [];
      items.forEach((item) => item.classList.remove('is-leaving'));
    };

    // The large date. Two dates of the same length roll character by character, and only the
    // characters that change: 2006 to 2014 keeps its 2 and its 0. Otherwise the whole date rolls.
    let shown = '';
    const cellOf = (text) => {
      const cell = make('span', 'digit');
      const glyph = document.createElement('span');
      glyph.textContent = text;
      cell.append(glyph);
      return cell;
    };
    const write = (text, dir) => {
      [...year.children].forEach((cell) => {
        while (cell.children.length > 1) cell.firstElementChild.remove();
        cell.lastElementChild.getAnimations().forEach((animation) => animation.cancel());
      });
      const split = shown.length === text.length;
      const before = split ? [...shown] : [shown];
      const after = split ? [...text] : [text];
      if (!dir) {
        year.replaceChildren(...after.map(cellOf));
        shown = text;
        return;
      }
      if (year.children.length !== before.length) year.replaceChildren(...before.map(cellOf));
      let turn = 0;
      [...year.children].forEach((cell, i) => {
        if (before[i] === after[i]) return;
        const old = cell.lastElementChild;
        const glyph = document.createElement('span');
        glyph.textContent = after[i];
        cell.append(glyph);
        const timing = { duration: ROLL * pace, delay: turn * STAGGER * pace, easing: push };
        turn += 1;
        old.animate([{ transform: 'none' }, { transform: `translateY(${-dir * 100}%)` }], { ...timing, fill: 'forwards' })
          .finished.then(() => old.remove(), () => {});
        glyph.animate([{ transform: `translateY(${dir * 100}%)` }, { transform: 'none' }], { ...timing, fill: 'backwards' });
      });
      shown = text;
    };

    // The rail scrolls on itself to keep the chosen date in the middle (never the page). The scroll
    // is set at once and the track slides from where it stood, on the dot's own time and curve: a
    // smooth scroll of the browser has its own, and the dot would stutter against it
    let drift = null;
    const reach = (stop, animate) => {
      const shift = drift ? new DOMMatrixReadOnly(getComputedStyle(track).transform).m41 : 0;
      drift?.cancel();
      drift = null;
      if (rail.scrollWidth <= rail.clientWidth) return;
      const from = rail.scrollLeft;
      rail.scrollTo({ left: stop.offsetLeft - (rail.clientWidth - stop.offsetWidth) / 2, behavior: 'instant' });
      const by = rail.scrollLeft - from + shift;
      if (!animate || Math.abs(by) < 1) return;
      drift = track.animate([{ transform: `translateX(${by}px)` }, { transform: 'none' }], { duration: GLIDE * pace, easing: push });
    };

    const go = (index, animate) => {
      const to = Math.max(0, Math.min(entries.length - 1, index));
      if (to === current) return;
      const from = current;
      const dir = to > from ? 1 : -1;
      settle();
      current = to;
      entries.forEach((entry, i) => {
        entry.item.classList.toggle('is-current', i === to);
        entry.item.inert = i !== to;
        stops[i].tabIndex = i === to ? 0 : -1;
        if (i === to) stops[i].setAttribute('aria-current', 'true');
        else stops[i].removeAttribute('aria-current');
      });
      prev.setAttribute('aria-disabled', String(to === 0));
      next.setAttribute('aria-disabled', String(to === entries.length - 1));
      // On the track, not the root: only the rail has its style worked out again
      track.style.setProperty('--kz-history-timeline-at', entries.length > 1 ? to / (entries.length - 1) : 0);
      const moving = animate && !still && from >= 0;
      write(entries[to].date, moving ? dir : 0);
      reach(stops[to], moving);
      if (from < 0) return;
      live.textContent = say('read', entries[to]);
      if (!moving) return;

      // The old entry leaves towards the side we come from while the new one comes in from the
      // side we go to: the picture is pushed out of the frame, the text slides
      const old = entries[from];
      const now = entries[to];
      old.item.classList.add('is-leaving');
      const slide = { duration: SLIDE * pace, easing: push };
      if (old.picture) keep(old.picture.animate([{ transform: 'none' }, { transform: `translateX(${-dir * 100}%)` }], { ...slide, fill: 'forwards' }));
      if (now.picture) keep(now.picture.animate([{ transform: `translateX(${dir * 100}%)` }, { transform: 'none' }], slide));
      old.texts.forEach((el) => keep(el.animate(
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-dir * SHIFT}px)` }],
        { duration: TEXT * LEAVE * pace, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' },
      )));
      now.texts.forEach((el, i) => keep(el.animate(
        [{ opacity: 0, transform: `translateX(${dir * SHIFT}px)` }, { opacity: 1, transform: 'none' }],
        { duration: TEXT * pace, delay: (TEXT * LEAVE + i * 70) * pace, easing: ease, fill: 'backwards' },
      )));
      const mine = running;
      Promise.all(mine.map((animation) => animation.finished)).then(() => {
        if (running === mine) settle();
      }, () => {});
    };

    prev.addEventListener('click', () => go(current - 1, true), { signal });
    next.addEventListener('click', () => go(current + 1, true), { signal });

    // Arrow keys anywhere in the rail or on the buttons; the focus follows the dot along the rail
    nav.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const to = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: entries.length - 1 }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      const onRail = stops.includes(event.target);
      go(to, true);
      if (onRail) stops[current].focus({ preventScroll: true });
    }, { signal });

    // A swipe on a touch screen: sideways only, the page still scrolls up and down
    let finger = null;
    stage.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' || !event.isPrimary) return;
      finger = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }, { signal });
    stage.addEventListener('pointerup', (event) => {
      if (!finger || finger.id !== event.pointerId) return;
      const dx = event.clientX - finger.x;
      const dy = event.clientY - finger.y;
      finger = null;
      if (Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      go(current + (dx < 0 ? 1 : -1), true);
    }, { signal });
    stage.addEventListener('pointercancel', () => {
      finger = null;
    }, { signal });

    const measure = new ResizeObserver(() => {
      root.classList.toggle('is-narrow', root.clientWidth < NARROW);
      reach(stops[current], false);
    });
    measure.observe(root);
    signal.addEventListener('abort', () => {
      measure.disconnect();
      drift?.cancel();
      settle();
    });

    go((parseInt(root.dataset.start, 10) || 1) - 1, false);
  }

  const maker = (base) => (tag, classes, attrs, text) => {
    const el = document.createElement(tag);
    if (classes) el.className = classes.split(' ').map((c) => `${base}__${c}`).join(' ');
    if (attrs) Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    if (text != null) el.textContent = text;
    return el;
  };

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
