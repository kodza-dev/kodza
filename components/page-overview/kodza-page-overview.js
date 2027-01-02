// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Page Overview
// Backs the real page away until every section is a tile, and closes in on the one you pick. The
// sections are moved, never copied: videos keep playing, forms keep what was typed.
// Colours and sizes are in the CSS; what the tiles leave around them and the timings are here.
(() => {
  const SELECTOR = '[data-kodza-page-overview]';
  // Every text the script writes. Each one can be set on the root: data-text-here="Du bist hier"
  const WORDS = {
    here: 'You are here', // beside the name of the section the visitor was reading
    untitled: 'Section {n}', // a section with no data-overview, no aria-label and no heading
  };
  const SECTIONS = 'section, footer'; // the tiles, unless data-sections names them
  const OPEN = 1100; // ms, from the page to the tiles
  const CLOSE = 950; // ms, from the tiles to the page
  const PHONE = 700; // px, under this width the tiles get the second set of margins
  const MARGINS = [
    { side: 48, top: 32, gap: 24, name: 38 }, // px: screen edges, above, between tiles, the line of the name
    { side: 16, top: 20, gap: 12, name: 34 },
  ];

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
  const span = (p, from, to) => ease(clamp((p - from) / (to - from)));

  // What is painted behind an element: its own colour, or the nearest one under it
  const colorUnder = (el) => {
    for (let node = el; node; node = node.parentElement) {
      const color = getComputedStyle(node).backgroundColor;
      if (color !== 'transparent' && !/[,/]\s*0\)$/.test(color)) return color;
    }
    return '';
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const scope = root.closest('[data-overview-page]') || document;
    const wall = root.querySelector('.kodza-page-overview__wall');
    const board = root.querySelector('.kodza-page-overview__board');
    const toggle = root.querySelector('.kodza-page-overview__toggle');
    const labels = [...root.querySelectorAll('.kodza-page-overview__label')];
    if (!wall || !board || !toggle) return;

    let tiles = []; // one per section: where it is on the page, where it goes
    let around = []; // the rest of the page: header, bars, what sits between two sections
    let grid = null;
    let anchor = 0; // the section the movement leaves from, or lands on
    let p = 0; // 0 the page, 1 the tiles
    let goal = 0;
    let frame = 0;
    let last = 0;
    let held = 0; // the scroll position while the tiles are out
    let byKey = false;
    const kept = new Map(); // elements of the page as they were, put back on closing

    const sections = () => {
      const all = [...scope.querySelectorAll(root.dataset.sections || SECTIONS)]
        .filter((el) => el.offsetHeight > 0 && !root.contains(el) && !el.contains(root));
      return all.filter((el) => !all.some((other) => other !== el && other.contains(el)));
    };
    const nameOf = (el, i) => el.dataset.overview || el.getAttribute('aria-label')
      || el.querySelector('h1, h2, h3, h4')?.innerText.replace(/\s+/g, ' ').trim()
      || word('untitled').replace('{n}', i + 1);

    const keep = (el) => {
      if (!kept.has(el)) kept.set(el, { style: el.getAttribute('style'), inert: el.inert });
      el.style.transition = 'none';
    };
    const release = () => {
      kept.forEach(({ style, inert }, el) => {
        if (style === null) el.removeAttribute('style');
        else el.setAttribute('style', style);
        el.inert = inert;
      });
      kept.clear();
    };

    // Takes hold of the page: its sections rise above the wall, everything else makes way
    const hold = (list) => {
      const layer = parseInt(getComputedStyle(root).getPropertyValue('--kz-overview-layer'), 10) || 0;
      const rest = new Set();
      list.forEach((el) => {
        for (let node = el; node !== document.body && node.parentElement; node = node.parentElement) {
          const parent = node.parentElement;
          [...parent.children].forEach((other) => {
            if (!other.contains(root) && !list.some((one) => other.contains(one))) rest.add(other);
          });
          // A wrapper that clips would cut the tiles out
          const look = getComputedStyle(parent);
          if (parent !== document.body && look.overflow !== 'visible') {
            keep(parent);
            parent.style.overflow = 'visible';
            if (look.display === 'block') parent.style.display = 'flow-root';
          }
        }
      });
      around = [...rest].filter((el) => el.style).map((el) => {
        const { zIndex, translate } = getComputedStyle(el);
        keep(el);
        el.inert = true;
        // What the page keeps above its sections, like a pinned header, leaves above them too
        if (parseInt(zIndex, 10) > 0) el.style.zIndex = Math.max(zIndex, layer + 2);
        const [x = '0px', y = '0px'] = translate === 'none' ? [] : translate.split(/\s(?![^(]*\))/);
        return { el, x, y, by: 0 };
      });
      list.forEach((el) => {
        keep(el);
        el.inert = true;
        el.style.transformOrigin = '0 0';
        el.style.zIndex = layer + 1;
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      });
    };

    // The biggest tiles that fit: from one column to six, each tried
    const layout = (width, height, count) => {
      const space = MARGINS[width < PHONE ? 1 : 0];
      const look = getComputedStyle(toggle);
      const room = height - space.top - toggle.offsetHeight - parseFloat(look.bottom) - 20;
      const ratio = clamp(height / width, 0.72, 1.3);
      let best = null;
      for (let cols = 1; cols <= Math.min(6, count); cols++) {
        const rows = Math.ceil(count / cols);
        let w = (width - 2 * space.side - (cols - 1) * space.gap) / cols;
        const h = Math.min((room - (rows - 1) * 10) / rows - space.name, w * ratio);
        if (h < 24) continue;
        w = Math.min(w, h / 0.5);
        const size = h * Math.min(w, h / ratio);
        if (!best || size > best.size) best = { size, cols, rows, w, h };
      }
      if (!best) best = { cols: Math.min(6, count), rows: Math.ceil(count / 6), w: 40, h: 24 };
      const pitch = best.h + space.name + 10;
      const wide = best.cols * best.w + (best.cols - 1) * space.gap;
      const tall = best.rows * pitch - 10;
      return { ...best, ...space, pitch, x: (width - wide) / 2, y: space.top + Math.max(0, (room - tall) / 2) };
    };

    const measure = () => {
      const stage = board.getBoundingClientRect();
      // How far each thing around the sections has to go to leave the screen, from where the page is now
      around.forEach((one) => {
        one.el.style.translate = `${one.x} ${one.y}`;
        const box = one.el.getBoundingClientRect();
        const seen = box.height > 0 && box.bottom > 0 && box.top < innerHeight;
        one.by = !seen ? 0 : box.top + box.height / 2 < innerHeight / 2 ? -box.bottom : innerHeight - box.top;
      });
      tiles.forEach(({ el }) => Object.assign(el.style, { translate: 'none', scale: 'none', clipPath: 'none' }));
      const boxes = tiles.map(({ el }) => el.getBoundingClientRect());
      const left = Math.min(...boxes.map((box) => box.left)) - stage.left;
      const width = Math.max(...boxes.map((box) => box.right)) - stage.left - left;
      grid = layout(stage.width, stage.height, tiles.length);
      grid.w = Math.min(grid.w, width * 0.9);
      const k = grid.w / width;
      const radius = parseFloat(getComputedStyle(tiles[0].button).borderTopLeftRadius) || 0;
      grid = { ...grid, k, left, width, radius, full: grid.h / k };
      root.style.setProperty('--kz-overview-name', `${grid.name}px`);
      tiles.forEach((tile, i) => {
        const box = boxes[i];
        // A section that scrolls something sticky is empty above it: its tile starts there
        let skip = 0;
        if (box.height > grid.full * 1.5) {
          const pinned = [...tile.el.querySelectorAll(':scope > *, :scope > * > *, :scope > * > * > *')]
            .find((el) => getComputedStyle(el).position === 'sticky' && el.offsetHeight > stage.height / 2);
          if (pinned) skip = clamp(pinned.getBoundingClientRect().top - box.top, 0, box.height - grid.full);
        }
        Object.assign(tile, {
          from: box.top - stage.top,
          left: box.left - stage.left,
          high: box.height,
          inset: box.width < width - 1,
          skip,
          cut: Math.min(box.height - skip, grid.full),
          x: grid.x + (i % grid.cols) * (grid.w + grid.gap),
          y: grid.y + Math.floor(i / grid.cols) * grid.pitch,
        });
        Object.assign(tile.plate.style, { width: `${width}px`, height: `${Math.max(box.height, grid.full)}px` });
        Object.assign(tile.button.style, {
          width: `${grid.w}px`, height: `${grid.h + grid.name}px`, translate: `${tile.x}px ${tile.y}px`,
        });
      });
    };

    const put = (el, x, y, scale, top, bottom, round) => {
      el.style.translate = `${x}px ${y}px`;
      el.style.scale = scale;
      el.style.clipPath = `inset(${top}px 0 ${bottom}px round ${round}px)`;
    };
    // First the page backs away into one long strip, then the strip closes up into rows. The two overlap
    const draw = () => {
      const away = span(p, 0, 0.68);
      const close = span(p, 0.34, 1);
      const scale = grid.k ** away;
      const across = (1 - scale) / (1 - grid.k);
      const cut = tiles.map((tile) => mix(tile.high, tile.cut, away));
      const gap = tiles.map((tile, i) => (i ? mix(tile.from - tiles[i - 1].from - tiles[i - 1].high, grid.gap, away) : 0));
      const y = [];
      y[anchor] = mix(tiles[anchor].from, tiles[anchor].y, away);
      for (let i = anchor + 1; i < tiles.length; i++) y[i] = y[i - 1] + cut[i - 1] * scale + gap[i];
      for (let i = anchor - 1; i >= 0; i--) y[i] = y[i + 1] - cut[i] * scale - gap[i + 1];
      const round = (grid.radius * away) / scale;
      tiles.forEach((tile, i) => {
        const x = mix(grid.left, tile.x, across);
        const top = mix(y[i], tile.y, close);
        const plate = mix(cut[i], grid.full, close);
        const skip = tile.skip * away;
        put(tile.plate, x, top, scale, 0, Math.max(0, Math.max(tile.high, grid.full) - plate), round);
        put(tile.el,
          x + (tile.left - grid.left) * scale - tile.left,
          top + ((plate - cut[i]) / 2 - skip) * scale - tile.from,
          scale, skip, Math.max(0, tile.high - skip - cut[i]), tile.inset ? 0 : round);
      });
      around.forEach(({ el, x, y: rise, by }) => { el.style.translate = `${x} calc(${rise} + ${by * span(p, 0, 0.5)}px)`; });
      wall.style.setProperty('--kz-overview-wall', clamp(p / 0.2));
    };

    const moving = (on) => tiles.forEach(({ el }) => { el.style.willChange = on ? 'translate, scale' : ''; });
    const settle = () => {
      moving(false);
      if (p) {
        root.classList.add('is-settled');
        if (byKey) tiles[anchor].button.focus({ preventScroll: true });
        return;
      }
      root.classList.remove('is-out');
      release();
      board.replaceChildren();
      wall.replaceChildren();
      tiles = [];
      around = [];
      near();
    };
    const tick = (now) => {
      const step = Math.min(40, now - last) / ((goal ? OPEN : CLOSE) * pace);
      last = now;
      p = clamp(p + (goal ? step : -step));
      draw();
      if (p !== goal) frame = requestAnimationFrame(tick);
      else {
        frame = 0;
        settle();
      }
    };
    const run = (to) => {
      goal = to;
      root.classList.toggle('is-open', !!to);
      root.classList.remove('is-settled');
      toggle.setAttribute('aria-expanded', String(!!to));
      labels.forEach((label, i) => label.setAttribute('aria-hidden', String(i !== to)));
      if (still) {
        p = to;
        draw();
        settle();
        return;
      }
      moving(true);
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const here = () => {
      const middle = innerHeight / 2;
      const far = tiles.map(({ el }) => {
        const box = el.getBoundingClientRect();
        return Math.max(box.top - middle, middle - box.bottom, 0);
      });
      return far.indexOf(Math.min(...far));
    };
    const open = () => {
      if (tiles.length) return run(1); // caught on its way back
      const list = sections();
      if (list.length < 2) return;
      held = scrollY;
      const names = list.map(nameOf);
      const colors = list.map(colorUnder);
      hold(list);
      tiles = list.map((el, i) => {
        const plate = document.createElement('i');
        plate.className = 'kodza-page-overview__plate';
        if (colors[i]) plate.style.backgroundColor = colors[i];
        wall.append(plate);
        const item = document.createElement('li');
        item.className = 'kodza-page-overview__item';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'kodza-page-overview__tile';
        button.style.setProperty('--kz-overview-i', i);
        const line = document.createElement('span');
        line.className = 'kodza-page-overview__name';
        const inner = document.createElement('span');
        const title = document.createElement('span');
        title.className = 'kodza-page-overview__title';
        title.textContent = names[i];
        inner.append(title);
        line.append(inner);
        button.append(line);
        item.append(button);
        board.append(item);
        return { el, plate, button, inner };
      });
      anchor = here();
      const mark = document.createElement('span');
      mark.className = 'kodza-page-overview__here';
      mark.textContent = word('here');
      tiles[anchor].inner.append(' ', mark);
      tiles[anchor].button.setAttribute('aria-current', 'true');
      root.classList.add('is-out');
      measure();
      draw();
      run(1);
    };

    // Lands on a section: the page is scrolled there under the tiles, which have not moved
    const leave = (i) => {
      const { el } = tiles[i];
      const pad = (node, side) => parseFloat(getComputedStyle(node)[side]) || 0;
      measure();
      held = Math.round(scrollY + el.getBoundingClientRect().top - pad(document.documentElement, 'scrollPaddingTop') - pad(el, 'scrollMarginTop'));
      scrollTo({ top: held, behavior: 'instant' });
      held = scrollY;
      anchor = i;
      measure();
      draw();
      run(0);
      if (!byKey) return;
      // The next Tab goes on from the section, not from the top of the page
      const before = el.getAttribute('tabindex');
      const done = () => {
        if (before === null) el.removeAttribute('tabindex');
        el.style.removeProperty('outline');
      };
      const wait = () => {
        if (signal.aborted || goal) return;
        if (tiles.length) return requestAnimationFrame(wait);
        if (before === null) el.tabIndex = -1;
        el.style.outline = 'none';
        el.addEventListener('blur', done, { once: true, signal });
        el.focus({ preventScroll: true });
      };
      wait();
    };

    // The button stays while the middle of the screen is between the first section and the last
    function near() {
      if (tiles.length) return;
      const list = sections();
      root.classList.toggle('is-empty', list.length < 2);
      if (list.length < 2) return;
      const middle = innerHeight / 2;
      const away = list[0].getBoundingClientRect().top > middle
        || Math.max(...list.map((el) => el.getBoundingClientRect().bottom)) < middle;
      root.classList.toggle('is-away', away);
    }

    toggle.addEventListener('click', (event) => {
      byKey = !event.detail;
      if (goal) run(0);
      else open();
    }, { signal });
    board.addEventListener('click', (event) => {
      const i = tiles.findIndex(({ button }) => button.contains(event.target));
      if (i < 0 || !root.classList.contains('is-settled')) return;
      byKey = !event.detail;
      leave(i);
    }, { signal });

    const STEPS = { ArrowRight: () => 1, ArrowLeft: () => -1, ArrowDown: () => grid.cols, ArrowUp: () => -grid.cols };
    document.addEventListener('keydown', (event) => {
      if (!goal || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        if (board.contains(document.activeElement)) toggle.focus({ preventScroll: true });
        run(0);
        return;
      }
      if (event.key === 'PageUp' || event.key === 'PageDown') event.preventDefault();
      const edge = event.key === 'Home' || event.key === 'End';
      if (!edge && !STEPS[event.key]) return;
      event.preventDefault();
      if (!root.classList.contains('is-settled')) return;
      const at = tiles.findIndex(({ button }) => button === document.activeElement);
      const to = edge ? (event.key === 'End' ? tiles.length - 1 : 0) : at < 0 ? anchor : at + STEPS[event.key]();
      tiles[to]?.button.focus({ preventScroll: true });
    }, { signal });

    // The page stays where it is under the tiles: the wheel, a finger, the scrollbar
    const stay = (event) => { if (tiles.length && !event.ctrlKey && event.cancelable) event.preventDefault(); };
    document.addEventListener('wheel', stay, { passive: false, signal });
    document.addEventListener('touchmove', stay, { passive: false, signal });
    window.addEventListener('scroll', () => {
      if (!tiles.length) near();
      else if (Math.abs(scrollY - held) > 1) scrollTo({ top: held, behavior: 'instant' });
    }, { passive: true, signal });
    window.addEventListener('resize', () => {
      if (!tiles.length) return near();
      measure();
      draw();
    }, { signal });
    if (document.readyState !== 'complete') window.addEventListener('load', near, { once: true, signal });
    near();

    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frame);
      release();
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
