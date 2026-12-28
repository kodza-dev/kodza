// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Photo Reels
// Opens a page on its own photos: they spin in columns, like reels, for as long as the photo of the
// hero is loading. The columns then stop one after the other, each on its slice of that photo.
// Settings: the constants below, the --kz-photo-reels-* variables, and on the root:
//   data-photos  the addresses of the photos that spin, with a space or a new line between them;
//                without it, pieces of the photo of the hero spin instead
//   data-once    plays once per visit instead of on every load
// Each [data-enter] element rises at the end. 'kodza:replay' on the root plays it again.
(() => {
  const SELECTOR = '[data-kodza-photo-reels]';

  // The settings, in milliseconds at the normal pace
  const COLUMNS = { wide: 5, narrow: 3 }; // narrow: under 900px
  const GAP = { wide: 10, narrow: 6 }; // between two columns, and between two photos, in pixels
  const TURNS = 3; // the photos each column shows before the hero, at least
  const CRUISE = 950; // at full speed, at least: longer when the photo of the hero is late
  const BRAKE = 1500; // slowing down to a stop
  const STAGGER = 130; // from one column to the next
  const FEW = 3; // the reels leave with this many photos loaded…
  const EARLY = 1200; // …or after this long
  const CROPS = ['12% 50%', '88% 50%', '38% 50%', '64% 50%']; // without data-photos: pieces of the hero
  const PATIENCE = 3500; // the longest wait for the photo of the hero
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
    let ready = null; // the photos already loaded: { photo, seen }
    const load = () => {
      if (ready) return ready;
      ready = [];
      const addresses = (root.dataset.photos ?? '').split(/\s+/).filter(Boolean);
      const hero = root.querySelector('img');
      (addresses.length ? addresses : CROPS).forEach((item, i) => {
        const photo = new Image();
        photo.className = 'kodza-photo-reels__still';
        photo.alt = '';
        photo.decoding = 'sync';
        photo.src = addresses.length ? item : hero.currentSrc || hero.src;
        if (!addresses.length) photo.style.objectPosition = item;
        photo.decode().then(() => ready.push({ photo, seen: i - 1000 }), () => {});
      });
      return ready;
    };
    intro(root, signal, (el, set) => stage(el, set, load()));
    if (root.hasAttribute('aria-busy')) load();
  }

  function stage(root, set, ready) {
    const media = root.querySelector('.kodza-photo-reels__photo');
    const image = media.querySelector('img');
    const lines = [...root.querySelectorAll('[data-enter]')];
    const W = root.clientWidth, H = root.clientHeight;
    const size = W < 900 ? 'narrow' : 'wide';
    const n = COLUMNS[size], gap = GAP[size];
    const beat = (CRUISE + BRAKE / 3) / (TURNS + 1); // one photo to the next, at full speed

    const layer = document.createElement('div');
    layer.className = 'kodza-photo-reels__reels';
    layer.setAttribute('aria-hidden', 'true');
    const div = (name, parent) => {
      const el = document.createElement('div');
      el.className = `kodza-photo-reels__${name}`;
      parent.append(el);
      return el;
    };
    // Two frames a column are enough: the one that leaves comes back with the next photo
    const reels = Array.from({ length: n }, (_, i) => {
      const el = div('reel', layer);
      const x = Math.round((i * W) / n), w = Math.round(((i + 1) * W) / n) - x;
      el.style.left = `${x}px`;
      el.style.width = `${w}px`;
      return { el, x, way: i % 2 ? -1 : 1, frames: [div('frame', el), div('frame', el)], shown: [] };
    });
    media.after(layer);

    let turns = 0;
    const still = () => {
      if (!ready.length) return null;
      const next = ready.reduce((a, b) => (b.seen < a.seen ? b : a)); // the one not seen for longest
      next.seen = ++turns;
      return next.photo.cloneNode();
    };
    const slice = (x) => {
      const hero = image.cloneNode();
      hero.alt = '';
      hero.decoding = 'sync';
      hero.style.left = `${-x}px`;
      hero.style.width = `${W}px`;
      return hero;
    };

    let begin = null; // when the reels left, on the free clock
    let now = 0;
    let late = 0; // how long the hero made them wait
    // Late or not, a column always stops on a whole photo
    const extra = () => Math.max(0, Math.ceil(late / beat - 0.001));
    const cruise = () => CRUISE + extra() * beat;
    const stop = () => (n - 1) * STAGGER + cruise() + BRAKE;
    const travelled = (t) => {
      if (t <= 0) return 0;
      if (t < cruise()) return t / beat;
      return TURNS + 1 + extra() - (BRAKE / 3 / beat) * (1 - Math.min(1, (t - cruise()) / BRAKE)) ** 3;
    };

    return {
      get gate() { return (begin ?? now) + CRUISE; },
      get end() { return (begin ?? now) + stop() + 760 - late; },
      off: () => layer.remove(),
      draw(ms, free) {
        now = free;
        late = free - ms;
        if (begin === null && (ready.length >= FEW || free >= EARLY)) begin = free;
        const t = free - (begin ?? free);
        set(media, 'visibility', 'hidden');
        reels.forEach(({ el, x, way, frames, shown }, i) => {
          const start = i * STAGGER;
          const run = travelled(t - start);
          const top = Math.floor(run) - 1; // the photo that leaves; the next one follows it
          [top, top + 1].forEach((k) => {
            const frame = frames[Math.abs(k % 2)];
            if (k >= 0 && shown[k % 2] !== k) {
              shown[k % 2] = k;
              const next = k === TURNS + extra() ? slice(x) : still();
              frame.replaceChildren(...(next ? [next] : []));
            }
            frame.style.transform = `translateY(${way * (k + 1 - run) * (H + gap)}px)`;
          });
          const edge = mix(gap / 2, 0, at(t, start + cruise() + BRAKE - 520, 620, MOVE));
          el.style.clipPath = `inset(0 ${edge}px)`;
        });
        rise(set, lines, t, stop() - 420, 55, 800);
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
