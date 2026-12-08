// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Expanding Preview Grid
// A grid of projects where a click opens the project under its row: the card unrolls from its top
// edge, a notch points at the picture, and what comes after (the next rows, then the page under the
// grid) slides down with it. The layout is set once, in its final state, and only clip-path and
// translate move after that. The settings are the constants below.
(() => {
  const SELECTOR = '.kodza-preview-grid';
  const OPEN = 750; // the card unrolling and the rows below sliding down (ms)
  const CLOSE = 600; // the card rolling back up
  const SWAP = 700; // the card taking the height of the next project in the same row
  const SLIDE = 56; // how far the old project slides out and the new one in, on a swap (px)
  const RISE = 800; // the title rising from behind its line
  const LOAD = 250; // the longest wait for a picture to decode before opening anyway (ms, not motion)
  const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
  const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const WORDS = {
    close: 'Close preview', // data-text-close
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // The ease of the card, solved for the scroll that follows it
  const curve = (x1, y1, x2, y2) => {
    const at = (a, b, t) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
    const slope = (a, b, t) => 3 * (1 - 3 * b + 3 * a) * t * t + 2 * (3 * b - 6 * a) * t + 3 * a;
    return (x) => {
      let t = x;
      for (let n = 0; n < 8; n++) {
        const s = slope(x1, x2, t);
        if (!s) break;
        t -= (at(x1, x2, t) - x) / s;
      }
      return at(y1, y2, Math.min(1, Math.max(0, t)));
    };
  };
  const ease = curve(0.76, 0, 0.24, 1);

  function mount(root, signal) {
    const grid = root.querySelector('.kodza-preview-grid__grid');
    if (!grid) return;
    const items = [...grid.children].filter((li) => li.querySelector('.kodza-preview-grid__thumb') && li.querySelector('.kodza-preview-grid__detail'));
    if (!items.length) return;
    const thumbs = items.map((li) => li.querySelector('.kodza-preview-grid__thumb'));
    const details = items.map((li) => li.querySelector('.kodza-preview-grid__detail'));
    const pace = paceOf(root);
    const still = reduceMotion || !pace;
    const ms = (t) => t * pace;
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];

    const make = (tag, name) => {
      const el = document.createElement(tag);
      if (name) el.className = `kodza-preview-grid__${name}`;
      return el;
    };
    const panel = make('li', 'panel');
    const clip = make('div', 'clip');
    const inner = make('div', 'inner');
    const close = make('button', 'close');
    const stage = make('div', 'stage');
    close.type = 'button';
    close.setAttribute('aria-label', word('close'));
    close.innerHTML = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12"/></svg>';
    inner.append(close, stage);
    clip.append(inner);
    panel.append(clip);
    panel.hidden = true;
    grid.append(panel);

    thumbs.forEach((thumb) => {
      thumb.setAttribute('role', 'button');
      thumb.setAttribute('aria-expanded', 'false');
    });

    let open = -1;
    let busy = false;
    let frame = 0;
    const running = new Set();
    const keep = (anim) => {
      running.add(anim);
      anim.finished.catch(() => {}).then(() => running.delete(anim));
      return anim;
    };
    const wait = (t) => new Promise((done) => {
      const timer = setTimeout(done, t);
      signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
    });
    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frame);
      running.forEach((anim) => anim.cancel());
    }, { once: true });

    // The project's card: its picture (the thumbnail's, or one of its own) and its detail, the title
    // in a mask it rises from
    const view = (i) => {
      const v = make('div', 'view');
      const pic = make('div', 'pic');
      const img = (details[i].querySelector('img') || thumbs[i].querySelector('img'))?.cloneNode();
      if (img) {
        img.loading = 'eager';
        pic.append(img);
      }
      const body = make('div', 'body');
      [...details[i].children].forEach((el) => body.append(el.cloneNode(true)));
      body.querySelectorAll('img').forEach((el) => el === img || el.remove());
      const heading = body.querySelector('.kodza-preview-grid__heading');
      if (heading) {
        const mask = make('span', 'mask');
        const line = make('span');
        line.append(...heading.childNodes);
        mask.append(line);
        heading.append(mask);
      }
      v.append(pic, body);
      return v;
    };
    const ready = (v) => {
      const img = v.querySelector('img');
      return Promise.race([img ? img.decode().catch(() => {}) : null, wait(LOAD)]);
    };

    // The last project on the row of project i: the card goes right after it
    const rowEnd = (i) => {
      let j = i;
      while (items[j + 1] && items[j + 1].offsetTop === items[i].offsetTop) j++;
      return j;
    };
    // The notch under the middle of the picture, in the grid's own pixels when a parent scales it
    const notch = (i, instant) => {
      const scale = grid.getBoundingClientRect().width / grid.offsetWidth || 1;
      const t = thumbs[i].getBoundingClientRect();
      const r = inner.getBoundingClientRect();
      if (instant) inner.classList.add('is-instant');
      inner.style.setProperty('--kz-preview-grid-x', `${(t.left + t.width / 2 - r.left) / scale}px`);
      if (instant) {
        void inner.offsetWidth;
        inner.classList.remove('is-instant');
      }
    };
    const mark = (i) => {
      thumbs.forEach((thumb, j) => thumb.setAttribute('aria-expanded', String(j === i)));
      grid.classList.toggle('is-open', i >= 0);
    };

    // What comes after the card moves by translate: the projects of the next rows, and the page under
    // the grid through the root's own bottom margin, which stays inside the component. The margin
    // costs a layout a frame, so it only moves when the page under the grid is on screen during the
    // gesture (top is the lowest the grid's bottom gets, in the viewport); otherwise the page takes
    // its new place at once, out of sight
    const after = () => {
      const list = [];
      for (let el = panel.nextElementSibling; el; el = el.nextElementSibling) list.push(el);
      return list;
    };
    const glide = (from, to, duration, fill, top) => [
      ...after().map((el) => keep(el.animate([{ translate: `0 ${from}px` }, { translate: `0 ${to}px` }], { duration, easing: EASE, fill }))),
      ...(top < window.innerHeight ? [keep(root.animate([{ marginBottom: `${from}px` }, { marginBottom: `${to}px` }], { duration, easing: EASE, fill }))] : []),
    ];
    const cut = (from, to, duration, fill) => keep(clip.animate([{ clipPath: `inset(0 0 ${from}px 0)` }, { clipPath: `inset(0 0 ${to}px 0)` }], { duration, easing: EASE, fill }));
    const rise = (el, delay, duration) => {
      if (el) keep(el.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration, delay, easing: OUT, fill: 'backwards' }));
    };

    // The page scrolls, on the card's own curve, until the card is in view; a wheel or a finger stops it
    const reveal = (duration) => {
      const r = panel.getBoundingClientRect();
      const height = window.innerHeight;
      if (r.bottom <= height) return 0;
      const by = r.height > height ? r.top : r.bottom - height;
      const y0 = window.scrollY;
      if (still) {
        window.scrollTo({ top: y0 + by, behavior: 'instant' });
        return by;
      }
      const start = performance.now();
      const stop = () => cancelAnimationFrame(frame);
      window.addEventListener('wheel', stop, { once: true, passive: true, signal });
      window.addEventListener('touchstart', stop, { once: true, passive: true, signal });
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration);
        window.scrollTo({ top: y0 + by * ease(t), behavior: 'instant' });
        if (t < 1) frame = requestAnimationFrame(step);
        else {
          window.removeEventListener('wheel', stop);
          window.removeEventListener('touchstart', stop);
        }
      };
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(step);
      return by;
    };

    // Open under the row: the final layout at once, then the card unrolls and what follows slides
    // from where it was
    const place = async (i) => {
      busy = true;
      const v = view(i);
      await ready(v);
      if (signal.aborted) return;
      const b0 = root.getBoundingClientRect().bottom;
      items[rowEnd(i)].after(panel);
      stage.replaceChildren(v);
      panel.hidden = false;
      notch(i, true);
      mark(i);
      open = i;
      const d = root.getBoundingClientRect().bottom - b0;
      const by = reveal(ms(OPEN));
      if (still) {
        busy = false;
        return;
      }
      cut(clip.offsetHeight, 0, ms(OPEN));
      glide(-d, 0, ms(OPEN), 'none', b0 - by);
      rise(stage.querySelector('.kodza-preview-grid__mask > span'), ms(180), ms(RISE));
      await wait(ms(OPEN));
      busy = false;
    };

    // Close: the card rolls back up while what follows slides up, and the layout changes only at the end
    const hide = (done) => {
      const was = open;
      open = -1;
      mark(-1);
      busy = true;
      const b1 = root.getBoundingClientRect().bottom;
      panel.hidden = true;
      const d = b1 - root.getBoundingClientRect().bottom;
      panel.hidden = false;
      let anims = [];
      const end = () => {
        if (signal.aborted) return;
        panel.hidden = true;
        stage.replaceChildren();
        anims.forEach((anim) => anim.cancel());
        busy = false;
        done?.();
      };
      if (still) {
        end();
        return was;
      }
      anims = [cut(0, clip.offsetHeight, ms(CLOSE), 'forwards'), ...glide(0, -d, ms(CLOSE), 'forwards', b1 - d)];
      anims[0].finished.then(end, () => {});
      return was;
    };

    // Another project of the same row: the old one slides out, the new one in, and the card takes
    // the new height the same way it opened
    const swap = async (i) => {
      busy = true;
      const dir = i > open ? 1 : -1;
      const old = stage.firstElementChild;
      const v = view(i);
      await ready(v);
      if (signal.aborted) return;
      const h0 = stage.offsetHeight;
      stage.append(v);
      old.hidden = true;
      const h1 = stage.offsetHeight;
      old.hidden = false;
      const hm = Math.max(h0, h1);
      const bottom = root.getBoundingClientRect().bottom;
      notch(i);
      mark(i);
      open = i;
      if (still) {
        old.remove();
        busy = false;
        return;
      }
      const out = keep(old.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-dir * SLIDE}px)`, opacity: 0 }], { duration: ms(420), easing: EASE, fill: 'forwards' }));
      keep(v.animate([{ transform: `translateX(${dir * SLIDE}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: ms(640), delay: ms(140), easing: OUT, fill: 'backwards' }));
      rise(v.querySelector('.kodza-preview-grid__mask > span'), ms(200), ms(RISE));
      const anims = h0 === h1 ? [] : [cut(hm - h0, hm - h1, ms(SWAP), 'forwards'), ...glide(h0 - hm, h1 - hm, ms(SWAP), 'forwards', bottom - hm + Math.min(h0, h1))];
      await Promise.all([out, ...anims].map((anim) => anim.finished.catch(() => {})));
      if (signal.aborted) return;
      old.remove();
      anims.forEach((anim) => anim.cancel());
      busy = false;
    };

    const pick = (i) => {
      if (busy) return;
      if (open === i) hide();
      else if (open < 0) place(i);
      else if (rowEnd(open) === rowEnd(i)) swap(i);
      else hide(() => place(i));
    };
    const shut = () => {
      if (busy || open < 0) return;
      const was = hide();
      thumbs[was].focus({ preventScroll: true });
    };

    thumbs.forEach((thumb, i) => {
      thumb.addEventListener('click', (event) => {
        event.preventDefault();
        pick(i);
      }, { signal });
      // A link standing for a button: Space works like Enter
      thumb.addEventListener('keydown', (event) => {
        if (event.key !== ' ') return;
        event.preventDefault();
        pick(i);
      }, { signal });
    });
    close.addEventListener('click', shut, { signal });
    root.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && open >= 0) shut();
    }, { signal });

    // The number of columns changed: the card moves under the new end of its row
    let width = grid.offsetWidth;
    const watch = new ResizeObserver(() => {
      if (grid.offsetWidth === width) return;
      width = grid.offsetWidth;
      if (open < 0 || busy) return;
      panel.hidden = true;
      const end = items[rowEnd(open)];
      panel.hidden = false;
      if (panel.previousElementSibling !== end) end.after(panel);
      notch(open, true);
    });
    watch.observe(grid);
    signal.addEventListener('abort', () => watch.disconnect(), { once: true });
  }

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
