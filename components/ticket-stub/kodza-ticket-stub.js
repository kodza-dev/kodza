// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Ticket Stub
// Tears the stub off, by hand or from the button, and keeps the seat: the page hears
// kodza:seat-take (preventDefault() refuses the seat, the stub goes back) and kodza:seat-return,
// both with { seat }. Settings: the constants and WORDS below, data-seat, data-taken (starts
// torn), and data-event, data-start, data-end, data-place for the calendar file.
(() => {
  const SELECTOR = '[data-kodza-ticket-stub]';
  const PULL = 110; // px to pull before the stub lets go
  const START = 5; // px before a press becomes a pull
  const PEEK = 0.16; // how far the stub lifts under the mouse, 1 being torn
  const TEAR = 380; // ms, the stub tearing when nobody pulls it
  const PART = 850; // ms, the two halves moving apart
  const CLOSE = 650; // ms, the seat given back
  const SETTLE = 420; // ms, a stub let go too early
  // Read out by screen readers. In the page: data-text-taken, data-text-returned on the root
  const WORDS = {
    taken: 'You’re in. Seat {seat}.',
    returned: 'Seat {seat} given back.',
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // The CSS curves, for values the script draws itself
  const bezier = (x1, y1, x2, y2) => (x) => {
    if (x <= 0 || x >= 1) return Math.min(1, Math.max(0, x));
    const at = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
    let low = 0;
    let high = 1;
    let t = x;
    for (let i = 0; i < 24; i += 1) {
      t = (low + high) / 2;
      if (at(x1, x2, t) < x) low = t;
      else high = t;
    }
    return at(y1, y2, t);
  };
  const OUT = bezier(0.22, 1, 0.36, 1);
  const IN_OUT = bezier(0.65, 0, 0.35, 1);
  const RIP = bezier(0.5, 0, 0.9, 0.6);

  // .ics text: commas, semicolons and line breaks escaped, long lines folded
  const icsText = (text) => String(text || '').replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');
  const fold = (line) => line.replace(/(.{73})(?=.)/gu, (part) => `${part}\r\n `);
  const stamp = (date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const ticket = root.querySelector('.kodza-ticket-stub__ticket');
    const stub = root.querySelector('.kodza-ticket-stub__stub');
    const take = root.querySelector('.kodza-ticket-stub__take');
    const status = root.querySelector('.kodza-ticket-stub__status');
    const actions = [...root.querySelectorAll('.kodza-ticket-stub__action')];
    if (!ticket || !stub || !take) return;

    const { seat = '', event: title, start, end, place } = root.dataset;
    const say = (key) => {
      const own = root.getAttribute(`data-text-${key}`);
      if (status) status.textContent = (own ?? WORDS[key]).replace('{seat}', seat);
    };
    // false when the page called preventDefault()
    const tell = (name) => root.dispatchEvent(new CustomEvent(name, { detail: { seat }, bubbles: true, cancelable: true }));

    let open = 0;
    let turn = 0;
    let taken = false;
    let hold = null;
    let pulled = false;
    let frame = 0;
    let timer = 0;
    const draw = (nextOpen, nextTurn) => {
      open = nextOpen;
      turn = nextTurn;
      ticket.style.setProperty('--kz-ticket-open', open);
      ticket.style.setProperty('--kz-ticket-turn', turn);
    };
    // Always leaves from where things are, so a change of mind mid-way never jumps
    const move = (toOpen, toTurn, ms, ease, then) => {
      cancelAnimationFrame(frame);
      if (still || !ms) {
        draw(toOpen, toTurn);
        then?.();
        return;
      }
      const fromOpen = open;
      const fromTurn = turn;
      const began = performance.now();
      const tick = (now) => {
        const p = Math.min(1, Math.max(0, (now - began) / (ms * pace)));
        const eased = ease(p);
        draw(fromOpen + (toOpen - fromOpen) * eased, fromTurn + (toTurn - fromTurn) * eased);
        if (p < 1) frame = requestAnimationFrame(tick);
        else then?.();
      };
      frame = requestAnimationFrame(tick);
    };
    const focusLater = (el, ms) => {
      clearTimeout(timer);
      timer = setTimeout(() => el?.focus({ preventScroll: true }), still ? 0 : ms * pace);
    };

    const part = () => {
      if (!tell('kodza:seat-take')) {
        taken = false;
        move(0, 0, SETTLE, OUT);
        return false;
      }
      root.classList.add('is-taken', 'is-open');
      say('taken');
      move(1, 0, PART, OUT);
      return true;
    };
    const tear = (byKey) => {
      if (taken) return;
      taken = true;
      move(0, 1, TEAR * (1 - turn), RIP, () => {
        if (part() && byKey) focusLater(actions[0], 100);
      });
    };
    const giveBack = (byKey) => {
      if (!taken || !tell('kodza:seat-return')) return;
      taken = false;
      root.classList.remove('is-taken');
      say('returned');
      move(0, 0, CLOSE, IN_OUT, () => root.classList.remove('is-open'));
      if (byKey) focusLater(take, 60);
    };
    const save = () => {
      const from = new Date(start);
      if (Number.isNaN(from.getTime())) return;
      const until = new Date(end || from.getTime() + 36e5);
      const lines = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kodza//Ticket Stub//EN', 'BEGIN:VEVENT',
        `UID:${stamp(from)}-${encodeURIComponent(seat)}@${location.hostname || 'kodza'}`,
        `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(from)}`, `DTEND:${stamp(until)}`,
        `SUMMARY:${icsText(title)}`, place ? `LOCATION:${icsText(place)}` : '', status?.textContent ? `DESCRIPTION:${icsText(status.textContent)}` : '',
        'END:VEVENT', 'END:VCALENDAR',
      ].filter(Boolean).map(fold);
      const url = URL.createObjectURL(new Blob([`${lines.join('\r\n')}\r\n`], { type: 'text/calendar;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ticket.ics';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    // event.detail is 0 for a click made with the keyboard
    take.addEventListener('click', (event) => {
      if (pulled && event.detail) {
        pulled = false;
        return;
      }
      tear(event.detail === 0);
    }, { signal });
    // No date to put in a calendar: no button for it
    if (Number.isNaN(Date.parse(start))) actions.filter((button) => button.dataset.action === 'calendar').forEach((button) => button.remove());
    actions.forEach((button) => button.addEventListener('click', (event) => {
      if (button.dataset.action === 'calendar') save();
      else giveBack(event.detail === 0);
    }, { signal }));

    // `open` above 0: the ticket is still closing, and the mouse does not cut that short
    stub.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse' && !taken && !hold && !open) move(0, PEEK, 300, OUT);
    }, { signal });
    stub.addEventListener('pointerleave', () => {
      if (!taken && !hold && !open) move(0, 0, 300, OUT);
    }, { signal });
    stub.addEventListener('pointerdown', (event) => {
      if (taken || open || event.button) return;
      pulled = false;
      // Screen pixels to the ticket's own, when a parent is scaled
      const scale = root.getBoundingClientRect().width / root.offsetWidth || 1;
      hold = { id: event.pointerId, x: event.clientX, y: event.clientY, turn, scale };
    }, { signal });
    window.addEventListener('pointermove', (event) => {
      if (!hold || taken || event.pointerId !== hold.id) return;
      const distance = Math.max(Math.abs(event.clientX - hold.x), event.clientY - hold.y) / hold.scale;
      if (!pulled && distance < START) return;
      pulled = true;
      cancelAnimationFrame(frame);
      root.classList.add('is-held');
      draw(0, Math.min(1, hold.turn + Math.max(0, distance) / PULL));
      if (turn < 1) return;
      taken = true;
      hold = null;
      root.classList.remove('is-held');
      part();
    }, { signal });
    const drop = (event) => {
      if (!hold || event.pointerId !== hold.id) return;
      hold = null;
      root.classList.remove('is-held');
      if (pulled) move(0, 0, SETTLE, OUT);
    };
    window.addEventListener('pointerup', drop, { signal });
    window.addEventListener('pointercancel', drop, { signal });

    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    });

    if (root.hasAttribute('data-taken')) {
      taken = true;
      root.classList.add('is-taken', 'is-open');
      draw(1, 0);
    }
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
