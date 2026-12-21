// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Unit Chart
// A unit chart drawn from a real table: one square per unit (100 by default), one block per row,
// and every block keeps its place. Switch the year and only the squares that change hands move:
// each rises into the lane above the grid, slides along it and drops into its new block, one
// after another, never crossing, taking the new block's tone on the way. Each legend value rolls
// to its new number as the last square of its block lands, and "Chart / Table" slides to the table, which screen readers always get.
// Settings: the --kz-unit-chart-* variables in the CSS, data-units and data-source on the root,
// the texts as data-text-*, and the constants below.
(() => {
  const SELECTOR = '.kodza-unit-chart';
  // The words the script writes, set from the page with data-text-<key> on the root
  const WORDS = {
    chart: 'Chart',
    table: 'Table',
    view: 'View',
    series: 'Year',
    read: '{series}: {values}.', // said when the year changes
    role: 'unit chart',
    hint: 'Arrow keys read the blocks one by one.',
    part: '{label}: {value}', // read out as the arrows move
  };
  const UNITS = 100; // squares, when the root has no data-units
  const ROWS = 10; // squares in a column, filled from the bottom
  const LANE = 1.25; // the lane above the grid where squares travel, in squares
  const PITCH = [12, 36]; // px, one square and its gap, at least and at most
  const GAP = 0.18; // the gap between two squares, as a share of the pitch
  const LEGEND = 220; // px, the room the legend needs beside the grid; less and it goes below
  const NARROW = 480; // px, under this width the card tightens its padding
  const TRIP = 380; // ms, every trip takes this...
  const PER_SQUARE = 24; // ...plus this many ms per square of path
  const STAGGER = [50, 110]; // ms between two departures, at least and at most...
  const SPREAD = 900; // ...and all of them leave within this, when they can
  const ENTER = 480; // ms, a square coming in
  const ENTER_SPREAD = 820; // ms, the whole grid fills within this
  const ENTER_AT = 0.35; // share of the grid in view before it fills
  const SWITCH = 460; // ms, the pill of a switch
  const VIEW = 560; // ms, chart to table
  const SLIDE = 16; // px, how far the two views slide as they swap
  const ROLL = 460; // ms, a legend value rolling
  const SAMPLES = 64; // keyframes along a trip
  const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const swing = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  let uid = 0;

  // A trip speeds up, cruises and slows down: the share of the path done at a share of the time
  const progress = (() => {
    const steps = 200;
    const ramp = 0.3;
    const speed = (u) => {
      const k = Math.min(u, 1 - u) / ramp;
      return k >= 1 ? 1 : Math.sin((k * Math.PI) / 2) ** 2;
    };
    const table = [0];
    for (let i = 1; i <= steps; i++) table.push(table[i - 1] + speed((i - 0.5) / steps));
    const end = table[steps];
    return (u) => {
      const f = Math.min(Math.max(u, 0), 1) * steps;
      const i = Math.floor(f);
      const a = table[i] / end;
      return i >= steps ? 1 : a + (table[i + 1] / end - a) * (f - i);
    };
  })();

  // Whole squares from values: the largest remainders get the squares left over, so the total is exact
  const apportion = (values, total) => {
    const sum = values.reduce((a, v) => a + v, 0);
    const exact = values.map((v) => (v / sum) * total);
    const counts = exact.map(Math.floor);
    let left = total - counts.reduce((a, v) => a + v, 0);
    exact.map((v, i) => [v - counts[i], i]).sort((p, q) => q[0] - p[0]).forEach(([, i]) => {
      if (left-- > 0) counts[i]++;
    });
    return counts;
  };

  // The path of a trip: up into the lane, along it, down into the new place, with round corners.
  // Returns its length and the point at a distance along it.
  const route = (x0, y0, x1, y1, lane, radius) => {
    const rise = y0 - lane;
    const fall = y1 - lane;
    const run = Math.abs(x1 - x0);
    const dir = Math.sign(x1 - x0) || 1;
    const r = Math.max(0, Math.min(radius, rise, fall, run / 2));
    const arc = (Math.PI * r) / 2;
    const parts = [rise - r, arc, run - 2 * r, arc, fall - r];
    const length = parts.reduce((a, v) => a + v, 0);
    const at = (s) => {
      let d = Math.min(Math.max(s, 0), length);
      if (d <= parts[0]) return [x0, y0 - d];
      d -= parts[0];
      if (d <= parts[1]) {
        const a = r ? d / r : 0;
        return [x0 + dir * r * (1 - Math.cos(a)), lane + r - r * Math.sin(a)];
      }
      d -= parts[1];
      if (d <= parts[2]) return [x0 + dir * (r + d), lane];
      d -= parts[2];
      if (d <= parts[3]) {
        const a = r ? d / r : 0;
        return [x1 - dir * r + dir * r * Math.sin(a), lane + r - r * Math.cos(a)];
      }
      d -= parts[3];
      return [x1, lane + r + d];
    };
    return { length, at, cruise: [parts[0] + parts[1], parts[0] + parts[1] + parts[2]] };
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers, timers and animations stop
  // on its 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const table = root.querySelector('table');
    const data = table && readTable(table);
    if (!data) return;
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const id = `kodza-unit-chart-${++uid}`;
    const make = maker('kodza-unit-chart');
    const flights = new Set();
    signal.addEventListener('abort', () => {
      flights.forEach((a) => a.cancel());
    });

    const total = Math.max(1, Math.round(Number(root.dataset.units)) || UNITS);
    const counts = data.series.map((s) => apportion(s.values.map((v) => Math.max(0, v ?? 0)), total));
    // Every block is as wide as its largest year needs, so no block ever moves
    const cols = data.rows.map((_, g) => Math.max(1, Math.ceil(Math.max(...counts.map((c) => c[g])) / ROWS)));
    const starts = [];
    const width = cols.reduce((at, c) => {
      starts.push(at);
      return at + c + 1;
    }, 0) - 1;
    const cell = (g, k) => ({ col: starts[g] + Math.floor(k / ROWS), row: k % ROWS });

    const caption = [...root.children].find((el) => el.tagName === 'FIGCAPTION') || table.caption;
    const title = caption ? caption.textContent.trim() : '';
    const head = make('div', 'head');
    if (title) head.append(make('p', 'title', { 'aria-hidden': 'true' }, title));
    const views = make('div', 'views');
    const chart = make('div', 'chart', {
      tabindex: '0',
      role: 'group',
      'aria-roledescription': word('role'),
      'aria-description': word('hint'),
      'aria-label': title,
    });
    const sheet = make('div', 'sheet');
    const foot = make('div', 'foot');
    const live = make('span', 'live', { 'aria-live': 'polite' });
    table.before(head, views, foot, live);
    sheet.append(table);
    views.append(chart, sheet);
    if (root.dataset.source) foot.append(make('p', 'source', null, root.dataset.source));

    const plot = make('div', 'plot', { 'aria-hidden': 'true' });
    const legend = make('ul', 'legend', { 'aria-hidden': 'true' });
    chart.append(plot, legend);
    const swatches = [];
    const boxes = [];
    const items = data.rows.map((row, g) => {
      const item = make('li', 'item');
      item.dataset.g = g;
      const line = make('span', 'line');
      const swatch = make('span', 'swatch');
      const value = make('span', 'value');
      const box = make('span', 'roll');
      value.append(box);
      line.append(swatch, make('span', 'name', null, row.label), value);
      item.append(line);
      legend.append(item);
      swatches.push(swatch);
      boxes.push(box);
      return item;
    });

    let series = 0;
    const units = [];
    counts[0].forEach((n, g) => {
      for (let k = 0; k < n; k++) {
        const el = make('span', 'unit');
        plot.append(el);
        units.push({ el, g, k });
      }
    });

    let pitch = 0;
    const at = ({ col, row }) => [col * pitch, (LANE + ROWS - 1 - row) * pitch];
    const place = () => units.forEach((u) => {
      const [x, y] = at(cell(u.g, u.k));
      u.el.style.transform = `translate(${x}px, ${y}px)`;
      u.el.dataset.g = u.g;
    });

    // The pitch fills the room: beside the legend when both fit, the whole width above it otherwise
    const fit = () => {
      const room = chart.clientWidth;
      if (!room) return;
      root.classList.toggle('is-narrow', root.offsetWidth < NARROW);
      const gapPx = 32;
      const side = room >= width * 24 + gapPx + LEGEND;
      chart.classList.toggle('is-stacked', !side);
      const next = Math.max(PITCH[0], Math.min(PITCH[1], Math.floor((side ? room - gapPx - LEGEND : room) / width)));
      if (next === pitch) return;
      pitch = next;
      const size = Math.round(pitch * (1 - GAP));
      plot.style.setProperty('--kz-unit-chart-cell', `${size}px`);
      plot.style.width = `${width * pitch - (pitch - size)}px`;
      plot.style.height = `${(LANE + ROWS) * pitch - (pitch - size)}px`;
      settle();
    };

    const roll = roller(still ? 0 : ROLL * pace);
    const write = (animate, at = []) => data.series[series].texts.forEach((text, g) => roll(boxes[g], text, animate, at[g]));
    const say = () => {
      const s = data.series[series];
      const values = data.rows.map((row, g) => `${row.label} ${s.texts[g]}`).join(', ');
      live.textContent = word('read').replace('{series}', s.name).replace('{values}', values);
    };

    // Who goes where. Blocks only trade squares: a block that shrinks gives its top squares, a block
    // that grows fills from the bottom, and the trades pair blocks from left to right, so two trips
    // never cross. The squares going right leave as a train, the farthest first, then the ones going
    // left; in a column the top one always leaves first and the bottom place always fills first.
    const plan = (from, to) => {
      const losers = [];
      const winners = [];
      from.forEach((n, g) => {
        if (to[g] < n) losers.push({ g, n: n - to[g] });
        if (to[g] > n) winners.push({ g, n: to[g] - n });
      });
      const flows = [];
      for (let i = 0, j = 0; i < losers.length && j < winners.length;) {
        const n = Math.min(losers[i].n, winners[j].n);
        flows.push({ a: losers[i].g, b: winners[j].g, n });
        losers[i].n -= n;
        winners[j].n -= n;
        if (!losers[i].n) i++;
        if (!winners[j].n) j++;
      }
      const leaving = from.map((n, g) => units.filter((u) => u.g === g && u.k >= to[g]).sort((p, q) => q.k - p.k));
      const free = to.map((n, g) => Array.from({ length: Math.max(0, n - from[g]) }, (_, i) => from[g] + i));
      const pairs = [];
      [1, -1].forEach((dir) => {
        const deps = [];
        const arrs = [];
        flows.filter((f) => Math.sign(f.b - f.a) === dir).forEach((f) => {
          deps.push(...leaving[f.a].splice(0, f.n).map((u) => ({ u, ...cell(u.g, u.k) })));
          arrs.push(...free[f.b].splice(0, f.n).map((k) => ({ g: f.b, k, ...cell(f.b, k) })));
        });
        deps.sort((p, q) => dir * (q.col - p.col) || q.row - p.row);
        arrs.sort((p, q) => dir * (q.col - p.col) || p.row - q.row);
        deps.forEach((d, i) => pairs.push({ u: d.u, from: d, to: arrs[i] }));
      });
      return pairs;
    };

    // Every trip leaves as soon as it can without coming within one square of a trip already
    // on its way, checked along both paths
    const schedule = (trips) => {
      const near = pitch - 0.5;
      const step = 8 * Math.max(pace, 0.25);
      const where = (trip, t) => {
        if (t <= trip.start) return trip.a;
        if (t >= trip.start + trip.duration) return trip.b;
        return trip.path.at(progress((t - trip.start) / trip.duration) * trip.path.length);
      };
      const clash = (trip, done) => {
        for (let t = trip.start; t <= trip.start + trip.duration; t += step) {
          const [x, y] = where(trip, t);
          for (const other of done) {
            if (other.start + other.duration < trip.start) continue;
            const [ox, oy] = where(other, t);
            if (Math.max(Math.abs(x - ox), Math.abs(y - oy)) < near) return true;
          }
        }
        return false;
      };
      const gap = Math.min(STAGGER[1], Math.max(STAGGER[0], SPREAD / trips.length)) * pace;
      const done = [];
      trips.forEach((trip, i) => {
        trip.start = Math.max(i ? done[i - 1].start + gap : 0, trip.min);
        for (let tries = 0; tries < 300 && clash(trip, done); tries++) trip.start += 2 * step;
        done.push(trip);
      });
    };

    let busy = false;
    let queued = null;
    let shown = false;

    // Everything to its place at once: a resize, a replay, the still path
    const settle = () => {
      flights.forEach((a) => a.cancel());
      flights.clear();
      units.forEach((u) => {
        u.el.classList.remove('is-flying');
        u.ready = 0;
      });
      busy = false;
      if (queued !== null) {
        const next = queued;
        queued = null;
        go(next, false);
      }
      place();
    };

    const go = (next, animate) => {
      const pairs = plan(counts[series], counts[next]);
      series = next;
      if (!animate || !pairs.length) {
        write(animate);
        pairs.forEach(({ u, to }) => Object.assign(u, { g: to.g, k: to.k }));
        place();
        return;
      }
      busy = true;
      const tone = (g) => getComputedStyle(swatches[g]).backgroundColor;
      const trips = pairs.map(({ u, from, to }) => {
        const a = at(from);
        const b = at(to);
        const path = route(a[0], a[1], b[0], b[1], 0, pitch * 0.5);
        const duration = (TRIP + PER_SQUARE * (path.length / pitch)) * pace;
        return { u, g: u.g, to, a, b, path, duration, start: 0, min: Math.max(0, (u.ready || 0) - performance.now()) };
      });
      schedule(trips);
      // A value lands with the last square that leaves or joins its block; a block no square
      // touched (a rounding change) rolls as the whole move ends
      const ends = boxes.map(() => 0);
      trips.forEach(({ g, to, start, duration }) => {
        ends[g] = Math.max(ends[g], start + duration);
        ends[to.g] = Math.max(ends[to.g], start + duration);
      });
      const last = Math.max(...ends);
      write(true, ends.map((end) => Math.max(0, (end || last) - ROLL * pace)));
      let left = trips.length;
      trips.forEach((trip) => {
        const { u, to, path, duration, start } = trip;
        const frames = [];
        let calm = 0;
        let toned = 1;
        for (let i = 0; i <= SAMPLES; i++) {
          const s = progress(i / SAMPLES) * path.length;
          const [x, y] = path.at(s);
          frames.push({ transform: `translate(${x}px, ${y}px)` });
          if (s <= path.cruise[0]) calm = i / SAMPLES;
          if (s < path.cruise[1]) toned = Math.min(1, (i + 1) / SAMPLES);
        }
        // forwards, not both: a square still landing from the entrance keeps its own rise until it leaves
        const timing = { duration, delay: start, easing: 'linear', fill: 'forwards' };
        const from = tone(u.g);
        const into = tone(to.g);
        const moves = [
          u.el.animate(frames, timing),
          // The new tone comes along the lane, never as a jump
          u.el.animate([
            { backgroundColor: from },
            { backgroundColor: from, offset: calm },
            { backgroundColor: into, offset: Math.max(calm, toned) },
            { backgroundColor: into },
          ], timing),
        ];
        moves.forEach((a) => flights.add(a));
        u.el.classList.add('is-flying');
        Object.assign(u, { g: to.g, k: to.k });
        moves[0].finished.then(() => {
          u.el.dataset.g = u.g;
          u.el.style.transform = `translate(${trip.b[0]}px, ${trip.b[1]}px)`;
          u.el.classList.remove('is-flying');
          moves.forEach((a) => {
            a.cancel();
            flights.delete(a);
          });
          if (--left) return;
          busy = false;
          if (queued !== null) {
            const again = queued;
            queued = null;
            setSeries(again);
          }
        }, () => {});
      });
    };

    function setSeries(next) {
      if (busy) {
        queued = next;
        return;
      }
      if (next === series) return;
      go(next, shown && !still);
      say();
    }

    let picker = null;
    if (data.series.length > 1) {
      picker = makeSwitch({
        make,
        name: `${id}-series`,
        options: data.series.map((s) => s.name),
        label: word('series'),
        duration: still ? 0 : SWITCH * pace,
        onChange: setSeries,
        signal,
      });
      head.append(picker);
    }

    // Point at a block or its line in the legend: the other blocks step back
    let reading = -1;
    const read = (g) => {
      if (g === reading) return;
      reading = g;
      root.classList.toggle('is-reading', g >= 0);
      units.forEach((u) => u.el.classList.toggle('is-on', u.g === g));
      items.forEach((item, i) => item.classList.toggle('is-on', i === g));
    };
    // A block is read from where the pointer is, not from the square under it: the gaps between its
    // squares belong to it, so running the pointer down a column never switches it off and on.
    // Screen pixels are divided by the plot's scale, for a parent enlarged by a transform.
    const blockAt = (event) => {
      if (!pitch) return -1;
      const box = plot.getBoundingClientRect();
      const scale = box.width / plot.offsetWidth || 1;
      const half = (pitch - Math.round(pitch * (1 - GAP))) / 2;
      const col = Math.floor(((event.clientX - box.left) / scale + half) / pitch);
      const row = ROWS - 1 - Math.floor(((event.clientY - box.top) / scale + half) / pitch - LANE);
      if (row < 0 || row >= ROWS) return -1;
      return counts[series].findIndex((n, g) => col >= starts[g] && col < starts[g] + Math.ceil(n / ROWS) && row < Math.min(n, ROWS));
    };
    const pointed = (event) => {
      if (event.pointerType === 'touch') return;
      const item = event.target.closest?.('.kodza-unit-chart__item');
      if (item) return read(Number(item.dataset.g));
      read(plot.contains(event.target) ? blockAt(event) : -1);
    };
    chart.addEventListener('pointermove', pointed, { signal });
    chart.addEventListener('pointerleave', () => {
      if (!chart.matches(':focus-visible')) read(-1);
    }, { signal });

    const last = data.rows.length - 1;
    chart.addEventListener('keydown', (event) => {
      let to = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') to = reading < 0 ? 0 : Math.min(last, reading + 1);
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') to = reading < 0 ? last : Math.max(0, reading - 1);
      else if (event.key === 'Home') to = 0;
      else if (event.key === 'End') to = last;
      else if (event.key === 'Escape' && reading >= 0) to = -1;
      if (to === null) return;
      event.preventDefault();
      read(to);
      live.textContent = to < 0 ? '' : word('part')
        .replace('{label}', data.rows[to].label)
        .replace('{value}', data.series[series].texts[to]);
    }, { signal });
    chart.addEventListener('blur', () => read(-1), { signal });

    // Chart and Table: the new one comes in from its side while the old one leaves
    let view = 'chart';
    const setView = (to) => {
      const next = to === 1 ? 'table' : 'chart';
      if (next === view) return;
      const leaving = view === 'chart' ? chart : sheet;
      const coming = next === 'chart' ? chart : sheet;
      const dir = next === 'table' ? 1 : -1;
      view = next;
      read(-1);
      const from = views.offsetHeight;
      if (!still) leaving.classList.add('is-leaving');
      root.classList.toggle('is-table', next === 'table');
      chart.inert = next === 'table';
      // The table shows every year at once: the switch has nothing left to switch
      if (picker) picker.inert = next === 'table';
      if (next === 'chart') fit();
      if (still) return;
      const toHeight = views.offsetHeight;
      views.classList.add('is-swapping');
      const timing = { duration: VIEW * pace, easing: swing };
      const anims = [
        views.animate([{ height: `${from}px` }, { height: `${toHeight}px` }], timing),
        // The old view is mostly gone before the new one shows: two layers of numbers never read at once
        leaving.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-dir * SLIDE}px)`, opacity: 0 }], { duration: VIEW * pace * 0.4, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }),
        coming.animate([{ transform: `translateX(${dir * SLIDE}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: VIEW * pace * 0.7, easing: ease, delay: VIEW * pace * 0.3, fill: 'backwards' }),
      ];
      Promise.all(anims.map((a) => a.finished)).then(() => {
        anims.forEach((a) => a.cancel());
        leaving.classList.remove('is-leaving');
        views.classList.remove('is-swapping');
      }, () => {});
    };
    foot.append(makeSwitch({
      make,
      name: `${id}-view`,
      options: [word('chart'), word('table')],
      label: word('view'),
      quiet: true,
      duration: still ? 0 : SWITCH * pace,
      onChange: setView,
      signal,
    }));

    // The grid fills from the bottom left, column after column, and the legend lines rise from
    // their mask
    const enter = () => {
      shown = true;
      root.classList.remove('is-waiting');
      if (still) return;
      const spread = ENTER_SPREAD * pace;
      const now = performance.now();
      units.forEach((u) => {
        const c = cell(u.g, u.k);
        const [x, y] = at(c);
        const delay = ((c.col / Math.max(1, width - 1)) * 0.55 + (c.row / (ROWS - 1)) * 0.45) * spread;
        // A year asked while the grid fills: each square leaves once it has landed, not the whole grid
        u.ready = now + delay + ENTER * pace;
        const a = u.el.animate([
          { transform: `translate(${x}px, ${y + pitch * 0.6}px) scale(0.6)`, opacity: 0 },
          { transform: `translate(${x}px, ${y}px)`, opacity: 1 },
        ], { duration: ENTER * pace, delay, easing: ease, fill: 'backwards' });
        flights.add(a);
        a.finished.then(() => flights.delete(a), () => {});
      });
      items.forEach((item, i) => {
        const a = item.firstElementChild.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], {
          duration: ENTER * pace * 1.2, delay: spread * 0.25 + i * 90 * pace, easing: ease, fill: 'backwards',
        });
        flights.add(a);
        a.finished.then(() => flights.delete(a), () => {});
      });
    };

    write(false);
    fit();
    root.classList.add('is-waiting');
    document.fonts?.ready.then(() => {
      if (!signal.aborted) fit();
    });
    const resize = new ResizeObserver(fit);
    resize.observe(root);
    const watch = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      watch.disconnect();
      enter();
    }, { threshold: ENTER_AT });
    watch.observe(plot);
    signal.addEventListener('abort', () => {
      resize.disconnect();
      watch.disconnect();
    });

    // kodza:replay on the figure empties the grid and fills it again
    root.addEventListener('kodza:replay', () => {
      settle();
      enter();
    }, { signal });
  }

  // The chart engine of Bar Chart, Line Chart and Donut: reads a <table>, rolls a number,
  // slides a switch.
  const maker = (base) => (tag, classes, attrs, text) => {
    const el = document.createElement(tag);
    if (classes) el.className = classes.split(' ').map((c) => `${base}__${c}`).join(' ');
    if (attrs) Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    if (text != null) el.textContent = text;
    return el;
  };

  const toMs = (value, fallback) => {
    const v = parseFloat(value);
    if (!(v >= 0)) return fallback;
    return /ms\s*$/.test(value) ? v : v * 1000;
  };

  // The screen size of an element over its layout size: a parent scaled by `transform`
  const scaleOf = (el) => (el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1) || 1;

  // A number as it is written in a cell: "1,204", "1 204,5", "€12.5k" is not read, "14 h" is
  const parseNumber = (text) => {
    let t = String(text).replace(/[\s  ]/g, '').replace(/[−–]/g, '-');
    const m = t.match(/-?[\d.,]+/);
    if (!m) return null;
    t = m[0];
    const dot = t.lastIndexOf('.');
    const comma = t.lastIndexOf(',');
    if (dot >= 0 && comma >= 0) {
      const decimal = dot > comma ? '.' : ',';
      t = t.split(decimal === '.' ? ',' : '.').join('').replace(',', '.');
    } else if (comma >= 0) {
      t = /^-?\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
    } else if ((t.match(/\./g) || []).length > 1) {
      t = t.replace(/\./g, '');
    }
    const v = parseFloat(t);
    return Number.isFinite(v) ? v : null;
  };

  const readTable = (table) => {
    const head = table.tHead?.rows[0] || table.rows[0];
    if (!head) return null;
    const body = [...table.rows].filter((r) => r !== head && r.parentElement?.tagName !== 'TFOOT');
    const names = [...head.cells].map((c) => c.textContent.trim());
    const series = [];
    for (let c = 1; c < names.length; c++) {
      const cells = body.map((r) => r.cells[c]);
      const vals = cells.map((cell) => (cell ? parseNumber(cell.dataset.value ?? cell.textContent) : null));
      if (!vals.some((v) => v !== null)) continue;
      const sample = cells.find((cell) => cell && /\d/.test(cell.textContent))?.textContent.trim() || '';
      const first = sample.search(/[\d−-]/);
      const last = sample.search(/\d[^\d]*$/);
      series.push({
        name: names[c],
        values: vals,
        texts: cells.map((cell) => (cell ? cell.textContent.trim() : '')),
        prefix: first > 0 ? sample.slice(0, first) : '',
        suffix: last >= 0 ? sample.slice(last + 1).replace(/^[\d.,]+/, '') : '',
      });
    }
    if (!series.length || !body.length) return null;
    return {
      series,
      rows: body.map((r) => ({ label: r.cells[0]?.textContent.trim() || '' })),
      lang: table.closest('[lang]')?.lang || 'en',
    };
  };


  // A number that changes rolls: the old one goes up, the new one comes from below
  const roller = (duration) => (box, text, animate, delay = 0) => {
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
    const timing = { duration, delay, easing: ease };
    current.animate([{ transform: 'none' }, { transform: 'translateY(-110%)' }], { ...timing, fill: 'forwards' })
      .finished.then(() => current.remove(), () => {});
    next.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { ...timing, fill: 'backwards' });
  };

  // A switch: real radio buttons, an ink pill cut to the chosen option, and a white copy of the
  // labels under it. The pill stretches toward the new option first, then lets go of the old one.
  const makeSwitch = ({ make, name, options, label, quiet, duration, onChange, signal }) => {
    const box = make('div', quiet ? 'switch switch--quiet' : 'switch', { role: 'radiogroup', 'aria-label': label });
    const pill = make('span', 'pill', { 'aria-hidden': 'true' });
    const inputs = options.map((text, i) => {
      const option = make('label', 'option');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = name;
      input.value = i;
      input.checked = i === 0;
      option.append(input, text);
      box.append(option);
      pill.append(make('span', 'copy', null, text));
      return input;
    });
    box.append(pill);
    let chosen = 0;
    let anim = null;
    const cut = (i) => {
      const option = inputs[i].parentElement;
      const left = option.offsetLeft - pill.offsetLeft;
      const right = pill.offsetWidth - left - option.offsetWidth;
      return { left, right };
    };
    const clip = ({ left, right }) => `inset(0 ${right}px 0 ${left}px round var(--kz-radius-pill, calc(999px * var(--kz-radius-scale, 1))))`;
    const rest = () => {
      if (!pill.offsetWidth) return;
      anim?.cancel();
      pill.style.clipPath = clip(cut(chosen));
    };
    inputs.forEach((input, i) => input.addEventListener('change', () => {
      if (!input.checked) return;
      const from = cut(chosen);
      const to = cut(i);
      chosen = i;
      pill.style.clipPath = clip(to);
      if (duration) {
        anim?.cancel();
        const lead = to.left > from.left
          ? { left: from.left + (to.left - from.left) * 0.25, right: to.right }
          : { left: to.left, right: from.right + (to.right - from.right) * 0.25 };
        anim = pill.animate([
          { clipPath: clip(from) },
          { clipPath: clip(lead), offset: 0.55 },
          { clipPath: clip(to) },
        ], { duration, easing: swing });
      }
      onChange(i);
    }, { signal }));
    const resize = new ResizeObserver(rest);
    resize.observe(box);
    signal.addEventListener('abort', () => resize.disconnect());
    return box;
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
