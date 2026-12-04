// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Seat Pricing
// The price follows the seat count on a real range input: the total, the price per seat and the
// yearly saving roll digit by digit (up when they grow, down when they shrink), the plan's name
// and line roll when a threshold is crossed, the monthly / yearly switch slides like a pill and
// the button repeats the count. Without the script, the table of tiers stays.
// Settings: the --kz-seat-* variables (component.css); the tiers in the table (data-from,
// data-monthly and data-yearly on each row, the plan's name and line in its th); the slider's
// steps in data-seats on the input ("1-10, 12-24 by 2"); data-currency and data-locale on the
// root; every word below in data-text-<name> on the root (data-text-cta="Get {count} {unit}");
// data-seats-param and data-billing-param on the button, to carry the count and the billing in
// its link; the timings below. The slider's value is the index of a step, not the count itself.
(() => {
  const SELECTOR = '[data-kodza-seat-pricing]';
  const WORDS = {
    line: '{price} per seat · {count} {unit}', // under the total
    leadMonthly: 'Switch to yearly and keep', // {lead} of the note, billed monthly
    leadYearly: 'Billed yearly. You keep', // {lead} of the note, billed yearly
    note: '{lead} {save} a year.', // under the slider
    cta: 'Start with {count} {unit}',
    seat: 'seat', // {unit}, one seat
    seats: 'seats', // {unit}, any other count
    valuetext: '{count} {unit}, {plan} plan, {total} a month', // what the slider reads out
  };
  const ROLL = 600; // ms, a digit or a word rolling to its new value
  const STAGGER = 60; // ms between two digits of a number, left to right (none while dragging)
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const TICK_GAP = 0.08; // share of the rail: a tick closer than this to the previous one is left out

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const cls = (name) => `kodza-seat-pricing__${name}`;
  const round = (v) => Math.round(v * 100) / 100;
  const NUMERIC = ['integer', 'group', 'decimal', 'fraction'];
  const MONEY = ['price', 'save', 'total'];
  const COUNT = ['count'];
  const TEXT = ['unit', 'plan', 'lead'];

  // "1-10, 12-24 by 2, 25-100 by 5": every count the slider stops on, in order
  const parseStops = (spec) => {
    const out = new Set();
    spec.split(',').forEach((bit) => {
      const m = /^(\d+)(?:\s*-\s*(\d+))?(?:\s+by\s+(\d+))?$/.exec(bit.trim());
      if (!m) return;
      const from = +m[1];
      const to = m[2] === undefined ? from : +m[2];
      const by = Math.max(1, +m[3] || 1);
      for (let v = from; v <= to && out.size < 1000; v += by) out.add(v);
    });
    return [...out].sort((a, b) => a - b);
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const duration = ROLL * pace;
    const q = (name) => root.querySelector(`.${cls(name)}`);
    const input = q('input');
    const total = q('total');
    if (!input || !total) return;
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];

    const tiers = [...(q('table')?.querySelectorAll('tr[data-from]') || [])].map((row) => {
      const head = row.querySelector('th') || row.cells[0];
      const small = head?.querySelector('small');
      const name = head ? [...head.childNodes].filter((n) => n !== small).map((n) => n.textContent).join('').trim() : '';
      const monthly = parseFloat(row.dataset.monthly);
      const yearly = parseFloat(row.dataset.yearly);
      return { from: parseFloat(row.dataset.from) || 0, monthly, yearly: Number.isFinite(yearly) ? yearly : monthly, name, tag: small ? small.textContent.trim() : '' };
    }).filter((t) => Number.isFinite(t.monthly)).sort((a, b) => a.from - b.from);
    if (!tiers.length) return;
    const tierOf = (n) => tiers.reduce((found, t) => (n >= t.from ? t : found), tiers[0]);

    const lo = parseFloat(input.min) || 1;
    const hi = parseFloat(input.max) || 100;
    const stops = parseStops(input.dataset.seats || `${lo}-${hi} by ${parseFloat(input.step) || 1}`);
    if (!stops.length) return;
    const last = stops.length - 1;
    const start = parseFloat(input.value) || stops[0];
    let index = stops.reduce((best, s, i) => (Math.abs(s - start) < Math.abs(stops[best] - start) ? i : best), 0);
    Object.assign(input, { min: 0, max: last, step: 1 });
    input.value = index;

    // Numbers in the page's language and the root's currency
    const locale = root.dataset.locale || document.documentElement.lang || 'en-US';
    const currency = root.dataset.currency || 'USD';
    const numberFormat = (options) => {
      try { return new Intl.NumberFormat(locale, options); } catch { return new Intl.NumberFormat('en-US', options.style ? { ...options, currency: 'USD' } : options); }
    };
    const whole = numberFormat({ style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 });
    const cents = numberFormat({ style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const counter = numberFormat({});
    let plurals;
    try { plurals = new Intl.PluralRules(locale); } catch { plurals = new Intl.PluralRules('en-US'); }
    // A price cut around its number: the sign stays still, the digits roll
    const money = (v) => {
      const parts = (Number.isInteger(v) ? whole : cents).formatToParts(v);
      const first = parts.findIndex((p) => NUMERIC.includes(p.type));
      const lastNum = parts.findLastIndex((p) => NUMERIC.includes(p.type));
      const join = (list) => list.map((p) => p.value).join('');
      return { pre: join(parts.slice(0, first)), num: join(parts.slice(first, lastNum + 1)), post: join(parts.slice(lastNum + 1)), full: join(parts) };
    };
    const fill = (tpl, values) => tpl.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));

    // The rolling machinery: a slot clips one character or word, the old one leaves on one side
    // while the new one comes in from the other, and the slot eases to its new size
    const span = (className, text) => {
      const el = document.createElement('span');
      if (className) el.className = className;
      if (text !== undefined) el.textContent = text;
      return el;
    };
    const slotOf = (text, kind) => {
      const slot = span(kind ? `${cls('slot')} ${cls(`slot--${kind}`)}` : cls('slot'));
      slot.append(span('', text));
      return slot;
    };
    const liveOf = (slot) => [...slot.children].find((el) => !el.classList.contains('is-out'));
    const size = (el, axis) => parseFloat(getComputedStyle(el)[axis]) || 0;
    const shiftOf = (slot) => {
      const bleed = parseFloat(getComputedStyle(slot).paddingTop) || 0;
      return (d) => `translateY(calc(${d * 100}% + ${d * bleed}px))`;
    };
    // An outgoing text lifts out of the flow so the new one takes its place, except in a slot
    // that folds away: emptied of all flow, it would lose its baseline and push the line down
    const leave = (el, shift, dir, pin) => {
      const at = getComputedStyle(el).transform;
      el.getAnimations().forEach((a) => a.cancel());
      el.classList.add('is-out');
      if (pin) Object.assign(el.style, { position: 'absolute', top: '0', left: '0' });
      if (pin === 'block') el.style.right = '0';
      el.animate([{ transform: at === 'none' ? 'translateY(0)' : at }, { transform: shift(-dir) }], { duration, easing: EASE, fill: 'forwards' })
        .finished.then(() => el.remove(), () => {});
    };
    const swap = (slot, text, dir) => {
      const block = slot.classList.contains(cls('slot--block'));
      const axis = block ? 'height' : 'width';
      const from = size(slot, axis);
      slot.getAnimations().forEach((a) => a.cancel());
      const shift = shiftOf(slot);
      const current = liveOf(slot);
      if (current) leave(current, shift, dir, block ? 'block' : 'over');
      const next = span('', text);
      slot.append(next);
      const to = size(slot, axis);
      next.animate([{ transform: shift(dir) }, { transform: 'none' }], { duration, easing: EASE });
      if (Math.abs(to - from) > 0.5) slot.animate([{ [axis]: `${from}px` }, { [axis]: `${to}px` }], { duration, easing: EASE });
    };
    const grow = (slot, dir) => {
      const w = size(slot, 'width');
      slot.animate([{ width: '0px' }, { width: `${w}px` }], { duration, easing: EASE });
      slot.firstElementChild.animate([{ transform: shiftOf(slot)(dir) }, { transform: 'none' }], { duration, easing: EASE });
    };
    const shrink = (slot, dir) => {
      slot.classList.add('is-gone');
      const w = size(slot, 'width');
      slot.getAnimations().forEach((a) => a.cancel());
      slot.animate([{ width: `${w}px` }, { width: '0px' }], { duration, easing: EASE, fill: 'forwards' }).finished.then(() => slot.remove(), () => {});
      const current = liveOf(slot);
      if (current) leave(current, shiftOf(slot), dir);
    };
    // A digit asked back while it folds away unfolds from where it is, instead of a second slot
    // growing beside it: dragged back and forth over 25 seats, the number never narrows in between
    const revive = (slot, text, dir) => {
      slot.classList.remove('is-gone');
      const from = size(slot, 'width');
      slot.getAnimations().forEach((a) => a.cancel());
      const shift = shiftOf(slot);
      [...slot.children].forEach((el) => Object.assign(el.style, { position: 'absolute', top: '0', left: '0' }));
      const next = span('', text);
      slot.append(next);
      const to = size(slot, 'width');
      next.animate([{ transform: shift(dir) }, { transform: 'none' }], { duration, easing: EASE });
      slot.animate([{ width: `${from}px` }, { width: `${to}px` }], { duration, easing: EASE });
    };
    // A number, digit by digit from the right: a digit that changes rolls, a new one grows in on
    // the left, one that is no longer needed folds away
    // A digit waits its turn in the cascade only when its slot is at rest: while the slider is
    // dragged, every digit follows at once instead of falling behind
    const timers = new Map();
    signal.addEventListener('abort', () => timers.forEach(clearTimeout));
    const later = (slot, wait, run) => {
      clearTimeout(timers.get(slot));
      timers.delete(slot);
      if (!run) return;
      if (wait <= 0) {
        run();
        return;
      }
      timers.set(slot, setTimeout(() => {
        timers.delete(slot);
        if (slot.isConnected) run();
      }, wait));
    };
    const roll = (part, str, dir) => {
      if (part.text === str) return;
      part.text = str;
      const el = part.node;
      if (!dir) {
        [...el.children].forEach((s) => later(s));
        el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
        el.replaceChildren(...[...str].map((c) => slotOf(c)));
        return;
      }
      const slots = [...el.children].filter((s) => !s.classList.contains('is-gone'));
      let head = slots[0] || null;
      const n = Math.max(slots.length, str.length);
      for (let i = 1; i <= n; i += 1) {
        const slot = slots[slots.length - i];
        const c = str[str.length - i];
        if (slot && c !== undefined) {
          const busy = timers.has(slot) || slot.getAnimations({ subtree: true }).length > 0;
          later(slot);
          if (liveOf(slot)?.textContent !== c) later(slot, busy ? 0 : (str.length - i) * STAGGER * pace, () => swap(slot, c, dir));
        } else if (c !== undefined) {
          const folding = (head ? head.previousElementSibling : el.lastElementChild);
          if (folding?.classList.contains('is-gone')) {
            revive(folding, c, dir);
            head = folding;
            continue;
          }
          const added = slotOf(c);
          el.insertBefore(added, head);
          head = added;
          grow(added, dir);
        } else {
          later(slot);
          shrink(slot, dir);
        }
      }
    };
    const setWord = (part, text, dir) => {
      if (part.text === text) return;
      part.text = text;
      if (!dir) {
        part.node.getAnimations({ subtree: true }).forEach((a) => a.cancel());
        part.node.replaceChildren(span('', text));
        return;
      }
      swap(part.node, text, dir);
    };

    // A line written from a template: the screen reader gets the whole sentence, the eye gets
    // the same sentence with its numbers and words in slots
    const build = (el, tpl) => {
      if (!el) return null;
      const sr = span(cls('sr'));
      const shown = span(cls('shown'));
      shown.setAttribute('aria-hidden', 'true');
      const parts = [];
      tpl.split(/(\{\w+\})/).forEach((bit) => {
        const key = /^\{(\w+)\}$/.exec(bit)?.[1];
        if (MONEY.includes(key)) {
          const part = { key, kind: 'money', pre: document.createTextNode(''), node: span(cls('roll')), post: document.createTextNode('') };
          shown.append(part.pre, part.node, part.post);
          parts.push(part);
        } else if (COUNT.includes(key)) {
          const part = { key, kind: 'count', node: span(cls('roll')) };
          shown.append(part.node);
          parts.push(part);
        } else if (TEXT.includes(key)) {
          const part = { key, kind: 'word', node: slotOf('', 'word') };
          part.node.replaceChildren();
          shown.append(part.node);
          parts.push(part);
        } else if (bit) shown.append(bit);
      });
      el.replaceChildren(sr, shown);
      return { tpl, sr, parts, shown };
    };
    const single = (el, kind) => {
      if (!el) return null;
      const part = { key: kind === 'block' ? 'tag' : 'plan', kind: 'word', node: slotOf('', kind) };
      part.node.replaceChildren();
      part.node.setAttribute('aria-hidden', 'true');
      const sr = span(cls('sr'));
      el.replaceChildren(sr, part.node);
      return { tpl: `{${part.key}}`, sr, parts: [part] };
    };

    const sign = money(0);
    const totalSr = span(cls('sr'));
    const totalPart = { key: 'total', kind: 'money', node: span(cls('roll')) };
    totalPart.node.setAttribute('aria-hidden', 'true');
    const totalBits = [totalSr];
    const cur = (text, after) => {
      const el = span(after ? `${cls('cur')} ${cls('cur--after')}` : cls('cur'), text);
      el.setAttribute('aria-hidden', 'true');
      return el;
    };
    if (sign.pre.trim()) totalBits.push(cur(sign.pre.trim()));
    totalBits.push(totalPart.node);
    if (sign.post.trim()) totalBits.push(cur(sign.post.trim(), true));
    total.replaceChildren(...totalBits);

    const flowing = [build(q('line'), word('line')), build(q('note'), word('note'))];
    const lines = [single(q('plan'), 'word'), single(q('tag'), 'block'), ...flowing, build(q('cta'), word('cta'))].filter(Boolean);

    // A sentence that rolls onto one more line, or one less, eases what follows to its new place
    let movedAt = -Infinity;
    const heights = new WeakMap();
    const flow = new ResizeObserver((entries) => {
      entries.forEach(({ target }) => {
        const h = target.offsetHeight;
        const was = heights.get(target);
        heights.set(target, h);
        if (was === undefined || Math.abs(was - h) < 1 || still || performance.now() - movedAt > duration + STAGGER * 8 * pace) return;
        const box = target.parentElement;
        const at = box.getAnimations().length ? box.offsetHeight : was;
        box.getAnimations().forEach((a) => a.cancel());
        box.animate([{ height: `${at}px` }, { height: `${h}px` }], { duration, easing: EASE });
      });
    });
    flowing.forEach((line) => line && flow.observe(line.shown));
    signal.addEventListener('abort', () => flow.disconnect(), { once: true });

    // Ticks under the rail: the first step, each threshold, the last step
    const ticks = span(cls('ticks'));
    ticks.setAttribute('aria-hidden', 'true');
    const marks = [0];
    tiers.forEach((t) => {
      const i = stops.findIndex((s) => s >= t.from);
      if (i > 0 && (i - marks[marks.length - 1]) / last >= TICK_GAP && (last - i) / last >= TICK_GAP) marks.push(i);
    });
    if (last > 0) marks.push(last);
    const tickEls = marks.map((i) => {
      const tick = span(cls('tick'), counter.format(stops[i]));
      tick.style.setProperty('--kz-seat-at', last ? i / last : 0);
      ticks.append(tick);
      return { i, tick };
    });
    (q('range') || input.parentElement).append(ticks);

    // The billing switch: an ink pill with a copy of the labels in the light colour, cut to the
    // same shape by clip-path
    const billing = q('billing');
    const periods = billing ? [...billing.querySelectorAll(`.${cls('period')}`)] : [];
    const yearlyBtn = periods.find((b) => b.hasAttribute('data-yearly')) || periods[1];
    const monthlyBtn = periods.find((b) => b !== yearlyBtn);
    let yearly = !!yearlyBtn && yearlyBtn.getAttribute('aria-checked') === 'true';
    let ink = null;
    if (yearlyBtn && monthlyBtn) {
      ink = span(cls('ink'));
      ink.setAttribute('aria-hidden', 'true');
      periods.forEach((b) => {
        const ghost = span(cls('ghost'));
        ghost.append(...[...b.childNodes].map((n) => n.cloneNode(true)));
        ink.append(ghost);
      });
      billing.append(ink);
    }
    const place = (glide) => {
      if (!ink) return;
      const b = yearly ? yearlyBtn : monthlyBtn;
      const left = b.offsetLeft;
      const right = billing.clientWidth - left - b.offsetWidth;
      if (!glide) ink.style.transition = 'none';
      ink.style.setProperty('--kz-ind-l', `${left}px`);
      ink.style.setProperty('--kz-ind-r', `${right}px`);
      if (!glide) {
        ink.getBoundingClientRect();
        ink.style.transition = '';
      }
    };

    const cta = q('cta');
    const href = cta?.getAttribute('href');
    const link = (n) => {
      const seats = cta?.dataset.seatsParam;
      const bill = cta?.dataset.billingParam;
      if (!cta || href === null || (!seats && !bill)) return;
      try {
        const url = new URL(href, location.href);
        if (seats) url.searchParams.set(seats, n);
        if (bill) url.searchParams.set(bill, yearly ? 'yearly' : 'monthly');
        cta.setAttribute('href', url.origin === location.origin ? `${url.pathname}${url.search}${url.hash}` : url.href);
      } catch {}
    };

    let prev = null;
    const render = (animate) => {
      const n = stops[index];
      const tier = tierOf(n);
      const per = yearly ? tier.yearly : tier.monthly;
      const nums = { total: round(n * per), price: per, save: round(n * (tier.monthly - tier.yearly) * 12), count: n };
      const unit = plurals.select(n) === 'one' ? word('seat') : word('seats');
      const values = {
        total: money(nums.total).full,
        price: money(nums.price).full,
        save: money(nums.save).full,
        count: counter.format(n),
        unit,
        plan: tier.name,
        tag: tier.tag,
        lead: word(yearly ? 'leadYearly' : 'leadMonthly'),
      };
      const go = animate && !still && prev;
      if (go) movedAt = performance.now();
      const dirOf = (key) => (go ? Math.sign(nums[key] - prev.nums[key]) || 1 : 0);
      const wdir = go ? (n !== prev.n ? Math.sign(n - prev.n) : yearly ? -1 : 1) : 0;

      totalSr.textContent = values.total;
      roll(totalPart, money(nums.total).num, dirOf('total'));
      lines.forEach((line) => {
        line.sr.textContent = fill(line.tpl, values);
        line.parts.forEach((part) => {
          if (part.kind === 'word') setWord(part, values[part.key], wdir);
          else if (part.kind === 'count') roll(part, values.count, dirOf('count'));
          else {
            const m = money(nums[part.key]);
            part.pre.data = m.pre;
            part.post.data = m.post;
            roll(part, m.num, dirOf(part.key));
          }
        });
      });

      input.style.setProperty('--kz-seat-fill', last ? index / last : 0);
      input.setAttribute('aria-valuetext', fill(word('valuetext'), values));
      tickEls.forEach(({ i, tick }) => tick.classList.toggle('is-on', i <= index));
      link(n);
      prev = { n, nums };
    };

    const setBilling = (toYearly, focus) => {
      if (toYearly !== yearly) {
        yearly = toYearly;
        [monthlyBtn, yearlyBtn].forEach((b) => {
          const on = (b === yearlyBtn) === yearly;
          b.setAttribute('aria-checked', String(on));
          b.tabIndex = on ? 0 : -1;
        });
        place(true);
        render(true);
      }
      if (focus) (yearly ? yearlyBtn : monthlyBtn).focus();
    };
    if (ink) {
      monthlyBtn.addEventListener('click', () => setBilling(false), { signal });
      yearlyBtn.addEventListener('click', () => setBilling(true), { signal });
      billing.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
        event.preventDefault();
        setBilling(!yearly, true);
      }, { signal });
      const resize = new ResizeObserver(() => place(false));
      resize.observe(billing);
      signal.addEventListener('abort', () => resize.disconnect(), { once: true });
      document.fonts?.ready.then(() => !signal.aborted && place(false));
    }
    input.addEventListener('input', () => {
      index = Math.min(last, Math.max(0, Math.round(+input.value)));
      render(true);
    }, { signal });

    place(false);
    render(false);
    requestAnimationFrame(() => requestAnimationFrame(() => !signal.aborted && root.classList.add('is-live')));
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
