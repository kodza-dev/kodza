// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Floor Plan
// Picks a room from the plan (hover, click or arrow keys): the room inks in, its photo grows out of
// the room's own outline and flies into the frame, while the caption rolls to the new name. Tune the
// flight with the constants below SELECTOR, the words with data-text-* on the root.
(() => {
  const SELECTOR = '[data-kodza-floor-plan]';
  // Words the script writes, set from the page with data-text-<key> on the root
  const WORDS = {
    caption: '{name} · {area}',
  };
  // The whole flight, in ms: the photo grows out of the room, then travels to the frame
  const FLIGHT = 1100;
  // Share of the flight spent growing inside the room before it leaves
  const ROOM_AT = 0.32;
  // How long the pointer rests on a room before it is picked, so crossing the plan picks nothing
  const HOVER_DELAY = 70;
  // Points of every outline: a room with fewer repeats its last one, so all outlines morph
  const SIDES = 6;
  // Size of the speck the photo starts from, as a share of the room
  const SEED = 0.02;
  const GROW_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const TRAVEL_EASE = 'cubic-bezier(0.7, 0, 0.2, 1)';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));
  const polygon = (points) => `polygon(${points.map(([x, y]) => `${x}% ${y}%`).join(', ')})`;

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const rooms = [...root.querySelectorAll('.kodza-floor-plan__room')];
    const plan = root.querySelector('.kodza-floor-plan__drawing');
    const frame = root.querySelector('.kodza-floor-plan__frame');
    const photo = root.querySelector('.kodza-floor-plan__photo');
    const [title, note] = root.querySelectorAll('.kodza-floor-plan__roll');
    if (!rooms.length || !plan || !frame || !photo) return;

    // Each caption line rolls: the old words rise out, the new ones come up from below
    const holders = [title, note].filter(Boolean);
    holders.forEach((holder) => {
      const text = holder.textContent.trim();
      holder.textContent = '';
      const span = document.createElement('span');
      span.className = 'kodza-floor-plan__word';
      span.textContent = text;
      holder.append(span);
    });
    const roll = (holder, text) => {
      if (!holder) return;
      const current = holder.querySelector('.kodza-floor-plan__word:not(.is-out)');
      if (current?.textContent === text) return;
      if (still) {
        holder.replaceChildren();
        const span = document.createElement('span');
        span.className = 'kodza-floor-plan__word';
        span.textContent = text;
        holder.append(span);
        return;
      }
      holder.querySelectorAll('.is-out').forEach((old) => old.remove());
      if (current) {
        current.classList.remove('is-in');
        current.classList.add('is-out');
        current.addEventListener('animationend', () => current.remove(), { once: true, signal });
      }
      const span = document.createElement('span');
      span.className = 'kodza-floor-plan__word is-in';
      span.textContent = text;
      holder.append(span);
    };

    // Boxes in the root's own pixels: a parent scaled by transform (a thumbnail, a theme) must not
    // shift the flight
    const boxOf = (el) => {
      const base = root.getBoundingClientRect();
      const scale = base.width / root.offsetWidth || 1;
      const r = el.getBoundingClientRect();
      return {
        left: (r.left - base.left) / scale,
        top: (r.top - base.top) / scale,
        width: r.width / scale,
        height: r.height / scale,
      };
    };
    const px = (b) => ({ left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` });

    // The room's outline, as a share of its own box: the speck it starts from, the room itself,
    // and the full rectangle it opens to (each corner of the room pushed to the nearest corner)
    const outlines = (room) => {
      const shape = room.querySelector('.kodza-floor-plan__shape');
      const points = shape.getAttribute('points').trim().split(/\s+/).map((pair) => pair.split(',').map(Number));
      const xs = points.map(([x]) => x);
      const ys = points.map(([, y]) => y);
      const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
      const [w, h] = [Math.max(...xs) - x0 || 1, Math.max(...ys) - y0 || 1];
      const share = points.map(([x, y]) => [((x - x0) / w) * 100, ((y - y0) / h) * 100]);
      while (share.length < SIDES) share.push(share[share.length - 1]);
      const cx = share.reduce((sum, [x]) => sum + x, 0) / share.length;
      const cy = share.reduce((sum, [, y]) => sum + y, 0) / share.length;
      return {
        seed: polygon(share.map(([x, y]) => [cx + (x - cx) * SEED, cy + (y - cy) * SEED])),
        room: polygon(share),
        rect: polygon(share.map(([x, y]) => [x >= 50 ? 100 : 0, y >= 50 ? 100 : 0])),
      };
    };

    // The pictures load once the visitor reaches for the plan, so a flight never starts empty
    let warmed = false;
    const warm = () => {
      if (warmed) return;
      warmed = true;
      rooms.forEach((room) => {
        const image = new Image();
        image.src = room.dataset.src;
      });
    };
    plan.addEventListener('pointerenter', warm, { signal });
    plan.addEventListener('focusin', warm, { signal });

    const flights = new Set();
    let launched = 0;
    let landed = 0;
    let chosen = rooms.find((room) => room.getAttribute('aria-checked') === 'true') || rooms[0];

    const land = (src, alt, seq) => {
      if (seq <= landed) return Promise.resolve();
      landed = seq;
      photo.src = src;
      photo.alt = alt;
      return photo.decode ? photo.decode().catch(() => {}) : Promise.resolve();
    };

    const pick = (room) => {
      if (room === chosen) return;
      chosen = room;
      rooms.forEach((other) => {
        const on = other === room;
        other.setAttribute('aria-checked', String(on));
        other.tabIndex = on ? 0 : -1;
      });
      const { name, area, note: line, src, alt } = room.dataset;
      roll(title, fill(word('caption'), { name, area }));
      roll(note, line);
      const seq = ++launched;
      if (still) {
        land(src, alt, seq);
        return;
      }
      const from = boxOf(room);
      const to = boxOf(frame);
      const shapes = outlines(room);
      const flight = document.createElement('img');
      flight.className = 'kodza-floor-plan__flight';
      flight.alt = '';
      flight.src = src;
      Object.assign(flight.style, px(from), { clipPath: shapes.seed });
      root.append(flight);
      flights.add(flight);
      const radius = getComputedStyle(frame).borderTopLeftRadius;
      const animation = flight.animate([
        { offset: 0, ...px(from), clipPath: shapes.seed, borderRadius: '0px', easing: GROW_EASE },
        { offset: ROOM_AT, ...px(from), clipPath: shapes.room, borderRadius: '0px', easing: TRAVEL_EASE },
        { offset: 1, ...px(to), clipPath: shapes.rect, borderRadius: radius },
      ], { duration: FLIGHT * pace, fill: 'forwards' });
      animation.finished.then(() => land(src, alt, seq)).then(() => {
        flights.delete(flight);
        flight.remove();
      }, () => {});
    };

    let timer = 0;
    rooms.forEach((room, index) => {
      room.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'mouse') return;
        clearTimeout(timer);
        timer = setTimeout(() => pick(room), HOVER_DELAY * pace);
      }, { signal });
      room.addEventListener('pointerleave', () => clearTimeout(timer), { signal });
      room.addEventListener('click', () => pick(room), { signal });
      room.addEventListener('keydown', (event) => {
        const last = rooms.length - 1;
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        let next = null;
        if (step) next = rooms[(index + step + rooms.length) % rooms.length];
        else if (event.key === 'Home') next = rooms[0];
        else if (event.key === 'End') next = rooms[last];
        else if (event.key === 'Enter' || event.key === ' ') next = room;
        if (!next) return;
        event.preventDefault();
        pick(next);
        next.focus();
      }, { signal });
    });

    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      flights.forEach((flight) => flight.remove());
      flights.clear();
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
