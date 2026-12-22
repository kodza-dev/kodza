// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Lead Time
// The steps of a project, drawn as bars to scale. Ask "When" and the bars cut themselves into a real
// calendar: pick the day you start, the title gives the day it ends. Weekends and closed days are
// skipped, and the link at the bottom carries the chosen date.
// Settings: data-days on each step (working days). On the root: data-week (5, 6 or 7 working days a
// week), data-closed (days or ranges, "2027-05-01 12-24/01-02", without a year: every year) and
// data-lead (days before the first possible start). The look: the --kz-lead-* variables.
(() => {
  const SELECTOR = '.kodza-lead-time';

  // Every text the script writes. Override with data-text-<key> on the root.
  const WORDS = {
    long: 'How long',
    when: 'When',
    week: 'Week {n}',
    day: '{n} day',
    days: '{n} days',
    note: '{n} working days. Weekends not included.',
    on: 'on {date}.',
    start: 'Start',
    hint: 'Or pick any day.',
    closed: 'Closed',
    done: 'Done',
    earlier: 'A week earlier',
    later: 'A week later',
    pick: 'Start on {date}',
    calendar: 'Pick the start day',
    result: 'Starts {start}, done {end}.',
  };

  const DURATION = 1150; // ms, from the bars to the calendar
  const FLOW = 8.5; // how fast the bars follow a new start day
  const ROLL = 11; // how fast a date rolls to the next one
  const GAP = 3; // px around a day
  const HORIZON = 26; // weeks one can start in
  const ROW = 58; // px, the smallest height of a week

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): the clock of the script
  // runs by it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  const DAY = 864e5;
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const mix = (a, b, p) => a + (b - a) * p;
  const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (2 - 2 * p) ** 3 / 2);
  const part = (t, from, to) => ease(clamp((t - from) / (to - from)));
  const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all);

  const node = (tag, name, parent, attrs = {}) => {
    const el = document.createElement(tag);
    if (name) el.className = name.split(' ').map((n) => `kodza-lead-time__${n}`).join(' ');
    for (const key in attrs) el.setAttribute(key, attrs[key]);
    if (parent) parent.append(el);
    return el;
  };

  // Critically damped spring: no overshoot, keeps its speed when the target changes.
  const spring = (s, target, speed, dt) => {
    const x = s.x - target;
    const k = Math.exp(-speed * dt);
    const c = s.v + speed * x;
    s.x = target + (x + c * dt) * k;
    s.v = (s.v - speed * c * dt) * k;
    if (Math.abs(s.x - target) < 0.0015 && Math.abs(s.v) < 0.02) {
      s.x = target;
      s.v = 0;
      return false;
    }
    return true;
  };

  const tile = (x, y, w, h, l, r) => {
    l = Math.min(l, w / 2, h / 2);
    r = Math.min(r, w / 2, h / 2);
    const f = (n) => n.toFixed(2);
    return `M${f(x + l)} ${f(y)}H${f(x + w - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)}V${f(y + h - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w - r)} ${f(y + h)}H${f(x + l)}A${f(l)} ${f(l)} 0 0 1 ${f(x)} ${f(y + h - l)}V${f(y + l)}A${f(l)} ${f(l)} 0 0 1 ${f(x + l)} ${f(y)}Z`;
  };

  // One line of text that rolls to the next, whatever it was doing before.
  const roller = (el, text) => {
    el.classList.add('kodza-lead-time__roll');
    el.textContent = '';
    let lines = [];
    const add = (value, y) => {
      const span = document.createElement('span');
      span.textContent = value;
      span.style.transform = `translateY(${y * 100}%)`;
      el.append(span);
      const line = { span, value, x: y, v: 0, to: 0, wait: 0 };
      lines.push(line);
      return line;
    };
    add(text, 0);
    return {
      set(value, dir, wait = 0) {
        const known = lines.find((l) => l.value === value);
        if (known && known.to === 0) return;
        for (const l of lines) {
          if (l === known) continue;
          if (l.to === 0) l.wait = wait;
          l.to = -dir * 1.05;
          l.span.setAttribute('aria-hidden', 'true');
        }
        const next = known || add(value, dir * 1.05);
        next.to = 0;
        next.wait = wait;
        next.span.removeAttribute('aria-hidden');
      },
      replace(value) {
        lines.forEach((l) => l.span.remove());
        lines = [];
        add(value, 0);
      },
      step(dt, still) {
        let busy = false;
        lines = lines.filter((l) => {
          if (l.wait > 0 && !still) {
            l.wait -= dt;
            return (busy = true);
          }
          const moving = still ? false : spring(l, l.to, ROLL, dt);
          if (still) l.x = l.to;
          l.span.style.transform = l.x ? `translateY(${(l.x * 100).toFixed(2)}%)` : 'none';
          if (moving) busy = true;
          else if (l.to) {
            l.span.remove();
            return false;
          }
          return true;
        });
        return busy;
      },
    };
  };

  function mount(root, signal) {
    const word = (key, values = {}) =>
      fill(root.getAttribute(`data-text-${key}`) ?? WORDS[key], values);
    const locale =
      root.dataset.locale || root.closest('[lang]')?.lang || document.documentElement.lang || 'en';
    const W = clamp(Number(root.dataset.week) || 5, 1, 7);

    const list = root.querySelector('.kodza-lead-time__steps');
    const items = [...list.children];
    const names = items.map((li) => li.querySelector('.kodza-lead-time__name').textContent.trim());
    const lengths = items.map((li) => Math.max(1, Math.round(Number(li.dataset.days)) || 1));
    const N = items.length;
    const total = lengths.reduce((a, b) => a + b, 0);
    const weeks = Math.ceil(total / W);

    const format = (options) => {
      const f = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options });
      return (day) => f.format(day * DAY);
    };
    const full = format({ weekday: 'long', day: 'numeric', month: 'long' });
    const dayMonth = format({ day: 'numeric', month: 'long' });
    const dayMonthShort = format({ day: 'numeric', month: 'short' });
    const weekday = format({ weekday: 'short' });
    const monthShort = format({ month: 'short' });
    const range = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month: 'short' });
    const iso = (day) => new Date(day * DAY).toISOString().slice(0, 10);

    const weekOf = (day) => Math.floor((day - 4) / 7);
    const colOf = (day) => (((day - 4) % 7) + 7) % 7;
    const slotOf = (day) => weekOf(day) * W + colOf(day);

    const shut = (root.dataset.closed || '').split(/[\s,]+/).filter(Boolean).map((s) => s.split('/'));
    const isShut = (day) => {
      const date = iso(day);
      return shut.some(([a, b = a]) => {
        const d = a.length > 5 ? date : date.slice(5);
        return a <= b ? d >= a && d <= b : d >= a || d <= b;
      });
    };
    const works = (day) => colOf(day) < W && !isShut(day);

    const now = new Date();
    const today = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY);
    // A whole year closed is a typo: it would never find a day to start
    if (!Array.from({ length: 366 }, (_, i) => today + i).some(works)) shut.length = 0;
    let first = today + Math.max(0, Number(root.dataset.lead ?? 7) || 0);
    while (colOf(first)) first++;
    while (!works(first)) first++;
    const last = first + HORIZON * 7;

    const plan = (start) => {
      const days = [];
      for (let d = start; days.length < total; d++) if (works(d)) days.push(d);
      const bounds = [];
      const spans = [];
      let k = 0;
      for (const n of lengths) {
        bounds.push(slotOf(days[k]));
        spans.push([days[k], days[k + n - 1]]);
        k += n;
      }
      bounds.push(slotOf(days[total - 1]) + 1);
      return { start, end: days[total - 1], bounds, spans };
    };
    let R = 1;
    for (let d = first; d <= last; d++) {
      if (works(d)) R = Math.max(R, weekOf(plan(d).end) - weekOf(d) + 1);
    }
    const shutSlots = [];
    for (let d = first; d < last + 7 * weeks + 400; d++) if (colOf(d) < W && isShut(d)) shutSlots.push(slotOf(d));
    const worked = (a, b) => {
      let n = b - a;
      for (const c of shutSlots) n -= Math.max(0, Math.min(b, c + 1) - Math.max(a, c));
      return n;
    };

    let current = plan(first);
    let view = weekOf(first);
    let goal = 0;
    let t = 0;
    let speed = 0;
    let hot = -1;
    let active = first;
    let wantFocus = false;
    const bounds = current.bounds.map((x) => ({ x, v: 0 }));
    const scroll = { x: view, v: 0 };
    const glow = lengths.map(() => ({ x: 1, v: 0 }));

    const head = root.querySelector('.kodza-lead-time__head');
    const answerEl = root.querySelector('.kodza-lead-time__answer');
    const answer = answerEl.textContent.trim();
    const title = roller(answerEl, answer);

    const toggle = node('div', 'switch', head, { role: 'group' });
    const choices = ['long', 'when'].map((key, i) => {
      const b = node('button', 'choice', toggle, { type: 'button', 'aria-pressed': String(!i) });
      b.textContent = word(key);
      b.addEventListener('click', () => go(i), { signal });
      return b;
    });
    const pill = node('div', 'pill', toggle, { 'aria-hidden': 'true' });
    for (const key of ['long', 'when']) node('span', '', pill).textContent = word(key);

    const stage = node('div', 'stage');
    list.before(stage);
    root.style.setProperty('--kz-lead-count', N);
    root.style.setProperty('--kz-lead-fit', `${R * ROW}px`);
    stage.append(list);
    const inners = items.map((li) => {
      const inner = node('div', 'inner');
      inner.append(...li.childNodes);
      li.append(inner);
      return inner;
    });
    const lengthsText = lengths.map((n) => word(n > 1 ? 'days' : 'day', { n }));
    const whens = inners.map((inner, i) => {
      const line = node('div', 'line');
      const name = inner.querySelector('.kodza-lead-time__name');
      name.before(line);
      line.append(name);
      return roller(node('span', 'when', line), lengthsText[i]);
    });

    const board = node('div', 'board', stage);
    const cols = node('div', 'cols', board, { 'aria-hidden': 'true' });
    const labels = Array.from({ length: 7 }, (_, k) => {
      const slot = node('div', 'col', cols);
      const strip = node('div', 'strip', slot);
      const week = node('span', '', strip);
      week.textContent = word('week', { n: weeks });
      node('span', '', strip).textContent = weekday(4 + k);
      return { slot, strip, week };
    });
    const field = node('div', 'field', board);
    const drawing = node('div', 'drawing', field, { 'aria-hidden': 'true' });
    const vlines = Array.from({ length: 8 }, () => node('i', 'v', drawing));
    const hlines = Array.from({ length: R + 2 }, () => node('i', 'h', drawing));

    const POOL = R + 2;
    const sheet = (parent, base) =>
      Array.from({ length: POOL }, () => {
        const row = node('div', 'row', parent);
        const strip = node('div', 'strip', node('div', 'nums', row));
        const cells = Array.from({ length: 7 }, () => node('span', '', strip));
        const notes = base
          ? (() => {
              const s = node('div', 'strip', node('div', 'notes', row));
              return Array.from({ length: 7 }, () => node('span', '', s));
            })()
          : [];
        return { row, strip, cells, notes, week: null };
      });
    const base = sheet(drawing, true);
    // Dark twins of the bar names, uncovered when a bar fades under a hovered step.
    const under = node('div', 'under', drawing);
    const inks = lengths.map((_, i) => {
      const el = node('div', 'ink', drawing);
      return { el, rows: sheet(el), tags: [], twins: [], name: names[i], tagWidth: 0 };
    });
    const finish = node('div', 'finish', drawing);
    const finishRows = sheet(finish);
    const finishTag = node('div', 'tag', finish);
    const finishText = node('span', '', finishTag);
    finishText.textContent = word('done');
    const rings = [0, 1].map(() => node('i', 'ring', drawing));

    const days = node('div', 'days', field, { role: 'group', 'aria-label': word('calendar') });
    const buttons = Array.from({ length: POOL }, () => {
      const row = node('div', 'row', days);
      const cells = Array.from({ length: 7 }, () => {
        const b = node('button', 'day', row, { type: 'button', tabindex: '-1' });
        node('span', 'day-n', b);
        node('span', 'day-start', b).textContent = word('start');
        return b;
      });
      return { row, cells, week: null };
    });

    const foot = node('div', 'foot', root);
    const note = node('p', 'note', node('div', 'mask', foot));
    note.textContent = word('note', { n: total });
    const tools = node('div', 'tools', node('div', 'mask', foot));
    const picker = node('div', 'picker', tools);
    const prev = node('button', 'arrow', picker, { type: 'button', 'aria-label': word('earlier') });
    const chosen = node('span', 'chosen', picker);
    node('span', 'word', chosen).textContent = word('start');
    const chosenDate = node('span', 'date', chosen);
    const next = node('button', 'arrow', picker, { type: 'button', 'aria-label': word('later') });
    prev.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg>';
    next.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>';
    node('span', 'hint', tools).textContent = word('hint');
    const ask = root.querySelector('.kodza-lead-time__ask');
    if (ask) tools.append(ask);
    const askHref = ask?.getAttribute('href') || '';
    const status = node('p', 'status', root, { role: 'status' });

    let stacked = false;
    const startText = (day) =>
      `${weekday(day)} ${stacked ? dayMonthShort(day) : dayMonth(day)}`;
    const startRoll = roller(chosenDate, startText(first));

    const pen = document.createElement('canvas').getContext('2d');
    let size = { w: 0 };
    let every = 1; // weeks per column, under the bars
    const layout = () => {
      const w = field.clientWidth;
      const h = field.clientHeight;
      if (!w || !h) return;
      const was = stacked;
      stacked = list.offsetWidth > board.offsetWidth * 0.98;
      const bar = stacked ? 34 : 56;
      const row = h / N;
      const widest = labels[0].week;
      widest.textContent = word('week', { n: weeks });
      every = Math.max(Math.ceil(weeks / 7), Math.ceil((weeks * (widest.offsetWidth + 4)) / w));
      labels.forEach((l, k) => {
        l.week.textContent = k * every < weeks ? word('week', { n: k * every + 1 }) : '';
      });
      size = {
        w,
        h,
        row,
        bar,
        radius: parseFloat(getComputedStyle(rings[0]).borderTopLeftRadius) || 0,
        round: parseFloat(getComputedStyle(toggle).borderTopLeftRadius) || 0,
        bars: items.map((_, i) => (stacked ? (i + 1) * row - bar - 14 : (i + 0.5) * row - bar / 2)),
      };
      root.style.setProperty('--kz-lead-row', `${h / R}px`);
      if (was !== stacked) startRoll.replace(startText(current.start));
      // As wide as the longest date it can show, in any language: the arrows stay in place
      const { fontWeight, fontSize, fontFamily, letterSpacing } = getComputedStyle(chosenDate);
      pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
      let longest = 0;
      for (let day = first; day <= last; day++) {
        const text = startText(day).replace(/\d/g, '0');
        longest = Math.max(longest, pen.measureText(text).width + text.length * (parseFloat(letterSpacing) || 0));
      }
      chosenDate.style.width = `${Math.ceil(longest) + 3}px`;
      for (const ink of inks) {
        while (ink.tags.length < R * 2 + 2) {
          for (const [tags, parent] of [[ink.tags, ink.el], [ink.twins, under]]) {
            const tag = node('div', 'tag', parent);
            node('span', '', tag).textContent = ink.name;
            tags.push(tag);
          }
        }
        ink.tagWidth = ink.tags[0].firstChild.offsetWidth;
      }
      finishTag.style.fontSize = '';
      const inset = w / 7 < 60 ? 7 : 9;
      const font = parseFloat(getComputedStyle(finishTag).fontSize);
      const fit = (font * (w / 7 - 6 - inset - 4)) / finishText.offsetWidth;
      finishTag.style.fontSize = `${Math.min(font, fit).toFixed(2)}px`;
      finishTag.style.visibility = fit < 10 ? 'hidden' : '';
      size.inset = inset;
      paint();
    };

    const fillRow = (r, week) => {
      if (r.week === week) return;
      r.week = week;
      for (let c = 0; c < 7; c++) {
        const day = week * 7 + 4 + c;
        const d = new Date(day * DAY).getUTCDate();
        r.cells[c].textContent = d === 1 ? `1 ${monthShort(day)}` : d;
        const off = c >= W || day < first;
        const closed = c < W && isShut(day);
        r.cells[c].className = closed ? 'is-shut' : off ? 'is-off' : '';
        if (r.notes[c]) r.notes[c].textContent = closed && !off ? word('closed') : '';
      }
    };
    const fillButtons = (r, week) => {
      if (r.week !== week) {
        r.week = week;
        for (let c = 0; c < 7; c++) {
          const day = week * 7 + 4 + c;
          const b = r.cells[c];
          b.dayNumber = day;
          b.disabled = !(works(day) && day >= first && day <= last);
          b.firstChild.textContent = new Date(day * DAY).getUTCDate();
          b.setAttribute('aria-label', word('pick', { date: full(day) }));
        }
      }
      for (const b of r.cells) {
        const s = slotOf(b.dayNumber);
        const inked = colOf(b.dayNumber) < W && s >= current.bounds[0] && s < current.bounds[N] - 1;
        b.classList.toggle('is-inked', inked);
        b.tabIndex = b.dayNumber === active ? 0 : -1;
        if (b.dayNumber === current.start) b.setAttribute('aria-current', 'date');
        else b.removeAttribute('aria-current');
      }
    };

    // Cuts [a, b] at the week ends and around closed days, in calendar order.
    const pieces = (a, b) => {
      const out = [];
      if (b - a < 0.001) return out;
      for (let r = Math.floor(a / W); r * W < b; r++) {
        let from = Math.max(a, r * W);
        const to = Math.min(b, (r + 1) * W);
        for (const c of shutSlots) {
          if (c + 1 <= from || c >= to) continue;
          if (c > from) out.push([r, from, c]);
          from = Math.min(to, c + 1);
        }
        if (to - from > 0.001) out.push([r, from, to]);
      }
      return out;
    };

    const place = ([r, a, b], i, origin) => {
      const { w, h, bars, bar } = size;
      const lag = clamp(r - scroll.x, 0, R) * 0.025;
      const py = part(t, lag, 0.6 + lag);
      const px = part(t, 0.12 + lag, 0.84 + lag);
      const unit = w / (weeks * W);
      const cw = w / 7;
      const rh = h / R;
      const g = GAP * px;
      const x0 = mix(worked(origin, a) * unit, (a - r * W) * cw, px) + g;
      const x1 = mix(worked(origin, b) * unit, (b - r * W) * cw, px) - g;
      const y = mix(bars[i], (r - scroll.x) * rh + GAP, py);
      const tall = mix(bar, rh - GAP * 2, py);
      // Less than half a day left in a row, while the start moves: it closes on itself, a full-height
      // sliver would look like a stray line
      const hh = tall * mix(1, clamp((b - a) * 2), px);
      return { x: x0, y: y + (tall - hh) / 2, w: Math.max(0, x1 - x0), h: hh, px };
    };

    const paint = () => {
      if (!size.w) return;
      const { w, h, row, radius } = size;
      const rh = h / R;
      const px = part(t, 0.12, 0.9);
      const py = part(t, 0, 0.66);
      vlines.forEach((el, k) => {
        const x = mix((Math.min(k * every, weeks) * w) / weeks, (k * w) / 7, px);
        el.style.transform = `translateX(${Math.min(x, w - 1).toFixed(2)}px)`;
      });
      const frac = scroll.x - Math.floor(scroll.x);
      hlines.forEach((el, k) => {
        const y = mix(Math.min(k, N) * row, (k - frac) * rh, py);
        el.style.transform = `translateY(${Math.min(y, k <= R ? h - 1 : h + 1).toFixed(2)}px)`;
      });
      labels.forEach(({ slot, strip }, k) => {
        const x = mix((Math.min(k * every, weeks) * w) / weeks, (k * w) / 7, px);
        slot.style.transform = `translateX(${x.toFixed(2)}px)`;
        strip.style.transform = `translateY(${(-50 * part(t, 0.3 + k * 0.025, 0.7 + k * 0.025)).toFixed(2)}%)`;
      });

      const top = Math.floor(scroll.x + 1e-6);
      const paintRows = (rows) => {
        for (let k = 0; k < POOL; k++) {
          const week = top + k;
          const r = rows[((week % POOL) + POOL) % POOL];
          fillRow(r, week);
          const rise = 105 * (1 - part(t, 0.64 + k * 0.025, 0.84 + k * 0.025));
          r.row.style.transform = `translateY(${((week - scroll.x) * rh).toFixed(2)}px)`;
          r.strip.style.transform = rise ? `translateY(${rise.toFixed(2)}%)` : 'none';
          if (r.notes.length) r.notes[0].parentNode.style.transform = r.strip.style.transform;
        }
      };
      paintRows(base);

      const b = bounds.map((s) => s.x);
      for (let i = N - 1; i >= 0; i--) b[i] = Math.min(b[i], b[i + 1]);
      const end = b[N];
      const live = Math.max(b[N - 1], end - 1);

      inks.forEach((ink, i) => {
        const cuts = pieces(b[i], i === N - 1 ? live : b[i + 1]);
        let d = '';
        cuts.forEach((cut, k) => {
          const p = place(cut, i, b[0]);
          const l = k ? radius * p.px : radius;
          const r = k < cuts.length - 1 ? radius * p.px : radius;
          if (p.w > 0.05) d += tile(p.x, p.y, p.w, p.h, l, r);
          const tag = ink.tags[k];
          if (!tag) return;
          const shown = part(t, 0.7 + (cut[0] - scroll.x) * 0.02, 0.9 + (cut[0] - scroll.x) * 0.02);
          const room = clamp((p.w - ink.tagWidth - size.inset - 5) / 6);
          tag.style.transform = `translate(${(p.x + size.inset).toFixed(2)}px, ${(p.y + p.h - 28).toFixed(2)}px)`;
          tag.style.opacity = room.toFixed(3);
          tag.firstChild.style.transform = shown === 1 ? 'none' : `translateY(${(110 * (1 - shown)).toFixed(2)}%)`;
          const twin = ink.twins[k];
          twin.style.transform = tag.style.transform;
          twin.style.opacity = glow[i].x < 0.999 ? tag.style.opacity : 0;
          twin.firstChild.style.transform = tag.firstChild.style.transform;
        });
        for (let k = cuts.length; k < ink.tags.length; k++) ink.tags[k].style.opacity = ink.twins[k].style.opacity = 0;
        ink.el.style.clipPath = `path("${d || 'M0 0Z'}")`;
        ink.el.style.opacity = glow[i].x.toFixed(3);
        paintRows(ink.rows);
      });

      const cuts = pieces(live, end);
      let d = '';
      rings.forEach((ring, k) => {
        const p = cuts[k] && place(cuts[k], N - 1, b[0]);
        ring.style.visibility = p && p.w > 1 ? 'visible' : 'hidden';
        if (!p) return;
        d += tile(p.x, p.y, p.w, p.h, radius, radius);
        ring.style.transform = `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px)`;
        ring.style.width = `${p.w.toFixed(2)}px`;
        ring.style.height = `${p.h.toFixed(2)}px`;
        if (k && cuts[0][2] - cuts[0][1] > 0.5) return;
        const shown = part(t, 0.8, 1);
        finishTag.style.transform = `translate(${(p.x + size.inset).toFixed(2)}px, ${(p.y + p.h - 28).toFixed(2)}px)`;
        finishText.style.transform = shown === 1 ? 'none' : `translateY(${(110 * (1 - shown)).toFixed(2)}%)`;
      });
      finish.style.clipPath = `path("${d || 'M0 0Z'}")`;
      paintRows(finishRows);

      for (let k = 0; k < POOL; k++) {
        const week = top + k;
        const r = buttons[((week % POOL) + POOL) % POOL];
        fillButtons(r, week);
        r.row.style.transform = `translateY(${((week - scroll.x) * rh).toFixed(2)}px)`;
      }

      const p = part(t, 0, 0.55);
      const box = toggle.clientWidth - 8;
      pill.style.clipPath = `inset(4px ${(4 + (box / 2) * (1 - p)).toFixed(2)}px 4px ${(4 + (box / 2) * p).toFixed(2)}px round ${Math.max(0, size.round - 4)}px)`;
      inners.forEach((el, i) => {
        const y = stacked ? part(t, i * 0.02, 0.34 + i * 0.02) : 0;
        el.style.transform = y ? `translateY(${(-101 * y).toFixed(2)}%)` : 'none';
      });
      note.style.transform = `translateY(${(-112 * part(t, 0.1, 0.5)).toFixed(2)}%)`;
      const up = 112 * (1 - part(t, 0.45, 0.9));
      tools.style.transform = up ? `translateY(${up.toFixed(2)}%)` : 'none';
      root.classList.toggle('is-open', t > 0.98);
      prev.disabled = current.start <= first;
      next.disabled = current.start + 7 > last;
    };

    const texts = (dir) => {
      title.set(goal ? word('on', { date: dayMonth(current.end) }) : answer, dir);
      whens.forEach((r, i) => {
        const [a, b] = current.spans[i];
        r.set(goal ? range.formatRange(a * DAY, b * DAY) : lengthsText[i], dir, 0.05 + i * 0.045);
      });
      startRoll.set(startText(current.start), dir);
      if (ask) ask.setAttribute('href', fill(askHref, { iso: iso(current.start), date: full(current.start) }));
    };

    let frame = 0;
    let before = 0;
    let pace = 1;
    let still = false;
    const tick = (ms) => {
      const dt = ms / 1000;
      let busy = false;
      if (still) {
        t = goal;
        speed = 0;
      } else if (t !== goal || speed) {
        const want = goal ? 1 : -1;
        speed += (want - speed) * (1 - Math.exp(-ms / 70));
        t += (speed * ms) / DURATION;
        if ((goal && t >= 1) || (!goal && t <= 0)) {
          t = goal;
          speed = 0;
        } else {
          t = clamp(t);
          busy = true;
        }
      }
      const dir = current.bounds[0] >= bounds[0].x ? 1 : -1;
      bounds.forEach((s, i) => {
        if (still) Object.assign(s, { x: current.bounds[i], v: 0 });
        else {
          const lead = dir > 0 ? i / N : 1 - i / N;
          if (spring(s, current.bounds[i], FLOW + 3 * lead, dt)) busy = true;
        }
      });
      if (still) Object.assign(scroll, { x: view, v: 0 });
      else if (spring(scroll, view, FLOW, dt)) busy = true;
      glow.forEach((s, i) => {
        const to = hot < 0 || hot === i ? 1 : 0.16;
        if (still) Object.assign(s, { x: to, v: 0 });
        else if (spring(s, to, 16, dt)) busy = true;
      });
      for (const r of [title, startRoll, ...whens]) if (r.step(dt, still)) busy = true;
      paint();
      if (wantFocus) {
        const b = buttons.flatMap((r) => r.cells).find((c) => c.dayNumber === active);
        if (b) {
          wantFocus = false;
          b.focus({ preventScroll: true });
        }
      }
      return busy;
    };
    const loop = (time) => {
      const ms = clamp(time - before, 1, 32);
      before = time;
      frame = tick(still ? ms : ms / pace) ? requestAnimationFrame(loop) : 0;
      if (!frame) root.classList.remove('is-moving');
    };
    const wake = () => {
      if (frame) return;
      pace = paceOf(root);
      still = reduceMotion || pace === 0;
      before = performance.now() - 8;
      frame = requestAnimationFrame(loop);
    };

    const go = (to) => {
      if (to === goal) return;
      goal = to;
      choices.forEach((b, i) => b.setAttribute('aria-pressed', String(i === goal)));
      days.inert = tools.parentNode.inert = !goal;
      note.parentNode.inert = !!goal;
      texts(goal ? 1 : -1);
      if (goal) announce();
      wake();
    };
    const announce = () => {
      status.textContent = word('result', { start: full(current.start), end: full(current.end) });
    };
    const show = (p) => {
      const from = weekOf(p.start);
      const to = weekOf(p.end);
      view = to - from + 1 < R && from > weekOf(first) ? from - 1 : from;
    };
    const begin = (day) => {
      const d = clamp(day, first, last);
      let start = d;
      while (!works(start)) start++;
      if (start === current.start) return;
      const dir = start > current.start ? 1 : -1;
      current = plan(start);
      active = start;
      show(current);
      root.classList.add('is-moving');
      texts(dir);
      announce();
      wake();
    };

    days.inert = tools.parentNode.inert = true;
    board.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b && goal) begin(b.dayNumber);
      else if (!goal) go(1);
    }, { signal });
    prev.addEventListener('click', () => begin(current.start - 7), { signal });
    next.addEventListener('click', () => begin(current.start + 7), { signal });
    days.addEventListener('keydown', (e) => {
      const by = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key];
      if (!by) return;
      e.preventDefault();
      let day = active + by;
      while (day >= first && day <= last && !works(day)) day += by;
      if (day < first || day > last) return;
      active = day;
      const week = weekOf(day);
      if (week < view) view = week;
      if (week > view + R - 1) view = week - R + 1;
      wantFocus = true;
      wake();
    }, { signal });
    items.forEach((li, i) => {
      li.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        hot = i;
        wake();
      }, { signal });
    });
    list.addEventListener('pointerleave', () => {
      hot = -1;
      wake();
    }, { signal });
    root.classList.add('is-live');
    texts(1);
    const watch = new ResizeObserver(layout);
    watch.observe(field);
    document.fonts?.ready.then(() => !signal.aborted && layout());
    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    });
    layout();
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
