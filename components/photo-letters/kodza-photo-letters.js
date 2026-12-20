// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Photo Letters
// A name set across the width, one link per letter. The letter you point at, tab to or touch rises
// out of its cell and the project's photo is revealed in its place from the bottom up, cut to the
// letter's own size; move on and the photo leaves through the top while the letter comes back from
// below. Caught halfway, a move turns back from where it is, so running a finger or the mouse
// along the word never jumps. On a touch screen the first tap shows the photo and the second
// follows the link. The caption under the name rolls to the project's data-caption. The script
// sets the size that fills the width (the name keeps a plain size without it). The timings are the
// constants below; the hint shown on touch screens is set with data-text-touch on the root.
(() => {
  const SELECTOR = '.kodza-photo-letters';
  const WORDS = {
    touch: 'Tap a letter', // the hint on a touch screen, in place of the one in the HTML
  };
  const SPARE = 0.06; // the room left between the letters, as a share of the name's width
  const SWAP = 560; // ms, a letter giving way to its photo, or coming back
  const ROLL = 420; // ms, the caption rolling to the next one
  const EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const ARRIVE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover)');
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  const HIDDEN = 'inset(100% 0% 0% 0%)';
  const GONE = 'inset(0% 0% 100% 0%)';
  const SHOWN = 'inset(0% 0% 0% 0%)';

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, the observer stops on its 'abort'
  // event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const word = root.querySelector('.kodza-photo-letters__word');
    const letters = [...root.querySelectorAll('.kodza-photo-letters__letter')];
    const caption = root.querySelector('.kodza-photo-letters__caption');
    const hint = root.querySelector('.kodza-photo-letters__hint');
    if (!word || !letters.length) return;
    const text = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const pace = paceOf(root);
    const still = reduceMotion || !pace;
    const rest = caption ? caption.textContent.trim() : '';
    const ctx = document.createElement('canvas').getContext('2d');
    let active = null;

    root.classList.add('is-set');
    if (hint && !canHover.matches) hint.textContent = text('touch');

    const layout = () => {
      const cs = getComputedStyle(word);
      const font = (size) => `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
      const glyphs = letters.map((l) => l.querySelector('.kodza-photo-letters__glyph'));
      ctx.font = font(100);
      const widths = glyphs.map((g) => ctx.measureText(g.textContent).width);
      const total = widths.reduce((a, b) => a + b, 0);
      if (!total || !word.clientWidth) return;
      const size = (100 * word.clientWidth) / (total * (1 + SPARE));
      word.style.fontSize = size + 'px';
      ctx.font = font(size);
      const m = ctx.measureText(glyphs.map((g) => g.textContent).join(''));
      // The glyph sits in a line box of its own size (line-height 1): its baseline is half the
      // leftover space plus the ascent, and the cell keeps only the capitals, baseline to top
      const baseline = (size - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      const capH = m.actualBoundingBoxAscent;
      letters.forEach((l, i) => {
        l.style.width = (widths[i] * size) / 100 + 'px';
        l.style.height = capH + 'px';
        glyphs[i].style.top = -(baseline - capH) + 'px';
      });
    };

    // Each move starts from where the element is now, so a quick pass over the word never jumps
    const go = (el, to, duration = SWAP) => {
      const cs = getComputedStyle(el);
      const from = {};
      Object.keys(to).forEach((k) => { from[k] = cs[k]; });
      el.getAnimations().forEach((a) => a.cancel());
      Object.assign(el.style, to);
      if (still) return null;
      return el.animate([from, to], { duration: duration * pace, easing: EASE });
    };

    // The letter travels exactly the height of its cell, so its edge stays on the photo's edge
    const shift = (l, dir) => `translateY(${dir * l.offsetHeight}px)`;
    const parts = (l) => [l.querySelector('.kodza-photo-letters__glyph'), l.querySelector('.kodza-photo-letters__photo')];

    const open = (l) => {
      const [glyph, photo] = parts(l);
      if (l.dataset.state === 'leaving') {
        // Caught while closing: the photo comes back down and the letter sinks again
        go(glyph, { transform: shift(l, 1) });
      } else {
        if (photo.style.clipPath === GONE) photo.style.clipPath = HIDDEN;
        go(glyph, { transform: shift(l, -1) });
      }
      go(photo, { clipPath: SHOWN });
      l.dataset.state = 'open';
    };

    const close = (l) => {
      const [glyph, photo] = parts(l);
      const shown = l.dataset.state === 'open' && !photo.getAnimations().length;
      if (shown && !still) {
        // All the way open: the photo leaves upward and the letter comes back from below
        l.dataset.state = 'leaving';
        glyph.style.transform = shift(l, 1);
        go(glyph, { transform: 'translateY(0px)' });
        const a = go(photo, { clipPath: GONE });
        a.addEventListener('finish', () => {
          if (l.dataset.state !== 'leaving') return;
          photo.style.clipPath = HIDDEN;
          delete l.dataset.state;
        }, { signal });
      } else {
        // Caught halfway in: it goes back the way it came
        go(glyph, { transform: 'translateY(0px)' });
        go(photo, { clipPath: HIDDEN });
        delete l.dataset.state;
      }
    };

    // The old caption goes up while the new one comes in from below, in the same grid cell; one
    // still on its way out when the next one comes is dropped, so a sweep across the name never
    // stacks them
    const roll = (line) => {
      if (!caption) return;
      [...caption.children].filter((s) => s.dataset.out !== undefined).forEach((s) => s.remove());
      const current = caption.lastElementChild;
      if (current && current.textContent === line) return;
      const next = document.createElement('span');
      next.textContent = line;
      if (still || !current) {
        caption.replaceChildren(next);
        return;
      }
      caption.append(next);
      current.dataset.out = '';
      const opts = { duration: ROLL * pace, easing: ARRIVE };
      const from = getComputedStyle(current).transform;
      current.getAnimations().forEach((a) => a.cancel());
      current.style.transform = 'translateY(-110%)';
      current.animate([{ transform: from }, { transform: 'translateY(-110%)' }], opts)
        .addEventListener('finish', () => current.remove(), { signal });
      next.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], opts);
    };

    const pick = (l) => {
      if (l === active) return;
      if (active) close(active);
      active = l;
      if (l) open(l);
      roll(l ? l.dataset.caption || '' : rest);
    };

    letters.forEach((l) => {
      parts(l)[1].style.clipPath = HIDDEN;
      l.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(l); }, { signal });
      l.addEventListener('focus', () => pick(l), { signal });
      l.addEventListener('blur', () => { if (active === l) pick(null); }, { signal });
    });

    // The gaps between the letters keep the last photo: the mouse lets go when it leaves the name
    word.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !word.contains(document.activeElement)) pick(null); }, { signal });

    // On a touch screen the first tap shows the photo, the second one follows the link
    let tapped = null;
    word.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      const l = e.target.closest('.kodza-photo-letters__letter');
      tapped = l && l === active ? l : null;
      if (l) pick(l);
    }, { signal });
    word.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' || !e.buttons) return;
      const l = document.elementFromPoint(e.clientX, e.clientY)?.closest('.kodza-photo-letters__letter');
      if (l && word.contains(l)) pick(l);
    }, { signal });
    word.addEventListener('click', (e) => {
      const l = e.target.closest('.kodza-photo-letters__letter');
      if (l && e.pointerType && e.pointerType !== 'mouse' && tapped !== l) e.preventDefault();
    }, { signal });
    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' && active && !word.contains(e.target)) pick(null);
    }, { signal });
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && active) pick(null);
    }, { signal });

    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(word);
    if (document.fonts) document.fonts.ready.then(() => { if (!signal.aborted) layout(); });
    signal.addEventListener('abort', () => ro.disconnect());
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
