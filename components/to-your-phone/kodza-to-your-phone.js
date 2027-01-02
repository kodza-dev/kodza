// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — To Your Phone
// Turns each link into a QR code, drawn on the spot: the button opens into it, square by square, and
// another line rewrites it. Where the code is hidden (a phone), the links are left alone.
// Colours and sizes are in the CSS; the timings are here.
(() => {
  const SELECTOR = '[data-kodza-to-your-phone]';
  // Every text the script writes. Each one can be set on the root: data-text-open="{note} Scanne-moi."
  const WORDS = {
    open: '{note} Point your camera.', // {note}: the data-note of the line
  };
  const OPEN = 1050; // ms, from the button to the code
  const CLOSE = 840; // ms, back to the button
  const REWRITE = 620; // ms, from one code to the next
  const ROLL = 420; // ms, for the note to change
  const QUIET = 4; // squares of empty margin around the code: a camera needs them
  const IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const out = (t) => 1 - (1 - t) ** 3;
  const part = (v, from, to) => Math.min(1, Math.max(0, (v - from) / (to - from)));
  // What a link puts in its code: data-code, the contact written in a data: link, or its address
  const textOf = (link) => {
    if (link.dataset.code) return link.dataset.code;
    const href = link.getAttribute('href') || '';
    return href.startsWith('data:') ? decodeURIComponent(href.slice(href.indexOf(',') + 1)) : link.href;
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const words = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const card = root.querySelector('.kodza-to-your-phone__card');
    const canvas = root.querySelector('.kodza-to-your-phone__code');
    const word = root.querySelector('.kodza-to-your-phone__word');
    const note = root.querySelector('.kodza-to-your-phone__note');
    if (!card || !canvas || !word) return;

    // Every code of the same size, the one the longest text needs; a text too long keeps its plain link
    const all = [...root.querySelectorAll('.kodza-to-your-phone__link')];
    const links = all.filter((link) => qrCode(textOf(link)));
    if (!links.length) return;
    const version = Math.max(...links.map((link) => qrCode(textOf(link)).version));
    const codes = links.map((link) => qrCode(textOf(link), version));
    const full = codes[0].size + QUIET * 2;
    const idle = note?.textContent.trim();
    const ctx = canvas.getContext('2d');

    let pick = 0;
    let was = 0;
    let p = 0; // 0 the button, 1 the code
    let goal = 0;
    let turn = 1; // 0 the code before, 1 the one picked
    let frame = 0;
    let last = 0;
    let unit = 0; // pixels of the canvas in a square
    let shape = {};
    let ink = {};

    const darkAt = (code, x, y) => Boolean(code.dark[y - QUIET]?.[x - QUIET]);

    // Read again each time something starts: the site may have changed size or theme
    function measure() {
      const size = card.offsetWidth;
      const style = getComputedStyle(canvas);
      const corner = (el) => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      shape = {
        x: word.offsetLeft,
        y: word.offsetTop,
        from: Math.min(corner(word), word.offsetHeight / 2),
        to: corner(card),
      };
      ink = { base: style.backgroundColor, dark: style.color, light: getComputedStyle(card).color };
      unit = Math.max(2, Math.round((size * 2) / full));
      if (canvas.width !== unit * full) {
        canvas.width = unit * full;
        canvas.height = unit * full;
      }
    }

    function square(x, y, k) {
      const side = unit * k;
      ctx.fillRect(x * unit + (unit - side) / 2, y * unit + (unit - side) / 2, side, side);
    }

    // The button is one solid block. Each square then turns to its own side, from the middle outwards
    function draw() {
      const grow = inOut(part(p, 0, 0.55));
      const wave = part(p, 0.36, 1);
      const middle = full / 2;
      const reach = Math.hypot(middle, middle);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let y = 0; wave && y < full; y += 1) {
        for (let x = 0; x < full; x += 1) {
          const far = Math.hypot(x + 0.5 - middle, y + 0.5 - middle) / reach;
          const k = out(part(wave, far * 0.66, far * 0.66 + 0.34));
          if (!k) continue;
          const now = darkAt(codes[pick], x, y) ? ink.dark : ink.light;
          const old = darkAt(codes[was], x, y) ? ink.dark : ink.light;
          const t = now === old ? 1 : out(part(turn, far * 0.6, far * 0.6 + 0.4));
          const first = t < 1 ? old : now;
          if (first !== ink.base) { ctx.fillStyle = first; square(x, y, k); }
          if (t > 0 && t < 1) { ctx.fillStyle = now; square(x, y, t * k); }
        }
      }
      const rest = 1 - grow;
      const corner = `round ${shape.from * rest + shape.to * grow}px`;
      canvas.style.clipPath = `inset(${shape.y * rest}px ${shape.x * rest}px ${corner})`;
      // The words leave by the top edge of the block, wherever that edge is by then
      word.style.clipPath = `inset(${-shape.y * grow}px ${-shape.x * grow}px ${corner})`;
      word.firstElementChild.style.transform = `translateY(calc(${inOut(part(p, 0, 0.42))} * (-100% - ${word.offsetHeight / 2 + shape.y}px)))`;
      if (note) note.style.transform = `translateY(${-shape.y * rest}px)`;
    }

    function tick(now) {
      const step = Math.min(40, now - last) / pace;
      last = now;
      p = goal ? Math.min(1, p + step / OPEN) : Math.max(0, p - step / CLOSE);
      turn = Math.min(1, turn + step / REWRITE);
      draw();
      frame = p === goal && turn === 1 ? 0 : requestAnimationFrame(tick);
    }
    function run() {
      measure();
      if (still) { p = goal; turn = 1; draw(); return; }
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }

    // The note rolls: up when going on, down when coming back
    function say(up, moving = !still) {
      if (!note) return;
      const next = document.createElement('span');
      next.textContent = goal ? words('open').replace('{note}', links[pick].dataset.note || '').trim() : idle;
      const old = [...note.children];
      if (!moving) { note.replaceChildren(next); return; }
      note.append(next);
      const away = up ? -115 : 115;
      const timing = { duration: ROLL * pace, easing: IN_OUT, fill: 'both' };
      old.forEach((el) => {
        const from = getComputedStyle(el).transform;
        el.getAnimations().forEach((move) => move.cancel());
        el.setAttribute('aria-hidden', 'true');
        el.animate([{ transform: from }, { transform: `translateY(${away}%)` }], timing).onfinish = () => el.remove();
      });
      next.animate([{ transform: `translateY(${-away}%)` }, { transform: 'none' }], timing);
    }

    const mark = () => links.forEach((link, i) => {
      if (goal && i === pick) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    function open(to) {
      goal = Number(to);
      card.setAttribute('aria-expanded', String(to));
      mark();
      say(to);
      run();
    }
    function choose(i) {
      const up = i > pick;
      if (i !== pick) {
        was = pick;
        pick = i;
        turn = p ? 0 : 1;
      }
      if (!goal) { open(true); return; }
      mark();
      say(up);
      run();
    }

    links.forEach((link, i) => link.addEventListener('click', (event) => {
      const hidden = !card.offsetParent; // on a phone there is no code: the link does its work
      if (hidden || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (goal && i === pick && event.detail < 2) return; // pressed again, the link is followed here
      event.preventDefault();
      if (!goal || i !== pick) choose(i);
    }, { signal }));
    card.addEventListener('click', () => open(!goal), { signal });
    root.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !goal) return;
      open(false);
      card.focus();
    }, { signal });
    // A font that lands or a screen that turns changes the size of the button
    const observer = new ResizeObserver(() => {
      if (!card.offsetParent || frame) return;
      measure();
      draw();
    });
    observer.observe(card);
    observer.observe(word);

    say(true, false);
    measure();
    draw();

    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    });
  }

  // The QR code is worked out here, so nothing is fetched: byte mode, medium correction (15% of it can
  // be lost and it still reads), versions 1 to 10, so a text of up to 213 bytes. The method follows
  // Project Nayuki's QR Code generator (MIT License).
  const ECC = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26]; // correction bytes in a block, by version
  const BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5]; // blocks, by version
  const MASKS = [
    (x, y) => (x + y) % 2 === 0,
    (x, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ];
  const bit = (n, i) => ((n >>> i) & 1) === 1;
  const gfMul = (x, y) => {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  };
  const rawBits = (v) => {
    let raw = (16 * v + 128) * v + 64;
    if (v >= 2) {
      const n = Math.floor(v / 7) + 2;
      raw -= (25 * n - 10) * n - 55;
      if (v >= 7) raw -= 36;
    }
    return raw;
  };
  function qrCode(text, from = 1) {
    const bytes = [...new TextEncoder().encode(text)];
    let v = from;
    const room = (n) => (Math.floor(rawBits(n) / 8) - ECC[n - 1] * BLOCKS[n - 1]) * 8;
    while (v <= 10 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > room(v)) v++;
    if (v > 10) return null;

    const bits = [];
    const put = (value, length) => { for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
    put(4, 4);
    put(bytes.length, v < 10 ? 8 : 16);
    bytes.forEach((b) => put(b, 8));
    const capacity = room(v);
    put(0, Math.min(4, capacity - bits.length));
    put(0, (8 - (bits.length % 8)) % 8);
    for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) put(pad, 8);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((n, b) => (n << 1) | b, 0));

    // Reed-Solomon correction for each block, then the blocks woven together
    const eccLength = ECC[v - 1];
    const divisor = new Array(eccLength).fill(0);
    divisor[eccLength - 1] = 1;
    for (let i = 0, r = 1; i < eccLength; i++, r = gfMul(r, 2)) {
      for (let j = 0; j < eccLength; j++) divisor[j] = gfMul(divisor[j], r) ^ (j + 1 < eccLength ? divisor[j + 1] : 0);
    }
    const remainder = (block) => {
      const out = new Array(eccLength).fill(0);
      block.forEach((b) => {
        const factor = b ^ out.shift();
        out.push(0);
        divisor.forEach((coef, i) => { out[i] ^= gfMul(coef, factor); });
      });
      return out;
    };
    const count = BLOCKS[v - 1];
    const total = Math.floor(rawBits(v) / 8);
    const short = count - (total % count);
    const shortLength = Math.floor(total / count);
    const blocks = [];
    for (let i = 0, k = 0; i < count; i++) {
      const block = data.slice(k, k + shortLength - eccLength + (i < short ? 0 : 1));
      k += block.length;
      const ecc = remainder(block);
      if (i < short) block.push(0);
      blocks.push(block.concat(ecc));
    }
    const words = [];
    for (let i = 0; i < blocks[0].length; i++) {
      blocks.forEach((block, j) => { if (i !== shortLength - eccLength || j >= short) words.push(block[i]); });
    }

    // The fixed patterns: timing lines, the three finders, the alignment squares, format and version
    const size = v * 4 + 17;
    const dark = Array.from({ length: size }, () => new Array(size).fill(false));
    const fixed = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, on) => { dark[y][x] = on; fixed[y][x] = true; };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(([cx, cy]) => {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          const d = Math.max(Math.abs(dx), Math.abs(dy));
          if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
        }
      }
    });
    if (v > 1) {
      const n = Math.floor(v / 7) + 2;
      const step = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2;
      const at = [6];
      for (let p = size - 7; at.length < n; p -= step) at.splice(1, 0, p);
      at.forEach((ay, i) => at.forEach((ax, j) => {
        if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) return;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }));
    }
    const format = (mask) => {
      let rem = mask;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const f = ((mask << 10) | rem) ^ 0x5412;
      for (let i = 0; i <= 5; i++) set(8, i, bit(f, i));
      set(8, 7, bit(f, 6));
      set(8, 8, bit(f, 7));
      set(7, 8, bit(f, 8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(f, i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(f, i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(f, i));
      set(8, size - 8, true);
    };
    format(0);
    if (v >= 7) {
      let rem = v;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const f = (v << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        set(a, b, bit(f, i));
        set(b, a, bit(f, i));
      }
    }

    // The data, in two-module columns zigzagging up and down from the bottom right
    for (let right = size - 1, i = 0; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < size; step++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const y = ((right + 1) & 2) === 0 ? size - 1 - step : step;
          if (!fixed[y][x] && i < words.length * 8) {
            dark[y][x] = bit(words[i >>> 3], 7 - (i & 7));
            i++;
          }
        }
      }
    }

    // The mask that leaves the fewest look-alike patterns, scored the usual way
    const flip = (mask) => {
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && MASKS[mask](x, y)) dark[y][x] = !dark[y][x];
    };
    const penalty = () => {
      let score = 0;
      let lit = 0;
      for (let a = 0; a < size; a++) {
        for (const along of [(b) => dark[a][b], (b) => dark[b][a]]) {
          let run = 0;
          let last = null;
          let window = 0;
          for (let b = 0; b < size; b++) {
            const on = along(b);
            if (on === last) run++;
            else {
              if (run >= 5) score += run - 2;
              last = on;
              run = 1;
            }
            window = ((window << 1) & 0x7ff) | (on ? 1 : 0);
            if (b >= 10 && (window === 0x5d0 || window === 0x05d)) score += 40;
          }
          if (run >= 5) score += run - 2;
        }
        for (let b = 0; b < size; b++) {
          if (dark[a][b]) lit++;
          if (a < size - 1 && b < size - 1) {
            const on = dark[a][b];
            if (dark[a][b + 1] === on && dark[a + 1][b] === on && dark[a + 1][b + 1] === on) score += 3;
          }
        }
      }
      return score + Math.abs(Math.ceil((lit * 100) / (size * size) / 5) - 10) * 10;
    };
    let best = 0;
    let least = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      flip(mask);
      format(mask);
      const score = penalty();
      if (score < least) { least = score; best = mask; }
      flip(mask);
    }
    flip(best);
    format(best);
    return { version: v, size, dark };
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
