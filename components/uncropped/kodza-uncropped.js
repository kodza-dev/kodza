// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Uncropped
// The frame takes the shape of each photo, so a panorama, a square and a portrait are all shown
// whole. The name and the counter hang from the corners of the frame and travel with them.
// Sizes are the variables of the CSS, durations the constants below. The words the script writes
// are set on the root: data-text-count, data-text-status.
(() => {
  const SELECTOR = '[data-kodza-uncropped]';
  const WORDS = { count: '{n} / {total}', status: '{title}, {n} of {total}' };
  const STEP = 1000; // ms from one photo to the next
  const EXTRA = 0; // ms more for each further photo, when several are crossed at once
  const HURRY = 700; // ms when the next click comes before the end
  const LEAVE = 0.42; // part of the way during which a name goes, or comes
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The page's pace: --kz-motion-scale, 1 = as made, 0.5 = twice as fast, 2 = twice as slow, 0 = no motion
  const paceOf = (el) => {
    const v = getComputedStyle(el).getPropertyValue('--kz-motion-scale').trim();
    const n = v === '' ? 1 : Number(v);
    return Number.isFinite(n) && n >= 0 ? n : 1;
  };

  function mount(root, signal) {
    const pace = paceOf(root);
    const text = (key, values) => fill(root.getAttribute(`data-text-${key}`) ?? WORDS[key], values);
    const digits = (n) => String(n).padStart(2, '0');
    const stage = root.querySelector('.kodza-uncropped__stage');
    const figures = [...stage.querySelectorAll('.kodza-uncropped__slide')];
    const total = figures.length;
    if (total < 2) return;

    // The largest frame a photo can take, laid out by the CSS and only measured here
    const slot = document.createElement('span');
    slot.className = 'kodza-uncropped__slot';
    const status = document.createElement('span');
    status.className = 'kodza-uncropped__status';
    status.setAttribute('role', 'status');
    stage.append(slot);
    root.append(status);

    const slides = figures.map((el, i) => {
      const label = el.querySelector('.kodza-uncropped__label');
      const count = document.createElement('span');
      count.className = 'kodza-uncropped__count';
      count.setAttribute('aria-hidden', 'true');
      count.textContent = text('count', { n: digits(i + 1), total: digits(total) });
      label.after(count);
      return {
        el,
        label,
        count,
        window: el.querySelector('.kodza-uncropped__window'),
        img: el.querySelector('.kodza-uncropped__photo'),
        name: el.querySelector('.kodza-uncropped__name').textContent.trim(),
        lines: [label, count].map((mask) => {
          const line = document.createElement('span');
          line.className = 'kodza-uncropped__line';
          line.append(...mask.childNodes);
          mask.append(line);
          return line;
        }),
      };
    });

    let g;
    let box;
    const measure = () => {
      const style = getComputedStyle(slot);
      g = {
        frame: { w: stage.offsetWidth, h: stage.offsetHeight },
        x: slot.offsetLeft,
        y: slot.offsetTop,
        w: slot.offsetWidth,
        h: slot.offsetHeight,
        gap: parseFloat(style.marginRight) || 0,
        corner: parseFloat(style.borderTopLeftRadius) || 0,
      };
      slides.forEach((slide) => {
        const ratio = ratioOf(slide.img);
        slide.h = Math.min(g.h, g.w / ratio);
        slide.w = slide.h * ratio;
        slide.img.style.width = `${slide.w}px`;
        slide.img.style.height = `${slide.h}px`;
      });
    };

    const draw = (position) => {
      const base = Math.floor(position);
      const part = position - base;
      const a = slides[mod(base, total)];
      const b = slides[mod(base + 1, total)];
      // Both photos share one height at any moment; the frame goes from one width to the other,
      // so it never outgrows the slot
      const h = mix(a.h, b.h, part);
      const wide = (a.w / a.h) * h;
      const w = mix(a.w, b.w, part);
      const x = g.x + (g.w - w) / 2;
      const y = g.y + (g.h - h) / 2;
      const left = x - part * (wide + g.gap);
      box = { x, y, w, h };
      slides.forEach((slide) => {
        const first = slide === a;
        const seen = first || (slide === b && part > 0);
        slide.el.style.visibility = seen ? 'visible' : 'hidden';
        if (!seen) return;
        slide.window.style.clipPath = cut(box, g.frame, g.corner);
        slide.img.style.transform = `translate(${first ? left : left + wide + g.gap}px, ${y}px) scale(${h / slide.h})`;
        slide.label.style.transform = `translate(${x}px, ${y + h}px)`;
        slide.count.style.transform = `translate(${x + w}px, ${y + h}px) translateX(-100%)`;
        const away = clamp((first ? part : 1 - part) / LEAVE);
        slide.lines.forEach((line) => { line.style.transform = `translateY(${106 * away}%)`; });
      });
    };

    const show = (goal, first) => {
      const at = mod(goal, total);
      slides.forEach(({ el }, i) => { el.inert = i !== at; });
      if (!first) status.textContent = text('status', { n: at + 1, total, title: slides[at].name });
    };
    // With a mouse, each half of the photo leads to its side; a finger swipes
    const hit = (point) => (point.touch || !inside(box, point) ? 0 : point.x < box.x + box.w / 2 ? -1 : 1);
    const pitch = () => Math.min(g.frame.w * 0.6, 700);
    const film = reel(root, signal, pace, { pitch, measure, draw, show, hit });
    root.querySelectorAll('.kodza-uncropped__arrow').forEach((button) => {
      const step = button.classList.contains('kodza-uncropped__arrow--back') ? -1 : 1;
      button.addEventListener('click', () => film.go(step), { signal });
    });
  }
  // The engine: one continuous position (0 is the first photo, 1 the next one, 0.5 halfway), moved
  // by a button, a key, a finger or a mouse. The effect above only draws that position.
  const bezier = (x1, y1, x2, y2) => {
    const at = (a, b, t) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let low = 0;
      let high = 1;
      for (let i = 0; i < 24; i++) {
        const t = (low + high) / 2;
        if (at(x1, x2, t) < x) low = t;
        else high = t;
      }
      return at(y1, y2, (low + high) / 2);
    };
  };
  const OUT = bezier(0.22, 1, 0.36, 1);
  const LONG = bezier(0.44, 0, 0.12, 1);
  const mix = (a, b, p) => a + (b - a) * p;
  const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
  const mod = (v, n) => ((v % n) + n) % n;
  const fill = (template, values) => template.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all);
  const blend = (a, b, p) => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), w: mix(a.w, b.w, p), h: mix(a.h, b.h, p) });
  // What a photo of this ratio needs to fill a box, its focus point kept in view
  const cover = (box, ratio, [fx, fy]) => {
    const w = Math.max(box.w, box.h * ratio);
    const h = w / ratio;
    return { x: box.x + (box.w - w) * fx, y: box.y + (box.h - h) * fy, w, h };
  };
  const cut = (box, frame, corner) =>
    `inset(${box.y}px ${frame.w - box.x - box.w}px ${frame.h - box.y - box.h}px ${box.x}px round ${corner}px)`;
  const inside = (box, point) => point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h;
  const ratioOf = (img) => img.naturalWidth / img.naturalHeight || img.getAttribute('width') / img.getAttribute('height') || 1.5;
  const focusOf = (img) => getComputedStyle(img).objectPosition.split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5));

  function reel(root, signal, pace, { reach = 1, pitch, measure, draw, show, hit }) {
    const still = reduceMotion || !pace;
    let position = 0;
    let goal = 0;
    let frame = 0;
    let drag = null;
    let dragged = false;

    const refresh = () => {
      measure();
      draw(position);
    };
    const run = (at, time) => {
      cancelAnimationFrame(frame);
      const start = performance.now();
      const tick = (now) => {
        const ms = Math.max(0, now - start) / pace;
        position = ms < time ? at(ms) : goal;
        frame = ms < time ? requestAnimationFrame(tick) : 0;
        draw(position);
      };
      frame = requestAnimationFrame(tick);
    };
    const jump = (to) => {
      cancelAnimationFrame(frame);
      frame = 0;
      position = to;
      draw(position);
    };
    const go = (step) => {
      if (drag?.moved) return;
      const from = position;
      const moving = frame !== 0;
      goal = Math.round(moving ? goal + step : position + step);
      show(goal);
      if (still) return jump(goal);
      const extra = EXTRA * Math.max(0, Math.ceil(Math.abs(goal - from)) - 1);
      const [time, ease] = moving ? [HURRY, OUT] : [STEP + extra, LONG];
      run((ms) => mix(from, goal, ease(ms / time)), time);
    };
    // Let go at some speed (photos a second), it lands on `to` like a spring that never overshoots
    const settle = (to, speed = 0) => {
      goal = to;
      show(goal);
      if (still) return jump(goal);
      const pull = 8.5;
      const gap = position - goal;
      const push = speed * pace + pull * gap;
      run((ms) => goal + (gap + (push * ms) / 1000) * Math.exp((-pull * ms) / 1000), 1000);
    };

    // A parent scaled by a transform must not change what the pointer means
    const point = (event) => {
      const box = root.getBoundingClientRect();
      const scale = box.width / root.offsetWidth || 1;
      return { x: (event.clientX - box.left) / scale, y: (event.clientY - box.top) / scale, touch: event.pointerType === 'touch' };
    };
    root.addEventListener('pointerdown', (event) => {
      dragged = false;
      if (event.button || !event.isPrimary || event.target.closest('button, a')) return;
      drag = { id: event.pointerId, start: point(event), speed: 0, time: event.timeStamp, moved: false };
    }, { signal });
    root.addEventListener('pointermove', (event) => {
      const at = point(event);
      if (event.pointerId !== drag?.id) {
        if (!event.target.closest('button, a')) root.classList.toggle('is-on-target', !at.touch && hit(at) !== 0);
        return;
      }
      const dx = at.x - drag.start.x;
      if (!drag.moved) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(at.y - drag.start.y)) return;
        cancelAnimationFrame(frame);
        frame = 0;
        Object.assign(drag, { moved: true, from: position + dx / pitch(), base: Math.round(position) });
        root.setPointerCapture(event.pointerId);
        root.classList.add('is-dragging');
      }
      const next = drag.from - dx / pitch();
      const ms = event.timeStamp - drag.time;
      if (ms > 0) drag.speed = mix(drag.speed, ((next - position) / ms) * 1000, 0.6);
      drag.time = event.timeStamp;
      position = reach === 1 ? clamp(next, drag.base - 1, drag.base + 1) : next;
      draw(position);
    }, { signal });
    const release = (event) => {
      if (event.pointerId !== drag?.id) return;
      const { moved, base, time } = drag;
      const speed = event.timeStamp - time > 90 ? 0 : drag.speed;
      drag = null;
      if (!moved) return;
      dragged = true;
      root.classList.remove('is-dragging');
      const way = position + speed * 0.22 - base;
      const thrown = clamp(speed * 0.22, 0.4 - reach, reach - 0.4);
      settle(reach > 1 ? Math.round(position + thrown) : base + (Math.abs(way) > 0.2 ? Math.sign(way) : 0), speed);
    };
    root.addEventListener('pointerup', release, { signal });
    root.addEventListener('pointercancel', release, { signal });
    root.addEventListener('click', (event) => {
      if (dragged || event.target.closest('button, a')) return;
      const step = hit(point(event));
      if (step) go(step);
    }, { signal });
    root.addEventListener('keydown', (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      go(step);
    }, { signal });

    root.addEventListener('load', refresh, { capture: true, signal });
    const observer = new ResizeObserver(refresh);
    observer.observe(root);
    document.fonts?.ready.then(() => signal.aborted || refresh());
    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    });

    show(0, true);
    refresh();
    return { go, settle, drift: (by) => jump(position + by), at: () => position };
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
