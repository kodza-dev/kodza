// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Infinite Zoom
// Draws the list of pictures as one endless dive: each picture is drawn inside the window of the
// one before it (data-window="left top width height" on the <img>, fractions of the picture; a
// centred half when it is missing), and the camera walks in from window to window on a single
// canvas. The section holds the screen while you scroll; data-autoplay makes a card that dives on
// its own, data-seconds a picture, with a pause button. data-loop: the last window holds the first
// picture again, and the dive never ends. The title rolls from room to room, the clock ticks
// between the <time> of each caption, the gauge counts the zoom. Reduced motion, or a site pace of
// 0: the list of pictures and captions, as written.
// Settings: the --kz-infinite-zoom-* variables in the CSS, the words below (data-text-<key> on the
// root), the constants under them.
(() => {
  const SELECTOR = '[data-kodza-infinite-zoom]';
  const WORDS = {
    again: '{title}, again', // the last title of a looping dive, back on the first picture
    pause: 'Pause',
    play: 'Play',
  };
  const WINDOW = [0.25, 0.25, 0.5, 0.5]; // a picture without data-window: its centred half, a zoom of ×2
  const SECONDS = 3; // data-autoplay: the time spent on each picture, unless data-seconds says otherwise
  const INERTIA = 7; // how fast the zoom catches up with the scroll, per second (slower with a slower pace)
  const SWITCH_AT = 0.6; // the title changes once the next picture has covered this much of the way
  const MAX_SPAN = 2.1; // a picture is never wider than this many stages: on a phone its window still reads as one
  const MAX_DPR = 1.5; // the canvas never draws finer than this: past it, the dive costs more than it shows
  const ROLL = 700; // ms for a word that rolls (title, counter, the pause button)
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const LABEL_ROOM = 36; // px a gauge label needs: closer than that, only every other one shows

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const smooth = (t) => t * t * (3 - 2 * t);
  const pad = (n, digits) => String(n).padStart(digits, '0');

  // data-window: left top width height, as fractions of the picture (three numbers: a square window)
  function windowOf(img) {
    const n = (img.dataset.window || '').trim().split(/[\s,]+/).map(Number);
    if (n.length < 3 || n.some((v) => !Number.isFinite(v))) return WINDOW.slice();
    const w = clamp(n[2], 0.05, 0.95);
    const h = clamp(n.length > 3 ? n[3] : n[2], 0.05, 0.95);
    return [clamp(n[0], 0, 1 - w), clamp(n[1], 0, 1 - h), w, h];
  }

  // A time of day in minutes, from a <time> (its datetime first, then its text)
  function minutesOf(el) {
    const m = /(\d{1,2}):(\d{2})/.exec(el?.getAttribute('datetime') || el?.textContent || '');
    return m ? +m[1] * 60 + +m[2] : null;
  }

  const load = (src) => new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

  // Halved copies: a picture drawn small never samples the full one, so it doesn't shimmer
  function mipmaps(img) {
    const mips = [{ src: img, w: img.naturalWidth }];
    let from = img;
    let w = img.naturalWidth;
    let h = img.naturalHeight;
    while (w > 96) {
      w = Math.round(w / 2);
      h = Math.round(h / 2);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(from, 0, 0, w, h);
      mips.push({ src: c, w });
      from = c;
    }
    return mips;
  }
  const pick = (mips, w) => {
    for (let i = mips.length - 1; i > 0; i--) if (mips[i].w >= w) return mips[i].src;
    return mips[0].src;
  };

  const make = (tag, name, parent) => {
    const el = document.createElement(tag);
    if (name) el.className = name.split(' ').map((n) => (n.startsWith('is-') ? n : `kodza-infinite-zoom__${n}`)).join(' ');
    parent?.append(el);
    return el;
  };

  // A word that changes rolls: the old one leaves upwards, the new one comes in from below (the
  // other way when going back)
  function roller(box, text, moving, signal) {
    let current = make('span', '', box);
    current.textContent = text;
    return (next, dir = 1) => {
      if (current.textContent === next) return;
      const old = current;
      current = make('span', '', box);
      current.textContent = next;
      if (!moving() || signal.aborted) return old.remove();
      const from = getComputedStyle(old).transform;
      old.getAnimations().forEach((a) => a.cancel());
      old.setAttribute('aria-hidden', 'true');
      const options = { duration: ROLL * moving(), easing: EASE };
      old.animate([{ transform: from }, { transform: `translateY(${-110 * dir}%)` }], { ...options, fill: 'forwards' })
        .finished.then(() => old.remove(), () => {});
      current.animate([{ transform: `translateY(${110 * dir}%)` }, { transform: 'none' }], options);
    };
  }

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const levels = [...root.querySelectorAll('.kodza-infinite-zoom__level')]
      .map((li) => ({ li, img: li.querySelector('img') }))
      .filter((l) => l.img);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext?.('2d');
    if (still || levels.length < 2 || !ctx) return;

    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const K = levels.length;
    const loop = root.hasAttribute('data-loop');
    const auto = root.hasAttribute('data-autoplay');
    const seconds = parseFloat(root.dataset.seconds) > 0 ? parseFloat(root.dataset.seconds) : SECONDS;
    const steps = loop ? K : K - 1; // the transitions of one dive
    const end = steps;
    const digits = Math.max(2, String(K).length);
    const idx = (k) => ((k % K) + K) % K;

    levels.forEach((l) => {
      l.win = windowOf(l.img);
      l.fix = [l.win[0] / (1 - l.win[2]), l.win[1] / (1 - l.win[3])];
      l.title = (l.li.querySelector('.kodza-infinite-zoom__title')?.textContent || l.img.alt || '').trim();
    });

    // The clock: every caption needs its <time>, or there is none. Unfolded, so 23:10 to 08:40 runs
    // forward through the night
    const times = levels.map((l) => minutesOf(l.li.querySelector('time')));
    const clocked = times.every((m) => m !== null);
    if (clocked) {
      for (let i = 1; i < K; i++) while (times[i] < times[i - 1]) times[i] += 1440;
      if (loop) {
        times[K] = times[0];
        while (times[K] <= times[K - 1]) times[K] += 1440;
      }
    }

    // The gauge: the zoom from the first picture, on a ruler that counts in zooms
    const zoomAt = (P) => {
      const L = Math.min(Math.floor(P), end - 1);
      let z = 1;
      for (let i = 0; i < L; i++) z /= levels[idx(i)].win[2];
      return z * (1 / levels[idx(L)].win[2]) ** (P - L);
    };
    const zEnd = Math.log(zoomAt(end));
    const fmt = (z) => (z >= 10 || Math.abs(z - Math.round(z)) < 0.05 ? String(Math.round(z)) : z.toFixed(1));

    const first = levels[0].img;
    const ratio = (first.naturalWidth || +first.getAttribute('width') || 3) / (first.naturalHeight || +first.getAttribute('height') || 2);

    root.classList.add('is-live');
    if (auto) root.classList.add('kodza-infinite-zoom--card');
    root.style.setProperty('--kz-infinite-zoom-steps', steps);
    root.style.setProperty('--kz-infinite-zoom-ratio', ratio.toFixed(4));

    const stage = make('div', 'stage', root);
    const poster = make('img', 'poster', stage);
    poster.alt = '';
    poster.src = first.currentSrc || first.src;
    poster.style.objectPosition = `${levels[0].fix[0] * 100}% ${levels[0].fix[1] * 100}%`;
    canvas.className = 'kodza-infinite-zoom__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    stage.append(canvas);
    make('div', 'veil', stage);
    const hud = make('div', 'hud', stage);
    hud.setAttribute('aria-hidden', 'true');
    const caption = make('div', '', hud);
    const meta = make('p', 'meta', caption);
    const count = make('span', 'roll', meta);
    const total = make('span', '', meta);
    total.textContent = `/ ${pad(K, digits)}`;
    let clock = null;
    if (clocked) {
      make('span', 'dot', meta);
      clock = make('span', '', meta);
    }
    const name = make('p', 'name roll', caption);

    let zoom = null;
    let ruler = null;
    const majors = [];
    if (!auto) {
      const gauge = make('div', 'gauge', hud);
      zoom = make('p', 'zoom', gauge);
      ruler = make('div', 'ruler', gauge);
      make('span', 'cursor', ruler);
      const at = (z) => (zEnd ? Math.log(z) / zEnd : 0);
      for (let i = 0; i <= end; i++) {
        const z = zoomAt(i);
        const tick = make('span', 'tick is-major', ruler);
        tick.style.left = `${at(z) * 100}%`;
        if (i === 0) tick.classList.add('is-first');
        if (i === end) tick.classList.add('is-last');
        make('b', '', tick).textContent = `×${fmt(z)}`;
        majors.push(tick);
        if (i === end) break;
        for (let j = 1; j < 5; j++) {
          const minor = make('span', 'tick', ruler);
          minor.style.left = `${at(zoomAt(i + j / 5)) * 100}%`;
        }
      }
    }

    let track = null;
    if (!auto) {
      track = make('div', 'track', root);
      track.setAttribute('aria-hidden', 'true');
    }

    const moving = () => pace;
    const rollCount = roller(count, pad(1, digits), moving, signal);
    const rollName = roller(name, levels[0].title, moving, signal);

    let playing = auto;
    let rollToggle = null;
    if (auto) {
      const toggle = make('button', 'toggle', stage);
      toggle.type = 'button';
      const label = make('span', 'roll', toggle);
      rollToggle = roller(label, word('pause'), moving, signal);
      toggle.addEventListener('click', () => {
        playing = !playing;
        rollToggle(word(playing ? 'pause' : 'play'));
        last = 0;
        wake();
      }, { signal });
    }

    let P = 0;
    let target = 0;
    let dir = 1; // autoplay without data-loop: in, then back out
    let shown = 0;
    let visible = false;
    let dirty = true;
    let mips = null;
    let raf = 0;
    let last = 0;
    let run = 1;

    const size = () => {
      const r = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const w = Math.max(1, Math.round(r.width * dpr));
      const h = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (ruler) {
        const room = ruler.offsetWidth / Math.max(1, end);
        const every = Math.max(1, Math.ceil(LABEL_ROOM / Math.max(1, room)));
        majors.forEach((m, i) => { m.querySelector('b').hidden = i % every !== 0 && i !== end; });
      }
      if (track) run = Math.max(1, track.offsetHeight - parseFloat(getComputedStyle(track).paddingBottom));
      dirty = true;
    };

    // Where the picture sits on the stage when it fills it: centred on its fixed point, never
    // showing an edge it can avoid
    const frameOf = (fix, W, H, IW, IH) => [
      clamp(W / 2 - fix[0] * IW, W - IW, 0),
      IH < H ? fix[1] * (H - IH) : clamp(H / 2 - fix[1] * IH, H - IH, 0),
    ];

    // P runs from 0 to the last step: every whole number lands on a picture filling the stage. In
    // between, picture L grows around its fixed point (the one point its window keeps when it
    // fills the picture) until its window fills the stage, holding picture L + 1
    function paint() {
      const W = canvas.width;
      const H = canvas.height;
      const L = Math.min(Math.floor(P), end - 1);
      const t = P - L;
      const IW = Math.max(W, Math.min(ratio * H, MAX_SPAN * W));
      const IH = IW / ratio;
      const here = levels[idx(L)];
      const next = levels[idx(loop ? L + 1 : Math.min(L + 1, K - 1))];
      const a = frameOf(here.fix, W, H, IW, IH);
      const b = frameOf(next.fix, W, H, IW, IH);
      const s = smooth(t);
      const ox = a[0] + (b[0] - a[0]) * s;
      const oy = a[1] + (b[1] - a[1]) * s;
      const vw = here.win[2] ** t;
      const vh = here.win[3] ** t;
      let w = IW / vw;
      let h = IH / vh;
      let x = ox - here.fix[0] * (1 - vw) * w;
      let y = oy - here.fix[1] * (1 - vh) * h;
      let k = L;
      for (let up = 0; up < 8 && (x > 0.01 || y > 0.01 || x + w < W - 0.01 || y + h < H - 0.01) && (loop || k > 0); up++) {
        const parent = levels[idx(k - 1)].win;
        w /= parent[2];
        h /= parent[3];
        x -= parent[0] * w;
        y -= parent[1] * h;
        k -= 1;
      }
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'medium';
      for (let depth = 0; depth < 40 && w >= 1 && (loop || k <= K - 1); depth++, k++) {
        const level = levels[idx(k)];
        ctx.drawImage(pick(mips[idx(k)], w), x, y, w, h);
        x += level.win[0] * w;
        y += level.win[1] * h;
        w *= level.win[2];
        h *= level.win[3];
      }
    }

    const clockAt = () => {
      const L = Math.min(Math.floor(P), end - 1);
      const m = Math.round(times[L] + (times[L + 1] - times[L]) * (P - L)) % 1440;
      return `${pad(Math.floor(m / 60), 2)}:${pad(m % 60, 2)}`;
    };

    function update() {
      const now = clamp(Math.floor(P + 1 - SWITCH_AT), 0, end);
      if (now !== shown) {
        const way = auto && loop ? 1 : Math.sign(now - shown);
        const again = loop && !auto && now === K;
        rollName(again ? word('again').replace('{title}', levels[0].title) : levels[idx(now)].title, way);
        rollCount(pad(idx(now) + 1, digits), way);
        shown = now;
      }
      if (clock) {
        const text = clockAt();
        if (clock.textContent !== text) clock.textContent = text;
      }
      if (zoom) {
        const z = zoomAt(P);
        zoom.textContent = `×${z.toFixed(1)}`;
        ruler.style.setProperty('--kz-infinite-zoom-progress', (zEnd ? Math.log(z) / zEnd : 0).toFixed(4));
        majors.forEach((m, i) => m.classList.toggle('is-on', P >= i - 1e-3));
      }
    }

    function frame(time) {
      raf = 0;
      const dt = last ? Math.min(0.1, (time - last) / 1000) : 0;
      last = time;
      let busy = false;
      if (auto) {
        if (playing && visible) {
          busy = true;
          const step = dt / seconds;
          if (loop) {
            P = (P + step) % end;
          } else {
            P += step * dir;
            if (P >= end || P <= 0) {
              P = clamp(P, 0, end);
              dir = -dir;
            }
          }
          dirty = true;
        }
      } else {
        const d = target - P;
        if (Math.abs(d) > 1e-4) {
          P += d * (1 - Math.exp((-INERTIA / pace) * dt));
          dirty = true;
          busy = true;
        } else if (d !== 0) {
          P = target;
          dirty = true;
        }
      }
      if (mips && visible && dirty) {
        paint();
        update();
        dirty = false;
        if (!root.classList.contains('is-drawn')) root.classList.add('is-drawn');
      }
      if (busy) raf = requestAnimationFrame(frame);
      else last = 0;
    }
    const wake = () => {
      if (!raf && !signal.aborted) raf = requestAnimationFrame(frame);
    };

    const read = () => {
      if (!track) return;
      target = clamp(-root.getBoundingClientRect().top / run, 0, 1) * end;
      wake();
    };
    if (track) {
      window.addEventListener('scroll', read, { passive: true, signal });
      size();
      read();
      P = target;
    }

    const resize = new ResizeObserver(() => {
      size();
      read();
      wake();
    });
    resize.observe(stage);

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        dirty = true;
        last = 0;
        wake();
      }
    });
    seen.observe(root);

    // The pictures load once the section comes near
    let started = false;
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || started) return;
      started = true;
      near.disconnect();
      Promise.all(levels.map((l) => load(l.img.currentSrc || l.img.src))).then((imgs) => {
        if (signal.aborted) return;
        mips = imgs.map(mipmaps);
        dirty = true;
        wake();
      }, () => {});
    }, { rootMargin: '100% 0px' });
    near.observe(root);

    signal.addEventListener('abort', () => {
      cancelAnimationFrame(raf);
      raf = 0;
      resize.disconnect();
      seen.disconnect();
      near.disconnect();
      root.style.removeProperty('--kz-infinite-zoom-steps');
      root.style.removeProperty('--kz-infinite-zoom-ratio');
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
