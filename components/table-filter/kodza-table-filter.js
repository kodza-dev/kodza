// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Table Filter
// Reads the table, turns the title of each column whose values come back into a menu of these values,
// and folds the table down to the rows picked. The settings are the constants below, the variables of
// the CSS, the texts (data-text-* on the root) and three attributes: data-filter="on|off" and data-sum
// on a th, data-value on a td (what the menu reads instead of its text).
(() => {
  const SELECTOR = '.kodza-table-filter';
  const FOLD = 620; // ms, the rows slide to their new place
  const ROLL = 380; // ms, a title, a count or the sum rolls to its new text
  const OPEN = 380; // ms, the menu unrolls
  const CLOSE = 240; // ms, it rolls back up
  const SHARE = 0.5; // a column opens when it has at most this many values per row
  const MANY = 300; // rows: past this, the table changes at once
  const WORDS = {
    all: '{total} rows',
    some: '{count} of {total}',
    reset: 'Show all',
    any: 'All', // first line of a menu
    none: 'None', // an empty cell, in the menu
    filter: 'Filter by {name}', // the name of a title, read out
    on: '{name}: {values}', // the same, once values are picked
    live: '{count} of {total} rows', // read out after each choice, with the sum
  };
  const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  const CHEVRON = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 3.5 5 7l3.5-3.5"/></svg>';
  const TICK = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.5 5.8 10.6 11.5 3.8"/></svg>';
  const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all);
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
    const table = root.querySelector('table');
    const titles = [...(table?.tHead?.rows[0]?.cells ?? [])];
    const lines = table ? [...table.tBodies].flatMap((body) => [...body.rows]) : [];
    if (!titles.length || !lines.length) return;

    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const say = (key, values = {}) => fill(root.getAttribute(`data-text-${key}`) ?? WORDS[key], values);
    const part = (name, tag = 'div') => {
      const el = document.createElement(tag);
      el.className = `kodza-table-filter__${name}`;
      if (tag === 'button') el.type = 'button';
      return el;
    };
    const wrap = (name, inner) => {
      const box = root.querySelector(`.kodza-table-filter__${name}`) ?? part(name);
      if (box.contains(inner)) return box;
      inner.before(box);
      box.append(inner);
      return box;
    };
    const clip = wrap('clip', table);
    const scroller = wrap('scroll', clip);
    const card = wrap('card', scroller);

    const read = (cell) => cell?.dataset.value ?? cell?.textContent.trim().replace(/\s+/g, ' ') ?? '';
    const rows = lines.map((tr) => ({ tr, cells: titles.map((th, i) => read(tr.cells[i])), y: 0, on: true }));
    const footing = [...(table.tFoot?.rows ?? [])].map((tr) => ({ tr, y: 0, on: true }));
    const moving = [...rows, ...footing];

    // The old text leaves on one side while the new one comes in from the other
    const roll = (el, text, up, wide) => {
      if (el.lastElementChild?.textContent === text) return;
      const next = part('text', 'span');
      next.textContent = text;
      const old = [...el.children];
      if (!old.length || still) {
        el.replaceChildren(next);
        return;
      }
      const was = el.getBoundingClientRect().width / scale();
      const timing = { duration: ROLL * pace, easing: IN_OUT };
      const away = up ? -115 : 115;
      el.append(next);
      old.forEach((o) => {
        const from = getComputedStyle(o).transform;
        o.getAnimations().forEach((a) => a.cancel());
        o.animate([{ transform: from }, { transform: `translateY(${away}%)` }], { ...timing, fill: 'forwards' })
          .finished.then(() => o.remove(), () => {});
        if (wide) o.style.width = '0';
      });
      next.animate([{ transform: `translateY(${-away}%)` }, { transform: 'none' }], timing);
      if (!wide) return;
      el.getAnimations().forEach((a) => a.cancel());
      el.classList.remove('is-rolling');
      const is = el.getBoundingClientRect().width / scale();
      el.classList.add('is-rolling');
      el.animate([{ width: `${was}px` }, { width: `${is}px` }], timing)
        .finished.then(() => el.classList.remove('is-rolling'), () => {});
    };
    const scale = () => root.getBoundingClientRect().width / root.offsetWidth || 1;

    // The sum of a column, written the way its cells are
    const locale = root.dataset.locale || root.closest('[lang]')?.lang || undefined;
    const added = titles.findIndex((th) => th.hasAttribute('data-sum'));
    const mark = new Intl.NumberFormat(locale).formatToParts(1.5).find((p) => p.type === 'decimal')?.value ?? '.';
    const figure = (text) => {
      const [, before, digits, after] = text.match(/^(\D*)(\d[\d\s.,'’]*\d|\d)(.*)$/) ?? [];
      if (!digits) return { value: 0, decimals: 0 };
      const [whole, cents = ''] = digits.split(mark).map((s) => s.replace(/\D/g, ''));
      const minus = /[-−(]/.test(before);
      return { value: Number(`${whole}.${cents || 0}`) * (minus ? -1 : 1), decimals: cents.length, before: before.replace(/[-−(]/g, ''), after: after.replace(')', '') };
    };
    const figures = added < 0 ? [] : rows.map((r) => (r.figure = figure(r.cells[added])));
    const unit = figures.find((f) => f.before !== undefined) ?? { before: '', after: '' };
    const decimals = Math.max(0, ...figures.map((f) => f.decimals));
    const money = new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    const written = (n) => `${n < 0 ? '−' : ''}${unit.before}${money.format(Math.abs(n))}${unit.after}`;
    if (added >= 0) [titles[added], ...lines.map((tr) => tr.cells[added])].forEach((cell) => cell?.classList.add('kodza-table-filter__amount'));

    // The columns that can be filtered: their values come back from row to row
    const filters = titles.flatMap((th, i) => {
      const name = th.textContent.trim();
      const values = [...new Set(rows.map((r) => r.cells[i]))];
      const asked = th.dataset.filter;
      const worth = values.length > 1 && values.length <= rows.length * SHARE && i !== added;
      if (!name || asked === 'off' || (asked !== 'on' && !worth)) return [];
      const button = part('open', 'button');
      const text = part('roll', 'span');
      button.append(text);
      button.insertAdjacentHTML('beforeend', CHEVRON);
      button.setAttribute('aria-haspopup', 'menu');
      button.setAttribute('aria-expanded', 'false');
      th.abbr = name;
      th.replaceChildren(button);
      return [{ i, name, values, button, text, picked: new Set() }];
    });

    const foot = part('foot');
    const count = part('count kodza-table-filter__roll');
    const again = part('again');
    const reset = part('reset', 'button');
    const sum = part('sum kodza-table-filter__roll');
    reset.textContent = say('reset');
    again.append(reset);
    foot.append(count, again);
    if (added >= 0) foot.append(sum);
    const menu = part('menu');
    menu.setAttribute('role', 'menu');
    menu.hidden = true;
    const lit = part('lit');
    lit.setAttribute('aria-hidden', 'true');
    const live = part('live', 'p');
    live.setAttribute('role', 'status');
    scroller.after(foot, menu, live);

    const shown = (value) => value || say('none');
    const passes = (r, but) => filters.every((c) => c === but || !c.picked.size || c.picked.has(r.cells[c.i]));

    let raf = 0;
    const place = (r) => { r.tr.style.transform = r.y ? `translateY(${r.y}px)` : ''; };
    const settle = () => {
      raf = 0;
      moving.forEach((r) => {
        r.tr.hidden = !r.on;
        r.tr.style.zIndex = '';
        r.y = 0;
        place(r);
      });
      clip.style.height = '';
      if (rows.every((r) => r.on)) root.style.minHeight = '';
    };

    // Every row is laid out for the time of the move, each one stacked under the row above it: the
    // ones that go slide under it, the ones that come back slide out from under it
    const fold = (instant) => {
      cancelAnimationFrame(raf);
      if (instant || still || rows.length > MANY) {
        settle();
        return;
      }
      const tall = clip.offsetHeight;
      const seen = new Map();
      moving.forEach((r) => { if (!r.tr.hidden) seen.set(r, r.tr.offsetTop + r.y); });
      moving.forEach((r) => { r.tr.hidden = false; });
      const top = rows[0].tr.offsetTop;
      let last = top - rows[0].tr.offsetHeight;
      moving.forEach((r) => {
        if (seen.has(r)) last = seen.get(r);
        else seen.set(r, last);
      });
      let next = top;
      let under = null;
      let less = 0;
      moving.forEach((r, i) => {
        const height = r.tr.offsetHeight;
        const base = r.tr.offsetTop;
        r.from = seen.get(r) - base;
        if (r.on) {
          r.to = next - base;
          under = next;
          next += height;
        } else {
          r.to = (under ?? top - height) - base;
          less += height;
        }
        r.tr.style.zIndex = moving.length - i;
      });
      const short = table.offsetHeight - less;
      const draw = (p) => {
        const e = ease(p);
        moving.forEach((r) => {
          r.y = r.from + (r.to - r.from) * e;
          place(r);
        });
        clip.style.height = `${tall + (short - tall) * e}px`;
      };
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, Math.max(0, (now - start) / (FOLD * pace)));
        draw(p);
        if (p === 1) settle();
        else raf = requestAnimationFrame(tick);
      };
      draw(0);
      raf = requestAnimationFrame(tick);
    };

    let opened = null;
    let total = null;
    const paint = () => {
      const pool = rows.filter((r) => passes(r, opened));
      menu.querySelectorAll('.kodza-table-filter__value').forEach((option, i) => {
        const value = i ? opened.values[i - 1] : null;
        const n = value === null ? pool.length : pool.filter((r) => r.cells[opened.i] === value).length;
        const checked = value === null ? !opened.picked.size : opened.picked.has(value);
        const before = Number(option.lastElementChild.textContent) || 0;
        option.setAttribute('aria-checked', checked);
        option.toggleAttribute('data-empty', !n);
        if (!n && !checked) option.setAttribute('aria-disabled', 'true');
        else option.removeAttribute('aria-disabled');
        roll(option.lastElementChild, String(n), n > before);
      });
    };
    const label = (c) => {
      const values = [...c.picked].map(shown);
      const more = values.length > 1 ? ` +${values.length - 1}` : '';
      roll(c.text, values.length ? values[0] + more : c.name, values.length > 0, true);
      c.button.classList.toggle('is-on', values.length > 0);
      c.button.setAttribute('aria-label', values.length ? say('on', { name: c.name, values: values.join(', ') }) : say('filter', { name: c.name }));
    };
    const refresh = (first) => {
      if (!first && !root.style.minHeight) root.style.minHeight = `${Math.min(root.offsetHeight, window.innerHeight)}px`;
      rows.forEach((r) => { r.on = passes(r); });
      const kept = rows.filter((r) => r.on);
      const active = filters.some((c) => c.picked.size);
      const amount = kept.reduce((n, r) => n + (r.figure?.value ?? 1), 0);
      const up = total === null || amount >= total;
      const values = { count: kept.length, total: rows.length };
      total = amount;
      roll(count, say(active ? 'some' : 'all', values), up, true);
      if (added >= 0) roll(sum, written(amount), up);
      filters.forEach(label);
      again.classList.toggle('is-on', active);
      if (opened) paint();
      fold(first);
      if (first) return;
      live.textContent = say('live', values) + (added >= 0 ? `, ${written(amount)}` : '');
      const picked = filters.filter((c) => c.picked.size).map((c) => [c.name, [...c.picked]]);
      root.dispatchEvent(new CustomEvent('kodza:filter', {
        detail: { filters: Object.fromEntries(picked), ...values, ...(added >= 0 && { sum: amount }) },
        bubbles: true,
      }));
    };

    const light = (option) => {
      if (!option) {
        lit.style.opacity = 0;
        return;
      }
      const fresh = lit.style.opacity !== '1';
      if (fresh) lit.style.transition = 'none';
      lit.style.transform = `translateY(${option.offsetTop}px)`;
      if (fresh) {
        lit.getBoundingClientRect();
        lit.style.transition = '';
      }
      lit.style.opacity = 1;
    };
    const unroll = (on) => {
      const round = `round ${getComputedStyle(menu).borderTopLeftRadius}`;
      const full = `inset(-10px -40px -60px -40px ${round})`;
      const none = `inset(0 -40px 100% -40px ${round})`;
      const now = menu.hidden ? none : getComputedStyle(menu).clipPath;
      menu.getAnimations().forEach((a) => a.cancel());
      menu.hidden = still && !on;
      if (still) {
        if (!on) menu.replaceChildren();
        return;
      }
      const a = menu.animate([{ clipPath: now === 'none' ? full : now }, { clipPath: on ? full : none }], {
        duration: (on ? OPEN : CLOSE) * pace,
        easing: on ? OUT : IN_OUT,
        fill: 'forwards',
      });
      a.finished.then(() => {
        menu.hidden = !on;
        if (!on) menu.replaceChildren();
        a.cancel();
      }, () => {});
    };
    const settleMenu = () => {
      const s = scale();
      const box = card.getBoundingClientRect();
      const b = opened.button.getBoundingClientRect();
      const left = (b.left - box.left) / s - 4;
      menu.style.left = `${Math.max(8, Math.min(left, card.offsetWidth - menu.offsetWidth - 8))}px`;
      menu.style.top = `${(b.bottom - box.top) / s + 8}px`;
    };
    const close = (back) => {
      if (!opened) return;
      const { button } = opened;
      opened = null;
      button.setAttribute('aria-expanded', 'false');
      root.classList.remove('is-open');
      if (back) button.focus({ preventScroll: true });
      unroll(false);
    };
    const open = (c, keys) => {
      if (opened) opened.button.setAttribute('aria-expanded', 'false');
      menu.getAnimations().forEach((a) => a.cancel());
      menu.hidden = true;
      opened = c;
      c.button.setAttribute('aria-expanded', 'true');
      root.classList.add('is-open');
      menu.classList.toggle('is-keys', keys);
      menu.setAttribute('aria-label', c.name);
      light(null);
      menu.replaceChildren(lit, ...[say('any'), ...c.values.map(shown)].map((word) => {
        const option = part('value', 'button');
        const text = part('text', 'span');
        text.textContent = word;
        option.setAttribute('role', 'menuitemcheckbox');
        option.tabIndex = -1;
        option.innerHTML = TICK;
        option.append(text, part('roll', 'span'));
        return option;
      }));
      paint();
      unroll(true);
      settleMenu();
      menu.scrollTop = 0;
      const first = menu.querySelector('[aria-checked="true"]') ?? menu.querySelector('.kodza-table-filter__value');
      first.focus({ preventScroll: !keys });
      if (keys) light(first);
    };

    filters.forEach((c) => {
      c.button.addEventListener('click', (e) => (opened === c ? close(true) : open(c, e.detail === 0)), { signal });
      c.button.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowDown') return;
        e.preventDefault();
        open(c, true);
      }, { signal });
    });
    const optionAt = (e) => e.target.closest('.kodza-table-filter__value');
    menu.addEventListener('click', (e) => {
      const option = optionAt(e);
      if (!option || !opened || option.hasAttribute('aria-disabled')) return;
      const i = [...menu.querySelectorAll('.kodza-table-filter__value')].indexOf(option);
      const { picked, values } = opened;
      if (!i) picked.clear();
      else if (!picked.delete(values[i - 1])) picked.add(values[i - 1]);
      if (picked.size === values.length) picked.clear();
      refresh();
    }, { signal });
    menu.addEventListener('pointermove', (e) => light(optionAt(e)), { signal });
    menu.addEventListener('pointerleave', () => light(menu.classList.contains('is-keys') && menu.querySelector(':focus')), { signal });
    menu.addEventListener('keydown', (e) => {
      const options = [...menu.querySelectorAll('.kodza-table-filter__value')];
      const at = options.indexOf(document.activeElement);
      const to = { ArrowDown: (at + 1) % options.length, ArrowUp: (at - 1 + options.length) % options.length, Home: 0, End: options.length - 1 }[e.key];
      if (to !== undefined) {
        e.preventDefault();
        menu.classList.add('is-keys');
        options[to].focus();
        light(options[to]);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close(true);
      } else if (e.key === 'Tab') close(true);
    }, { signal });
    document.addEventListener('pointerdown', (e) => {
      if (opened && !menu.contains(e.target) && !opened.button.contains(e.target)) close();
    }, { signal });
    reset.addEventListener('click', (e) => {
      const first = filters.find((c) => c.picked.size);
      filters.forEach((c) => c.picked.clear());
      close();
      refresh();
      if (e.detail === 0) first?.button.focus();
    }, { signal });

    // The edges fade while there is more to see sideways
    const edges = () => {
      const more = scroller.scrollWidth - scroller.clientWidth;
      root.style.setProperty('--kz-table-filter-fade-l', scroller.scrollLeft > 2 ? '32px' : '0px');
      root.style.setProperty('--kz-table-filter-fade-r', more - scroller.scrollLeft > 2 ? '32px' : '0px');
    };
    scroller.addEventListener('scroll', () => {
      edges();
      close(menu.contains(document.activeElement));
    }, { passive: true, signal });
    let wide = scroller.clientWidth;
    const sized = new ResizeObserver(() => {
      edges();
      if (scroller.clientWidth === wide) return;
      wide = scroller.clientWidth;
      root.style.minHeight = '';
      if (opened) settleMenu();
    });
    sized.observe(scroller);
    signal.addEventListener('abort', () => {
      sized.disconnect();
      cancelAnimationFrame(raf);
    });
    refresh(true);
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
