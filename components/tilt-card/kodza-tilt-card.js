// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Tilt Card
// Leans the card toward the pointer and lets it settle back on a spring: one small
// requestAnimationFrame loop per card, which runs only while the card moves. The script writes
// a few --kz-tilt-* variables on the card; the CSS turns them into the lean, the picture's
// slide, the reflection and the shadow. The lean and the spring are tuned with the constants
// below.
(() => {
  const SELECTOR = '.kodza-tilt-card';
  const MAX_TILT = 9; // degrees, at the edge of the card
  const SLIDE = 1.5; // px the picture slides per degree of lean, the other way
  const STIFFNESS = 0.07; // how hard the spring pulls toward the pointer, per frame
  const DAMPING = 0.76; // the speed kept from one frame to the next: lower settles sooner, higher wobbles more
  const LIFT_EASE = 0.12; // how quickly the card comes toward you and goes back
  const FOCUS_TILT = [3, -4]; // the lean when focus lifts it, in degrees (x, y)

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
    if (still) return;

    // The target (where the pointer asks the card to be) and the state (where it is now)
    const target = { x: 0, y: 0, lift: 0, gx: 50, gy: 50 };
    let x = 0;
    let y = 0;
    let vx = 0;
    let vy = 0;
    let lift = 0;
    let frame = 0;
    let last = 0;

    const write = () => {
      const s = root.style;
      s.setProperty('--kz-tilt-rx', `${x.toFixed(3)}deg`);
      s.setProperty('--kz-tilt-ry', `${y.toFixed(3)}deg`);
      s.setProperty('--kz-tilt-mx', `${(-y * SLIDE).toFixed(2)}px`);
      s.setProperty('--kz-tilt-my', `${(x * SLIDE).toFixed(2)}px`);
      s.setProperty('--kz-tilt-gx', `${target.gx.toFixed(1)}%`);
      s.setProperty('--kz-tilt-gy', `${target.gy.toFixed(1)}%`);
      s.setProperty('--kz-tilt-lift', lift.toFixed(4));
    };

    // A frame-rate independent spring: dt counts 60 Hz frames, slowed down by the site's pace
    const tick = (time) => {
      frame = 0;
      if (signal.aborted) return;
      const dt = last ? Math.min(3, (time - last) / 16.667) / pace : 1;
      last = time;
      vx += (target.x - x) * STIFFNESS * dt;
      vy += (target.y - y) * STIFFNESS * dt;
      const keep = DAMPING ** dt;
      vx *= keep;
      vy *= keep;
      x += vx * dt;
      y += vy * dt;
      lift += (target.lift - lift) * Math.min(1, LIFT_EASE * dt);
      const moving = Math.abs(target.x - x) + Math.abs(target.y - y) + Math.abs(vx) + Math.abs(vy) + Math.abs(target.lift - lift) > 0.004;
      if (!moving) {
        x = target.x;
        y = target.y;
        lift = target.lift;
      }
      write();
      if (moving) frame = requestAnimationFrame(tick);
      else {
        last = 0;
        root.classList.remove('is-moving');
      }
    };
    const wake = () => {
      root.classList.add('is-moving');
      if (!frame) frame = requestAnimationFrame(tick);
    };

    // The pointer's place on the card, from 0 to 1, in the card's own box (the lean does not move it)
    const aim = (event) => {
      const box = root.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
      const py = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
      target.x = (0.5 - py) * 2 * MAX_TILT;
      target.y = (px - 0.5) * 2 * MAX_TILT;
      target.lift = 1;
      target.gx = px * 100;
      target.gy = py * 100;
      wake();
    };
    const flat = () => {
      target.x = 0;
      target.y = 0;
      target.lift = 0;
      wake();
    };
    // Focus from the keyboard: the card comes forward with a small, fixed lean
    const raise = () => {
      [target.x, target.y] = FOCUS_TILT;
      target.lift = 1;
      target.gx = 30;
      target.gy = 20;
      wake();
    };
    // The pointer gone, the card goes back flat, or back to its focus lean
    const settle = () => (root.matches(':focus-visible') ? raise() : flat());

    // A finger leans it only while it touches the card: a swipe across the page scrolls it
    root.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' && !event.buttons) return;
      aim(event);
    }, { signal });
    root.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse') aim(event);
    }, { signal });
    root.addEventListener('pointerup', (event) => {
      if (event.pointerType !== 'mouse') settle();
    }, { signal });
    root.addEventListener('pointerleave', settle, { signal });
    root.addEventListener('pointercancel', settle, { signal });
    root.addEventListener('focus', () => {
      if (root.matches(':focus-visible')) raise();
    }, { signal });
    root.addEventListener('blur', flat, { signal });

    signal.addEventListener('abort', () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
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
