// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Drag Wall
// Draws the project list as a wall bigger than the screen, in staggered columns of mixed formats,
// that the hand moves in every direction: let go, it glides on and slows down, steps back a little
// while it travels fast and comes back at rest, and repeats without a seam (no picture in two
// columns side by side). At rest it drifts slowly, and stops under the pointer or the keyboard.
// It comes in from one picture: the first project rises alone, big, then the wall pulls back
// while the other tiles gather round it from outside the screen.
// A click opens the picture from its tile, over the wall stepped back: its number, its name line
// by line, its type, its place and year. The arrows, the buttons or a sideways swipe go to the
// previous or next project; Escape, Close or a click puts it back in its tile. The arrow keys
// throw the wall, Enter opens the project in the middle. The list stays in the page, for screen
// readers and for a visitor without the script; the picture opens from the file of the list's
// img, so give it one big enough.
// Settings: the --kz-drag-wall-* variables in the CSS, the words below (data-text-<key> on the
// root), the constants under them.
(() => {
  const SELECTOR = '[data-kodza-drag-wall]';
  const WORDS = {
    wall: 'Project wall. Drag it or use the arrow keys, Enter opens the project in the middle.', // the wall's name for screen readers
  };
  const TILE = 0.19; // a column's width, as a share of the wall's width…
  const TILE_MIN = 150; // …in px, at least…
  const TILE_MAX = 260; // …and at most
  const GAP = 0.1; // the space between two tiles, as a share of a column
  const GLIDE = 0.05; // once let go, the share of its speed the wall still has after a second
  const DRIFT_X = 16; // px per second the wall drifts at rest, to the left…
  const DRIFT_Y = 5; // …and up (0 and 0: it waits for the hand)
  const PULL_BACK = 0.08; // how far the wall steps back while it travels: 0.08 is 8 %…
  const FULL_SPEED = 2400; // …reached at this speed, in px per second
  const MAX_SPEED = 3200; // a throw never goes faster
  const KICK = 700; // px per second an arrow key gives the wall
  const OPEN_MS = 760; // the picture, from its tile to the middle (times the site's pace)
  const CLOSE_MS = 720; // and back into its tile
  const CLICK = 6; // px: a press that moves less than this opens the tile instead of dragging
  const ARRIVE_MS = 2200; // the arrival, from one picture to the whole wall (0: no arrival)
  const SPREAD = 1.25; // how far out the other tiles start, as a share of their distance from the middle
  const DEPTH = 0.9; // the wall steps back to this behind an open project
  const STEP_MS = 900; // from one open project to the next
  const SWIPE = 40; // px: a sideways swipe on an open project goes to the next one
  const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
  const HOME = 'cubic-bezier(0.65, 0, 0.35, 1)'; // the way back, softer in its middle than the way out
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const mod = (a, n) => ((a % n) + n) % n;
  const outQuart = (x) => 1 - (1 - x) ** 4;
  const outExpo = (x) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x));
  const inOutQuad = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
  const inOutCubic = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
  const inOutQuart = (x) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2);
  const pad = (n) => String(n).padStart(2, '0');
  const PUSH = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const part = (name) => root.querySelector(`.kodza-drag-wall__${name}`);
    const list = part('list');
    const view = part('view');
    const caption = part('caption');
    const title = part('title');
    if (!list || !view || !caption || !title) return;
    const index = part('index');
    const total = part('total');
    const type = part('type');
    const site = part('place');
    const date = part('date');
    const controls = part('controls');
    const close = part('close');
    const veil = part('veil');
    const steps = [...root.querySelectorAll('.kodza-drag-wall__step')];
    const items = [...list.querySelectorAll('.kodza-drag-wall__item')].map((item) => {
      const link = item.querySelector('a');
      const img = item.querySelector('img');
      if (!link || !img) return null;
      const w = +img.getAttribute('width') || img.naturalWidth || 4;
      const h = +img.getAttribute('height') || img.naturalHeight || 3;
      return {
        link,
        src: img.getAttribute('src'),
        srcset: img.getAttribute('srcset'),
        ratio: w / h,
        name: item.querySelector('.kodza-drag-wall__name')?.textContent.trim() || img.alt,
        kind: item.querySelector('.kodza-drag-wall__kind')?.textContent.trim() || '',
        where: item.querySelector('.kodza-drag-wall__where')?.textContent.trim() || '',
        year: item.querySelector('.kodza-drag-wall__year')?.textContent.trim() || '',
      };
    }).filter(Boolean);
    if (!items.length) return;

    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const N = items.length;
    const tallest = Math.min(...items.map((item) => item.ratio));

    // A text that can be empty: its mask goes with it, and its row in the details
    const say = (el, text) => {
      if (!el) return;
      el.textContent = text;
      const mask = el.parentElement;
      if (mask?.classList.contains('kodza-drag-wall__mask')) mask.hidden = !text;
      const row = el.closest('.kodza-drag-wall__row');
      if (row) row.hidden = !text;
    };

    // The wall takes its own size before it is measured; the list stays, for screen readers only
    root.classList.add('is-ready');
    root.tabIndex = 0;
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', word('wall'));
    items.forEach((item) => { item.link.tabIndex = -1; });
    const count = part('count');
    if (count) count.textContent = N;
    say(total, `/ ${pad(N)}`);
    const layer = document.createElement('div');
    layer.className = 'kodza-drag-wall__layer';
    layer.setAttribute('aria-hidden', 'true');
    list.after(layer);
    view.setAttribute('role', 'group');

    let W = 0;
    let H = 0;
    let Mx = 0; // how far past the edges a tile goes before it wraps round
    let My = 0;
    let blockW = 1; // the width after which the columns repeat
    let tiles = [];
    let byEl = new Map();
    let px = 0; // where the hand has taken the wall
    let py = 0;
    let vx = 0; // its speed, px per second
    let vy = 0;
    let scale = 1; // stepped back while it travels
    let depth = 1; // stepped back behind an open project
    let shown = 1; // the scale on screen, all steps back and the arrival's zoom together
    let deep = null; // depth on its way: { from, to, at, ms }
    let seek = null; // the wall on its way to a project: { fx, fy, tx, ty, at, ms }
    let drift = still ? 0 : 1;
    let hover = false;
    let keyed = false; // the wall has the keyboard: it holds still and shows the tile Enter opens
    let visible = false;
    let dirty = false; // resized while a picture was open: rebuilt once it is back
    let open = null;
    let closing = false;
    let openedAt = 0;
    let opener = null; // where the focus goes back once the picture is in its tile
    let flight = null;
    let current = null; // the open picture's frame
    let spot = null; // where it sits
    let swaps = []; // the step to the next project, still playing: { anims, done }
    let aimed = null;
    let raf = 0;
    let last = 0;
    let pid = null; // the pointer that holds the wall
    let dragging = false;
    let lx = 0;
    let ly = 0;
    let lt = 0;
    let k = 1; // the scale of a parent's transform
    let moved = 0;
    let downTile = null;
    let swiped = false;
    let spid = null; // the pointer pressed on an open project
    let sx0 = 0;
    let sy0 = 0;
    let startTimer = 0;
    // The arrival: waits until the wall is on screen, `at` is when it started
    let arrive = still || !ARRIVE_MS ? null : { at: 0, zoom: 1, focus: null, waiting: false };
    if (arrive) root.classList.add('is-arriving');

    const locate = () => {
      tiles.forEach((tile) => {
        tile.x = mod(tile.bx + px + Mx, blockW) - Mx;
        tile.y = mod(tile.by + py + My, tile.colH) - My;
      });
    };
    const draw = (tile, x, y) => {
      tile.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    };
    const closestTo = (test) => {
      let best = null;
      let bestD = Infinity;
      tiles.forEach((tile) => {
        if (!test(tile)) return;
        const d = (tile.x + tile.w / 2 - W / 2) ** 2 + (tile.y + tile.h / 2 - H / 2) ** 2;
        if (d < bestD) {
          bestD = d;
          best = tile;
        }
      });
      return best;
    };
    const nearest = () => closestTo(() => true);

    const aim = () => {
      const next = keyed && !open ? nearest() : null;
      if (next === aimed) return;
      aimed?.el.classList.remove('is-aimed');
      next?.el.classList.add('is-aimed');
      aimed = next;
    };

    const place = () => {
      locate();
      const p = arrive?.at ? clamp((performance.now() - arrive.at) / (ARRIVE_MS * pace), 0, 1) : 0;
      if (arrive) {
        // The first picture rises from below its edge; the others come in from further out, the
        // nearest first, while the camera pulls back to the whole wall
        const half = Math.hypot(W, H) / 2;
        tiles.forEach((tile) => {
          if (tile === arrive.focus) {
            tile.el.style.clipPath = `inset(${(100 * (1 - outQuart(clamp(p / 0.28, 0, 1)))).toFixed(2)}% 0 0 0)`;
            tile.img.style.transform = `scale(${(1.3 - 0.3 * outQuart(clamp(p / 0.75, 0, 1))).toFixed(4)})`;
            draw(tile, tile.x, tile.y);
            return;
          }
          const cx = tile.x + tile.w / 2 - W / 2;
          const cy = tile.y + tile.h / 2 - H / 2;
          const e = outQuart(clamp((p - 0.3 - Math.min(Math.hypot(cx, cy) / half, 1.2) * 0.22) / 0.48, 0, 1));
          tile.img.style.transform = e < 1 ? `scale(${(1 + 0.25 * (1 - e)).toFixed(4)})` : '';
          draw(tile, tile.x + cx * SPREAD * (1 - e), tile.y + cy * SPREAD * (1 - e));
        });
      } else {
        tiles.forEach((tile) => draw(tile, tile.x, tile.y));
      }
      const z = arrive ? arrive.zoom + (1 - arrive.zoom) * inOutQuad(clamp((p - 0.08) / 0.84, 0, 1)) : 1;
      shown = z * scale * depth;
      layer.style.transform = Math.abs(shown - 1) < 0.0001 ? '' : `scale(${shown.toFixed(4)})`;
      aim();
    };

    const endArrival = () => {
      arrive = null;
      clearTimeout(startTimer);
      root.classList.remove('is-arriving');
      tiles.forEach((tile) => {
        tile.el.style.clipPath = '';
        tile.img.style.transform = '';
      });
      place();
    };

    const build = () => {
      if (arrive?.at) endArrival();
      W = root.clientWidth;
      H = root.clientHeight;
      if (!W || !H) return;
      layer.textContent = '';
      tiles = [];
      byEl = new Map();
      aimed = null;
      const tileW = Math.round(clamp(W * TILE, TILE_MIN, TILE_MAX));
      const gap = Math.round(tileW * GAP);
      const period = tileW + gap;
      Mx = period + W * 0.08;
      My = tileW / tallest + gap + H * 0.08;
      const reach = H * 1.12 + My; // a column is longer than the screen even with the wall stepped back
      const average = items.reduce((sum, item) => sum + tileW / item.ratio + gap, 0) / N;
      // Enough columns to cross the screen, and to show every project at least once
      const cols = Math.max(Math.ceil((W * 1.12 + Mx) / period) + 1, Math.ceil(N / Math.max(1, Math.floor(reach / average))) + 1);
      blockW = cols * period;
      const sizes = `${Math.round(W * (W < 720 ? 0.88 : 0.6))}px`;
      // Each pick is the project shown longest ago that is neither in this column nor in the ones
      // beside it (the last column has the first one beside it, once the wall goes round)
      const lastUsed = items.map((_, i) => -N + ((i * 7) % N));
      let n = 0;
      const pick = (avoid) => {
        let best = -1;
        lastUsed.forEach((used, i) => {
          if (!avoid.has(i) && (best < 0 || used < lastUsed[best])) best = i;
        });
        if (best < 0) best = lastUsed.indexOf(Math.min(...lastUsed));
        lastUsed[best] = n++;
        return best;
      };
      const sets = [];
      const frag = document.createDocumentFragment();
      for (let c = 0; c < cols; c += 1) {
        const bx = c * period - (blockW - W) / 2;
        const shift = -((c * 97) % 180); // the stagger between columns
        const mine = new Set();
        sets.push(mine);
        const column = [];
        let y = 0;
        while (y < reach) {
          const avoid = new Set([...mine, ...(sets[c - 1] || []), ...(c === cols - 1 ? sets[0] : [])]);
          const p = pick(avoid);
          mine.add(p);
          const item = items[p];
          const h = Math.round(tileW / item.ratio);
          const el = document.createElement('span');
          el.className = 'kodza-drag-wall__tile';
          el.style.width = `${tileW}px`;
          el.style.height = `${h}px`;
          const img = document.createElement('img');
          img.className = 'kodza-drag-wall__picture';
          img.alt = '';
          img.decoding = 'async';
          img.draggable = false;
          if (item.srcset) {
            img.srcset = item.srcset;
            img.sizes = sizes;
          }
          img.src = item.src;
          el.append(img);
          frag.append(el);
          const tile = { el, img, p, bx, by: y + shift, x: 0, y: 0, w: tileW, h };
          column.push(tile);
          byEl.set(el, tile);
          y += h + gap;
        }
        column.forEach((tile) => {
          tile.colH = y;
          tiles.push(tile);
        });
      }
      layer.append(frag);
      if (arrive) {
        // The first project in the middle, big enough to hold the screen alone
        px = 0;
        py = 0;
        locate();
        const focus = closestTo((tile) => tile.p === 0) || nearest();
        px += W / 2 - (focus.x + focus.w / 2);
        py += H / 2 - (focus.y + focus.h / 2);
        arrive.focus = focus;
        arrive.zoom = clamp(Math.min((H * 0.86) / focus.h, (W * (W < 720 ? 0.84 : 0.7)) / focus.w), 1.4, 3);
        drift = 0;
      }
      place();
    };

    const frame = (now) => {
      raf = 0;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      const t = pace ? dt / pace : dt;
      const want = hover || keyed || open || still || arrive ? 0 : 1;
      if (dragging) {
        // the hand stopped without letting go: the throw it would give fades fast
        const f = Math.pow(0.002, t);
        vx *= f;
        vy *= f;
      } else {
        const f = Math.pow(GLIDE, t);
        vx *= f;
        vy *= f;
        drift += (want - drift) * Math.min(1, t * 1.5);
        px += (vx - (DRIFT_X / (pace || 1)) * drift) * dt;
        py += (vy - (DRIFT_Y / (pace || 1)) * drift) * dt;
      }
      const target = still ? 1 : 1 - Math.min(Math.hypot(vx, vy) / FULL_SPEED, 1) * PULL_BACK;
      scale += (target - scale) * Math.min(1, t * 5);
      if (seek) {
        const q = clamp((now - seek.at) / (seek.ms || 1), 0, 1);
        const e = inOutQuart(q);
        px = seek.fx + (seek.tx - seek.fx) * e;
        py = seek.fy + (seek.ty - seek.fy) * e;
        if (q >= 1) seek = null;
      }
      if (deep) {
        const q = clamp((now - deep.at) / (deep.ms || 1), 0, 1);
        depth = deep.from + (deep.to - deep.from) * inOutCubic(q);
        if (q >= 1) deep = null;
      }
      if (arrive?.at && now - arrive.at >= ARRIVE_MS * pace) endArrival();
      const resting = !dragging && !want && drift < 0.001 && Math.abs(vx) < 1 && Math.abs(vy) < 1
        && Math.abs(scale - 1) < 0.0005 && !seek && !deep && !arrive?.at;
      if (resting) {
        vx = 0;
        vy = 0;
        drift = 0;
        scale = 1;
      }
      place();
      if (visible && !resting) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    const wake = () => {
      if (!raf && visible) raf = requestAnimationFrame(frame);
    };

    // Where a tile is, in the wall's own pixels: a parent scaled by transform (a theme, the
    // catalogue thumbnail) must not shift the picture
    const rectOf = (el) => {
      const box = root.getBoundingClientRect();
      const k = box.width / root.offsetWidth || 1;
      const r = el.getBoundingClientRect();
      return { left: (r.left - box.left) / k, top: (r.top - box.top) / k, width: r.width / k, height: r.height / k };
    };
    const radiusOf = (el) => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    // The open picture drawn over a tile: the same corners on screen as the tile's
    const over = (r, to) => {
      const sx = r.width / to.width;
      const sy = r.height / to.height;
      const corner = radiusOf(open.el);
      return {
        transform: `translate(${r.left - to.left}px, ${r.top - to.top}px) scale(${sx}, ${sy})`,
        borderRadius: `${corner / sx}px / ${corner / sy}px`,
      };
    };

    // The name, one mask per line: the words are laid out once, then grouped by the line they fell on
    const linesOf = (text) => {
      const box = document.createElement('span');
      box.className = 'kodza-drag-wall__lines';
      const words = text.split(/\s+/).filter(Boolean).map((w) => {
        const span = document.createElement('span');
        span.className = 'kodza-drag-wall__word';
        span.textContent = w;
        return span;
      });
      words.forEach((w, i) => box.append(...(i ? [' ', w] : [w])));
      title.append(box);
      const rows = [];
      let top = null;
      words.forEach((w) => {
        if (w.offsetTop !== top) {
          rows.push([]);
          top = w.offsetTop;
        }
        rows[rows.length - 1].push(w);
      });
      box.textContent = '';
      rows.forEach((row) => {
        const line = document.createElement('span');
        line.className = 'kodza-drag-wall__line';
        row.forEach((w, i) => line.append(...(i ? [' ', w] : [w])));
        box.append(line);
      });
      words.forEach((w, i) => w.style.setProperty('--i', i));
      return { box, words };
    };

    const fill = (tile) => {
      const item = items[tile.p];
      say(index, pad(tile.p + 1));
      say(type, item.kind);
      say(site, item.where);
      say(date, item.year);
      title.textContent = '';
      linesOf(item.name);
      view.setAttribute('aria-label', item.name);
    };

    // The open picture: as big as its room allows. A wide wall sets the caption in a column on the
    // right, and the picture takes all the height beside it; a narrow one keeps the caption at the
    // bottom, and the picture sits between the buttons and the caption.
    const spotFor = (tile) => {
      const bar = controls || close;
      const g = bar ? W - (bar.offsetLeft + bar.offsetWidth) : 24;
      const side = caption.offsetLeft > W / 3;
      const room = side
        ? { left: g, right: caption.offsetLeft - g, top: g, bottom: H - g }
        : { left: g, right: W - g, top: bar ? bar.offsetTop + bar.offsetHeight + 24 : 76, bottom: caption.offsetTop - 20 };
      const rw = Math.max(80, room.right - room.left);
      const rh = Math.max(80, room.bottom - room.top);
      const r = tile.w / tile.h;
      const w = Math.min(rw, rh * r);
      const h = w / r;
      return { left: room.left + (rw - w) / 2, top: room.top + Math.max(0, (rh - h) / 2), width: w, height: h };
    };
    const boxKeys = (b) => ({ left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` });
    const setBox = (el, b) => Object.assign(el.style, boxKeys(b));
    const makeFrame = () => {
      const box = document.createElement('span');
      box.className = 'kodza-drag-wall__photo';
      if (veil) veil.after(box);
      else view.prepend(box);
      return box;
    };
    const pictureOf = (tile) => {
      const img = document.createElement('img');
      img.className = 'kodza-drag-wall__photo-image';
      img.alt = items[tile.p].name;
      img.decoding = 'async';
      img.draggable = false;
      img.src = tile.img.currentSrc || tile.img.src;
      return img;
    };

    // A step still playing is cut short (every animation to its end) before the next one starts
    const swapOf = (anims, done) => {
      const swap = { anims, done };
      swaps.push(swap);
      Promise.all(anims.map((a) => a.finished)).then(() => {
        const i = swaps.indexOf(swap);
        if (i < 0) return;
        swaps.splice(i, 1);
        done();
      }, () => {});
    };
    const settle = () => {
      const all = swaps;
      swaps = [];
      all.forEach((s) => {
        s.anims.forEach((a) => a.cancel());
        s.done();
      });
    };
    // A word that changes rolls: the old one leaves on one side, the new one comes from the other
    const roll = (el, text, dir, delay) => {
      if (!el || el.textContent === text) return;
      if (still || !el.textContent || !text) return say(el, text);
      const ghost = el.cloneNode(true);
      ghost.setAttribute('aria-hidden', 'true');
      el.after(ghost);
      el.textContent = text;
      const timing = { duration: STEP_MS * 0.8 * pace, delay: delay * pace, easing: EASE };
      swapOf([
        el.animate([{ transform: `translateY(${110 * dir}%)` }, { transform: 'none' }], { ...timing, fill: 'backwards' }),
        ghost.animate([{ transform: 'none' }, { transform: `translateY(${-110 * dir}%)` }], { ...timing, fill: 'forwards' }),
      ], () => ghost.remove());
    };

    const openTile = (tile, how) => {
      if (open || closing || !tile) return;
      if (arrive) endArrival();
      open = tile;
      opener = how;
      openedAt = performance.now();
      vx = 0;
      vy = 0;
      drift = 0;
      aim();
      view.hidden = false;
      fill(tile);
      spot = spotFor(tile);
      current = makeFrame();
      current.append(pictureOf(tile));
      setBox(current, spot);
      const from = rectOf(tile.el);
      tile.el.style.visibility = 'hidden';
      if (!still) {
        flight = current.animate([over(from, spot), { transform: 'none', borderRadius: `${radiusOf(current)}px` }], {
          duration: OPEN_MS * pace,
          easing: EASE,
        });
        deep = { from: depth, to: DEPTH, at: performance.now(), ms: OPEN_MS * pace };
      }
      void view.offsetWidth; // the caption and the buttons start from their hidden state
      root.classList.add('is-open');
      if (how !== 'pointer') close?.focus({ preventScroll: true });
      wake();
    };

    const step = (dir) => {
      if (!open || closing || N < 2 || flight?.playState === 'running') return;
      settle();
      const p = mod(open.p + dir, N);
      const next = closestTo((tile) => tile.p === p);
      if (!next) return;
      const item = items[p];
      open.el.style.visibility = '';
      next.el.style.visibility = 'hidden';
      open = next;
      view.setAttribute('aria-label', item.name);
      const old = { ...spot };
      if (still) {
        say(index, pad(p + 1));
        say(type, item.kind);
        say(site, item.where);
        say(date, item.year);
        title.textContent = '';
        linesOf(item.name);
        spot = spotFor(next);
        setBox(current, spot);
        current.replaceChildren(pictureOf(next));
        px += W / 2 - (next.x + next.w / 2);
        py += H / 2 - (next.y + next.h / 2);
        place();
        return;
      }
      roll(index, pad(p + 1), dir, 0);
      roll(type, item.kind, dir, 60);
      roll(site, item.where, dir, 100);
      roll(date, item.year, dir, 140);
      // The old name leaves line by line while the new one comes in
      const leaving = [...title.children];
      leaving.forEach((box) => {
        box.classList.add('is-leaving');
        box.setAttribute('aria-hidden', 'true');
      });
      const { words } = linesOf(item.name);
      const out = leaving.flatMap((box) => [...box.querySelectorAll('.kodza-drag-wall__word')]);
      const anims = [
        ...out.map((w, i) => w.animate([{ transform: 'none' }, { transform: `translateY(${-125 * dir}%)` }], {
          duration: STEP_MS * 0.7 * pace,
          delay: i * 40 * pace,
          easing: EASE,
          fill: 'forwards',
        })),
        ...words.map((w, i) => w.animate([{ transform: `translateY(${125 * dir}%)` }, { transform: 'none' }], {
          duration: STEP_MS * 0.9 * pace,
          delay: (60 + i * 50) * pace,
          // the curve of the words leaving: a quicker start would run into them
          easing: EASE,
          fill: 'backwards',
        })),
      ];
      swapOf(anims, () => leaving.forEach((box) => box.remove()));
      // The frame takes the next format while the next picture wipes in over the last one
      spot = spotFor(next);
      setBox(current, spot);
      const olds = [...current.children];
      const img = pictureOf(next);
      current.append(img);
      const timing = { duration: STEP_MS * pace, easing: EASE };
      swapOf([
        current.animate([boxKeys(old), boxKeys(spot)], timing),
        // Pushed by a fifth and grown by a fifth from its far edge, its near edge never leaves the frame
        img.animate([
          { clipPath: dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', transform: `translateX(${20 * dir}%) scale(1.2)`, transformOrigin: dir > 0 ? '100% 50%' : '0 50%' },
          { clipPath: 'inset(0 0 0 0)', offset: 0.85 },
          { clipPath: 'inset(0 0 0 0)', transform: 'none', transformOrigin: dir > 0 ? '100% 50%' : '0 50%' },
        ], { ...timing, fill: 'backwards' }),
        ...olds.map((o) => o.animate([{ transform: 'none' }, { transform: `translateX(${-20 * dir}%)` }], { ...timing, fill: 'forwards' })),
      ], () => olds.forEach((o) => o.remove()));
      // Behind the veil, the wall travels to the project's tile, where the picture will go back
      const now = performance.now();
      seek = { fx: px, fy: py, tx: px + W / 2 - (next.x + next.w / 2), ty: py + H / 2 - (next.y + next.h / 2), at: now, ms: STEP_MS * pace };
      wake();
    };

    // Where a tile will be on screen once the wall has reached X, Y and stands at full size again
    const homeOf = (tile, X, Y) => {
      const x = mod(tile.bx + X + Mx, blockW) - Mx;
      const y = mod(tile.by + Y + My, tile.colH) - My;
      const s = scale;
      return { left: W / 2 + (x - W / 2) * s, top: H / 2 + (y - H / 2) * s, width: tile.w * s, height: tile.h * s };
    };

    const closeTile = () => {
      // A short guard: the click that opened it must not also close it
      if (!open || closing || performance.now() - openedAt < 250) return;
      const r = current ? rectOf(current) : null; // where it is now, even halfway through a step
      settle();
      closing = true;
      const tile = open;
      const hadFocus = view.contains(document.activeElement);
      flight?.cancel();
      root.classList.remove('is-open');
      let X = px;
      let Y = py;
      const now = performance.now();
      if (seek) {
        X = seek.tx;
        Y = seek.ty;
        seek = { fx: px, fy: py, tx: X, ty: Y, at: now, ms: CLOSE_MS * pace };
      }
      if (still) depth = 1;
      else deep = { from: depth, to: 1, at: now, ms: CLOSE_MS * pace };
      const done = () => {
        tile.el.style.visibility = '';
        flight?.cancel();
        flight = null;
        current?.remove();
        current = null;
        if (seek) {
          px = seek.tx;
          py = seek.ty;
          seek = null;
        }
        if (deep) {
          depth = deep.to;
          deep = null;
        }
        view.hidden = true;
        open = null;
        closing = false;
        const back = opener === 'list' ? items[tile.p].link : root;
        if (opener !== 'pointer' || hadFocus) back.focus({ preventScroll: true });
        if (dirty) {
          dirty = false;
          build();
        } else {
          place();
        }
        wake();
      };
      if (still || !r) return done();
      flight = current.animate([over(r, spot), over(homeOf(tile, X, Y), spot)], {
        duration: CLOSE_MS * pace,
        easing: HOME,
        fill: 'forwards',
      });
      flight.finished.then(done, () => {});
      wake();
    };

    root.addEventListener('pointerdown', (event) => {
      if (open || event.button !== 0 || !event.isPrimary) return;
      pid = event.pointerId;
      try {
        root.setPointerCapture(pid);
      } catch {
        // a pointer already gone: the drag simply ends with it
      }
      dragging = true;
      keyed = false;
      root.classList.add('is-dragging');
      const box = root.getBoundingClientRect();
      k = box.width / root.offsetWidth || 1;
      lx = event.clientX;
      ly = event.clientY;
      lt = event.timeStamp;
      moved = 0;
      vx = 0;
      vy = 0;
      downTile = byEl.get(event.target.closest?.('.kodza-drag-wall__tile')) || null;
      wake();
    }, { signal });
    root.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'mouse' && !hover) {
        hover = true;
        wake();
      }
      if (event.pointerId !== pid) return;
      const sx = event.clientX - lx;
      const sy = event.clientY - ly;
      const seconds = Math.max(1, event.timeStamp - lt) / 1000;
      lx = event.clientX;
      ly = event.clientY;
      lt = event.timeStamp;
      moved += Math.abs(sx) + Math.abs(sy);
      const dx = sx / k / shown;
      const dy = sy / k / shown;
      px += dx;
      py += dy;
      if (!still) {
        vx = clamp(vx * 0.4 + (dx / seconds) * 0.6, -MAX_SPEED, MAX_SPEED);
        vy = clamp(vy * 0.4 + (dy / seconds) * 0.6, -MAX_SPEED, MAX_SPEED);
      }
      wake();
    }, { signal });
    const up = (event) => {
      if (event.pointerId !== pid) return;
      pid = null;
      dragging = false;
      root.classList.remove('is-dragging');
      // A hand that stopped before letting go throws nothing
      if (still || event.timeStamp - lt > 80) {
        vx = 0;
        vy = 0;
      }
      if (event.type === 'pointerup' && moved < CLICK && downTile && !arrive) openTile(downTile, 'pointer');
      downTile = null;
      wake();
    };
    root.addEventListener('pointerup', up, { signal });
    root.addEventListener('pointercancel', up, { signal });
    root.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'mouse') return;
      hover = false;
      wake();
    }, { signal });
    root.addEventListener('dragstart', (event) => event.preventDefault(), { signal });

    // A trackpad's sideways swipe moves the wall; an up and down one still scrolls the page
    root.addEventListener('wheel', (event) => {
      if (open || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      px -= (event.deltaX * (event.deltaMode === 1 ? 16 : 1)) / shown;
      wake();
    }, { passive: false, signal });

    root.addEventListener('keydown', (event) => {
      if (event.target !== root || open || event.altKey || event.ctrlKey || event.metaKey) return;
      const push = PUSH[event.key];
      if (push) {
        event.preventDefault();
        keyed = true;
        if (still) {
          // one column at a time, at once
          const step = tiles[0] ? tiles[0].w * (1 + GAP) : 200;
          px += push[0] * step;
          py += push[1] * step;
        } else {
          vx = clamp(vx + push[0] * KICK, -MAX_SPEED, MAX_SPEED);
          vy = clamp(vy + push[1] * KICK, -MAX_SPEED, MAX_SPEED);
        }
        wake();
        place();
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        keyed = true;
        place();
        openTile(nearest(), 'key');
      }
    }, { signal });
    root.addEventListener('focus', () => {
      if (!root.matches(':focus-visible')) return;
      keyed = true;
      place();
      wake();
    }, { signal });
    root.addEventListener('blur', () => {
      keyed = false;
      aim();
      wake();
    }, { signal });
    document.addEventListener('keydown', (event) => {
      if (!open || event.altKey || event.ctrlKey || event.metaKey) return;
      const active = document.activeElement;
      if (active && active !== document.body && !root.contains(active)) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeTile();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        step(event.key === 'ArrowRight' ? 1 : -1);
      }
    }, { signal });
    steps.forEach((button) => button.addEventListener('click', (event) => {
      event.stopPropagation();
      step(+button.dataset.step || 1);
    }, { signal }));
    view.addEventListener('pointerdown', (event) => {
      swiped = false;
      spid = event.pointerId;
      sx0 = event.clientX;
      sy0 = event.clientY;
    }, { signal });
    view.addEventListener('pointerup', (event) => {
      if (event.pointerId !== spid) return;
      spid = null;
      const dx = event.clientX - sx0;
      const dy = event.clientY - sy0;
      if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) {
        swiped = true;
        step(dx < 0 ? 1 : -1);
      }
    }, { signal });
    view.addEventListener('click', (event) => {
      if (swiped) {
        swiped = false;
        return;
      }
      if (event.target.closest?.('.kodza-drag-wall__step')) return;
      closeTile();
    }, { signal });

    // A link of the list, followed with a screen reader: its project opens from the nearest tile
    list.addEventListener('click', (event) => {
      const link = event.target.closest?.('a');
      const at = items.findIndex((item) => item.link === link);
      if (at < 0) return;
      event.preventDefault();
      openTile(closestTo((tile) => tile.p === at), 'list');
    }, { signal });

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      // The arrival plays once, when a quarter of the wall is on screen and its first picture is ready
      if (arrive && !arrive.at && !arrive.waiting && entry.intersectionRatio >= 0.25) {
        arrive.waiting = true;
        const go = () => {
          if (!arrive || arrive.at) return;
          clearTimeout(startTimer);
          arrive.at = performance.now();
          last = 0;
          wake();
        };
        startTimer = setTimeout(go, 700);
        (arrive.focus ? arrive.focus.img.decode() : Promise.resolve()).then(go, go);
      }
      if (visible) wake();
    }, { threshold: [0, 0.25] });
    io.observe(root);
    const ro = new ResizeObserver(() => {
      if (root.clientWidth === W && root.clientHeight === H) return;
      if (open) {
        dirty = true;
        W = root.clientWidth;
        H = root.clientHeight;
        if (!closing && current) {
          settle();
          title.textContent = '';
          linesOf(items[open.p].name);
          spot = spotFor(open);
          setBox(current, spot);
        }
        return;
      }
      build();
    });
    ro.observe(root);
    build();

    signal.addEventListener('abort', () => {
      cancelAnimationFrame(raf);
      clearTimeout(startTimer);
      io.disconnect();
      ro.disconnect();
      flight?.cancel();
      swaps.forEach((s) => s.anims.forEach((a) => a.cancel()));
    }, { once: true });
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
