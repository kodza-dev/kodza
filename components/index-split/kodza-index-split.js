// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Index Split
// The list splits open at the row you pick: the rows above leave by the top, the rows below by the
// bottom, the row's thumbnail grows into the cover and its name travels to the cover title. Close
// or Escape plays the same moves backwards. The timings are the constants below; the cover shows
// the file of the thumbnail, so give the thumbnail one big enough for the cover (1400 px wide in
// the demo).
(() => {
  const SELECTOR = '[data-kodza-index-split]';
  // Durations in ms at --kz-motion-scale 1; the other timings are shares of DURATION
  const DURATION = 1100; // the whole split: the cover growing, the title travelling
  const ROWS = 0.86; // the rows leaving
  const ROW_STEP = 40; // ms between two rows, the nearest one leaves first
  const LABELS = 0.3; // the number, kind and place of the picked row fading out
  const RISE_AT = 0.5; // when the words of the cover start to rise
  const RISE = 0.6; // how long each one rises
  const RISE_STEP = 60; // ms between two of them
  const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)'; // the split
  const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)'; // the words and the labels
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
    const time = (ms) => (still ? 0 : ms * pace);
    const part = (name) => root.querySelector(`.kodza-index-split__${name}`);
    const stage = part('stage');
    const list = part('list');
    const cover = part('cover');
    const clip = part('clip');
    const title = part('title');
    if (!stage || !list || !cover || !clip || !title) return;
    const head = part('head');
    const veil = part('veil');
    const meta = part('cover-meta');
    const text = part('cover-text');
    const close = part('close');
    const items = [...list.children].filter((el) => el.classList.contains('kodza-index-split__item'));
    const rowOf = (item) => item.querySelector('.kodza-index-split__row');
    const words = [...cover.querySelectorAll('.kodza-index-split__in')];
    const picture = document.createElement('img');
    picture.className = 'kodza-index-split__picture';
    picture.alt = '';
    clip.prepend(picture);
    let picked = -1;
    let phase = 'shut'; // shut, opening, open, closing
    let anims = [];

    // Where things are, in the stage's own pixels: a parent scaled by transform (a theme, the
    // catalogue thumbnail) must not shift the moves
    const measure = (i) => {
      const item = items[i];
      const row = rowOf(item);
      const name = row.querySelector('.kodza-index-split__name');
      const box = row.querySelector('.kodza-index-split__thumb');
      const shot = box?.querySelector('img');
      const S = stage.getBoundingClientRect();
      const k = S.width / stage.offsetWidth || 1;
      const local = (el) => {
        const r = el.getBoundingClientRect();
        const left = (r.left - S.left) / k - stage.clientLeft;
        const top = (r.top - S.top) / k - stage.clientTop;
        const width = r.width / k;
        const height = r.height / k;
        return { left, top, width, height, right: left + width, bottom: top + height, cx: left + width / 2, cy: top + height / 2 };
      };
      const nameStyle = getComputedStyle(name);
      const titleStyle = getComputedStyle(title);
      const fs = parseFloat(nameStyle.fontSize);
      const fb = parseFloat(titleStyle.fontSize);
      return {
        i,
        W: stage.clientWidth,
        H: stage.clientHeight,
        at: local(item), // the picked row never moves, so it can be read even while open
        name: local(name),
        title: local(title),
        box: box ? local(box) : null,
        shot: shot ? local(shot) : null, // the picture as shown, zoomed by the hover or not
        iw: shot?.naturalWidth || +shot?.getAttribute('width') || 4,
        ih: shot?.naturalHeight || +shot?.getAttribute('height') || 3,
        radius: box ? parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0 : 0,
        fs,
        fb,
        lhN: parseFloat(nameStyle.lineHeight) || fs * 1.2,
        lhT: parseFloat(titleStyle.lineHeight) || fb,
        nameColor: nameStyle.color,
        titleColor: titleStyle.color,
      };
    };

    // Every move of the split, from the list to the cover
    const build = (m) => {
      const steps = [];
      const add = (el, frames, duration, delay = 0, easing = EASE) => {
        if (el) steps.push({ el, frames, duration: time(duration), delay: time(delay), easing });
      };
      const { W, H, box, shot } = m;
      if (box) {
        add(clip, [
          { clipPath: `inset(${box.top}px ${W - box.right}px ${H - box.bottom}px ${box.left}px round ${m.radius}px)` },
          { clipPath: 'inset(0px 0px 0px 0px round 0px)' },
        ], DURATION);
      }
      if (shot) {
        // The cover picture is the whole image, centred and big enough to fill the stage; it
        // starts at the size and place the thumbnail shows it
        const full = Math.max(W, (H * m.iw) / m.ih);
        const s = (Math.max(shot.width / m.iw, shot.height / m.ih) * m.iw) / full;
        add(picture, [
          { transform: `translate(${shot.cx - W / 2}px, ${shot.cy - H / 2}px) scale(${s})` },
          { transform: 'none' },
        ], DURATION);
      }
      add(veil, [{ opacity: 0 }, { opacity: 1 }], DURATION);
      // The title starts on the row's name: same size, same baseline, same colour
      const scale = m.fs / m.fb;
      const tx = m.name.left - m.title.left;
      const ty = m.name.top + (m.lhN - m.fs) / 2 - m.title.top - ((m.lhT - m.fb) / 2) * scale;
      add(title, [
        { transform: `translate(${tx}px, ${ty}px) scale(${scale})`, color: m.nameColor },
        { transform: 'none', color: m.titleColor },
      ], DURATION);
      const up = m.at.top;
      const down = H - m.at.bottom;
      add(head, [{ transform: 'none' }, { transform: `translateY(${-up}px)` }], DURATION * ROWS, m.i * ROW_STEP);
      items.forEach((item, j) => {
        if (j === m.i) return;
        const shift = j < m.i ? -up : down;
        add(item, [{ transform: 'none' }, { transform: `translateY(${shift}px)` }], DURATION * ROWS, (Math.abs(j - m.i) - 1) * ROW_STEP);
      });
      items[m.i].querySelectorAll('.kodza-index-split__num, .kodza-index-split__kind, .kodza-index-split__place').forEach((el) => {
        add(el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }], DURATION * LABELS, 0, OUT);
      });
      words.forEach((el, n) => {
        add(el, [{ transform: 'translateY(calc(100% + 8px))' }, { transform: 'none' }], DURATION * RISE, DURATION * RISE_AT + n * RISE_STEP, OUT);
      });
      return steps;
    };

    // All moves end together (endDelay), so reverse() rewinds the split exactly
    const run = (steps) => {
      const end = Math.max(0, ...steps.map((s) => s.delay + s.duration));
      return steps.map(({ el, frames, duration, delay, easing }) => el.animate(frames, { duration, delay, easing, fill: 'both', endDelay: end - delay - duration }));
    };

    const open = async (i, byKey) => {
      if (phase !== 'shut') return;
      phase = 'opening';
      picked = i;
      const item = items[i];
      const row = rowOf(item);
      const shot = row.querySelector('.kodza-index-split__thumb img');
      const detail = item.querySelector('.kodza-index-split__detail');
      const copies = (nodes) => [...nodes].map((node) => node.cloneNode(true));
      title.textContent = row.querySelector('.kodza-index-split__name')?.textContent.trim() || '';
      meta?.replaceChildren(...copies(detail?.querySelector('.kodza-index-split__meta')?.childNodes || []));
      text?.replaceChildren(...copies(detail?.querySelectorAll('.kodza-index-split__text') || []));
      if (shot) {
        picture.src = shot.currentSrc || shot.src;
        picture.alt = shot.alt;
        picture.style.setProperty('--kz-index-split-ratio', (shot.naturalWidth || +shot.getAttribute('width') || 4) / (shot.naturalHeight || +shot.getAttribute('height') || 3));
        // Decoded before the first frame, or the cover would start empty
        await picture.decode().catch(() => {});
        if (signal.aborted || phase !== 'opening') return;
      }
      cover.setAttribute('aria-label', title.textContent);
      cover.hidden = false;
      const m = measure(i); // before is-open: the row as the visitor sees it, hovered or focused
      root.classList.add('is-open');
      item.classList.add('is-open');
      anims = run(build(m));
      list.inert = true;
      row.setAttribute('aria-expanded', 'true');
      (byKey && close ? close : cover).focus({ preventScroll: true });
      Promise.all(anims.map((a) => a.finished)).then(() => {
        if (phase === 'opening') phase = 'open';
      }, () => {});
    };

    const shut = () => {
      if (phase !== 'opening' && phase !== 'open') return;
      // Open, the stage may have changed size since: the way back is measured again
      if (phase === 'open') {
        const steps = build(measure(picked));
        anims.forEach((a, n) => a.effect.setKeyframes(steps[n].frames));
      }
      phase = 'closing';
      anims.forEach((a) => a.reverse());
      Promise.all(anims.map((a) => a.finished)).then(() => {
        if (phase !== 'closing') return;
        const item = items[picked];
        const row = rowOf(item);
        const lost = cover.contains(document.activeElement) || document.activeElement === document.body;
        anims.forEach((a) => a.cancel());
        anims = [];
        cover.hidden = true;
        root.classList.remove('is-open');
        item.classList.remove('is-open');
        list.inert = false;
        row.setAttribute('aria-expanded', 'false');
        if (lost) row.focus({ preventScroll: true });
        phase = 'shut';
      }, () => {});
    };

    items.forEach((item, i) => {
      rowOf(item)?.addEventListener('click', (event) => open(i, event.detail === 0), { signal });
    });
    close?.addEventListener('click', shut, { signal });
    root.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || (phase !== 'open' && phase !== 'opening')) return;
      event.preventDefault();
      shut();
    }, { signal });
    signal.addEventListener('abort', () => anims.forEach((a) => a.cancel()), { once: true });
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
