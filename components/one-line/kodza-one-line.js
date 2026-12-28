// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — One Line
// Opens a page with one loading line. It follows the page as it loads, crosses the screen, then
// splits: each copy leaves for its place and becomes a rule, and the text opens between them.
// Settings: the constants below, the --kz-one-line-* variables, and on the root:
//   data-once  plays once per visit instead of on every load
// Each [data-enter] block gets a rule at its top, except the first one, which stands above them.
// 'kodza:replay' on the root plays it again.
(() => {
  const SELECTOR = '[data-kodza-one-line]';

  // The settings, in milliseconds at the normal pace
  const LINE = [[0, 340, 0.38], [280, 260, 0.27], [520, 340, 0.35]]; // each push: start, duration, share
  const FIRST = 0.12; // what the line draws before anything has loaded
  const SPLIT = 1100; // a rule, from the line to its place
  const STAGGER = 22; // from one rule to the next, the farthest first
  const MENU = 620; // the logo and the links arrive this long after the split
  const PATIENCE = 3500; // the longest wait for the photos and fonts of the page
  const SKIP = 420; // what is left of the intro after a click or a key

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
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
    intro(root, signal, stage);
  }

  // How much of the page is there: its photos (not the lazy ones), then the page itself
  const loaded = () => {
    const photos = [...document.images].filter((photo) => photo.loading !== 'lazy');
    const done = photos.filter((photo) => photo.complete).length;
    return (done + (document.readyState === 'complete' ? 1 : 0)) / (photos.length + 1);
  };

  function stage(root, set) {
    const blocks = [...root.querySelectorAll('[data-enter]')];
    const boxes = blocks.map(boxIn(root));
    const menu = [...blocks[0].querySelectorAll('a')];
    const middle = Math.round(Math.min(root.clientHeight, innerHeight) / 2);
    const homes = boxes.slice(1).map((box) => box.y);
    const above = homes.filter((y) => y < middle).length;
    const rest = SPLIT + (homes.length - 1) * STAGGER;
    const last = Math.max(rest, MENU + (menu.length - 1) * 80 + 800);

    const layer = document.createElement('div');
    layer.className = 'kodza-one-line__rules';
    layer.setAttribute('aria-hidden', 'true');
    const rules = homes.map((y, i) => {
      const rule = document.createElement('div');
      rule.className = 'kodza-one-line__rule';
      rule.style.cssText = `top: ${y}px; left: ${boxes[i + 1].x}px; width: ${boxes[i + 1].w}px`;
      layer.append(rule);
      return rule;
    });
    root.append(layer);

    const pushes = (t) => LINE.reduce((sum, [start, duration, share]) => sum + share * at(t, start, duration, MOVE), 0);
    let now = 0;
    let late = 0; // how long the page made the line wait
    let real = null; // what has loaded, smoothed
    let full = null; // when the line got to the end, on the free clock
    let hurried = false;

    return {
      get end() { return (full ?? now) + last - late; },
      leave() { hurried = true; },
      off: () => layer.remove(),
      draw(ms, free) {
        const step = free - now;
        now = free;
        late = free - ms;
        if (full === null) {
          const goal = hurried || free > PATIENCE ? 1 : FIRST + (1 - FIRST) * loaded();
          real = real === null ? goal : mix(goal, real, Math.exp(-step / 120));
          if (goal - real < 0.004) real = goal;
          const drawn = Math.min(pushes(free), real);
          if (drawn > 0.9999) full = free;
          rules.forEach((rule, i) => { rule.style.transform = `translateY(${middle - homes[i]}px) scaleX(${drawn})`; });
        }
        const t = full === null ? 0 : free - full;
        const place = homes.map((home, i) => {
          const turn = i < above ? i : homes.length - 1 - i;
          return mix(middle, home, at(t, turn * STAGGER, SPLIT, LONG));
        });
        if (full !== null) {
          rules.forEach((rule, i) => { rule.style.transform = `translateY(${place[i] - homes[i]}px)`; });
        }
        // Each block hangs from its own rule, and the next one uncovers it
        blocks.forEach((block, i) => {
          const { y, h } = boxes[i];
          const top = i ? place[i - 1] : place[0] - h;
          const open = Math.min(h, (place[i] ?? mix(middle, y + h, at(t, 0, SPLIT, LONG))) - top);
          set(block, 'border-top-color', 'transparent');
          set(block, 'visibility', full === null || open < 1 ? 'hidden' : 'visible');
          set(block, 'transform', `translateY(${top - y}px)`);
          set(block, 'clip-path', `inset(0 0 ${Math.max(0, h - open)}px)`);
        });
        menu.forEach((el, i) => set(el, 'transform', `translateY(${boxes[0].h * (1 - at(t, MENU + i * 80, 800))}px)`));
      },
    };
  }

  // The intro engine, the same in every Kodza intro. The finished hero is measured once, then drawn
  // back from it frame by frame: the last frame is the page itself, and nothing is left on it.
  // stage(root, set) returns { draw(ms, free), end, gate, off }: `free` runs from the first frame,
  // `ms` waits at the gate until the picture is ready. A click, a key, the wheel or a finger skips.
  const NAME = SELECTOR.slice(1, -1);
  const STATE = `${NAME}-state`; // on <html>: "played" once the page has opened, "seen" with data-once
  const HOLD_KEYS = [' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  const page = document.documentElement;
  const pen = document.createElement('canvas').getContext('2d');
  let playing = null; // one intro at a time on a page

  try {
    if (sessionStorage.getItem(NAME)) page.setAttribute(STATE, 'seen');
  } catch { /* storage blocked: the intro simply plays */ }

  const bezier = (x1, y1, x2, y2) => {
    const along = (a, b, t) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let low = 0, high = 1, t = x;
      for (let i = 0; i < 24; i++) {
        if (along(x1, x2, t) < x) low = t;
        else high = t;
        t = (low + high) / 2;
      }
      return along(y1, y2, t);
    };
  };
  const OUT = bezier(0.22, 1, 0.36, 1);
  const MOVE = bezier(0.65, 0, 0.35, 1);
  const LONG = bezier(0.76, 0, 0.24, 1);
  const SLOW = bezier(0.3, 0, 0.15, 1);
  const at = (ms, start, duration, ease = OUT) => ease((ms - start) / duration);
  const mix = (from, to, part) => from + (to - from) * part;
  const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

  // Boxes in the root's own pixels, even when a parent is scaled
  const boxIn = (root) => {
    const own = root.getBoundingClientRect();
    const scale = own.width / root.offsetWidth || 1;
    return (el) => {
      const box = el.getBoundingClientRect();
      const [x, y, w, h] = [box.left - own.left, box.top - own.top, box.width, box.height].map((v) => v / scale);
      return { x, y, w, h, r: x + w, b: y + h };
    };
  };

  // The ink of a text, in em: what the glyphs cover, not their boxes
  const inkOf = (text, style) => {
    pen.font = `${style.fontStyle} ${style.fontWeight} 200px ${style.fontFamily}`;
    const m = pen.measureText(text);
    return {
      left: -m.actualBoundingBoxLeft / 200,
      right: (m.width - m.actualBoundingBoxRight) / 200, // the space left after the last glyph
      up: m.actualBoundingBoxAscent / 200,
      down: m.actualBoundingBoxDescent / 200,
      ascent: m.fontBoundingBoxAscent / 200,
      descent: m.fontBoundingBoxDescent / 200,
    };
  };

  // The rest of the hero ([data-enter]) rises line by line from behind its own bottom edge
  const rise = (set, lines, ms, start, stagger = 45, duration = 760) => lines.forEach((el, i) => {
    const part = at(ms, start + i * stagger, duration);
    const down = 110 * (1 - part);
    set(el, 'transform', `translateY(${down}%)`);
    set(el, 'clip-path', `inset(-20% -20% ${down - 20 * part}% -20%)`);
  });

  function intro(root, signal, stage) {
    const pace = paceOf(root);
    const lift = root.getAnimations({ subtree: true }).find((a) => a.animationName === `${NAME.slice(5)}-lift`);
    let run = null;
    let act = null;
    let rate = 1;
    let time = 0;
    const styles = new Map(); // what each element had in its style attribute

    const set = (el, property, value) => {
      if (!styles.has(el)) styles.set(el, el.getAttribute('style'));
      el.style.setProperty(property, value);
    };

    const end = () => {
      if (!run) return;
      run.abort();
      run = null;
      if (playing === finish) playing = null;
      act?.off?.();
      act = null;
      styles.forEach((style, el) => (style === null ? el.removeAttribute('style') : el.setAttribute('style', style)));
      styles.clear();
      root.removeAttribute('aria-busy');
      root.classList.remove('is-waiting');
      root.classList.add('is-ready');
    };

    // Over for good. Stopped halfway by kodza:destroy, the intro is not: the next kodza:init plays it
    const finish = () => {
      end();
      page.setAttribute(STATE, 'played');
    };

    const skip = () => {
      if (!act) return finish();
      act.leave?.(time);
      rate = Math.max(rate, (act.end - time) / SKIP);
    };

    const start = async (replay) => {
      playing?.();
      const mine = run = new AbortController();
      playing = finish;
      rate = 1;
      time = 0;
      root.setAttribute('aria-busy', 'true');
      root.classList.add('is-waiting');
      if (replay) root.scrollIntoView({ block: 'start', behavior: 'instant' });
      const home = scrollY;

      const hold = (event) => {
        if (event.cancelable) event.preventDefault();
        skip();
      };
      document.addEventListener('wheel', hold, { passive: false, signal: mine.signal });
      document.addEventListener('touchmove', hold, { passive: false, signal: mine.signal });
      document.addEventListener('pointerdown', skip, { signal: mine.signal });
      document.addEventListener('click', (event) => {
        if (!root.contains(event.target)) return;
        event.preventDefault();
        event.stopPropagation();
      }, { capture: true, signal: mine.signal });
      document.addEventListener('keydown', (event) => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.key === 'Shift') return;
        const typing = event.target.closest?.('input, textarea, select, [contenteditable]');
        if (!typing && HOLD_KEYS.includes(event.key)) event.preventDefault();
        if (event.key === 'Enter' && root.contains(event.target)) event.preventDefault();
        skip();
      }, { signal: mine.signal });
      window.addEventListener('scroll', () => Math.abs(scrollY - home) > 2 && skip(), { signal: mine.signal });

      const picture = root.querySelector('img');
      const decoded = Promise.race([picture ? picture.decode().catch(() => {}) : null, sleep(PATIENCE)]);
      const fonts = new Set([...root.querySelectorAll('h1, h2, [data-enter]')].map((el) => getComputedStyle(el).font));
      await Promise.race([Promise.allSettled([...fonts].map((font) => document.fonts.load(font))), sleep(1000)]);
      if (run !== mine) return;

      const width = root.offsetWidth, height = root.offsetHeight;
      const sized = new ResizeObserver(() => (root.offsetWidth !== width || root.offsetHeight !== height) && finish());
      sized.observe(root);
      mine.signal.addEventListener('abort', () => sized.disconnect());

      act = stage(root, set);
      let open = false;
      let free = 0;
      let last = performance.now();
      decoded.then(() => { open = true; });
      const frame = (now) => {
        if (run !== mine) return;
        const step = Math.min(64, Math.max(0, now - last)) * rate / pace;
        last = now;
        free += step;
        time = open || rate > 1 ? time + step : Math.min(time + step, act.gate ?? Infinity);
        if (time >= act.end) return finish();
        act.draw(time, free);
        requestAnimationFrame(frame);
      };
      act.draw(0, 0);
      root.classList.remove('is-waiting');
      root.classList.add('is-ready');
      requestAnimationFrame(frame);
    };

    // Only when the page really opens on it: still covered, at the top, and no #link further down
    const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const first = root.getBoundingClientRect().top + scrollY < innerHeight / 2 && scrollY < innerHeight / 2;
    const covered = lift && lift.playState !== 'finished';
    const seen = root.hasAttribute('data-once') && page.getAttribute(STATE) === 'seen';
    if (covered && first && !seen && !playing && pace && !motion.matches && (!target || root.contains(target))) {
      if (root.hasAttribute('data-once')) {
        try { sessionStorage.setItem(NAME, '1'); } catch { /* it plays again next time */ }
      }
      start(false);
    } else {
      root.classList.add('is-ready');
      if (!playing) page.setAttribute(STATE, 'played');
    }

    root.addEventListener('kodza:replay', () => pace && !motion.matches && start(true), { signal });
    window.addEventListener('pageshow', (event) => event.persisted && run && finish(), { signal });
    signal.addEventListener('abort', end);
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
