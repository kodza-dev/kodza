// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Next Case
// Plays an entrance once the section is in view (the labels and the name rise out of their
// masks, the picture opens upward in its slot), then hands over to the scroll: the scene pins,
// the picture opens to the whole screen while the name rises to its middle. A light copy of the
// words, laid inside the picture, shows only where the picture is: each word turns light the
// moment the picture passes under it. Every move is a paused animation set from the scroll:
// scrolling back up plays it in reverse. With data-auto the link is followed once the picture
// fills the screen. "kodza:replay" plays the entrance again. Settings: the constants below,
// the --kz-next-case-* variables in the CSS.
(() => {
  const SELECTOR = '[data-kodza-next-case]';
  const OPEN = 0.72; // the progress at which the picture fills the screen
  const AUTO = 0.985; // data-auto: the progress that follows the link
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const GLIDE = 'cubic-bezier(0.6, 0, 0.1, 1)'; // slow start, long settle
  const SOFT = 'cubic-bezier(0.25, 1, 0.5, 1)';
  const TRAVEL = 'cubic-bezier(0.65, 0, 0.35, 1)'; // the big moves on the scroll

  const decoded = (root) => Promise.all([...root.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    // The scroll moves are no durations: the pace only stops them at 0, like reduced motion, and
    // is-still keeps the scene unpinned then (the CSS pins it whenever reduced motion is off)
    const pace = paceOf(root);
    if (reduceMotion || !pace) return root.classList.add('is-shown', 'is-still');
    const q = (s) => root.querySelector(s);
    const scene = q('.kodza-next-case__scene');
    const stage = q('.kodza-next-case__stage');
    const slot = q('.kodza-next-case__slot');
    const win = q('.kodza-next-case__window');
    const img = q('.kodza-next-case__window img');
    // The light copy, over the picture and cut with it; screen readers and Tab skip it
    const over = stage.cloneNode(true);
    over.classList.add('kodza-next-case__stage--over');
    over.setAttribute('aria-hidden', 'true');
    win.append(over);
    const stages = [stage, over];
    const names = stages.map((s) => s.querySelector('.kodza-next-case__name'));

    // A box in the scene's own pixels, whatever scales the page
    const within = (el) => {
      const box = scene.getBoundingClientRect();
      const k = box.width / scene.offsetWidth || 1;
      const r = el.getBoundingClientRect();
      return { x: (r.left - box.left) / k, y: (r.top - box.top) / k, w: r.width / k, h: r.height / k };
    };
    // The picture covers the whole scene; laid over the slot, it is scaled to cover it, centred
    // on it and cut to its shape. Opening it is only these numbers going back to 0.
    const measure = () => {
      const W = scene.clientWidth;
      const H = scene.clientHeight;
      const { x, y, w, h } = within(slot);
      const round = parseFloat(getComputedStyle(slot).borderTopLeftRadius) || 0;
      const s = Math.max(w / W, h / H);
      const cx = x + w / 2 - W / 2;
      const cy = y + h / 2 - H / 2;
      const clip = (top, bottom) => `inset(${top}px ${W - x - w}px ${H - bottom}px ${x}px round ${round}px)`;
      const picture = (zoom) => `translate(${cx}px, ${cy}px) scale(${s * zoom})`;
      const name = within(names[0]);
      win.style.clipPath = clip(y, y + h);
      img.style.transform = picture(1);
      return { H, y, h, clip, picture, lift: name.y + name.h / 2 - H / 2 };
    };

    // The scroll part, in progress: the picture is full screen at OPEN, the name in the middle
    const timeline = () => {
      const { y, h, clip, picture, lift } = measure();
      return [
        [win, [{ clipPath: clip(y, y + h), easing: TRAVEL }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], 0, OPEN],
        [img, [
          { transform: picture(1), easing: TRAVEL },
          { transform: 'translate(0px, 0px) scale(1)', offset: OPEN, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' },
          { transform: 'translate(0px, 0px) scale(1.06)' },
        ], 0, 1],
        ...names.map((el) => [el, [{ transform: 'translateY(0px)', easing: TRAVEL }, { transform: `translateY(${-lift}px)` }], 0.06, OPEN + 0.06]),
        [q('.kodza-next-case__veil'), [{ opacity: 0 }, { opacity: 1 }], 0.12, 0.6],
      ];
    };
    const pin = scrub(root, scene, signal, timeline, [stage]);

    let running = [];
    const stop = () => {
      running.forEach((a) => a.cancel());
      running = [];
    };
    // Every duration and delay of the entrance at the site's pace
    const animate = (el, keyframes, { duration, delay = 0, ...options }) => {
      if (el) running.push(el.animate(keyframes, { easing: GLIDE, fill: 'backwards', ...options, duration: duration * pace, delay: delay * pace }));
    };
    // Scrolling during the entrance hurries it, so the scroll takes over without a wait
    const hurry = () => {
      if (running.length && !root.classList.contains('is-live') && pin.progress() > 0) running.forEach((a) => a.updatePlaybackRate(4));
    };

    const play = async () => {
      await decoded(root);
      if (signal.aborted) return;
      stop();
      pin.stop();
      root.classList.remove('is-live');
      root.classList.add('is-shown');
      const { y, h, clip, picture } = measure();
      // Both copies rise together: the light one shows wherever the picture already is
      stages.forEach((s) => {
        const rises = [...s.querySelectorAll('.kodza-next-case__rise')];
        const title = s.querySelector('.kodza-next-case__title .kodza-next-case__rise');
        rises.forEach((el) => {
          const i = rises.indexOf(el);
          const delay = el === title ? 180 : i < 2 ? i * 90 : 420 + (i - 3) * 90;
          animate(el, [{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: el === title ? 1170 : 900, delay });
        });
      });
      // The picture opens upward in its slot, settling from a little closer
      animate(win, [{ clipPath: clip(y + h, y + h) }, { clipPath: clip(y, y + h) }], { duration: 1100, delay: 60 });
      animate(img, [{ transform: picture(1.18) }, { transform: picture(1) }], { duration: 1600, delay: 60, easing: SOFT });
      hurry();
      const entrance = running;
      Promise.all(entrance.map((a) => a.finished)).then(() => {
        if (entrance !== running || signal.aborted) return;
        root.classList.add('is-live');
        pin.start();
      }, () => {});
    };

    // data-auto: once the picture fills the screen the link is followed, as a click, so a site's
    // own router takes it. Armed only after the scene was seen short of the end: a page reloaded
    // down there does not leave by itself
    if (root.hasAttribute('data-auto')) {
      let armed = false;
      document.addEventListener('scroll', () => {
        if (!root.classList.contains('is-live')) return;
        const p = pin.progress();
        if (p < 0.9) armed = true;
        else if (armed && p >= AUTO) {
          armed = false;
          scene.click();
        }
      }, { passive: true, capture: true, signal });
    }

    root.addEventListener('kodza:replay', play, { signal });
    document.addEventListener('scroll', hurry, { passive: true, capture: true, signal });
    signal.addEventListener('abort', stop);
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      io.disconnect();
      play();
    }, { rootMargin: '0px 0px -15% 0px' });
    signal.addEventListener('abort', () => io.disconnect());
    Promise.all([document.fonts?.ready, decoded(root)]).then(() => {
      if (!signal.aborted) io.observe(root);
    });
  }

  // ---------- Scroll engine (begin) ----------
  // The same block in every hero that plays on scroll: copy it as is, write only the timeline.
  // `root` is a tall track and `scene` sticks inside it (position: sticky, in the CSS); the
  // progress runs from 0, the scene just pinned, to 1, about to unpin. `timeline()` returns
  // tracks, [element, keyframes, from, to] with from and to in progress; each becomes a paused
  // Web Animation whose time follows the scroll, smoothed by a requestAnimationFrame loop that
  // sleeps once it has caught up. The tracks are built again when `scene` or an element of
  // `watch` changes size, so `timeline()` measures there.
  function scrub(root, scene, signal, timeline, watch = []) {
    const SPAN = 1000;
    let tracks = [];
    let live = false;
    let now = 0;
    let target = 0;
    let frame = 0;
    let last = 0;
    const geometry = () => {
      const box = root.getBoundingClientRect();
      return {
        top: box.top,
        scale: box.height / root.offsetHeight || 1, // a parent scaled by transform
        run: root.offsetHeight - scene.offsetHeight,
        stick: parseFloat(getComputedStyle(scene).top) || 0,
      };
    };
    const progress = () => {
      const { top, scale, run, stick } = geometry();
      return run > 0 ? Math.min(1, Math.max(0, (stick - top / scale) / run)) : 0;
    };
    const seek = () => tracks.forEach((a) => { a.currentTime = now * SPAN; });
    const tick = (time) => {
      const dt = last ? Math.min(time - last, 64) : 16;
      last = time;
      now += (target - now) * (1 - Math.exp(-dt / 70));
      if (Math.abs(target - now) < 0.0004) now = target;
      seek();
      frame = now === target ? 0 : requestAnimationFrame(tick);
      if (!frame) last = 0;
    };
    const update = () => {
      if (!live) return;
      target = progress();
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const clear = () => {
      tracks.forEach((a) => a.cancel());
      tracks = [];
    };
    const build = () => {
      clear();
      if (!live) return;
      tracks = timeline().filter(([el]) => el).map(([el, keyframes, from, to]) => {
        const a = el.animate(keyframes, { duration: (to - from) * SPAN, delay: from * SPAN, endDelay: (1 - to) * SPAN, fill: 'both' });
        a.pause();
        return a;
      });
      seek();
      update();
    };
    const stop = () => {
      live = false;
      cancelAnimationFrame(frame);
      frame = last = now = 0;
      clear();
    };
    // Scrolls the page so the progress is at least `p` (a focused control must show)
    const reveal = (p) => {
      const { top, scale, run, stick } = geometry();
      if (run > 0 && progress() < p) window.scrollBy(0, top - (stick - p * run) * scale);
    };

    document.addEventListener('scroll', update, { passive: true, capture: true, signal });
    window.addEventListener('resize', update, { passive: true, signal });
    let resized = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(resized);
      resized = requestAnimationFrame(build);
    });
    [scene, ...watch].forEach((el) => el && ro.observe(el));
    signal.addEventListener('abort', () => {
      ro.disconnect();
      cancelAnimationFrame(resized);
      stop();
    });
    return {
      start() {
        live = true;
        build();
      },
      stop,
      progress,
      reveal,
    };
  }
  // ---------- Scroll engine (end) ----------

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
