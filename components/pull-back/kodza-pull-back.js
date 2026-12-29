// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Pull Back
// The camera steps back, the next photo slides in beside this one, and the camera steps in again.
// Sizes are the variables of the CSS, durations the constants below. The words the script writes are
// set on the root: data-text-count, data-text-status.
(() => {
  const SELECTOR = '[data-kodza-pull-back]';
  const WORDS = { count: '{n} / {total}', status: '{title}, {n} of {total}' };
  const AWAY = 460; // ms to step back
  const LEAD = 200; // ms before the strip starts to slide
  const SLIDE = 720; // ms from one photo to the next
  const EXTRA = 140; // ms more for each further photo
  const LAP = 220; // ms the step in starts before the slide ends
  const CLOSER = 620; // ms to step in again
  const ROW = 3; // slides the strip needs so that a photo never joins it in plain sight: fewer are repeated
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
    const stage = root.querySelector('.kodza-pull-back__stage');
    const controls = root.querySelector('.kodza-pull-back__controls');
    const written = [...stage.querySelectorAll('.kodza-pull-back__slide')];
    const total = written.length;
    if (total < 2) return;
    while (stage.querySelectorAll('.kodza-pull-back__slide').length < ROW) {
      written.forEach((el) => stage.append(el.cloneNode(true)));
    }

    // The size of a photo seen from further away, laid out by the CSS and only measured here
    const slot = document.createElement('span');
    slot.className = 'kodza-pull-back__slot';
    const status = document.createElement('span');
    status.className = 'kodza-pull-back__status';
    status.setAttribute('role', 'status');
    root.append(status);

    // The controls are drawn once behind the photos, in the tone of the page, and once in each photo,
    // in its own tone: the edge of a photo recolours them as it crosses. The real buttons stay on
    // top, see-through.
    const two = (n) => String(n).padStart(2, '0');
    const [before, after = ''] = text('count', { n: '\n', total: two(total) }).split('\n');
    const rolls = [];
    const face = () => {
      const copy = controls.cloneNode(true);
      copy.classList.add('kodza-pull-back__controls--face');
      copy.inert = true;
      const mask = document.createElement('span');
      const roll = document.createElement('span');
      mask.className = 'kodza-pull-back__mask';
      roll.className = 'kodza-pull-back__roll';
      for (let i = 0; i <= total; i += 1) {
        const number = document.createElement('span');
        number.className = 'kodza-pull-back__number';
        number.textContent = two((i % total) + 1);
        roll.append(number);
      }
      mask.append(roll);
      copy.querySelector('.kodza-pull-back__count').replaceChildren(before, mask, after);
      rolls.push(roll);
      return copy;
    };
    const slides = [...stage.querySelectorAll('.kodza-pull-back__slide')].map((el) => {
      el.append(face());
      return { el, img: el.querySelector('.kodza-pull-back__photo'), title: el.querySelector('.kodza-pull-back__title') };
    });
    stage.prepend(face());
    stage.append(slot);
    const count = slides.length;

    let g;
    let photos = [];
    const measure = () => {
      const near = { x: 0, y: 0, w: stage.offsetWidth, h: stage.offsetHeight };
      const style = getComputedStyle(slot);
      const w = slot.offsetWidth;
      const h = slot.offsetHeight;
      const far = { x: (near.w - w) / 2, y: (near.h - h) / 2, w, h };
      const scale = parseFloat(style.getPropertyValue('--kz-pull-back-title-scale')) || 1;
      g = { near, far, scale, gap: parseFloat(style.marginRight), corner: parseFloat(style.borderTopLeftRadius) || 0 };
      slides.forEach((slide) => {
        const { img, title } = slide;
        const ratio = ratioOf(img);
        const focus = focusOf(img);
        slide.near = cover(near, ratio, focus);
        slide.far = cover(far, ratio, focus);
        img.style.width = `${slide.near.w}px`;
        img.style.height = `${slide.near.h}px`;
        // A long name shrinks: it stops before the controls, or at the margin when they are below it
        slide.x = title.offsetLeft;
        slide.up = near.h - title.offsetTop - title.offsetHeight;
        const beside = title.offsetTop + title.offsetHeight > controls.offsetTop;
        const right = beside ? controls.offsetLeft - 24 : near.w - slide.x;
        slide.fit = Math.min(1, (right - slide.x) / title.offsetWidth);
      });
    };

    const pitch = (depth) => mix(g.near.w, g.far.w + g.gap, depth);
    const draw = (position, depth) => {
      photos = [];
      const box = blend(g.near, g.far, depth);
      const k = mix(1, g.scale, depth);
      slides.forEach((slide, i) => {
        const d = mod(i - position + count / 2, count) - count / 2;
        const x = d * pitch(depth);
        const place = { ...box, x: box.x + x };
        const { el, img, title } = slide;
        const out = place.x >= g.near.w || place.x + place.w <= 0;
        el.style.visibility = out ? 'hidden' : 'visible';
        if (out) return;
        const photo = blend(slide.near, slide.far, depth);
        el.style.clipPath = cut(place, g.near, g.corner * clamp(depth * 3));
        img.style.transform = `translate(${photo.x + x}px, ${photo.y}px) scale(${photo.w / slide.near.w})`;
        const left = place.x + slide.x * k - slide.x;
        const low = place.y + place.h - slide.up * k - g.near.h + slide.up;
        title.style.transform = `translate(${left}px, ${low}px) scale(${k * slide.fit})`;
        if (Math.abs(d) > 0.5) photos.push([place, Math.round(d)]);
      });
      rolls.forEach((roll) => { roll.style.transform = `translateY(${(-100 * mod(position, total)) / (total + 1)}%)`; });
    };

    const show = (goal, first) => {
      const at = mod(goal, count);
      slides.forEach(({ el }, i) => { el.inert = i !== at; });
      if (!first) status.textContent = text('status', { n: two((at % total) + 1), total: two(total), title: slides[at].title.textContent.trim() });
    };
    // A photo in sight beside this one, or else the half of the frame under the mouse
    const hit = (point) => photos.find(([box]) => inside(box, point))?.[1] ?? (point.touch ? 0 : point.x > g.near.w / 2 ? 1 : -1);
    const film = reel(root, signal, pace, { pitch, measure, draw, show, hit });
    controls.querySelectorAll('.kodza-pull-back__arrow').forEach((button) => {
      const step = button.classList.contains('kodza-pull-back__arrow--back') ? -1 : 1;
      button.addEventListener('click', () => film.go(step), { signal });
    });
  }
  // The engine: one continuous position (0 is the first photo, 1 the next one, 0.5 halfway) and one
  // depth (0 is the photo filling the frame, 1 is the step back), moved by a button, a key, a finger
  // or a mouse. The effect above only draws the two.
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
  const MOVE = bezier(0.65, 0, 0.35, 1);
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

  function reel(root, signal, pace, { pitch, measure, draw, show, hit }) {
    const still = reduceMotion || !pace;
    let position = 0;
    let depth = 0;
    let goal = 0;
    let frame = 0;
    let drag = null;
    let dragged = false;

    const refresh = () => {
      measure();
      draw(position, depth);
    };
    const run = (at, time) => {
      cancelAnimationFrame(frame);
      const start = performance.now();
      const tick = (now) => {
        const ms = Math.max(0, now - start) / pace;
        [position, depth] = ms < time ? at(ms) : [goal, 0];
        frame = ms < time ? requestAnimationFrame(tick) : 0;
        draw(position, depth);
      };
      frame = requestAnimationFrame(tick);
    };
    const jump = (to) => {
      cancelAnimationFrame(frame);
      frame = 0;
      position = to;
      depth = 0;
      draw(position, depth);
    };
    const go = (step) => {
      if (drag?.moved) return;
      const from = position;
      const moving = frame !== 0;
      const sliding = moving && Math.abs(goal - from) > 0.05;
      goal = Math.round(moving ? goal + step : position + step);
      show(goal);
      if (still) return jump(goal);
      // Step back, slide, step in: each move starts before the one before it ends. A click in the
      // middle of a slide keeps the strip going.
      const start = depth;
      const slide = SLIDE + EXTRA * Math.max(0, Math.ceil(Math.abs(goal - from)) - 1);
      const wait = sliding ? 0 : LEAD * (1 - start);
      const ease = sliding ? OUT : MOVE;
      const back = wait + slide - LAP;
      run((ms) => [
        mix(from, goal, ease((ms - wait) / slide)),
        mix(mix(start, 1, MOVE(ms / AWAY)), 0, MOVE((ms - back) / CLOSER)),
      ], back + CLOSER);
    };
    // Let go at some speed (photos a second), it lands on `to` like a spring that never overshoots
    const settle = (to, speed = 0) => {
      goal = to;
      show(goal);
      if (still) return jump(goal);
      const pull = 8.5;
      const gap = position - goal;
      const push = speed * pace + pull * gap;
      const start = depth;
      run((ms) => [
        goal + (gap + (push * ms) / 1000) * Math.exp((-pull * ms) / 1000),
        mix(start, 0, MOVE((ms - 260) / CLOSER)),
      ], 1000);
    };

    // The finger holds the strip: the camera steps back under it, and stays there until it lets go
    const stepBack = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (still) return;
      const from = depth;
      const start = performance.now();
      const tick = (now) => {
        const p = (now - start) / pace / AWAY;
        depth = mix(from, 1, OUT(p));
        frame = p < 1 ? requestAnimationFrame(tick) : 0;
        draw(position, depth);
      };
      frame = requestAnimationFrame(tick);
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
        Object.assign(drag, { moved: true, last: at.x, base: Math.round(position) });
        root.setPointerCapture(event.pointerId);
        root.classList.add('is-dragging');
        stepBack();
      }
      const next = position - (at.x - drag.last) / pitch(depth);
      drag.last = at.x;
      const ms = event.timeStamp - drag.time;
      if (ms > 0) drag.speed = mix(drag.speed, ((next - position) / ms) * 1000, 0.6);
      drag.time = event.timeStamp;
      position = clamp(next, drag.base - 1, drag.base + 1);
      draw(position, depth);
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
      settle(base + (Math.abs(way) > 0.2 ? Math.sign(way) : 0), speed);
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
    return { go };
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
