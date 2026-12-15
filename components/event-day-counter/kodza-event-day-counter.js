// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Countdown
// Ticks on the second towards data-date, rolls down every digit that changes, and switches to
// data-done at zero. Change data-date and it follows. Screen readers get "3 days, 4 hours,
// 12 minutes left" (updated once a minute, not every second).
// The words are below; each can be set per countdown with data-text-<name> (data-text-left="…"),
// {days}, {hours} and {minutes} are filled in.
(() => {
  const SELECTOR = '.kodza-countdown';
  const WORDS = {
    left: '{days} days, {hours} hours, {minutes} minutes left', // what a screen reader hears
    leftNoDays: '{hours} hours, {minutes} minutes left', // a countdown with no days
    over: 'Time is up', // at zero, when there is no data-done
  };
  const format = (words, values) => words.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const SPAN = { days: 86400, hours: 3600, minutes: 60, seconds: 1 };

  // One instance. Everything it starts is tied to `signal`, so kodza:destroy stops it all
  function mount(root, signal) {
    const values = [...root.querySelectorAll('.kodza-countdown__value')];
    const units = root.querySelector('.kodza-countdown__units');
    const hasDays = values.some((el) => el.dataset.unit === 'days');
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    let timer = 0;
    let said = '';

    units.setAttribute('aria-hidden', 'true');
    const sr = Object.assign(document.createElement('span'), { className: 'kodza-countdown__sr' });
    const done = Object.assign(document.createElement('span'), { className: 'kodza-countdown__done', textContent: root.dataset.done || '' });
    root.append(done, sr);

    // A value is a row of digit windows; a digit that changes drops out, the new one comes from above
    const show = (el, text, animate) => {
      const cells = [...el.children];
      if (cells.length !== text.length) {
        el.replaceChildren(...[...text].map((char) => {
          const cell = Object.assign(document.createElement('span'), { className: 'kodza-countdown__digit' });
          cell.append(Object.assign(document.createElement('span'), { textContent: char }));
          return cell;
        }));
        return;
      }
      [...text].forEach((char, i) => {
        const cell = cells[i];
        const old = cell.lastElementChild;
        if (old.textContent === char) return;
        const next = Object.assign(document.createElement('span'), { textContent: char });
        cell.append(next);
        if (!animate || still) return old.remove();
        const timing = { duration: 520 * pace, easing: ease };
        old.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(100%)', opacity: 0 }], { ...timing, fill: 'forwards' }).finished.then(() => old.remove());
        next.animate([{ transform: 'translateY(-100%)', opacity: 0 }, { transform: 'none', opacity: 1 }], timing);
      });
    };

    const tick = (animate = true) => {
      clearTimeout(timer);
      const target = new Date(root.dataset.date).getTime();
      if (Number.isNaN(target)) return;
      let left = Math.max(0, Math.round((target - Date.now()) / 1000));
      const over = left === 0;
      if (!over) root.classList.remove('is-done');
      const parts = {};
      ['days', 'hours', 'minutes', 'seconds'].forEach((unit) => {
        if (unit === 'days' && !hasDays) return;
        parts[unit] = Math.floor(left / SPAN[unit]);
        left -= parts[unit] * SPAN[unit];
      });
      values.forEach((el) => show(el, String(parts[el.dataset.unit] ?? 0).padStart(2, '0'), animate));
      const sentence = over
        ? root.dataset.done || word('over')
        : format(word(hasDays ? 'left' : 'leftNoDays'), parts);
      if (sentence !== said) sr.textContent = said = sentence;
      // At zero, 00 lands first, then the message takes over
      if (over) {
        if (root.dataset.done && !root.classList.contains('is-done')) timer = setTimeout(() => root.classList.add('is-done'), animate && !still ? 900 * pace : 0);
        return;
      }
      timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 10);
    };

    tick(false);
    const observer = new MutationObserver(() => tick());
    observer.observe(root, { attributes: true, attributeFilter: ['data-date'] });
    signal.addEventListener('abort', () => {
      observer.disconnect();
      clearTimeout(timer);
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
