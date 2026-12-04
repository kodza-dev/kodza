// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Hover Scrub
// Ties the video's instant to the pointer across the card: eased, one seek at a time, back to the
// start on leave. A finger scrubs it sideways, the arrow keys step through it. The video only loads
// on the first hover. The settings are the constants below; the look is in the CSS variables.
(() => {
  const SELECTOR = '[data-kodza-hover-scrub]';
  // How hard the film chases the pointer: the share of the gap still left after one second
  // (smaller is snappier)
  const SETTLE = 0.0005;
  // Arrow presses to cross the whole film
  const KEY_STEPS = 12;
  // Sideways travel, in px, before a finger scrubs instead of scrolling the page
  const DRAG_START = 6;
  // The seek stops this many seconds short of the end, so the last frame shows instead of a blank
  const END = 0.04;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const media = root.querySelector('.kodza-hover-scrub__media');
    const video = root.querySelector('.kodza-hover-scrub__video');
    if (!media || !video) return;
    const pill = root.querySelector('.kodza-hover-scrub__pill');
    const length = root.querySelector('.kodza-hover-scrub__length');
    const time = root.querySelector('.kodza-hover-scrub__time');
    const fill = root.querySelector('.kodza-hover-scrub__fill');

    // Until the video says otherwise, its length is the one written in the pill (m:ss)
    const written = length?.textContent.match(/(\d+):(\d{2})/);
    let duration = written ? Number(written[1]) * 60 + Number(written[2]) : 4;
    let target = 0;
    let shown = 0;
    let raf = 0;
    let last = 0;
    let seeking = false;
    let loaded = false;
    let touch = null;
    let dragged = false;

    // Figure spaces keep the counter one width from 0.00 to the end
    const clock = (seconds) => seconds.toFixed(2).padStart(duration.toFixed(2).length, '\u2007');
    const draw = () => {
      if (time) time.textContent = `${clock(shown)} / ${duration.toFixed(2)}`;
      if (fill) fill.style.transform = `scaleX(${(shown / duration).toFixed(4)})`;
    };
    // The pill is as wide as what it shows, and its width rolls with the text
    // (the first measure lands at once; a later one, once the video tells its real length, rolls
    // with the text instead of cutting the roll short)
    const fit = () => {
      if (!pill || !length || !time) return;
      const idle = `${length.offsetWidth}px`;
      const run = `${time.offsetWidth}px`;
      if (pill.style.getPropertyValue('--kz-hover-scrub-idle-w') === idle && pill.style.getPropertyValue('--kz-hover-scrub-run-w') === run) return;
      const first = !root.classList.contains('is-active');
      if (first) pill.style.transition = 'none';
      pill.style.setProperty('--kz-hover-scrub-idle-w', idle);
      pill.style.setProperty('--kz-hover-scrub-run-w', run);
      if (first) {
        void pill.offsetWidth;
        pill.style.transition = '';
      }
    };

    const tick = (now) => {
      raf = 0;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
      last = now;
      shown = still ? target : shown + (target - shown) * (1 - Math.pow(SETTLE, dt / pace));
      if (Math.abs(target - shown) < 0.003) shown = target;
      // One seek at a time: the next one waits for `seeked`, so a fast pointer never queues a backlog
      const at = Math.min(shown, Math.max(0, duration - END));
      if (video.readyState >= 1 && !seeking && Math.abs(video.currentTime - at) > 0.02) {
        seeking = true;
        video.currentTime = at;
      }
      draw();
      if (shown !== target) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const ready = () => {
      root.classList.add('is-loaded');
      wake();
    };
    const load = () => {
      if (loaded) return;
      loaded = true;
      video.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(video.duration) && video.duration > 0) duration = video.duration;
        draw();
        fit();
        wake();
      }, { once: true, signal });
      // Some mobile browsers stop at the metadata: the first seek brings the frame in
      video.addEventListener('loadeddata', ready, { once: true, signal });
      video.addEventListener('seeked', ready, { once: true, signal });
      video.preload = 'auto';
      if (!video.getAttribute('src') && video.dataset.src) video.src = video.dataset.src;
      video.load();
    };
    video.addEventListener('seeked', () => {
      seeking = false;
      wake();
    }, { signal });

    const enter = () => {
      load();
      root.classList.add('is-active');
    };
    const leave = () => {
      root.classList.remove('is-active');
      target = 0;
      wake();
    };
    const instant = (event) => {
      const box = media.getBoundingClientRect();
      return box.width ? Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) * duration : 0;
    };

    media.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'touch') enter();
    }, { signal });
    media.addEventListener('pointerdown', (event) => {
      dragged = false;
      if (event.pointerType === 'touch') touch = { id: event.pointerId, x: event.clientX, y: event.clientY, on: false };
    }, { signal });
    media.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') {
        if (!touch || event.pointerId !== touch.id) return;
        if (!touch.on) {
          const dx = Math.abs(event.clientX - touch.x);
          if (dx < DRAG_START || dx < Math.abs(event.clientY - touch.y)) return;
          touch.on = true;
          dragged = true;
          enter();
        }
      } else if (!root.classList.contains('is-active')) {
        enter();
      }
      target = instant(event);
      wake();
    }, { signal });
    const lift = (event) => {
      if (!touch || event.pointerId !== touch.id) return;
      if (touch.on) leave();
      touch = null;
    };
    media.addEventListener('pointerup', lift, { signal });
    media.addEventListener('pointercancel', lift, { signal });
    media.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'touch' && !root.matches(':focus-visible')) leave();
    }, { signal });

    // A sideways scrub is not a tap: the link stays where it is
    root.addEventListener('click', (event) => {
      if (!dragged) return;
      dragged = false;
      event.preventDefault();
    }, { signal });

    root.addEventListener('focus', () => {
      if (root.matches(':focus-visible')) enter();
    }, { signal });
    root.addEventListener('blur', () => {
      if (!media.matches(':hover')) leave();
    }, { signal });
    root.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      enter();
      const step = (event.key === 'ArrowRight' ? 1 : -1) * (duration / KEY_STEPS);
      target = Math.min(duration, Math.max(0, target + step));
      wake();
    }, { signal });

    fit();
    document.fonts?.ready.then(() => {
      if (!signal.aborted) fit();
    });
    signal.addEventListener('abort', () => {
      cancelAnimationFrame(raf);
      // The old video is about to leave the page: it stops downloading now
      if (loaded) {
        video.removeAttribute('src');
        video.load();
      }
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
