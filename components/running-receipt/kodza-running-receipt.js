// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Running Receipt
// Reads the amount of each line (data-amount, a plain number, negative for a discount), and adds
// them up as the total runs down past them. A line without data-amount (a tax already included)
// shows, and does not count. Settings: the constants below, and data-locale for the way the sum
// is written (the page's lang by default).
(() => {
  const SELECTOR = '[data-kodza-running-receipt]';
  const WAIT = 300; // ms, the sum rolling back to zero before the first line
  const FEED = 240; // ms, one line uncovered
  const REST = 120; // ms between two lines
  const FOLD = 520; // ms, the whole receipt folded back
  const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const button = root.querySelector('.kodza-running-receipt__button');
    const box = root.querySelector('.kodza-running-receipt__lines');
    const list = root.querySelector('.kodza-running-receipt__list');
    const total = root.querySelector('.kodza-running-receipt__total');
    if (!button || !box || !list || !total) return;
    const lines = [...list.children];

    // Added in cents, so 0.1 + 0.2 stays 0.30. The decimals are those the total is written with
    const amounts = lines.map((line) => line.dataset.amount || '0');
    const decimals = Math.max(...amounts.map((amount) => (amount.split('.')[1] || '').length));
    const unit = 10 ** decimals;
    const cents = amounts.map((amount) => Math.round(Number(amount) * unit) || 0);
    let running = 0;
    const steps = cents.map((amount) => (running += amount));
    const options = { minimumFractionDigits: decimals, maximumFractionDigits: decimals };
    let format;
    try {
      format = new Intl.NumberFormat(root.dataset.locale || root.closest('[lang]')?.lang || undefined, options);
    } catch {
      format = new Intl.NumberFormat(undefined, options);
    }
    const write = (amount) => format.format(Math.max(0, amount) / unit);

    // One reel per digit of the widest sum met on the way: a blank, then 0 to 9
    const widest = steps.map(write).reduce((a, b) => (b.length > a.length ? b : a), write(0));
    const sum = document.createElement('div');
    sum.className = 'kodza-running-receipt__sum';
    sum.setAttribute('aria-hidden', 'true');
    const cells = [...widest].map((char) => {
      const cell = document.createElement('span');
      if (/\p{Nd}/u.test(char)) {
        cell.className = 'kodza-running-receipt__digit';
        const reel = document.createElement('span');
        reel.className = 'kodza-running-receipt__reel';
        reel.append(...['', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
          const row = document.createElement('span');
          row.textContent = digit === '' ? '' : new Intl.NumberFormat(format.resolvedOptions().locale).format(digit);
          return row;
        }));
        cell.append(reel);
      } else {
        cell.textContent = char;
      }
      sum.append(cell);
      return cell;
    });
    const show = (amount) => {
      const places = String(Math.max(0, amount)).padStart(decimals + 1, '0');
      let place = places.length - cells.filter((cell) => cell.firstElementChild).length;
      cells.forEach((cell) => {
        if (cell.firstElementChild) {
          cell.firstElementChild.style.setProperty('--kz-receipt-at', place < 0 ? 0 : Number(places[place]) + 1);
          place += 1;
        } else {
          cell.style.visibility = place > 0 ? '' : 'hidden';
        }
      });
    };
    show(running);
    total.after(sum);

    let asked = false;
    let turn = 0;
    let motion = null;
    let timer = 0;
    // Always leaves from the height on screen, so a change of mind mid-way never jumps
    const reach = async (height, ms) => {
      const from = box.offsetHeight;
      box.style.height = `${height}px`;
      motion?.cancel();
      motion = null;
      if (still) return;
      motion = box.animate([{ height: `${from}px` }, { height: `${height}px` }], { duration: ms * pace, easing: EASE });
      await motion.finished.catch(() => {});
    };
    const wait = (ms) => new Promise((done) => {
      timer = setTimeout(done, ms * pace);
    });

    const add = async () => {
      turn += 1;
      const mine = turn;
      root.classList.add('is-open');
      if (!still) {
        root.classList.add('is-adding');
        show(0);
        await wait(WAIT);
        for (let i = 0; i < lines.length; i += 1) {
          if (mine !== turn) return;
          const last = i === lines.length - 1;
          show(steps[i]);
          if (last) root.classList.remove('is-adding');
          await reach(last ? list.offsetHeight : lines[i].offsetTop + lines[i].offsetHeight, FEED);
          if (mine !== turn) return;
          if (!last) await wait(REST);
        }
      }
      if (mine === turn) box.style.height = 'auto';
    };
    const fold = async () => {
      turn += 1;
      const mine = turn;
      clearTimeout(timer);
      show(running);
      root.classList.remove('is-adding');
      await reach(0, FOLD);
      if (mine === turn) root.classList.remove('is-open');
    };
    button.addEventListener('click', () => {
      asked = !asked;
      button.setAttribute('aria-expanded', asked);
      root.classList.toggle('is-asked', asked);
      if (asked) add();
      else fold();
    }, { signal });

    signal.addEventListener('abort', () => {
      turn += 1;
      clearTimeout(timer);
      motion?.cancel();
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
