// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Hero Orbit
// Lays the pictures on a 3D ring around the title and turns it: each one swings in front and
// behind, blurs with its distance, and the ring leans toward the pointer and spins faster while the
// page scrolls. On arrival, the label and title lines rise out of their masks (the entrance of Hero
// Split, same timings) while the ring opens out from the centre. "kodza:replay" plays it again.
// Settings: the --kz-hero-orbit-* variables in the CSS, and the constants right below.
(() => {
  const SELECTOR = '[data-kodza-hero-orbit]';
  const COUNT = 20; // pictures on the ring: the section's own, repeated (the copies are hidden from screen readers)
  const COUNT_SMALL = 12; // on a section narrower than SMALL
  const SMALL = 700; // px
  const SPIN = 0.11; // radians a second, at --kz-hero-orbit-speed 1
  const SCROLL_SPIN = 0.0075; // and this much more for each px the page scrolls in a 60th of a second
  const SCROLL_MAX = 90; // px: faster scrolling turns it no faster
  const RADIUS = 0.42; // the ring's radius, as a share of the section's width (up to 1600px)
  const RADIUS_SMALL = 0.6;
  const STRETCH = 1.55; // the ring is an ellipse, this much wider than deep
  const STRETCH_SMALL = 1.15;
  const SPREAD = 0.82; // the share of the section's height the pictures spread over
  const LEAN = [8, 6, 9, -10]; // degrees: the ring's tilt back, how far the pointer tips it up and down, sideways, and its slant
  const FOLLOW = 0.06; // how far the lean closes on the pointer every 60th of a second
  const PARALLAX = 0.18; // the ring lags behind the page by this share as it scrolls away
  const OPEN = 1800; // ms: the ring opening out from the centre on arrival
  const OPEN_DELAY = 200; // ms: with the picture of Hero Split's entrance
  const SEED = 11; // the same ring on every load
  const GLIDE = 'cubic-bezier(0.6, 0, 0.1, 1)'; // slow start, long settle
  const SOFT = 'cubic-bezier(0.25, 1, 0.5, 1)';
  const TAU = Math.PI * 2;
  const DEG = 180 / Math.PI;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const decoded = (imgs) => Promise.all(imgs.map((img) => (img.decode ? img.decode() : Promise.resolve()).catch(() => {})));
  const seeded = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - (1 - t) ** 3;
  const round = (n) => Math.round(n * 10) / 10;

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const ring = root.querySelector('.kodza-hero-orbit__ring');
    const originals = ring ? [...ring.querySelectorAll('img')] : [];
    if (!originals.length) return;
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: the ring is laid out once, open, and holds
    const q = (s) => root.querySelector(s);

    // The ring: the section's pictures first, then copies of them, each given its place by a
    // stride so the copies never bunch up next to their original
    let cards = [];
    let small = null;
    const build = () => {
      const now = root.clientWidth < SMALL;
      if (now === small) return;
      small = now;
      ring.querySelectorAll('[data-kodza-hero-orbit-copy]').forEach((el) => el.remove());
      const count = Math.max(originals.length, small ? COUNT_SMALL : COUNT);
      const stride = [7, 5, 11, 3].find((s) => count % s) || 1;
      const random = seeded(SEED);
      cards = [];
      for (let i = 0; i < count; i++) {
        let el = originals[i];
        if (!el) {
          el = originals[i % originals.length].cloneNode();
          el.alt = '';
          el.setAttribute('aria-hidden', 'true');
          el.setAttribute('data-kodza-hero-orbit-copy', '');
          ring.append(el);
        }
        el.style.setProperty('--kz-hero-orbit-size', (0.78 + random() * 0.5).toFixed(3));
        cards.push({
          el,
          a0: (((i * stride) % count) / count) * TAU + random() * 0.35,
          r: 0.5 + random() * 0.6,
          y: random() - 0.5,
          speed: 0.75 + random() * 0.5,
          tilt: (random() - 0.5) * 44,
          spin: (random() - 0.5) * 2,
          phase: random() * TAU,
          blur: -1,
          opacity: -1,
        });
      }
    };
    build();

    let open = still ? 1 : 0;
    let openAt = 0;
    let turn = 0;
    let time = 0;
    let frame = 0;
    let last = 0;
    let lastTop = null;
    let seen = false;
    const lean = [0, 0];
    const aim = [0, 0];
    const settings = { blur: 6, speed: 1, depth: 1400 };
    const readSettings = () => {
      const style = getComputedStyle(root);
      const number = (prop, fallback) => {
        const value = parseFloat(style.getPropertyValue(prop));
        return Number.isFinite(value) ? value : fallback;
      };
      settings.blur = Math.max(number('--kz-hero-orbit-blur', 6), 0);
      settings.speed = Math.max(number('--kz-hero-orbit-speed', 1), 0);
      settings.depth = parseFloat(getComputedStyle(ring.parentElement).perspective) || 1400;
    };
    readSettings();

    // Every picture's place for the ring's turn, its opening and the pointer's lean
    const layout = (top) => {
      const width = root.clientWidth;
      const height = root.clientHeight;
      const base = Math.min(width, 1600) * (small ? RADIUS_SMALL : RADIUS);
      const stretch = small ? STRETCH_SMALL : STRETCH;
      const e = easeOut(open);
      const lag = Math.max(0, -top) * PARALLAX;
      ring.style.transform = `translate3d(0, ${round(lag)}px, 0) rotateX(${round(LEAN[0] - lean[1] * LEAN[1])}deg) rotateY(${round(lean[0] * LEAN[2])}deg) rotateZ(${LEAN[3]}deg)`;
      cards.forEach((card) => {
        const a = card.a0 + turn * card.speed;
        const r = base * card.r * lerp(0.12, 1, e);
        const x = Math.cos(a) * r * stretch;
        const z = Math.sin(a) * r;
        const y = card.y * height * SPREAD * lerp(0.15, 1, e) + Math.sin(a * 2 + card.phase) * 28;
        const ry = a * DEG * 0.5 + card.spin * 25;
        const rx = Math.sin(a + card.phase) * 22;
        const rz = card.tilt + Math.sin(time * 0.4 + card.phase) * 8;
        card.el.style.transform = `translate3d(${round(x)}px, ${round(y)}px, ${round(z)}px) rotateY(${round(ry)}deg) rotateX(${round(rx)}deg) rotateZ(${round(rz)}deg) scale(${lerp(0.4, 1, e).toFixed(3)})`;
        // In half pixels: the blur is only worked out again when it changes to the eye
        const blur = Math.round(Math.min(Math.max((Math.abs(z) - base * 0.42) / (base * 0.11), 0), settings.blur) * 2) / 2;
        if (blur !== card.blur) {
          card.el.style.filter = blur ? `blur(${blur}px)` : 'none';
          card.blur = blur;
        }
        // Seen edge-on, a picture is only a hairline: it fades out before it gets there
        const tx = Math.cos(rx / DEG) * Math.sin(ry / DEG);
        const ty = -Math.sin(rx / DEG);
        const tz = Math.cos(rx / DEG) * Math.cos(ry / DEG);
        const eye = Math.abs(-x * tx - y * ty + (settings.depth - z) * tz) / Math.hypot(x, y, settings.depth - z);
        const side = Math.min(Math.max((eye - 0.05) / 0.17, 0), 1);
        const opacity = Math.round(e * (z < -base * 0.35 ? 0.8 : 1) * side * 100) / 100;
        if (opacity !== card.opacity) {
          card.el.style.opacity = String(opacity);
          card.opacity = opacity;
        }
      });
    };

    const topOf = () => {
      const rect = root.getBoundingClientRect();
      return rect.top / (rect.width / root.offsetWidth || 1);
    };

    const running = () => seen && !document.hidden && !still;
    const tick = (now) => {
      frame = 0;
      const dt = Math.min(Math.max(now - last, 0), 100);
      last = now;
      const top = topOf();
      const moved = lastTop === null || !dt ? 0 : ((lastTop - top) * 16.67) / dt;
      lastTop = top;
      if (openAt) open = Math.min(1, Math.max(0, (now - openAt) / (OPEN * pace)));
      time += (dt / 1000) * pace;
      turn += (dt / 1000) * pace * (SPIN * settings.speed + Math.min(Math.abs(moved), SCROLL_MAX) * SCROLL_SPIN);
      const follow = 1 - (1 - FOLLOW) ** ((dt / 16.67) * pace);
      lean[0] += (aim[0] - lean[0]) * follow;
      lean[1] += (aim[1] - lean[1]) * follow;
      layout(top);
      if (running()) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (still) return layout(topOf());
      if (frame || !running()) return;
      last = performance.now();
      lastTop = null;
      frame = requestAnimationFrame(tick);
    };
    const sleep = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    // The entrance, at the site's pace: Hero Split's lines and timings, the ring in place of its picture
    let entering = [];
    const stop = () => {
      entering.forEach((a) => a.cancel());
      entering = [];
    };
    const animate = (el, keyframes, options) => {
      if (el) entering.push(el.animate(keyframes, { easing: GLIDE, fill: 'backwards', ...options, duration: options.duration * pace, delay: (options.delay || 0) * pace }));
    };
    const rise = (el, delay, duration) => animate(el, [{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration, delay });
    const play = async () => {
      await decoded(originals);
      if (signal.aborted) return;
      stop();
      root.classList.add('is-shown');
      if (still) return wake();
      rise(q('.kodza-hero-orbit__eyebrow .kodza-hero-orbit__rise'), 0, 1000);
      root.querySelectorAll('.kodza-hero-orbit__line .kodza-hero-orbit__rise').forEach((line, i) => rise(line, 110 + i * 125, 1170));
      [q('.kodza-hero-orbit__lead'), q('.kodza-hero-orbit__actions')].forEach((el, i) => {
        animate(el, [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 700 + i * 110, easing: SOFT });
      });
      open = 0;
      openAt = performance.now() + OPEN_DELAY * pace;
      wake();
    };

    root.addEventListener('kodza:replay', play, { signal });
    const arrive = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      arrive.disconnect();
      play();
    }, { rootMargin: '0px 0px -15% 0px' });
    Promise.all([document.fonts?.ready, decoded(originals)]).then(() => {
      if (!signal.aborted) arrive.observe(root);
    });
    const inView = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen) wake();
      else sleep();
    });
    inView.observe(root);
    const resized = new ResizeObserver(() => {
      build();
      readSettings();
      wake();
    });
    resized.observe(root);
    document.addEventListener('visibilitychange', () => (document.hidden ? sleep() : wake()), { signal });

    // The pointer anywhere on the section tips the ring; it settles back once the pointer leaves
    if (!still) {
      root.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse') return;
        const box = root.getBoundingClientRect();
        aim[0] = ((event.clientX - box.left) / box.width) * 2 - 1;
        aim[1] = ((event.clientY - box.top) / box.height) * 2 - 1;
      }, { signal });
      root.addEventListener('pointerleave', () => {
        aim[0] = 0;
        aim[1] = 0;
      }, { signal });
    }

    signal.addEventListener('abort', () => {
      stop();
      sleep();
      arrive.disconnect();
      inView.disconnect();
      resized.disconnect();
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
