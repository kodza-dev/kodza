// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Estimate Calculator
// Works the total out of the inputs and rolls it digit by digit, with its likely range, and
// slides the ink pill of the option rows. The inputs stay native: keys, form values and events
// are the browser's.
// The formula is written in data- attributes, no code:
//   on the root: data-base (the starting amount), data-round (rounds every figure, e.g. 100),
//     data-spread ("10%" either way, or "-10% +25%"), data-currency, data-locale (else the
//     page's lang), and for a monthly payment data-model="loan" with data-rate (yearly %) and
//     data-years;
//   on a range: data-add-each (added per step of its value) or data-times-each (multiplies by
//     its value), data-unit ("page|pages") or data-format="currency" for its readout;
//   on a radio or a checkbox, counted when checked: data-add, data-times, and for a loan
//     data-rate (added to the root's rate) or data-years.
//   total = (base + every add) × every times; a loan turns that amount into its monthly payment.
// The words it writes are set per instance with data-text-<key> (see WORDS). A data-param on
// the call-to-action puts the total in its link (?budget=5800). Timing: the constants below.
(() => {
  const SELECTOR = '[data-kodza-estimate-calculator]';
  // Every word the script writes; data-text-range="…" on the root replaces WORDS.range
  const WORDS = {
    range: 'Likely {low} to {high}',
    value: '{value} {unit}', // a range's readout, with data-unit
    status: '{label}: {total}. {range}', // what a screen reader hears once the figures settle
  };
  const ROLL = 600; // ms, one character rolling to the next
  const STAGGER = 60; // ms between two characters, from the right
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const SAY = 700; // ms of quiet before the new total is read out (a wait, not motion)
  const LEAD = 0.7; // the pill: its front edge arrives in this share of the slide
  const LAG = 0.14; // its back edge waits this share of the slide before it follows
  const SAMPLES = 30; // keyframes per slide: each edge follows its own curve
  const ease = (t) => 1 - (1 - t) ** 4; // close to cubic-bezier(0.22, 1, 0.36, 1)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const seconds = (value) => {
    const n = parseFloat(value);
    if (!(n >= 0)) return 0.55;
    return /ms\s*$/.test(value) ? n / 1000 : n;
  };
  const cls = (name) => `kodza-estimate-calculator__${name}`;
  const NUMERIC = ['integer', 'group', 'decimal', 'fraction'];
  let copies = 0;

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const amount = root.querySelector(`.${cls('amount')}`);
    if (!amount) return;
    const duration = ROLL * pace;
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const locale = root.dataset.locale || document.documentElement.lang || 'en-US';
    const currency = root.dataset.currency || 'USD';
    const numberFormat = (options) => {
      try {
        return new Intl.NumberFormat(locale, options);
      } catch {
        return new Intl.NumberFormat('en-US', options.style ? { ...options, currency: 'USD' } : options);
      }
    };
    const whole = numberFormat({ style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 });
    const cents = numberFormat({ style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const counter = numberFormat({ maximumFractionDigits: 2 });
    let plurals;
    try {
      plurals = new Intl.PluralRules(locale);
    } catch {
      plurals = new Intl.PluralRules('en-US');
    }
    // A sum split around its digits: the sign stays, the digits roll
    const money = (v) => {
      const parts = (Number.isInteger(v) ? whole : cents).formatToParts(v);
      const first = parts.findIndex((p) => NUMERIC.includes(p.type));
      const last = parts.findLastIndex((p) => NUMERIC.includes(p.type));
      const join = (list) => list.map((p) => p.value).join('');
      return { pre: join(parts.slice(0, first)), num: join(parts.slice(first, last + 1)), post: join(parts.slice(last + 1)), full: join(parts) };
    };
    const fill = (tpl, values) => tpl.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));
    const span = (className, text) => {
      const el = document.createElement('span');
      if (className) el.className = className;
      if (text !== undefined) el.textContent = text;
      return el;
    };

    // The roll: each character sits in a slot that clips it. The old one leaves on one side
    // while the new one comes in from the other, right to left, and a slot that grows or shrinks
    // animates its width, so nothing beside it jumps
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
    const leave = (el, shift, dir, pin) => {
      const at = getComputedStyle(el).transform;
      el.getAnimations().forEach((a) => a.cancel());
      el.classList.add('is-out');
      if (pin) Object.assign(el.style, { position: 'absolute', top: '0', left: '0' });
      el.animate([{ transform: at === 'none' ? 'translateY(0)' : at }, { transform: shift(-dir) }], { duration, easing: EASE, fill: 'forwards' }).finished.then(() => el.remove(), () => {});
    };
    const swap = (slot, text, dir) => {
      const from = size(slot, 'width');
      slot.getAnimations().forEach((a) => a.cancel());
      const shift = shiftOf(slot);
      const current = liveOf(slot);
      if (current) leave(current, shift, dir, true);
      const next = span('', text);
      slot.append(next);
      const to = size(slot, 'width');
      next.animate([{ transform: shift(dir) }, { transform: 'none' }], { duration, easing: EASE });
      if (Math.abs(to - from) > 0.5) slot.animate([{ width: `${from}px` }, { width: `${to}px` }], { duration, easing: EASE });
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
    // Rolls a string into a row of slots, matched from the right (units under units)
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
          const folding = head ? head.previousElementSibling : el.lastElementChild;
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

    // A line of text with figures in it: what screen readers read in one piece, and what is
    // shown, with a rolling row for each figure
    const build = (el, tpl, kinds) => {
      const sr = span(cls('sr'));
      const shown = span(cls('shown'));
      shown.setAttribute('aria-hidden', 'true');
      const parts = [];
      tpl.split(/(\{\w+\})/).forEach((bit) => {
        const key = bit.match(/^\{(\w+)\}$/)?.[1];
        const kind = key && kinds[key];
        if (!kind) {
          if (bit) shown.append(bit);
          return;
        }
        const part = { key, kind, node: kind === 'word' ? span(`${cls('slot')} ${cls('slot--word')}`) : span(cls('roll')) };
        if (kind === 'money') {
          part.pre = document.createTextNode('');
          part.post = document.createTextNode('');
          shown.append(part.pre, part.node, part.post);
        } else {
          shown.append(part.node);
        }
        parts.push(part);
      });
      el.replaceChildren(sr, shown);
      return { tpl, sr, parts };
    };
    const paint = (line, values, dirs) => {
      const strings = {};
      line.parts.forEach((part) => {
        const v = values[part.key];
        const dir = dirs[part.key] || 0;
        if (part.kind === 'money') {
          const m = money(v);
          part.pre.textContent = m.pre;
          part.post.textContent = m.post;
          strings[part.key] = m.full;
          roll(part, m.num, dir);
        } else if (part.kind === 'count') {
          strings[part.key] = counter.format(v);
          roll(part, strings[part.key], dir);
        } else {
          strings[part.key] = v;
          setWord(part, v, dir);
        }
      });
      line.sr.textContent = fill(line.tpl, strings).trim();
      return line.sr.textContent;
    };

    // Two copies on a page with the same radio name would share one choice: each copy gets its own
    const names = new Set([...root.querySelectorAll(`.${cls('radio')}`)].map((radio) => radio.name).filter(Boolean));
    names.forEach((name) => {
      const group = [...document.getElementsByName(name)];
      const own = group.filter((el) => root.contains(el));
      if (own.length < group.length) {
        let next;
        do {
          copies += 1;
          next = `${name}-${copies}`;
        } while (document.getElementsByName(next).length);
        own.forEach((el) => { el.name = next; });
      }
      // Another copy with the same name may have taken the choice before this one was renamed: its checked attribute says what it had
      const picked = own.find((el) => el.defaultChecked);
      if (picked && !own.some((el) => el.checked)) picked.checked = true;
    });

    // The formula, read from the data- attributes
    const num = (el, key, fallback) => {
      const v = parseFloat(el.dataset[key]);
      return Number.isFinite(v) ? v : fallback;
    };
    const sliders = [...root.querySelectorAll(`.${cls('slider')}`)];
    const choices = [...root.querySelectorAll(`.${cls('radio')}, .${cls('check')}`)];
    const loan = root.dataset.model === 'loan';
    const step = num(root, 'round', 1) || 1;
    const snap = (v) => Math.max(0, Number((Math.round(v / step) * step).toFixed(2)));
    const spread = (root.dataset.spread || '').match(/[-+]?\d*\.?\d+/g)?.map((n) => Math.abs(Number(n))) || [0];
    const below = spread[0] / 100;
    const above = (spread[1] ?? spread[0]) / 100;
    const compute = () => {
      let add = num(root, 'base', 0);
      let times = 1;
      let rate = num(root, 'rate', 0);
      let years = num(root, 'years', 20);
      const take = (el, v) => {
        add += num(el, 'add', 0) + v * num(el, 'addEach', 0);
        times *= num(el, 'times', 1);
        if ('timesEach' in el.dataset) times *= v * num(el, 'timesEach', 1);
        rate += num(el, 'rate', 0);
        years = num(el, 'years', years);
      };
      sliders.forEach((el) => take(el, Number.isFinite(el.valueAsNumber) ? el.valueAsNumber : 0));
      choices.forEach((el) => el.checked && take(el, 1));
      let value = add * times;
      if (loan) {
        const r = rate / 1200;
        const n = Math.max(1, Math.round(years * 12));
        value = r ? (value * r) / (1 - (1 + r) ** -n) : value / n;
      }
      return { total: snap(value), low: snap(value * (1 - below)), high: snap(value * (1 + above)) };
    };

    // The total: its sign raised on the side the locale puts it, its digits rolling
    const label = root.querySelector(`.${cls('label')}`);
    const per = root.querySelector(`.${cls('per')}`);
    const totalSr = span(cls('sr'));
    const totalPart = { node: span(cls('roll')) };
    totalPart.node.setAttribute('aria-hidden', 'true');
    const sign = money(0);
    const cur = (text, after) => {
      const el = span(after ? `${cls('cur')} ${cls('cur--after')}` : cls('cur'), text.trim());
      el.setAttribute('aria-hidden', 'true');
      return el;
    };
    amount.replaceChildren(totalSr, ...(sign.pre.trim() ? [cur(sign.pre)] : []), totalPart.node, ...(sign.post.trim() ? [cur(sign.post, true)] : []));
    const rangeEl = root.querySelector(`.${cls('range')}`);
    const rangeLine = rangeEl ? build(rangeEl, word('range'), { low: 'money', high: 'money' }) : null;
    const fields = sliders.map((input) => {
      const out = input.closest(`.${cls('field')}`)?.querySelector(`.${cls('value')}`);
      const units = (input.dataset.unit || '').split('|');
      const asMoney = input.dataset.format === 'currency';
      const tpl = asMoney || !units[0] ? '{value}' : word('value');
      return { input, units, line: out ? build(out, tpl, { value: asMoney ? 'money' : 'count', unit: 'word' }) : null };
    });
    const unitOf = (units, v) => (units.length > 1 && plurals.select(v) !== 'one' ? units[1] : units[0]);

    // Read out once the visitor stops, not at every step of a drag
    const status = span(cls('sr'));
    status.setAttribute('aria-live', 'polite');
    status.setAttribute('aria-atomic', 'true');
    root.append(status);
    let saying = 0;
    signal.addEventListener('abort', () => clearTimeout(saying));

    const cta = root.querySelector(`.${cls('cta')}`);
    const href = cta?.getAttribute('href') ?? null;
    const link = (total) => {
      const param = cta?.dataset.param;
      if (!param || href === null) return;
      try {
        const url = new URL(href, location.href);
        url.searchParams.set(param, String(total));
        cta.setAttribute('href', url.origin === location.origin ? `${url.pathname}${url.search}${url.hash}` : url.href);
      } catch {}
    };

    let prev = null;
    const render = (animate) => {
      const now = compute();
      const values = fields.map((field) => field.input.valueAsNumber);
      const go = animate && !still && prev;
      const dirOf = (a, b) => (go ? Math.sign(a - b) || 1 : 0);
      const totalText = money(now.total).full;
      totalSr.textContent = per ? `${totalText} ${per.textContent.trim()}` : totalText;
      roll(totalPart, money(now.total).num, dirOf(now.total, prev?.total));
      const rangeText = rangeLine ? paint(rangeLine, now, { low: dirOf(now.low, prev?.low), high: dirOf(now.high, prev?.high) }) : '';
      fields.forEach((field, i) => {
        const { input, units, line } = field;
        const v = values[i];
        const min = input.min === '' ? 0 : parseFloat(input.min);
        const max = input.max === '' ? 100 : parseFloat(input.max);
        input.style.setProperty('--kz-estimate-fill', String(max > min ? (v - min) / (max - min) : 0));
        if (!line) return;
        const dir = dirOf(v, prev?.values[i]);
        input.setAttribute('aria-valuetext', paint(line, { value: v, unit: unitOf(units, v) }, { value: dir, unit: dir }));
      });
      link(now.total);
      if (animate && prev && (now.total !== prev.total || now.low !== prev.low || now.high !== prev.high)) {
        clearTimeout(saying);
        saying = setTimeout(() => {
          status.textContent = fill(word('status'), { label: label?.textContent.trim() || '', total: totalSr.textContent, range: rangeText }).trim();
        }, SAY);
      }
      prev = { ...now, values };
    };
    root.addEventListener('input', () => render(true), { signal });
    // A form reset puts the inputs back without an input event
    root.closest('form')?.addEventListener('reset', () => requestAnimationFrame(() => render(true)), { signal });
    render(false);

    // The ink pill of each option row: it slides to the option you pick, its front edge first and
    // its back edge catching up, with a white copy of the labels cut to the same shape
    const pillDuration = seconds(getComputedStyle(root).getPropertyValue('--kz-estimate-duration')) * pace * 1000;
    root.querySelectorAll(`.${cls('track')}`).forEach((track) => {
      const options = [...track.querySelectorAll(`.${cls('option')}`)];
      const inputs = options.map((option) => option.querySelector(`.${cls('radio')}`));
      if (!options.length || inputs.some((input) => !input)) return;
      const lane = span(cls('lane'));
      lane.setAttribute('aria-hidden', 'true');
      const pill = span(cls('pill'));
      const edge = span(cls('edge'));
      const mirror = span(cls('mirror'));
      const ghosts = options.map((option) => {
        const ghost = span(cls('ghost'));
        const text = option.querySelector(`.${cls('text')}`);
        if (text) ghost.append(text.cloneNode(true));
        return ghost;
      });
      mirror.append(...ghosts);
      edge.append(mirror);
      pill.append(edge);
      lane.append(pill);
      track.append(lane);
      // Each option's place in the lane, in its own pixels (a parent scaled by a transform, like
      // a thumbnail, changes nothing)
      let boxes = [];
      const measure = () => {
        const box = lane.getBoundingClientRect();
        const scale = box.width / lane.offsetWidth || 1;
        const full = lane.offsetWidth;
        boxes = options.map((option) => {
          const rect = option.getBoundingClientRect();
          const left = (rect.left - box.left) / scale;
          const width = rect.width / scale;
          return { left, width, right: full - left - width };
        });
        ghosts.forEach((ghost, i) => {
          ghost.style.left = `${boxes[i].left}px`;
          ghost.style.width = `${boxes[i].width}px`;
        });
      };
      // The three moving layers for given edges: the windows put their cuts there, the ink
      // cancels their shift and stays put
      const shifts = ({ left, right }) => [left, -left - right, right];
      const rest = (edges) => {
        track.style.setProperty('--kz-estimate-l', `${edges.left}px`);
        track.style.setProperty('--kz-estimate-r', `${edges.right}px`);
      };
      let move = null;
      const edgesAt = ({ from, to, forward, grow: opening }, t) => {
        const front = ease(opening ? t : Math.min(1, t / LEAD));
        const back = opening ? front : ease(Math.max(0, (t - LAG) / (1 - LAG)));
        return {
          left: from.left + (to.left - from.left) * (forward ? back : front),
          right: from.right + (to.right - from.right) * (forward ? front : back),
        };
      };
      const now = () => {
        const t = move?.animations[0].currentTime;
        return move && t != null && move.animations[0].playState === 'running' ? edgesAt(move, Math.min(1, t / pillDuration)) : null;
      };
      const stop = () => {
        move?.animations.forEach((animation) => animation.cancel());
        move = null;
      };
      // From nothing chosen, the pill opens from the middle of the option
      const slide = (from, to) => {
        stop();
        rest(to);
        if (still || !pillDuration) return;
        const opening = !from;
        if (opening) from = { left: to.left + to.width / 2, right: to.right + to.width / 2 };
        const plan = { from, to, grow: opening, forward: to.left > from.left };
        const frames = [[], [], []];
        for (let i = 0; i <= SAMPLES; i += 1) {
          shifts(edgesAt(plan, i / SAMPLES)).forEach((x, n) => frames[n].push({ transform: `translateX(${x}px)` }));
        }
        const timing = { duration: pillDuration, easing: 'linear' };
        move = { ...plan, animations: [pill, edge, mirror].map((el, n) => el.animate(frames[n], timing)) };
        move.animations[0].onfinish = () => { move = null; };
      };
      const clear = () => {
        stop();
        track.style.removeProperty('--kz-estimate-l');
        track.style.removeProperty('--kz-estimate-r');
      };
      let current = inputs.findIndex((input) => input.checked);
      const update = () => {
        const next = inputs.findIndex((input) => input.checked);
        if (next === current) return;
        const from = now() || boxes[current] || null;
        current = next;
        if (next < 0) return clear();
        slide(from, boxes[next]);
      };
      // A resize that leaves the options where they are (the page around it) lets a slide run on
      const place = () => {
        const before = boxes;
        measure();
        const same = move && boxes.every((box, i) => Math.abs(box.left - before[i].left) < 0.5 && Math.abs(box.width - before[i].width) < 0.5);
        if (same) return;
        stop();
        if (current >= 0) rest(boxes[current]);
        else clear();
      };
      track.addEventListener('change', update, { signal });
      root.closest('form')?.addEventListener('reset', () => requestAnimationFrame(update), { signal });
      place();
      const observer = new ResizeObserver(place);
      observer.observe(track);
      signal.addEventListener('abort', () => {
        observer.disconnect();
        stop();
      });
      document.fonts?.ready.then(() => !signal.aborted && place());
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
