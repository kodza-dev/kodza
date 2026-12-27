// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Room Setup
// Draws the room to scale and seats it: each option is a way to set it up, and the same chairs and
// tables walk from one to the next, by the shortest way, while the seat count follows.
// The room is data-width and data-depth on the root, in metres. An option says how the room is set
// (data-layout) and for how many (data-seats); its line of text is the note at the same place.
// Three layouts are below, one function each, in metres: add yours next to them and name it in
// data-layout. What no setup uses waits in the storage strip, on the right of the plan.
// Each word of the plan can be set with data-text-<name> on the root (data-text-screen="…").
(() => {
  const SELECTOR = '[data-kodza-room-setup]';
  const WORDS = {
    screen: 'Screen',
    storage: 'Storage',
    metres: '{n} m', // the two sides of the room
    plan: 'Floor plan of the room, {width} by {depth} metres', // read out, never shown
    status: '{setup}: {seats} seats', // read out when the setup changes
  };
  const CHAIR = 0.56; // metres between two chairs of a row
  const ROW = 1.12; // from a row to the next
  const AISLE = 0.9; // in the middle of the rows
  const FRONT = 3.5; // from the screen to the first row
  const TABLE = 1.6; // length of a table: two chairs a side
  const SIDE = 1.75; // width of the storage strip
  const PILE = 11; // chairs in a pile, in storage

  // Where things stand, in metres from the top left corner of the room, screen on the left. `a` is
  // the way a chair faces, in degrees: 0 looks right, 90 looks down, 180 looks at the screen
  const LAYOUTS = {
    // Rows facing the screen, an aisle in the middle
    rows(seats, width, depth) {
      const half = Math.max(1, Math.floor((depth - AISLE - 0.4) / CHAIR / 2));
      const each = half * 2;
      const step = Math.min(ROW, (width - 0.9 - FRONT) / Math.max(1, Math.ceil(seats / each) - 1));
      return {
        tables: [],
        chairs: Array.from({ length: seats }, (_, i) => {
          const place = i % each;
          const side = place < half ? -1 : 1;
          return { x: FRONT + Math.floor(i / each) * step, y: depth / 2 + (place - half + 0.5) * CHAIR + (side * AISLE) / 2, a: 180 };
        }),
      };
    },
    // Tables in a U, open towards the screen, chairs on the outside
    u(seats, width, depth) {
      const count = Math.ceil(seats / 2);
      const end = Math.max(1, Math.min(count - 2, Math.floor((depth - 3.4) / TABLE)));
      const top = Math.ceil((count - end) / 2);
      const left = (width - top * TABLE) / 2 + 0.65; // the first table of a side
      const reach = end * 0.8 - 0.29;
      const chairs = [];
      const tables = [];
      const seat = (x, y, a) => chairs.length < seats && chairs.push({ x, y, a });
      const sit = (x, y, turned, out, a) => {
        tables.push({ x, y, a: turned ? 90 : 0 });
        [-0.4, 0.4].forEach((k) => (turned ? seat(x + out, y + k, a) : seat(x + k, y + out, a)));
      };
      for (let i = 0; i < top; i += 1) sit(left + i * TABLE, depth / 2 - reach, false, -0.69, 90);
      for (let i = 0; i < count - end - top; i += 1) sit(left + i * TABLE, depth / 2 + reach, false, 0.69, -90);
      for (let i = 0; i < end; i += 1) sit(left + (top - 1) * TABLE + 1.19, depth / 2 + (i - (end - 1) / 2) * TABLE, true, 0.69, 180);
      return { chairs, tables };
    },
    // Tables of ten, two pushed together each
    groups(seats, width, depth) {
      const count = Math.ceil(seats / 10);
      const lines = Math.min(count, Math.max(1, Math.floor(depth / 3.3)));
      const columns = Math.ceil(count / lines);
      const step = Math.min(4.9, (width - 0.6) / columns);
      const chairs = [];
      const tables = [];
      for (let g = 0; g < count; g += 1) {
        const x = width / 2 - 0.25 + (Math.floor(g / lines) - (columns - 1) / 2) * step;
        const y = depth / 2 + ((g % lines) - (lines - 1) / 2) * 3.3;
        tables.push({ x: x - 0.8, y, a: 0 }, { x: x + 0.8, y, a: 0 });
        for (let i = 0; i < 4; i += 1) chairs.push({ x: x - 1.2 + i * 0.8, y: y - 0.68, a: 90 }, { x: x - 1.2 + i * 0.8, y: y + 0.68, a: -90 });
        chairs.push({ x: x - 1.92, y, a: 0 }, { x: x + 1.92, y, a: 180 });
      }
      return { chairs: chairs.slice(0, seats), tables };
    },
  };

  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const fill = (words, values) => words.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));

  // Who goes where, for the shortest total walk (Hungarian method): two chairs never swap for nothing
  function match(from, to) {
    const n = from.length;
    const cost = (i, j) => (from[i].x - to[j].x) ** 2 + (from[i].y - to[j].y) ** 2;
    const u = Array(n + 1).fill(0);
    const v = Array(n + 1).fill(0);
    const row = Array(n + 1).fill(0);
    const way = Array(n + 1).fill(0);
    for (let i = 1; i <= n; i += 1) {
      row[0] = i;
      let col = 0;
      const least = Array(n + 1).fill(Infinity);
      const used = Array(n + 1).fill(false);
      do {
        used[col] = true;
        const r = row[col];
        let delta = Infinity;
        let next = 0;
        for (let j = 1; j <= n; j += 1) {
          if (used[j]) continue;
          const c = cost(r - 1, j - 1) - u[r] - v[j];
          if (c < least[j]) { least[j] = c; way[j] = col; }
          if (least[j] < delta) { delta = least[j]; next = j; }
        }
        for (let j = 0; j <= n; j += 1) {
          if (used[j]) { u[row[j]] += delta; v[j] -= delta; } else least[j] -= delta;
        }
        col = next;
      } while (row[col]);
      while (col) { row[col] = row[way[col]]; col = way[col]; }
    }
    const placed = [];
    for (let j = 1; j <= n; j += 1) placed[row[j] - 1] = to[j - 1];
    return placed;
  }

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const part = (name) => root.querySelector(`.kodza-room-setup__${name}`);
    const text = (key, values = {}) => fill(root.getAttribute(`data-text-${key}`) ?? WORDS[key], values);
    const group = part('options');
    const options = [...root.querySelectorAll('.kodza-room-setup__option')];
    const notes = [...root.querySelectorAll('.kodza-room-setup__note')];
    const plan = part('plan');
    const number = part('number');
    const width = parseFloat(root.dataset.width) || 12;
    const depth = parseFloat(root.dataset.depth) || 7;

    const setups = options.map((option) => (LAYOUTS[option.dataset.layout] ?? LAYOUTS.rows)(parseInt(option.dataset.seats, 10) || 0, width, depth));
    const seats = setups.map((setup) => setup.chairs.length);
    const most = Math.max(...seats);
    const boards = Math.max(...setups.map((setup) => setup.tables.length));
    // What a setup leaves out is piled up in the storage strip: chairs two piles wide, tables above
    const pile = Math.max(PILE, Math.ceil(most / 6));
    setups.forEach(({ chairs, tables }) => {
      for (let i = 0; chairs.length < most; i += 1) {
        const stack = Math.floor(i / pile);
        chairs.push({ x: width + 0.48 + (stack % 2) * 0.76, y: 2.35 + Math.floor(stack / 2) * 1.55 + (i % pile) * (0.83 / pile), a: 90, stack });
      }
      for (let i = 0; tables.length < boards; i += 1) tables.push({ x: width + SIDE / 2, y: 0.42 + i * Math.min(0.17, 1.4 / boards), a: 0, flat: 0.13 });
    });

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'kodza-room-setup__drawing');
    svg.setAttribute('role', 'img');
    const chair = '<g class="kodza-room-setup__chair"><rect class="kodza-room-setup__seat" x="-0.21" y="-0.22" width="0.42" height="0.44" rx="0.09"/><path class="kodza-room-setup__back" d="M-0.24-0.17V0.17"/></g>';
    const table = '<g class="kodza-room-setup__table"><rect class="kodza-room-setup__top" x="-0.79" y="-0.365" width="1.58" height="0.73" rx="0.04"/></g>';
    // Tables are drawn first: on the way, a chair passes over a table and never vanishes under it
    svg.innerHTML = `<g class="kodza-room-setup__room">
      <path class="kodza-room-setup__wall" d="M${width - 1.55} ${depth}H0V0H${width + SIDE}V${depth}H${width - 0.6}"/>
      <path class="kodza-room-setup__line" d="M${width - 1.55} ${depth}V${depth - 0.95}A0.95 0.95 0 0 1 ${width - 0.6} ${depth}"/>
      <path class="kodza-room-setup__dash" d="M${width} 0.1V${depth - 0.1}"/>
      <path class="kodza-room-setup__screen" d="M0.42 ${depth / 2 - 1.8}V${depth / 2 + 1.8}"/>
      ${'<text class="kodza-room-setup__label"></text>'.repeat(4)}
      ${table.repeat(boards)}${chair.repeat(most)}</g>`;
    plan.append(svg);
    const room = svg.querySelector('.kodza-room-setup__room');
    const chairs = [...svg.querySelectorAll('.kodza-room-setup__chair')];
    const tables = [...svg.querySelectorAll('.kodza-room-setup__table')];
    // The words of the plan: where they stand, and how they lie when the plan is turned for a phone
    const labels = [
      { word: text('screen'), x: 0.82, y: depth / 2, r: -90, turned: -90 },
      { word: text('storage'), x: width + SIDE / 2, y: depth - 0.32, r: 0, turned: -90, lift: 0.63 },
      { word: text('metres', { n: width }), x: width / 2, y: depth + 0.42, r: 0, turned: 180 },
      { word: text('metres', { n: depth }), x: -0.42, y: depth / 2, r: -90, turned: -90 },
    ];
    const words = [...svg.querySelectorAll('.kodza-room-setup__label')];
    words.forEach((el, i) => { el.textContent = labels[i].word; });

    // The count: one reel of digits per column, the first ones blank when the number is short
    const places = String(most).length;
    number.textContent = '';
    number.parentElement.setAttribute('aria-hidden', 'true');
    const reels = Array.from({ length: places }, () => {
      const reel = document.createElement('span');
      reel.className = 'kodza-room-setup__reel';
      reel.textContent = [' ', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9].join('\n');
      number.append(reel);
      return reel;
    });
    const status = document.createElement('span');
    status.className = 'kodza-room-setup__status';
    status.setAttribute('role', 'status');
    group.after(status);

    // The pill: the same labels in reverse, cut to the shape of the chosen one
    const pill = document.createElement('span');
    pill.className = 'kodza-room-setup__pill';
    pill.setAttribute('aria-hidden', 'true');
    options.forEach((option) => {
      const label = document.createElement('span');
      label.className = 'kodza-room-setup__pill-label';
      label.textContent = option.textContent;
      pill.append(label);
    });
    group.append(pill);
    group.style.setProperty('--count', options.length);

    let now = Math.max(0, options.findIndex((option) => option.getAttribute('aria-checked') === 'true'));
    let at = setups[now];
    let since = -Infinity; // when the last change started
    let moved = false;
    let wait = { chairs: [], tables: 0 };
    const pose = (p) => `translate(${p.x}px, ${p.y}px) rotate(${p.a}deg) scale(1, ${p.flat ?? 1})`;
    const near = (a, b) => b + Math.round((a - b) / 360) * 360; // the short way round

    function draw() {
      const busy = performance.now() - since < 1300 * pace; // clicked again on the way: everyone turns at once
      const move = (el, p, delay) => {
        el.style.setProperty('--delay', `${busy ? 0 : Math.round(delay)}ms`);
        el.style.transform = pose(p);
      };
      tables.forEach((el, i) => move(el, at.tables[i], wait.tables + i * 18));
      chairs.forEach((el, i) => move(el, at.chairs[i], wait.chairs[i] ?? 0));
      group.style.setProperty('--at', now);
      options.forEach((option, i) => {
        option.setAttribute('aria-checked', String(i === now));
        option.tabIndex = i === now ? 0 : -1;
      });
      const digits = String(seats[now]).padStart(places, ' ');
      reels.forEach((reel, i) => { reel.style.transform = `translateY(${digits[i] === ' ' ? 0 : -1 - digits[i]}em)`; });
      const column = reels[0].offsetWidth / parseFloat(getComputedStyle(reels[0]).fontSize);
      number.parentElement.style.setProperty('--short', (places - String(seats[now]).length) * column);
      notes.forEach((note, i) => note.classList.toggle('is-on', i === now));
      const setup = options[now].textContent.trim();
      const said = text('status', { setup, seats: seats[now] });
      svg.setAttribute('aria-label', `${text('plan', { width, depth })}. ${said}`);
      if (moved) status.textContent = said; // not on load: nobody asked yet
    }

    function go(next) {
      if (next === now) return;
      const from = at;
      const filling = !setups[next].chairs.some((p) => p.stack !== undefined); // every chair comes out
      const emptying = !from.chairs.some((p) => p.stack !== undefined);
      const place = (list, to) => match(list, to).map((p, i) => ({ ...p, a: near(list[i].a, p.a) }));
      const seated = place(from.chairs, setups[next].chairs);
      // In a pile, the chair drawn last lies on top
      const piles = {};
      seated.forEach((p, i) => { if (p.stack !== undefined) (piles[p.stack] ||= []).push(i); });
      Object.values(piles).forEach((ids) => {
        const heights = ids.map((i) => seated[i].y).sort((a, b) => a - b);
        ids.forEach((i, k) => { seated[i] = { ...seated[i], y: heights[k] }; });
      });
      // The floor clears before the tables cross it, and they leave before the rows come back
      wait = {
        tables: emptying ? 420 : 0,
        chairs: seated.map((p, i) => {
          if (filling) return 380 + p.x * 26;
          if (emptying) return (width - from.chairs[i].x) * 26;
          return Math.hypot(p.x - from.chairs[i].x, p.y - from.chairs[i].y) * 14;
        }),
      };
      now = next;
      moved = true;
      at = { chairs: seated, tables: place(from.tables, setups[next].tables) };
      draw();
      since = performance.now();
    }

    options.forEach((option, i) => {
      option.addEventListener('click', () => go(i), { signal });
      option.addEventListener('keydown', (event) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const next = (i + step + options.length) % options.length;
        options[next].focus();
        go(next);
      }, { signal });
    });

    // On a phone the stylesheet asks for a standing plan (--turned: 1): the room turns a
    // quarter, screen at the top, and its words turn back to stay readable
    let stands = null;
    function turn() {
      const turned = getComputedStyle(plan).getPropertyValue('--turned').trim() === '1';
      if (turned === stands) return;
      stands = turned;
      svg.setAttribute('viewBox', turned ? `-0.09 -0.09 ${depth + 0.78} ${width + SIDE + 0.18}` : `-0.75 -0.09 ${width + SIDE + 0.84} ${depth + 0.84}`);
      room.setAttribute('transform', turned ? `translate(${depth + 0.6}) rotate(90)` : 'translate(0)');
      words.forEach((el, i) => {
        const { x, y, r, turned: back, lift = 0 } = labels[i];
        el.setAttribute('transform', `translate(${x} ${turned ? y - lift : y}) rotate(${turned ? back : r})`);
      });
    }
    const sizes = new ResizeObserver(turn);
    sizes.observe(root);
    signal.addEventListener('abort', () => sizes.disconnect());
    turn();
    draw();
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
