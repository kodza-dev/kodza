// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Diagram Steps
// Pins the section, reads how far it has been scrolled and turns that into a step: lights the
// pieces of the SVG marked data-step, changes the text in place through its masks, rolls the
// counter, fills the bar, runs a dot along the link just drawn and traces the step's loops. Fires
// "kodza:step" with { step } (0-based) on the section. Timings are the constants below, the look
// is in the CSS.
(() => {
  const SELECTOR = '[data-kodza-diagram-steps]';
  const SAY_OUT = 420; // the old text leaving, line after line
  const SAY_OUT_STAGGER = 40;
  const SAY_IN = 760; // the new text rising from its mask
  const SAY_IN_DELAY = 140;
  const SAY_IN_STAGGER = 70;
  const SAY_OUT_SHIFT = 28; // px
  const SAY_IN_SHIFT = 36; // px
  const ROLL = 450; // the counter's number rolling
  const DOT = 700; // the dot running along a link: the same as --kz-diagram-steps-draw
  const DOT_RADIUS = 5; // in the SVG's units
  const TRACE = 950; // a loop's dashes tracing themselves, from the box that fails to the one they go back to
  const TRACE_DELAY = 250; // after its box lights
  const TIP = 280; // the arrowhead, once the dashes reach it
  const NOTE = 600; // the loop's note rising while it traces
  const NOTE_SHIFT = 8; // in the SVG's units
  const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const pad = (n) => String(n).padStart(2, '0');
  const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal`, so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    // The still path: the CSS already shows the whole diagram and the steps as a list
    if (reduceMotion || !pace) return;
    const stage = root.querySelector('.kodza-diagram-steps__stage');
    const says = [...root.querySelectorAll('.kodza-diagram-steps__say')];
    const segs = [...root.querySelectorAll('.kodza-diagram-steps__seg')];
    const svg = root.querySelector('.kodza-diagram-steps__svg');
    const num = root.querySelector('.kodza-diagram-steps__num');
    const count = says.length;
    if (!stage || !count) return;
    const stepOf = (el) => parseInt(el.dataset.step, 10);
    const nodes = [...root.querySelectorAll('.kodza-diagram-steps__node[data-step]')];
    const edges = [...root.querySelectorAll('.kodza-diagram-steps__edge[data-step]')];
    const loops = [...root.querySelectorAll('.kodza-diagram-steps__loop[data-step]')];
    edges.forEach((edge) => edge.setAttribute('pathLength', '1'));
    let dot = null;
    if (svg) {
      dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('class', 'kodza-diagram-steps__packet');
      dot.setAttribute('r', DOT_RADIUS);
      svg.append(dot);
    }
    // Each loop's dashes sit under a mask: a solid stroke along the same path, drawn from its start,
    // so the dashes appear as it passes while they keep marching. Ids are made here, none is written
    const ns = 'http://www.w3.org/2000/svg';
    const reveals = loops.map((loop) => {
      const dash = loop.querySelector('.kodza-diagram-steps__dash');
      if (!svg || !dash) return null;
      const view = svg.viewBox.baseVal;
      const mask = document.createElementNS(ns, 'mask');
      const id = `kodza-diagram-steps-${Math.random().toString(36).slice(2, 10)}`;
      mask.id = id;
      mask.setAttribute('maskUnits', 'userSpaceOnUse');
      ['x', 'y', 'width', 'height'].forEach((key) => mask.setAttribute(key, view[key]));
      const reveal = document.createElementNS(ns, 'path');
      reveal.setAttribute('d', dash.getAttribute('d'));
      reveal.setAttribute('pathLength', '1');
      reveal.style.cssText = 'fill: none; stroke: #fff; stroke-width: 8px; stroke-dasharray: 1 1; stroke-dashoffset: 0;';
      mask.append(reveal);
      loop.prepend(mask);
      dash.setAttribute('mask', `url(#${id})`);
      return reveal;
    });
    const trace = (loop, k) => {
      const reveal = reveals[k];
      if (!reveal) return;
      const tip = loop.querySelector('.kodza-diagram-steps__tip');
      const note = loop.querySelector('.kodza-diagram-steps__note');
      const delay = TRACE_DELAY * pace;
      const duration = TRACE * pace;
      [reveal, tip, note].forEach((el) => el?.getAnimations().forEach((a) => a.cancel()));
      reveal.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration, delay, easing: EASE, fill: 'backwards' });
      tip?.animate([{ opacity: 0, transform: 'scale(0.4)' }, { opacity: 1, transform: 'none' }],
        { duration: TIP * pace, delay: delay + duration * 0.88, easing: OUT, fill: 'backwards' });
      // Both keyframes spelt out: with the end left implicit, Chrome shows the note during the delay
      const shown = note && getComputedStyle(note).opacity;
      note?.animate([{ opacity: 0, transform: `translateY(${NOTE_SHIFT}px)` }, { opacity: shown, transform: 'none' }],
        { duration: NOTE * pace, delay: delay + duration * 0.3, easing: OUT, fill: 'backwards' });
    };
    root.style.setProperty('--kz-diagram-steps-count', count);
    root.classList.add('is-live');

    // The counter: the old number leaves upwards (downwards going back), the new one arrives
    const roll = (text, dir) => {
      const old = num?.lastElementChild;
      if (!old || old.textContent === text) return;
      const next = document.createElement('span');
      next.textContent = text;
      num.append(next);
      const timing = { duration: ROLL * pace, easing: EASE };
      old.animate([{ transform: 'none' }, { transform: `translateY(${-dir * 105}%)` }], { ...timing, fill: 'forwards' })
        .finished.then(() => old.remove(), () => {});
      next.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: 'none' }], timing);
    };

    let active = -1;
    // The text: the old lines leave through their mask while the new ones rise from theirs
    const swap = (from, to, instant) => {
      says.forEach((say, k) => say.classList.toggle('is-on', k === to || (k === from && !instant)));
      const out = says[from];
      const inn = says[to];
      if (instant || !out) return;
      const dir = to > from ? 1 : -1;
      [...out.children, ...inn.children].forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
      const gone = [...out.children].map((el, k) => el.animate([
        { transform: 'none', clipPath: 'inset(0 0 0 0)' },
        { transform: `translateY(${-dir * SAY_OUT_SHIFT}px)`, clipPath: dir > 0 ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)' },
      ], { duration: SAY_OUT * pace, delay: k * SAY_OUT_STAGGER * pace, easing: EASE, fill: 'forwards' }));
      [...inn.children].forEach((el, k) => el.animate([
        { transform: `translateY(${dir * SAY_IN_SHIFT}px)`, clipPath: dir > 0 ? 'inset(100% 0 0 0)' : 'inset(0 0 100% 0)' },
        { transform: 'none', clipPath: 'inset(0 0 0 0)' },
      ], { duration: SAY_IN * pace, delay: (SAY_IN_DELAY + k * SAY_IN_STAGGER) * pace, easing: OUT, fill: 'backwards' }));
      Promise.all(gone.map((a) => a.finished)).then(() => {
        if (active === from) return;
        out.classList.remove('is-on');
        gone.forEach((a) => a.cancel());
      }, () => {});
    };

    // The dot runs along the link that was just drawn, then fades at its end
    let travel = 0;
    const run = (edge) => {
      if (!dot || !edge) return;
      const length = edge.getTotalLength();
      const id = ++travel;
      const t0 = performance.now();
      const duration = DOT * pace;
      const frame = (t) => {
        if (id !== travel || signal.aborted) return;
        const k = Math.min(1, (t - t0) / duration);
        const point = edge.getPointAtLength(length * easeInOut(k));
        dot.setAttribute('cx', point.x);
        dot.setAttribute('cy', point.y);
        dot.style.opacity = k < 0.85 ? 1 : (1 - k) / 0.15;
        if (k < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    };

    const set = (index, instant) => {
      if (index === active) return;
      const prev = active;
      active = index;
      const step = index + 1;
      nodes.forEach((node) => {
        const s = stepOf(node);
        const aside = node.classList.contains('kodza-diagram-steps__node--aside');
        node.classList.toggle('is-on', s === step && !aside);
        node.classList.toggle('is-done', s < step || (aside && s === step));
      });
      edges.forEach((edge) => edge.classList.toggle('is-done', stepOf(edge) <= step));
      loops.forEach((loop, k) => {
        const on = stepOf(loop) === step;
        if (on && !instant && !loop.classList.contains('is-on')) trace(loop, k);
        loop.classList.toggle('is-on', on);
      });
      segs.forEach((seg, k) => {
        if (k === index) seg.setAttribute('aria-current', 'step');
        else seg.removeAttribute('aria-current');
      });
      swap(prev, index, instant);
      if (instant) {
        if (num) num.replaceChildren(Object.assign(document.createElement('span'), { textContent: pad(step) }));
      } else {
        roll(pad(step), index > prev ? 1 : -1);
        if (index === prev + 1) {
          travel++;
          edges.filter((edge) => stepOf(edge) === step).forEach(run);
        }
      }
      root.dispatchEvent(new CustomEvent('kodza:step', { detail: { step: index }, bubbles: true }));
    };

    // How far the pinned stage has travelled through the section, from 0 to 1
    const progress = () => {
      const box = root.getBoundingClientRect();
      const span = box.height - stage.getBoundingClientRect().height;
      return span > 0 ? Math.min(1, Math.max(0, -box.top / span)) : 0;
    };
    let ticking = false;
    const pick = (instant) => {
      ticking = false;
      if (signal.aborted) return;
      const p = progress() * count;
      segs.forEach((seg, k) => seg.style.setProperty('--kz-fill', Math.min(1, Math.max(0, p - k))));
      set(Math.min(count - 1, Math.floor(p)), instant === true);
    };
    const tick = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(pick);
    };

    // A segment scrolls to the middle of its step
    segs.forEach((seg, k) => seg.addEventListener('click', () => {
      const box = root.getBoundingClientRect();
      const span = box.height - stage.getBoundingClientRect().height;
      const top = window.scrollY + box.top + span * ((k + 0.5) / count);
      window.scrollTo({ top, behavior: 'smooth' });
    }, { signal }));

    window.addEventListener('scroll', tick, { passive: true, signal });
    window.addEventListener('resize', tick, { signal });
    pick(true);
    // Transitions start once the first state is drawn, so nothing animates on load
    requestAnimationFrame(() => requestAnimationFrame(() => !signal.aborted && root.classList.add('is-settled')));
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
