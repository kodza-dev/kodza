// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Status List
// A status page in one list. Each service is a line of the page: its name, its state in words
// (data-status gives the shape beside it: operational, degraded, outage, maintenance) and
// data-days, one letter per day from the oldest to today: o for a clear day, d for a degraded
// one, x for an outage, m for maintenance, anything else for a day without data. The script draws
// those days as bars, counts the availability (the days without an outage; data-uptime on the
// line gives the real figure instead) and writes the summary above the list. Point at a day, or
// focus the bars and use the arrows: the line under them rolls to its date and state.
// Without the script, the names and states simply show.
// Settings: the --kz-status-list-* variables in the CSS, data-end on the root (the last day,
// "2026-11-30"; today by default), the words below (data-text-<key> on the root), the constants
// under them.
(() => {
  const SELECTOR = '.kodza-status-list';
  const WORDS = {
    ok: 'All systems operational',
    degraded: '{n} service degraded',
    degradedMany: '{n} services degraded',
    outage: '{n} service down',
    outageMany: '{n} services down',
    maintenance: '{n} service under maintenance',
    maintenanceMany: '{n} services under maintenance',
    range: 'Last {n} days',
    uptime: '{value}% uptime',
    today: 'Today',
    dayUp: 'Operational', // a day, as it is read under the bars
    dayDegraded: 'Degraded',
    dayOutage: 'Outage',
    dayMaintenance: 'Maintenance',
    dayNone: 'No data',
    role: 'uptime history',
    hint: 'Arrow keys read the days one by one.',
    read: '{date}: {state}', // read out as the arrows move
  };
  const LETTERS = { o: 'up', d: 'degraded', x: 'outage', m: 'maintenance' }; // the letters of data-days
  const ENTER_AT = 0.2; // the share of the list in view before the bars rise
  const ROLL = 380; // ms, the line under the bars rolling to a day
  const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';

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
    const items = [...root.querySelectorAll('.kodza-status-list__item')];
    if (!items.length) return;
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const make = maker('kodza-status-list');
    const lang = root.closest('[lang]')?.lang || 'en';
    const within = (options, fallback) => {
      try {
        return new Intl[fallback](lang, options);
      } catch {
        return new Intl[fallback]('en', options);
      }
    };
    const dates = within({ month: 'short', day: 'numeric' }, 'DateTimeFormat');
    const numbers = within({ maximumFractionDigits: 2 }, 'NumberFormat');

    // The last bar is today, or the day data-end names
    const end = root.dataset.end ? new Date(`${root.dataset.end}T12:00:00`) : new Date();
    const dateOf = (back) => {
      if (!back && !root.dataset.end) return word('today');
      const day = new Date(end);
      day.setDate(day.getDate() - back);
      return dates.format(day);
    };

    // The summary: the worst state on the list, and how many services are in it
    const states = items.map((item) => item.dataset.status || 'operational');
    const worst = ['outage', 'degraded', 'maintenance'].find((state) => states.includes(state));
    const count = states.filter((state) => state === worst).length;
    const sentence = worst
      ? word(count > 1 ? `${worst}Many` : worst).replace('{n}', count)
      : word('ok');
    const histories = items.map((item) => [...(item.dataset.days || '').toLowerCase()].filter((c) => c.trim()));
    const longest = Math.max(...histories.map((days) => days.length));
    const range = word('range').replace('{n}', longest);
    const head = make('div', 'head');
    const summary = make('p', 'summary');
    summary.append(
      make('i', `mark mark--${worst || 'operational'}`, { 'aria-hidden': 'true' }),
      make('span', null, null, sentence),
    );
    head.append(summary);
    if (longest) head.append(make('p', 'range', null, range));
    const live = make('span', 'live', { 'aria-live': 'polite' });
    root.prepend(head);
    root.append(live);

    const roll = roller(still ? 0 : ROLL * pace);
    const dayWord = (kind) => word(`day${kind[0].toUpperCase()}${kind.slice(1)}`);

    items.forEach((item, row) => {
      const letters = histories[row];
      if (!letters.length) return;
      const name = item.querySelector('.kodza-status-list__name')?.textContent.trim() || '';
      const kinds = letters.map((c) => LETTERS[c] || 'none');
      const known = kinds.filter((kind) => kind !== 'none');
      // Availability: the days without an outage, unless the line gives the measured figure
      const uptime = item.dataset.uptime
        ?? (known.length ? numbers.format((known.filter((kind) => kind !== 'outage').length / known.length) * 100) : null);
      const resting = uptime == null ? '' : word('uptime').replace('{value}', uptime);

      const days = make('div', 'days', {
        tabindex: '0',
        role: 'group',
        'aria-roledescription': word('role'),
        'aria-description': word('hint'),
        'aria-label': [name, range, resting].filter(Boolean).join(', '),
        style: `--i:${row}`,
      });
      const bars = kinds.map((kind, d) => days.appendChild(
        make('i', `day day--${kind}`, { 'data-d': d, style: `--d:${d}`, 'aria-hidden': 'true' }),
      ));
      const note = make('p', 'note', { 'aria-hidden': 'true' });
      const box = make('span', 'roll');
      box.append(make('span', null, null, resting));
      note.append(box);
      item.append(days, note);

      // Pointing at a day: the others step back and the line under the bars rolls to it
      let active = -1;
      const last = bars.length - 1;
      const activate = (d, speak) => {
        if (d === active) return;
        bars[active]?.classList.remove('is-active');
        active = d;
        days.classList.toggle('is-pointing', d >= 0);
        if (d < 0) {
          roll(box, resting, true);
          live.textContent = '';
          return;
        }
        bars[d].classList.add('is-active');
        const date = dateOf(last - d);
        const state = dayWord(kinds[d]);
        roll(box, `${date} · ${state}`, true);
        if (speak) live.textContent = word('read').replace('{date}', date).replace('{state}', state);
      };

      const indexOf = (event) => {
        const el = event.target.closest?.('[data-d]');
        return el && days.contains(el) ? Number(el.dataset.d) : -1;
      };
      days.addEventListener('pointerover', (event) => {
        // The gap between two bars keeps the current one, so crossing it never flickers
        const d = indexOf(event);
        if (event.pointerType !== 'touch' && d >= 0) activate(d, false);
      }, { signal });
      days.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'touch') activate(indexOf(event), false);
      }, { signal });
      days.addEventListener('pointerleave', (event) => {
        if (event.pointerType !== 'touch' && !days.matches(':focus-visible')) activate(-1);
      }, { signal });
      document.addEventListener('pointerdown', (event) => {
        if (!days.contains(event.target)) activate(-1);
      }, { signal });

      days.addEventListener('keydown', (event) => {
        let to = null;
        if (event.key === 'ArrowRight') to = active < 0 ? last : Math.min(last, active + 1);
        else if (event.key === 'ArrowLeft') to = active < 0 ? last : Math.max(0, active - 1);
        else if (event.key === 'Home') to = 0;
        else if (event.key === 'End') to = last;
        else if (event.key === 'Escape' && active >= 0) {
          activate(-1);
          event.preventDefault();
          return;
        }
        if (to === null) return;
        event.preventDefault();
        activate(to, true);
      }, { signal });
      days.addEventListener('blur', () => activate(-1), { signal });
    });

    // The bars rise one after the other when the list comes into view (the delays are in the CSS)
    const watch = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      watch.disconnect();
      root.classList.add('is-drawn');
    }, { threshold: ENTER_AT });
    watch.observe(root);
    signal.addEventListener('abort', () => watch.disconnect());

    // kodza:replay on the root lowers the bars and raises them again
    root.addEventListener('kodza:replay', () => {
      root.classList.add('is-reset');
      root.classList.remove('is-drawn');
      root.offsetWidth;
      root.classList.remove('is-reset');
      root.classList.add('is-drawn');
    }, { signal });
  }

  const maker = (base) => (tag, classes, attrs, text) => {
    const el = document.createElement(tag);
    if (classes) el.className = classes.split(' ').map((c) => `${base}__${c}`).join(' ');
    if (attrs) Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    if (text != null) el.textContent = text;
    return el;
  };

  // A line that changes rolls: the old one goes up, the new one comes from below
  const roller = (duration) => (box, text, animate) => {
    const current = box.lastElementChild;
    if (current && current.textContent === text) return;
    const next = document.createElement('span');
    next.textContent = text;
    box.append(next);
    if (!current) return;
    if (!animate || !duration) {
      while (box.firstElementChild !== next) box.firstElementChild.remove();
      return;
    }
    const timing = { duration, easing: ease };
    current.animate([{ transform: 'none' }, { transform: 'translateY(-110%)' }], { ...timing, fill: 'forwards' })
      .finished.then(() => current.remove(), () => {});
    next.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], timing);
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
