// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Sortable List
// Adds a handle to each line, lets it be dragged or moved with the arrow keys, and keeps the ranks up
// to date. The order of the lines in the page is the order the form sends. The settings are the
// constants below, the variables of the CSS and the texts (data-text-* on the root).
(() => {
  const SELECTOR = '[data-kodza-sortable-list]';
  const DROP = 340; // ms, the line let go slides into its place
  const ROLL = 360; // ms, a rank rolls to its new number
  const PULL = 0.2; // past the first or last place, the line follows the hand this much
  const EDGE = 72; // px from the edge of the screen where holding a line scrolls the page
  const SPEED = 14; // px per frame, at the very edge
  const WORDS = {
    move: 'Move {name}', // the name of a handle
    up: '{name} picked up. Arrow keys move it, Space drops it, Escape puts it back.',
    at: '{place} of {total}', // read out at each step of the arrow keys
    drop: '{name}: {place} of {total}',
    back: '{name} put back',
  };
  const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const GRIP = `<svg viewBox="0 0 14 20" aria-hidden="true">${[4, 10, 16].map((y) => `<circle cx="3" cy="${y}" r="1.6"/><circle cx="11" cy="${y}" r="1.6"/>`).join('')}</svg>`;
  const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all);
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
    const list = root.querySelector('.kodza-sortable-list__list');
    if (!list) return;
    const say = (key, values) => fill(root.getAttribute(`data-text-${key}`) ?? WORDS[key], values);
    const part = (el, name) => el.querySelector(`.kodza-sortable-list__${name}`);
    const items = () => [...list.children].filter((el) => el.matches('.kodza-sortable-list__item'));
    const rowOf = (li) => part(li, 'row');
    const nameOf = (li) => part(li, 'label').textContent.trim();
    const written = items();
    const cut = part(list, 'cut');
    // The cut keeps the rank it has in the markup, whatever lines pass over it
    const cutAt = cut ? written.filter((li) => li.compareDocumentPosition(cut) & Node.DOCUMENT_POSITION_FOLLOWING).length : Infinity;
    let held = null; // the line in the hand, and where everything was when it was picked up
    let grab = null; // the pointer holding it
    let frame = 0;

    const live = document.createElement('p');
    live.className = 'kodza-sortable-list__live';
    live.setAttribute('aria-live', 'assertive');
    root.append(live);

    // A parent scaled by a transform: screen pixels back to the list's own
    const scale = () => list.getBoundingClientRect().width / list.offsetWidth || 1;
    const topOf = (el) => (el.getBoundingClientRect().top - list.getBoundingClientRect().top) / scale();

    const roll = (rank, place) => {
      const was = Number(rank.dataset.place);
      if (was === place) return;
      rank.dataset.place = place;
      const next = document.createElement('span');
      next.className = 'kodza-sortable-list__figure';
      next.textContent = place;
      const old = [...rank.children];
      if (!was || still) return rank.replaceChildren(next);
      rank.append(next);
      const away = place > was ? -115 : 115;
      const timing = { duration: ROLL * pace, easing: IN_OUT };
      old.forEach((figure) => {
        const from = getComputedStyle(figure).transform;
        figure.getAnimations().forEach((a) => a.cancel());
        figure.animate([{ transform: from }, { transform: `translateY(${away}%)` }], { ...timing, fill: 'forwards' }).finished.then(() => figure.remove(), () => {});
      });
      next.animate([{ transform: `translateY(${-away}%)` }, { transform: 'none' }], timing);
    };

    const paint = (order) => order.forEach((li, i) => {
      const rank = part(li, 'rank');
      if (rank) roll(rank, i + 1);
      li.classList.toggle('is-below', i >= cutAt);
    });

    // Where each line of an order starts, each with its own height, and the cut among them
    const slots = (order) => {
      let y = held.top;
      const at = order.map((li, i) => {
        if (i === cutAt) y += held.cut;
        const top = y;
        y += held.size.get(li);
        return top;
      });
      at.cut = cutAt < order.length ? at[cutAt] - held.cut : y;
      return at;
    };

    const slide = (li, from, duration) => {
      if (still || Math.abs(from) < 0.5) return null;
      return rowOf(li).animate([{ transform: `translateY(${from}px)` }, { transform: 'none' }], { duration: duration * pace, easing: OUT });
    };

    const lift = (li, how) => {
      if (held) drop();
      const order = items();
      const seen = new Map(order.map((o) => [o, topOf(rowOf(o))]));
      order.forEach((o) => {
        rowOf(o).getAnimations().forEach((a) => a.cancel());
        o.classList.remove('is-up', 'is-far');
      });
      const base = new Map(order.map((o) => [o, topOf(o)]));
      const size = new Map(order.map((o) => [o, o.getBoundingClientRect().height / scale()]));
      const gap = new Map(order.map((o) => [o, seen.get(o) - topOf(rowOf(o))]));
      held = { li, how, order, start: order, base, size, top: base.get(order[0]), cut: cut ? cut.offsetHeight : 0, cutBase: cut ? topOf(cut) : 0, width: list.offsetWidth, y: how === 'hand' ? gap.get(li) : 0 };
      li.classList.add('is-up', how === 'hand' ? 'is-held' : 'is-key');
      root.classList.toggle('is-busy', how === 'hand');
      order.forEach((o) => { if (o !== li || how === 'key') slide(o, gap.get(o), DROP); });
      if (held.y) rowOf(li).style.transform = `translateY(${held.y}px)`;
    };

    const shift = (order) => {
      if (order.every((li, i) => li === held.order[i])) return;
      held.order = order;
      const at = slots(order);
      order.forEach((li, i) => {
        held.start[i].style.setProperty('--shift', `${at[i] - held.base.get(held.start[i])}px`);
        if (li !== held.li || held.how === 'key') rowOf(li).style.transform = `translateY(${at[i] - held.base.get(li)}px)`;
      });
      cut?.style.setProperty('--shift', `${at.cut - held.cutBase}px`);
      paint(order);
    };

    const orderWith = (place) => {
      const order = held.order.filter((li) => li !== held.li);
      order.splice(place, 0, held.li);
      return order;
    };

    const drag = (dy) => {
      const from = held.base.get(held.li);
      const places = held.order.map((_, i) => slots(orderWith(i))[i] - from);
      const first = places[0];
      const last = places.at(-1);
      held.y = dy < first ? first + (dy - first) * PULL : dy > last ? last + (dy - last) * PULL : dy;
      rowOf(held.li).style.transform = `translateY(${held.y}px)`;
      const near = places.reduce((best, y, i) => (Math.abs(y - held.y) < Math.abs(places[best] - held.y) ? i : best), 0);
      shift(orderWith(near));
    };

    // Writes an order in the page, each line sliding from where it was seen. The line in the hand
    // never leaves the page, so it keeps the focus: the others are put around it
    const place = (order, li) => {
      const seen = new Map(order.map((o) => [o, topOf(rowOf(o))]));
      root.classList.add('is-placing');
      const all = [...order];
      if (cut) all.splice(cutAt, 0, cut);
      const at = all.indexOf(li);
      all.slice(0, at).forEach((o) => list.insertBefore(o, li));
      all.slice(at + 1).forEach((o) => list.append(o));
      all.forEach((o) => o.style.removeProperty('--shift'));
      order.forEach((o) => {
        rowOf(o).getAnimations().forEach((a) => a.cancel());
        rowOf(o).style.removeProperty('transform');
      });
      const from = new Map(order.map((o) => [o, seen.get(o) - topOf(rowOf(o))]));
      root.classList.remove('is-placing');
      // Put back from far, it keeps its card until it has passed over the other lines
      li.classList.toggle('is-far', !still && Math.abs(from.get(li)) > rowOf(li).offsetHeight);
      order.forEach((o) => {
        const down = () => { if (held?.li !== o) o.classList.remove('is-up', 'is-far'); };
        const run = slide(o, from.get(o), DROP);
        if (run) run.finished.then(down, () => {});
        else if (o === li) setTimeout(down, still ? 0 : 200 * pace);
      });
      paint(order);
    };

    const drop = (order = held.order) => {
      const { li, start } = held;
      held = null;
      grab = null;
      cancelAnimationFrame(frame);
      root.classList.remove('is-busy');
      li.classList.remove('is-held', 'is-key');
      place(order, li);
      const from = start.indexOf(li);
      const to = order.indexOf(li);
      if (from === to) return;
      const values = order.map((o) => o.querySelector('input')?.value ?? nameOf(o));
      root.dispatchEvent(new CustomEvent('kodza:sort', { bubbles: true, detail: { order: values, value: values[to], from: from + 1, to: to + 1 } }));
    };

    const tell = (key, li) => {
      const order = held ? held.order : items();
      live.textContent = say(key, { name: nameOf(li), place: order.indexOf(li) + 1, total: order.length });
    };

    const follow = () => {
      if (grab) drag((grab.y - list.getBoundingClientRect().top) / scale() - grab.from);
    };

    // What scrolls around the list: a panel, or the page
    const scroller = () => {
      for (let el = root.parentElement; el && el !== document.body; el = el.parentElement) {
        if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY)) return el;
      }
      return document.scrollingElement;
    };
    const edges = () => {
      if (!grab) return;
      const page = grab.scroller === document.scrollingElement;
      const box = page ? { top: 0, bottom: window.innerHeight } : grab.scroller.getBoundingClientRect();
      const area = list.getBoundingClientRect();
      const over = Math.min(1, Math.max(0, (grab.y - box.bottom + EDGE) / EDGE));
      const under = Math.min(1, Math.max(0, (box.top + EDGE - grab.y) / EDGE));
      if (grab.moved && over && area.bottom + 24 > box.bottom) grab.scroller.scrollBy({ top: over * SPEED, behavior: 'instant' });
      else if (grab.moved && under && area.top - 24 < box.top) grab.scroller.scrollBy({ top: -under * SPEED, behavior: 'instant' });
      frame = requestAnimationFrame(edges);
    };

    written.forEach((li) => {
      const grip = document.createElement('button');
      grip.type = 'button';
      grip.className = 'kodza-sortable-list__grip';
      grip.setAttribute('aria-label', say('move', { name: nameOf(li) }));
      grip.innerHTML = GRIP;
      rowOf(li).append(grip);
    });
    paint(written);

    list.addEventListener('pointerdown', (event) => {
      const li = event.target.closest('.kodza-sortable-list__item');
      const grip = event.target.closest('.kodza-sortable-list__grip');
      if (!li || event.button || grab) return;
      // A finger scrolls the page from anywhere on the line but its handle
      if (!grip && (event.pointerType !== 'mouse' || event.target.closest('a, button, input, select, textarea'))) return;
      lift(li, 'hand');
      grab = { id: event.pointerId, y: event.clientY, start: event.clientY, scroller: scroller() };
      grab.from = (grab.y - list.getBoundingClientRect().top) / scale() - held.y;
      list.setPointerCapture(grab.id);
      frame = requestAnimationFrame(edges);
    }, { signal });
    list.addEventListener('pointermove', (event) => {
      if (event.pointerId !== grab?.id) return;
      grab.y = event.clientY;
      grab.moved ||= Math.abs(grab.y - grab.start) > 4;
      follow();
    }, { signal });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((type) => list.addEventListener(type, (event) => {
      if (event.pointerId !== grab?.id) return;
      const { li } = held;
      drop();
      tell('drop', li);
    }, { signal }));
    window.addEventListener('scroll', follow, { capture: true, passive: true, signal });
    window.addEventListener('resize', () => { if (held && list.offsetWidth !== held.width) drop(); }, { signal });

    list.addEventListener('keydown', (event) => {
      const li = event.target.closest('.kodza-sortable-list__grip')?.closest('.kodza-sortable-list__item');
      if (!li || grab) return;
      const up = held?.li === li;
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        if (event.repeat) return;
        if (up) drop();
        else lift(li, 'key');
        tell(up ? 'drop' : 'up', li);
      } else if (up && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        event.preventDefault();
        const to = held.order.indexOf(li) + (event.key === 'ArrowUp' ? -1 : 1);
        if (to < 0 || to >= held.order.length) return;
        shift(orderWith(to));
        tell('at', li);
        // Where the line is going, kept on screen
        const top = list.getBoundingClientRect().top + slots(held.order)[to] * scale();
        const over = Math.max(0, top + held.size.get(li) * scale() + 24 - window.innerHeight) || Math.min(0, top - 24);
        if (over) scroller().scrollBy({ top: over, behavior: still ? 'instant' : 'smooth' });
      } else if (up && event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation(); // a dialog around the list stays open
        drop(held.start);
        tell('back', li);
      }
    }, { signal });
    list.addEventListener('focusout', (event) => {
      if (held?.how === 'key' && held.li.contains(event.target)) drop();
    }, { signal });

    root.closest('form')?.addEventListener('reset', () => {
      if (held) drop(held.start);
      place(written, written[0]);
    }, { signal });
    signal.addEventListener('abort', () => cancelAnimationFrame(frame));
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
