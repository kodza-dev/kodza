// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Footer App
// The footer of a service people use on their phone: the app's icon and name on the left, its line
// and the two store badges on the right, the site map under one long hairline. The script adds
// three things to the CSS. On a computer, a badge pointed at or reached with the keyboard unrolls a
// card with its QR code, drawn here from the badge's link (no image, no outside service). On a
// phone, the visitor's own store comes first, and each section of the site map folds under its
// name. And every part comes in as it is scrolled to, as in Footer Split: the icon's shapes rise
// into their box, the hairline draws from the left, each line rises out of its own mask.
// The settings: the constants under SELECTOR (timings), the attributes on the root (data-system,
// data-text-*) and on a badge (data-qr, the address its code opens when it isn't the link's).
(() => {
  const SELECTOR = '[data-kodza-footer-app]';
  // The entrance, in ms (each one times the site's pace). Each part plays as it comes into view,
  // a beat after the one before when several come in together
  const LOGO = 1100; // each shape of the logo rising into its box…
  const SHAPE_STEP = 70; // …the next a beat later
  const NAME = 1100; // each line of the name rising out of its mask…
  const NAME_AT = 140; // …the first one here…
  const NAME_STEP = 110; // …the next a beat later
  const RULE = 1100; // the hairline above a row, drawing from the left…
  const HEAD = 900; // …and each cell rising out of its mask as the hairline reaches it: its small heading first…
  const LINE = 900; // …then its lines, each one out of its own mask…
  const LINE_AT = 90;
  const LINE_STEP = 55; // …one after the other
  const CELL_STEP = 120; // the least time between two cells, when they stand one above the other (phone)
  const PART_STEP = 150; // the least time between two parts starting
  const ENTER = 8; // a part plays once its top is this far into the screen, in % of its height
  // The QR card
  const QUIET = 2; // the white margin around the code, in modules (the card's own padding adds to it)
  // The words the script writes, in English. Each one is set on the root by data-text-<key>:
  // data-text-scan="Point your camera here"
  const WORDS = {
    scan: 'Scan with your phone',
    pages: '{name} pages',
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const FOLD = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const GLIDE_AT = [0.6, 0, 0.1, 1]; // slow start, long settle
  const GLIDE = `cubic-bezier(${GLIDE_AT.join(', ')})`;
  // A hairline is a ::before: drawn by the script where the browser animates pseudo-elements,
  // simply there elsewhere
  const canDraw = typeof KeyframeEffect !== 'undefined' && 'pseudoElement' in KeyframeEffect.prototype;
  const NS = 'http://www.w3.org/2000/svg';
  const part = (name) => `.kodza-footer-app__${name}`;
  let uid = 0;

  // How far into its time an easing curve has gone a share of its way (0 to 1 both)
  const reached = ([x1, y1, x2, y2], share) => {
    const at = (a, b, s) => 3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * b + s * s * s;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const s = (lo + hi) / 2;
      if (at(y1, y2, s) < share) lo = s;
      else hi = s;
    }
    return at(x1, x2, (lo + hi) / 2);
  };

  // The visitor's system, when it has a store of its own: "ios", "android" or "" (data-system on the
  // root decides instead, for an app that knows better)
  const systemOf = () => {
    const ua = navigator.userAgent || '';
    const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    if (/android/i.test(platform) || /android/i.test(ua)) return 'android';
    if (/iphone|ipad|ipod/i.test(`${platform} ${ua}`) || (/mac/i.test(platform) && navigator.maxTouchPoints > 1)) return 'ios';
    return '';
  };

  // The code as an SVG: one path, one run of dark modules at a time along each row
  const qrSvg = (text) => {
    const code = qrCode(text);
    if (!code) return null;
    const n = code.size;
    const side = n + 2 * QUIET;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `${-QUIET} ${-QUIET} ${side} ${side}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const paper = document.createElementNS(NS, 'rect');
    paper.setAttribute('class', 'kodza-footer-app__qr-paper');
    [['x', -QUIET], ['y', -QUIET], ['width', side], ['height', side]].forEach(([k, v]) => paper.setAttribute(k, v));
    let d = '';
    code.dark.forEach((row, y) => {
      for (let x = 0; x < n; x++) {
        if (!row[x]) continue;
        let w = 1;
        while (x + w < n && row[x + w]) w++;
        d += `M${x} ${y}h${w}v1h-${w}z`;
        x += w - 1;
      }
    });
    const ink = document.createElementNS(NS, 'path');
    ink.setAttribute('class', 'kodza-footer-app__qr-ink');
    ink.setAttribute('d', d);
    svg.append(paper, ink);
    return svg;
  };

  // The store badges. On a phone or a tablet, the visitor's own store moves to the front. Where a
  // pointer hovers, each badge gets its card, under it: pointing at the badge or reaching it with
  // the keyboard unrolls the card upwards, with the code of the badge's link
  function stores(root, signal, word) {
    const system = root.dataset.system ?? systemOf();
    root.querySelectorAll(part('stores')).forEach((list) => {
      const mine = system && [...list.children].find((li) => li.querySelector(`${part('badge')}[data-store="${system}"]`));
      if (mine && mine !== list.firstElementChild) list.prepend(mine);
    });
    if (!window.matchMedia('(hover: hover)').matches) return;
    root.querySelectorAll(part('store')).forEach((store) => {
      const badge = store.querySelector(part('badge'));
      const svg = badge && qrSvg(badge.dataset.qr || badge.href);
      if (!svg) return;
      const card = document.createElement('span');
      card.className = 'kodza-footer-app__card';
      card.setAttribute('aria-hidden', 'true');
      const qr = document.createElement('span');
      qr.className = 'kodza-footer-app__qr';
      qr.append(svg);
      const scan = document.createElement('span');
      scan.className = 'kodza-footer-app__scan';
      scan.append(document.createElement('span'));
      scan.firstChild.textContent = word('scan');
      card.append(qr, scan);
      store.prepend(card);
      const open = () => {
        store.style.setProperty('--kz-footer-app-hit', `${badge.offsetHeight}px`);
        store.classList.add('is-open');
      };
      const close = () => store.classList.remove('is-open');
      store.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') open(); }, { signal });
      store.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && !badge.matches(':focus-visible')) close(); }, { signal });
      badge.addEventListener('focus', () => { if (badge.matches(':focus-visible')) open(); }, { signal });
      badge.addEventListener('blur', () => { if (!store.matches(':hover')) close(); }, { signal });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      root.querySelectorAll(`${part('store')}.is-open`).forEach((store) => store.classList.remove('is-open'));
    }, { signal });
  }

  // On a phone, each section of the site map folds under its name: the link still goes to the
  // section, the button beside it unfolds its pages
  function columns(nav, signal, pace, still, word) {
    nav.querySelectorAll(part('col')).forEach((col) => {
      const parent = col.querySelector(part('parent'));
      const list = col.querySelector(part('subs'));
      if (!parent || !list) return;
      list.id = `kodza-footer-app-${++uid}-pages`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'kodza-footer-app__fold';
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', list.id);
      button.setAttribute('aria-label', word('pages').replace('{name}', parent.textContent.trim()));
      const plus = document.createElement('span');
      plus.className = 'kodza-footer-app__plus';
      plus.setAttribute('aria-hidden', 'true');
      button.append(plus);
      parent.after(button);

      button.addEventListener('click', () => {
        const opening = button.getAttribute('aria-expanded') === 'false';
        const from = list.offsetHeight;
        list.getAnimations().forEach((animation) => animation.cancel());
        button.setAttribute('aria-expanded', String(opening));
        if (opening) {
          col.classList.add('is-open');
          if (still) return col.classList.remove('is-moving');
          col.classList.add('is-moving');
          list.animate([{ height: `${from}px` }, { height: `${list.scrollHeight}px` }], { duration: 520 * pace, easing: EASE }).onfinish = () => col.classList.remove('is-moving');
          if (from === 0) [...list.children].forEach((li, i) => li.animate([
            { opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' },
          ], { duration: 560 * pace, delay: (60 + i * 45) * pace, easing: EASE, fill: 'backwards' }));
        } else {
          if (still) return col.classList.remove('is-open', 'is-moving');
          col.classList.add('is-moving');
          list.animate([{ height: `${from}px`, opacity: 1 }, { height: '0px', opacity: 0.4 }], { duration: 420 * pace, easing: FOLD }).onfinish = () => col.classList.remove('is-open', 'is-moving');
        }
      }, { signal });
    });
  }

  // The entrance. The brand and each row are a part: its motion is set up held at its start, and
  // played as the part comes into view. "kodza:replay" plays the parts on screen again, and sets
  // the others waiting to be scrolled to
  function entrance(root, signal, pace, still) {
    if (still) return root.classList.add('is-shown');
    const brand = root.querySelector(part('brand'));
    const rows = [...root.querySelectorAll(part('row'))];
    const copy = root.querySelector(part('copy'));
    const held = new Map();
    const made = [];
    let last = -Infinity;

    const build = () => {
      made.splice(0).forEach((a) => a.cancel());
      held.clear();
      const animate = (owner, el, keyframes, options) => {
        if (!el) return;
        const a = el.animate(keyframes, { easing: GLIDE, fill: 'backwards', ...options, duration: options.duration * pace, delay: (options.delay || 0) * pace });
        a.pause();
        held.get(owner).push(a);
        made.push(a);
      };
      const rise = (owner, el, delay, duration) => animate(owner, el, [{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration, delay });
      // A line with no mask around it brings its own: the clip moves with the line, so its bottom
      // edge opening as fast as the line rises stays put where the line ends
      const unmask = (owner, el, delay, duration = LINE) => animate(owner, el, [
        { transform: 'translateY(100%)', clipPath: 'inset(0 -1em 100% -1em)' },
        { transform: 'none', clipPath: 'inset(0 -1em 0 -1em)' },
      ], { duration, delay, easing: EASE });
      // What rises as one line: a list gives its items, an item holding a list gives its own link
      // then the items below it, a block of text its lines, the form its field and its button
      const linesOf = (el) => {
        if (el.matches('ul, ol') || (el.matches('li') && el.querySelector(':scope > ul, :scope > ol'))) return [...el.children].flatMap(linesOf);
        if (el.matches(part('text'))) return [...el.children];
        if (el.matches(part('form'))) return [...el.children].flatMap(linesOf);
        if (el.matches(part('note'))) return [];
        return [el];
      };
      const draw = (owner, el, delay) => {
        if (canDraw && getComputedStyle(el, '::before').content !== 'none') animate(owner, el, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: RULE, delay, pseudoElement: '::before' });
      };

      if (brand) {
        held.set(brand, []);
        const logo = brand.querySelector(part('logo'));
        const shapes = [...brand.querySelectorAll(part('shape'))];
        if (shapes.length) {
          // The logo's box masks its shapes while they rise, one after the other
          animate(brand, logo, [{ clipPath: 'inset(0)' }, { clipPath: 'inset(0)' }], { duration: LOGO + shapes.length * SHAPE_STEP, easing: 'linear' });
          shapes.forEach((shape, i) => animate(brand, shape, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: LOGO, delay: i * SHAPE_STEP, easing: EASE }));
        } else {
          animate(brand, logo, [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: LOGO, easing: EASE });
        }
        brand.querySelectorAll(`${part('line')} > span`).forEach((line, i) => rise(brand, line, NAME_AT + i * NAME_STEP, NAME));
      }
      rows.forEach((row) => {
        held.set(row, []);
        draw(row, row, 0);
        const cells = [...row.querySelectorAll(`${part('cell')}, ${part('col')}`)];
        const box = row.getBoundingClientRect();
        cells.forEach((cell, c) => {
          // A cell rises as the hairline reaches its left edge; a cell with a hairline of its own
          // draws it then (the first row times itself on the same line, undrawn)
          const share = box.width ? Math.min(1, Math.max(0, (cell.getBoundingClientRect().left - box.left) / box.width)) : 0;
          const at = Math.max(RULE * reached(GLIDE_AT, share), c * CELL_STEP);
          if (cell.matches(part('ruled'))) draw(row, cell, at);
          const head = cell.querySelector(`:scope > ${part('head')}`);
          if (head) unmask(row, head, at, HEAD);
          let k = 0;
          [...cell.children].filter((el) => !el.matches(`${part('head')}, ${part('cols')}`)).flatMap(linesOf).forEach((el) => {
            if (el.matches(part('fold'))) return unmask(row, el, at);
            const t = at + (head ? LINE_AT : 0) + k++ * LINE_STEP;
            if (el.matches(part('field'))) draw(row, el.closest(part('form')), t); // the form's line draws as its field rises
            unmask(row, el, t);
          });
        });
      });
      if (copy) {
        held.set(copy, []);
        [...copy.children].forEach((el, i) => unmask(copy, el, i * LINE_STEP));
      }
      root.classList.add('is-shown');
    };

    // Rows that come in together play one after the other, a beat apart; the brand, alone in its
    // column, starts with them
    const play = (owner) => {
      const list = held.get(owner);
      if (!list) return;
      held.delete(owner);
      const now = performance.now();
      const wait = owner === brand ? 0 : Math.max(0, last + PART_STEP * pace - now);
      if (owner !== brand) last = now + wait;
      list.forEach((a) => {
        a.effect.updateTiming({ delay: a.effect.getTiming().delay + wait });
        a.play();
      });
    };

    // A part the visitor has jumped past (End key, a link lower down) does not play out of sight:
    // it is simply there when they scroll back up. The watched area reaches far above the screen,
    // so that a jump from below it to above it still counts as coming in
    const skip = (owner) => {
      const list = held.get(owner);
      if (!list) return;
      held.delete(owner);
      list.forEach((a) => a.finish());
    };
    const parts = [brand, ...rows, copy].filter(Boolean);
    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      if (entry.boundingClientRect.bottom <= 0) skip(entry.target);
      else play(entry.target);
    }), { rootMargin: `100000px 0px -${ENTER}% 0px` });
    const start = () => {
      io.disconnect();
      build();
      last = -Infinity;
      parts.forEach((el) => io.observe(el));
    };
    root.addEventListener('kodza:replay', start, { signal });
    signal.addEventListener('abort', () => {
      io.disconnect();
      made.splice(0).forEach((a) => a.cancel());
      root.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    });
    Promise.resolve(document.fonts?.ready).then(() => {
      if (!signal.aborted) start();
    });
  }

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    root.querySelectorAll(part('year')).forEach((year) => { year.textContent = String(new Date().getFullYear()); });
    stores(root, signal, word);
    root.querySelectorAll(part('map')).forEach((nav) => columns(nav, signal, pace, still, word));
    entrance(root, signal, pace, still);
  }

  // The QR code, drawn here so nothing is fetched: byte mode, medium correction (15% of it can be
  // lost and it still reads), versions 1 to 10, so a link of up to 213 bytes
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
  function qrCode(text) {
    const bytes = [...new TextEncoder().encode(text)];
    let v = 1;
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
    return { size, dark };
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
