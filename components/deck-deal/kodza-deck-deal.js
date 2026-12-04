// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Deck Deal
// Lays the pictures out as a fanned deck, deals them onto the grid on a click and gathers them back.
// The timings and the shape of the deck are the constants below; the look is in the CSS variables.
(() => {
  const SELECTOR = '[data-kodza-deck-deal]';
  // The deal, in ms: the deck glides to the last place of the grid while the first card leaves it,
  // then one card every `stagger`, each flight lasting `fly`; a caption rises over `caption` once
  // its card is down
  const DEAL = { glide: 520, first: 380, stagger: 165, fly: 560, caption: 420 };
  // The way back: the captions drop, the cards fly home from the last one dealt, the deck glides back
  const GATHER = { caption: 260, captionStagger: 22, first: 140, stagger: 95, fly: 480, glideAt: 1060, glide: 540 };
  const FAN = 3.4; // degrees between two cards of the deck
  const SPREAD = 18; // px between two cards of the deck
  const SPREAD_NARROW = 14; // the same on a narrow table
  const NARROW = 560; // px: below this, the table has two columns and no captions
  const HOVER_EASE = 70; // ms: how fast the deck opens under the mouse
  const WORDS = {
    count: '{on} / {all} on the table', // {on}: cards on the grid, {all}: cards in the deck
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (t) => t * t * (3 - 2 * t);
  const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const outQuart = (t) => 1 - Math.pow(1 - t, 4);
  const outCubic = (t) => 1 - Math.pow(1 - t, 3);
  const SLOT = { x: 0, y: 0, r: 0, s: 1 };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const area = root.querySelector('.kodza-deck-deal__area');
    const grid = root.querySelector('.kodza-deck-deal__grid');
    const go = root.querySelector('.kodza-deck-deal__go');
    const count = root.querySelector('.kodza-deck-deal__count');
    const hint = root.querySelector('.kodza-deck-deal__hint');
    if (!area || !grid || !go) return;
    const items = [...grid.children];
    const cards = items.map((li) => li.querySelector('.kodza-deck-deal__card'));
    if (items.length < 2 || cards.some((card) => !card)) return;
    const caps = items.map((li) => li.querySelector('.kodza-deck-deal__cap-in'));
    const words = [...go.querySelectorAll('.kodza-deck-deal__word')];
    const n = items.length;
    const last = n - 1;
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const counted = (on) => word('count').replace('{on}', on).replace('{all}', n);

    // Still: the pictures stay on the table as written, captions shown, no deck and no button
    if (still) {
      if (count) count.textContent = counted(n);
      return;
    }

    const lastLand = DEAL.first + (last - 1) * DEAL.stagger + DEAL.fly;
    const lastCaption = lastLand - DEAL.fly * 0.45 + 120;
    const dealEnd = lastCaption + DEAL.caption;
    const gatherEnd = GATHER.glideAt + GATHER.glide;
    let geo = null;
    let phase = 'rest';
    let want = 'rest';
    let start = 0;
    let hover = 0;
    let hovering = false;
    let dirty = true;
    let shown = '';
    let raf = 0;
    let prev = 0;

    // A wide table has a set height and the grid shrinks to fit it; a narrow one fills its width
    // with two columns and grows as tall as its rows. Then the deck is set in the middle, as large
    // as the table allows; every position is taken from the grid places, in layout pixels (a
    // parent scaled by transform does not shift them)
    function measure() {
      const W = area.clientWidth;
      const narrow = W < NARROW;
      const cols = narrow ? 2 : 4;
      const rows = Math.ceil(n / cols);
      const gx = narrow ? 10 : 16;
      const gy = narrow ? 10 : 28;
      const capH = narrow ? 0 : 46;
      root.classList.toggle('is-narrow', narrow);
      const across = (W - (cols - 1) * gx) / cols;
      const cw = Math.max(40, Math.floor(narrow
        ? across
        : Math.min(across, (area.clientHeight - 24 - rows * capH - (rows - 1) * gy) / rows / 1.25)));
      grid.style.setProperty('--kz-deck-deal-cols', cols);
      grid.style.setProperty('--kz-deck-deal-cw', `${cw}px`);
      grid.style.setProperty('--kz-deck-deal-gx', `${gx}px`);
      grid.style.setProperty('--kz-deck-deal-gy', `${gy}px`);
      const H = area.clientHeight;
      const A = area.getBoundingClientRect();
      const k = A.width / area.offsetWidth || 1;
      const centers = items.map((li) => {
        const r = li.getBoundingClientRect();
        return { x: (r.left - A.left) / k + cw / 2, y: (r.top - A.top) / k + (cw * 1.25) / 2 };
      });
      const spread = narrow ? SPREAD_NARROW : SPREAD;
      const half = last / 2;
      const rad = (rel) => (rel * FAN * Math.PI) / 180;
      const fit = (W / 2 - 12 - half * spread) / ((cw / 2) * (Math.cos(rad(half)) + 1.25 * Math.sin(rad(half))));
      const s0 = clamp(Math.min((H * 0.6) / (cw * 1.25), fit), 1, 1.9);
      let low = 0;
      let high = 0;
      for (let i = 0; i < n; i++) {
        const rel = last - i - half;
        const reach = ((cw * s0) / 2) * Math.abs(Math.sin(rad(rel))) + ((cw * 1.25 * s0) / 2) * Math.cos(rad(rel));
        low = Math.max(low, rel * rel * 1.6 + reach);
        high = Math.max(high, reach - rel * rel * 1.6);
      }
      const ay = H / 2 - (low + 30 - high) / 2;
      geo = { ax: W / 2, ay, centers, s0, spread };
      if (hint) hint.style.top = `${(ay + low + 18).toFixed(1)}px`;
      dirty = true;
    }

    // The deck on its way from the middle of the table (g = 0) to the last place of the grid (g = 1)
    function deckAt(g) {
      const c = geo.centers[last];
      return { x: geo.ax + (c.x - geo.ax) * g, y: geo.ay + (c.y - geo.ay) * g, s: geo.s0 + (1 - geo.s0) * g, fan: 1 - g };
    }

    // Card i in the deck, relative to its own place in the grid: fanned while the deck is open,
    // squared into a pile as it closes, the top card lifted a little under the mouse
    function inDeck(i, d) {
      const c = geo.centers[i];
      const rel = last - i - last / 2;
      const open = d.fan * (1 + 0.12 * hover);
      return {
        x: d.x - c.x + rel * geo.spread * open,
        y: d.y - c.y + rel * rel * 1.6 * d.fan - ((last - i) * 2 * (1 - d.fan) + (i === 0 ? 14 * hover : 0)) * d.s,
        r: rel * FAN * open - (i === 0 ? 2 * hover : 0),
        s: d.s,
      };
    }

    // A flight from a to b: a small arc up, a tilt towards where it goes, a touch larger mid-air
    function fly(a, b, e) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const arc = Math.sin(Math.PI * e);
      const tilt = clamp(dx * 0.012, -6, 6);
      return {
        x: a.x + dx * e,
        y: a.y + dy * e - Math.min(Math.hypot(dx, dy) * 0.07, 28) * arc,
        r: a.r + (b.r - a.r) * e + tilt * arc,
        s: (a.s + (b.s - a.s) * e) * (1 + 0.04 * arc),
        arc,
      };
    }

    function place(i, p, lift, z) {
      const card = cards[i];
      card.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) rotate(${p.r.toFixed(3)}deg) scale(${p.s.toFixed(4)})`;
      card.style.setProperty('--kz-deck-deal-lift', lift.toFixed(3));
      card.style.zIndex = String(z);
    }

    function caption(i, v) {
      if (caps[i]) caps[i].style.transform = `translateY(${((1 - v) * 105).toFixed(2)}%)`;
    }

    // Cards leave the top of the deck in reading order, so a card in the air never passes over one
    // already down; the last one stays in the deck, which lands on its place
    function renderDeal(ms) {
      const d = deckAt(inOut(clamp(ms / DEAL.glide)));
      let landed = 0;
      for (let i = 0; i < last; i++) {
        const leave = DEAL.first + i * DEAL.stagger;
        const x = clamp((ms - leave) / DEAL.fly);
        if (x <= 0) place(i, inDeck(i, d), 0.4, 10 + n - i);
        else if (x >= 1) {
          place(i, SLOT, 0, 1);
          landed++;
        } else {
          const e = outQuart(x);
          const f = fly(inDeck(i, d), SLOT, e);
          place(i, f, 0.4 * (1 - e) + 0.6 * f.arc, 40 + i);
        }
        caption(i, outCubic(clamp((ms - leave - DEAL.fly * 0.55) / DEAL.caption)));
      }
      const settle = smooth(clamp((ms - lastLand + 160) / 320));
      place(last, inDeck(last, d), 0.4 * (1 - settle), settle >= 1 ? 1 : 10 + n - last);
      if (settle >= 1) landed++;
      caption(last, outCubic(clamp((ms - lastCaption) / DEAL.caption)));
      return landed;
    }

    function renderGather(ms) {
      const d = deckAt(1 - inOut(clamp((ms - GATHER.glideAt) / GATHER.glide)));
      let onTable = 0;
      for (let i = 0; i < last; i++) {
        const leave = GATHER.first + (last - 1 - i) * GATHER.stagger;
        const x = clamp((ms - leave) / GATHER.fly);
        if (x <= 0) {
          place(i, SLOT, 0, 1);
          onTable++;
        } else if (x >= 1) place(i, inDeck(i, d), 0.4, 10 + n - i);
        else {
          const e = outCubic(x);
          const f = fly(SLOT, inDeck(i, d), e);
          place(i, f, 0.4 * e + 0.6 * f.arc, 40 + n - i);
        }
        caption(i, 1 - smooth(clamp((ms - (last - i) * GATHER.captionStagger) / GATHER.caption)));
      }
      place(last, inDeck(last, d), 0.4 * smooth(clamp(ms / 240)), 10 + n - last);
      if (ms < GATHER.glideAt) onTable++;
      caption(last, 1 - smooth(clamp(ms / GATHER.caption)));
      return onTable;
    }

    function render(now) {
      const ms = (now - start) / pace;
      let landed;
      if (phase === 'deal') landed = renderDeal(ms);
      else if (phase === 'gather') landed = renderGather(ms);
      else landed = renderDeal(phase === 'out' ? dealEnd : 0);
      const text = counted(landed);
      if (count && text !== shown) count.textContent = shown = text;
    }

    const moving = () => phase === 'deal' || phase === 'gather';
    const aim = () => (hovering && phase === 'rest' ? 1 : 0);
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    function frame(now) {
      raf = 0;
      const dt = prev ? Math.min(now - prev, 64) : 16;
      prev = now;
      const target = aim();
      if (hover !== target) {
        hover = Math.abs(target - hover) < 0.002 ? target : hover + (target - hover) * (1 - Math.exp(-dt / (HOVER_EASE * pace)));
        dirty = true;
      }
      if (moving()) {
        dirty = true;
        if ((now - start) / pace >= (phase === 'deal' ? dealEnd : gatherEnd)) {
          phase = phase === 'deal' ? 'out' : 'rest';
          root.classList.toggle('is-rest', phase === 'rest');
          if (phase !== want) begin(want === 'out' ? 'deal' : 'gather', now);
        }
      }
      if (dirty) {
        dirty = false;
        render(now);
      }
      if (moving() || hover !== aim()) wake();
      else prev = 0;
    }

    function begin(next, now) {
      phase = next;
      start = now;
      root.classList.remove('is-rest');
      dirty = true;
      wake();
    }

    // A click while the cards move is kept: the way back starts as soon as this one ends
    function toggle() {
      want = want === 'rest' ? 'out' : 'rest';
      root.classList.toggle('is-out', want === 'out');
      if (words[1]) {
        words[0].setAttribute('aria-hidden', String(want === 'out'));
        words[1].setAttribute('aria-hidden', String(want !== 'out'));
      }
      if (phase === 'rest' && want === 'out') begin('deal', performance.now());
      else if (phase === 'out' && want === 'rest') begin('gather', performance.now());
    }

    root.classList.add('is-live', 'is-rest');
    go.hidden = false;
    if (hint) hint.hidden = false;
    measure();
    render(0);

    go.addEventListener('click', toggle, { signal });
    area.addEventListener('click', (event) => {
      if (phase === 'rest' && event.target.closest('.kodza-deck-deal__card')) toggle();
    }, { signal });
    // The deck opens under a mouse only: a finger would leave it open after the tap
    area.addEventListener('pointermove', (event) => {
      const over = event.pointerType === 'mouse' && !!event.target.closest('.kodza-deck-deal__card');
      if (over === hovering) return;
      hovering = over;
      wake();
    }, { signal });
    area.addEventListener('pointerleave', () => {
      hovering = false;
      wake();
    }, { signal });

    const resized = new ResizeObserver(() => {
      measure();
      wake();
    });
    resized.observe(area);
    signal.addEventListener('abort', () => {
      resized.disconnect();
      cancelAnimationFrame(raf);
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
