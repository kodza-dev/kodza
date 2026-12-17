// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Team Photo
// Lights one person of a group picture at a time: a circle on their face, the rest dimmed, their
// name rolling in beside it. Mouse over a head, a name, a tap or a swipe on a phone, or the keys.
// On a phone the picture centres the person and their name centres itself in the row below.
// With data-matte on the root, the whole person lights up instead of a circle on their face.
// Settings: the WORDS and the constants under SELECTOR; data-x, data-y, data-r on each person;
// data-place on the root to place the circles with the mouse and copy the list it writes.
(() => {
  const SELECTOR = '[data-kodza-team-photo]';
  // Texts the script writes: set each one with data-text-<key> on the root ({name} is a person)
  const WORDS = {
    placeHint: 'Pick a name, then click the centre of their face. Drag to size the circle.',
    placeNow: 'Placing {name}',
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Select it',
  };
  const REACH = 1.9; // how far from a face the mouse still lights it, in face radii
  const SWIPE = 40; // px a finger travels before a swipe moves to the next person
  const FLIP_AT = 72; // past this % of the width, the name goes on the left of the circle
  const NARROW = 600; // px: under this width the picture pans and the names make one row that scrolls
  const EDGE_FADE = 28; // px of the row of names that fades out on a side where more names hide
  const GAP = 12; // px kept between two names under their faces, or they fall back to a grid
  const ROLL = 450; // ms for a name to roll out while the next one rolls in
  const REVEAL = 520; // ms for a name and a role beside a whole person to rise from behind their mask
  const LEAVE = 180; // ms for the last name to slip up behind its mask while the next one rises
  const ROLE_LAG = 60; // ms the role trails the name as they rise
  const START_R = 7; // a new circle's radius in the place mode, in % of the width
  const MATTE_MATCH = 90; // how far a matte pixel's colour may be from a person's and still be theirs
  const MATTE_SOFT = 1.5; // px of softness on the edge of a figure, at the matte's own size
  const MATTE_INSET = 0.6; // how far the edge pulls inside the figure, 0 to 1 (keeps the background off its rim)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const word = (key, values = {}) => (root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key])
      .replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all);
    const frame = root.querySelector('.kodza-team-photo__frame');
    const photo = root.querySelector('.kodza-team-photo__photo');
    const list = root.querySelector('.kodza-team-photo__names');
    if (!frame || !photo || !list) return;
    const make = (tag, name) => Object.assign(document.createElement(tag), { className: `kodza-team-photo__${name}` });
    const veil = make('span', 'veil');
    const ring = make('span', 'ring');
    const tag = make('span', 'tag');
    const tagName = make('span', 'slot kodza-team-photo__tag-name');
    const tagRole = make('span', 'slot kodza-team-photo__tag-role');
    tag.append(tagName, tagRole);
    [veil, ring, tag].forEach((el) => el.setAttribute('aria-hidden', 'true'));
    photo.append(veil, ring, tag);

    const people = [...list.querySelectorAll('.kodza-team-photo__person')].map((li) => ({
      li,
      button: li.querySelector('.kodza-team-photo__button'),
      x: parseFloat(li.dataset.x) || 50,
      y: parseFloat(li.dataset.y) || 40,
      r: parseFloat(li.dataset.r) || START_R,
      name: li.querySelector('.kodza-team-photo__name')?.textContent.trim() || '',
      role: li.querySelector('.kodza-team-photo__role')?.textContent.trim() || '',
    })).filter((p) => p.button);
    if (!people.length) return;
    const placing = root.hasAttribute('data-place');
    let current = -1;
    let narrow = false;
    let figures = null; // with a matte: which person each of its pixels belongs to (0: nobody)

    // A word leaves upwards while the next one comes from below (downwards when going back)
    const roll = (slot, text, dir) => {
      const old = slot.lastElementChild;
      if (old && old.textContent === text) return;
      const next = document.createElement('span');
      next.textContent = text;
      slot.append(next);
      if (still || !old || dir === 0) {
        [...slot.children].forEach((el) => el !== next && el.remove());
        return;
      }
      const ms = ROLL * pace;
      old.animate([{ transform: 'none' }, { transform: `translateY(${-dir * 105}%)` }], { duration: ms, easing: EASE, fill: 'forwards' })
        .finished.then(() => old.remove(), () => old.remove());
      next.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: 'none' }], { duration: ms, easing: EASE });
    };

    // Beside a whole person: the new name and role rise from behind their mask as the person
    // lights up, while a copy of the last ones, left where they were, slips up behind its own
    const ARRIVE = 'cubic-bezier(0.22, 1, 0.36, 1)';
    const ghosts = new Set();
    const rise = (slot, text, delay) => {
      const next = document.createElement('span');
      next.textContent = text;
      slot.replaceChildren(next);
      if (still) return;
      next.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: REVEAL * pace, delay: delay * pace, easing: ARRIVE, fill: 'backwards' });
    };
    const leave = () => {
      if (still || !tagName.textContent) return;
      const ghost = tag.cloneNode(true);
      ghost.classList.add('is-leaving');
      tag.after(ghost);
      ghosts.add(ghost);
      const lines = [...ghost.querySelectorAll('.kodza-team-photo__slot > span')];
      Promise.all(lines.map((line) => line.animate([{ transform: 'none' }, { transform: 'translateY(-105%)', opacity: 0.3 }], { duration: LEAVE * pace, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }).finished))
        .catch(() => {}).then(() => { ghost.remove(); ghosts.delete(ghost); });
    };

    const widthOf = () => photo.offsetWidth || 1;
    const radius = (p) => `${(p.r / 100) * widthOf()}px`;
    const open = () => frame.style.setProperty('--kz-team-photo-tr', `${widthOf() * 1.2}px`);

    // On a narrow column the picture pans to keep the person in the middle, never past its edges
    const flips = (p) => p.x > FLIP_AT;
    const pan = () => {
      if (!narrow || current < 0) return photo.style.removeProperty('--kz-team-photo-pan');
      const p = people[current];
      const room = frame.clientWidth;
      const wide = widthOf();
      const shift = Math.min(0, Math.max(room - wide, room / 2 - (p.x / 100) * wide));
      photo.style.setProperty('--kz-team-photo-pan', `${shift}px`);
    };

    // The row of names on a phone: the person's name slides to the middle, and a side where more
    // names hide fades out
    const edges = () => {
      const more = narrow ? list.scrollWidth - list.clientWidth : 0;
      const left = Math.abs(list.scrollLeft);
      const fade = (side, on) => (on ? list.style.setProperty(`--kz-team-photo-fade-${side}`, `${EDGE_FADE}px`) : list.style.removeProperty(`--kz-team-photo-fade-${side}`));
      fade('start', more > 1 && left > 1);
      fade('end', more > 1 && left < more - 1);
      if (!list.getAttribute('style')) list.removeAttribute('style');
    };
    const reveal = (button, now) => {
      if (!narrow || list.scrollWidth <= list.clientWidth) return;
      const box = list.getBoundingClientRect();
      const at = button.getBoundingClientRect();
      const scale = box.width / list.offsetWidth || 1;
      const by = (at.left + at.width / 2 - box.left - box.width / 2) / scale;
      list.scrollTo({ left: list.scrollLeft + by, behavior: now || still ? 'auto' : 'smooth' });
    };
    list.addEventListener('scroll', edges, { passive: true, signal });

    const pick = (i, again = false) => {
      if (i < 0 || i >= people.length || (i === current && !again)) return;
      const p = people[i];
      const dir = current < 0 || i === current ? 0 : i > current ? 1 : -1;
      frame.style.setProperty('--kz-team-photo-tx', `${p.x}%`);
      frame.style.setProperty('--kz-team-photo-ty', `${p.y}%`);
      frame.style.setProperty('--kz-team-photo-tr', radius(p));
      root.classList.toggle('is-whole', Boolean(p.lit));
      people.forEach((q, k) => q.lit?.classList.toggle('is-lit', k === i));
      // Beside a circle the name travels with it and rolls; beside a whole person it would cross
      // the next one's face, so it slips away where it was and the next one rises at its place
      const named = tagName.textContent === p.name;
      if (p.lit && !named) leave();
      tag.style.setProperty('--kz-team-photo-gx', `${p.x}%`);
      tag.style.setProperty('--kz-team-photo-gy', `${p.y}%`);
      tag.style.setProperty('--kz-team-photo-gr', radius(p));
      tag.classList.toggle('is-flip', flips(p));
      if (p.lit) {
        if (!named) {
          rise(tagName, p.name, 0);
          rise(tagRole, p.role, ROLE_LAG);
        }
      } else {
        roll(tagName, p.name, dir);
        roll(tagRole, p.role, dir);
      }
      people.forEach((q, k) => q.button.classList.toggle('is-current', k === i));
      root.classList.add('is-on');
      current = i;
      pan();
      reveal(p.button, !root.classList.contains('is-ready'));
    };

    // Once the name has gone it leaves the label, so a picture at rest holds the same markup
    // whatever was lit before
    const empty = () => [tagName, tagRole].forEach((slot) => slot.replaceChildren());
    tag.addEventListener('transitionend', (event) => {
      if (event.target === tag && event.propertyName === 'opacity' && current < 0) empty();
    }, { signal });

    const off = () => {
      if (narrow || placing || current < 0) return;
      if (root.classList.contains('is-whole')) {
        leave();
        empty();
      }
      root.classList.remove('is-on');
      people.forEach((q) => q.lit?.classList.remove('is-lit'));
      open();
      people.forEach((q) => q.button.classList.remove('is-current'));
      current = -1;
      if (still) empty();
    };

    // The point under the pointer, in % of the picture's width and height (its scale and pan included)
    const pointAt = (event) => {
      const box = photo.getBoundingClientRect();
      return { x: ((event.clientX - box.left) / box.width) * 100, y: ((event.clientY - box.top) / box.height) * 100, box };
    };
    const nearest = (event) => {
      const { x, y, box } = pointAt(event);
      if (figures) {
        const { map, w, h } = figures;
        const k = map[Math.floor((Math.min(99.99, Math.max(0, y)) / 100) * h) * w + Math.floor((Math.min(99.99, Math.max(0, x)) / 100) * w)];
        if (k) return k - 1;
      }
      const tall = box.height / box.width;
      let best = -1;
      let gap = Infinity;
      people.forEach((p, k) => {
        const d = Math.hypot(p.x - x, (p.y - y) * tall);
        if (d < gap) { gap = d; best = k; }
      });
      return best >= 0 && gap < people[best].r * REACH ? best : -1;
    };

    // Each name under its face when they all fit on one row, a grid otherwise
    const align = () => {
      root.classList.remove('is-aligned');
      if (narrow) return;
      root.classList.add('is-aligned');
      const room = list.clientWidth;
      let edge = -GAP;
      const lefts = people.map((p) => {
        const w = p.li.offsetWidth;
        const left = Math.min(room - w, Math.max(0, (p.x / 100) * room - w / 2));
        const fits = left >= edge + GAP;
        edge = left + w;
        return fits ? left : null;
      });
      if (lefts.includes(null)) return root.classList.remove('is-aligned');
      people.forEach((p, k) => p.li.style.setProperty('--kz-team-photo-x', `${lefts[k]}px`));
    };

    const settle = () => {
      const was = narrow;
      narrow = root.clientWidth < NARROW;
      align();
      if (narrow && current < 0) pick(Math.floor((people.length - 1) / 2));
      else if (!narrow && was && !root.matches(':hover') && !root.querySelector(':focus-visible')) {
        off();
        empty();
      }
      if (current >= 0) frame.style.setProperty('--kz-team-photo-tr', radius(people[current]));
      else open();
      pan();
      if (narrow && current >= 0) reveal(people[current].button, true);
      edges();
    };

    // data-matte: the same frame where each person is one flat colour on black. Each person takes
    // the colour under their face; their figure becomes a mask on a copy of the picture
    const urls = [];
    signal.addEventListener('abort', () => urls.forEach((url) => URL.revokeObjectURL(url)));
    const cutOut = async () => {
      const img = photo.querySelector('.kodza-team-photo__img');
      if (!root.dataset.matte || placing || !img) return;
      const matte = new Image();
      matte.src = root.dataset.matte;
      try { await matte.decode(); } catch { return; }
      if (signal.aborted) return;
      const w = matte.naturalWidth;
      const h = matte.naturalHeight;
      const canvas = (ctx) => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', ctx);
      const read = canvas({ willReadFrequently: true });
      read.drawImage(matte, 0, 0);
      let px;
      try { px = read.getImageData(0, 0, w, h).data; } catch { return; } // a matte on another domain cannot be read
      const colours = people.map((p) => {
        const i = (Math.min(h - 1, Math.round((p.y / 100) * h)) * w + Math.min(w - 1, Math.round((p.x / 100) * w))) * 4;
        return px[i] + px[i + 1] + px[i + 2] > 60 ? [px[i], px[i + 1], px[i + 2]] : null;
      });
      const map = new Uint8Array(w * h);
      const shapes = people.map(() => new ImageData(w, h));
      for (let n = 0; n < w * h; n++) {
        const i = n * 4;
        let best = -1;
        let gap = MATTE_MATCH;
        for (let k = 0; k < colours.length; k++) {
          const c = colours[k];
          if (!c) continue;
          const d = Math.hypot(px[i] - c[0], px[i + 1] - c[1], px[i + 2] - c[2]);
          if (d < gap) { gap = d; best = k; }
        }
        if (best < 0) continue;
        map[n] = best + 1;
        shapes[best].data[i + 3] = 255;
      }
      const layers = await Promise.all(people.map(async (p, k) => {
        if (!colours[k]) return null;
        const flat = canvas();
        flat.putImageData(shapes[k], 0, 0);
        const soft = canvas({ willReadFrequently: true });
        soft.filter = `blur(${MATTE_SOFT}px)`;
        soft.drawImage(flat.canvas, 0, 0);
        const edge = soft.getImageData(0, 0, w, h);
        const low = 255 * MATTE_INSET;
        for (let i = 3; i < edge.data.length; i += 4) edge.data[i] = ((edge.data[i] - low) / (255 - low)) * 255;
        soft.putImageData(edge, 0, 0);
        const blob = await new Promise((done) => soft.canvas.toBlob(done));
        if (!blob) return null;
        const url = URL.createObjectURL(blob);
        urls.push(url);
        const layer = img.cloneNode();
        layer.className = 'kodza-team-photo__lit';
        layer.alt = '';
        layer.setAttribute('aria-hidden', 'true');
        layer.style.setProperty('--kz-team-photo-shape', `url("${url}")`);
        layer.style.setProperty('--kz-team-photo-lx', `${p.x}%`);
        return layer;
      }));
      if (signal.aborted) return;
      layers.forEach((layer, k) => { if (layer) people[k].lit = layer; });
      figures = { map, w, h };
      veil.after(...layers.filter(Boolean));
      if (current >= 0) pick(current, true);
    };

    if (!placing) {
      frame.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse' || narrow) return;
        const k = nearest(event);
        if (k >= 0) pick(k);
      }, { signal });
      let downX = null;
      frame.addEventListener('pointerdown', (event) => { downX = event.clientX; }, { signal });
      frame.addEventListener('pointercancel', () => { downX = null; }, { signal });
      frame.addEventListener('pointerup', (event) => {
        if (downX === null) return;
        const dx = event.clientX - downX;
        downX = null;
        if (narrow && Math.abs(dx) > SWIPE) {
          pick(Math.max(0, Math.min(people.length - 1, current + (dx < 0 ? 1 : -1))));
          return;
        }
        const k = nearest(event);
        if (k >= 0) pick(k);
        else if (event.pointerType !== 'mouse') off();
      }, { signal });
      root.addEventListener('pointerleave', (event) => {
        if (event.pointerType === 'mouse' && !root.querySelector(':focus-visible')) off();
      }, { signal });
      root.addEventListener('focusout', (event) => {
        if (!root.contains(event.relatedTarget) && !root.matches(':hover')) off();
      }, { signal });
    }

    people.forEach((p, k) => {
      // Narrow, the row of names slides to centre the chosen one: a hover there would pull another
      // name under the pointer, so only a tap, a click or a swipe picks
      p.button.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse' && !placing && !narrow) pick(k); }, { signal });
      p.button.addEventListener('focus', () => pick(k), { signal });
      p.button.addEventListener('click', () => { pick(k); if (placing) note(); }, { signal });
    });

    list.addEventListener('keydown', (event) => {
      const at = people.findIndex((p) => p.button === document.activeElement);
      if (at < 0) return;
      const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: people.length - 1 }[event.key];
      if (event.key === 'Escape' && !narrow && !placing && current >= 0) {
        event.preventDefault();
        off();
        return;
      }
      if (to === undefined) return;
      event.preventDefault();
      people[Math.max(0, Math.min(people.length - 1, to))].button.focus();
    }, { signal });

    // data-place: click a face to set the chosen person's centre, drag to size their circle, and
    // copy the list written below, with the new data-x, data-y and data-r of every person
    let note = () => {};
    if (placing) {
      root.classList.add('is-placing');
      const panel = make('div', 'place');
      const head = make('div', 'place-head');
      const hint = make('p', 'place-hint');
      const copy = make('button', 'copy');
      copy.type = 'button';
      const copyWord = make('span', 'slot');
      copy.append(copyWord);
      roll(copyWord, word('copy'), 0);
      const code = make('code', 'place-code');
      const pre = make('pre', 'code');
      pre.append(code);
      head.append(hint, copy);
      panel.append(head, pre);
      list.closest('.kodza-team-photo__caption')?.after(panel) ?? root.append(panel);

      const round = (n) => String(Math.round(n * 10) / 10);
      const write = () => {
        const copyList = list.cloneNode(false);
        copyList.removeAttribute('style');
        const lines = people.map((p) => {
          const li = p.li.cloneNode(true);
          li.removeAttribute('style');
          li.querySelectorAll('.is-current').forEach((el) => el.classList.remove('is-current'));
          li.dataset.x = round(p.x);
          li.dataset.y = round(p.y);
          li.dataset.r = round(p.r);
          return `  ${li.outerHTML.replace(/\n\s*/g, '\n    ').replace(/\n {4}<\/li>$/, '\n  </li>')}`;
        });
        const shell = copyList.outerHTML.split('></');
        code.textContent = `${shell[0]}>\n${lines.join('\n')}\n</${shell[1]}`;
      };
      note = () => { hint.textContent = `${word('placeNow', { name: people[current]?.name || '' })}. ${word('placeHint')}`; };

      let drag = null;
      frame.addEventListener('pointerdown', (event) => {
        if (current < 0) pick(0);
        event.preventDefault();
        frame.setPointerCapture(event.pointerId);
        const p = people[current];
        const at = pointAt(event);
        p.x = Math.max(0, Math.min(100, at.x));
        p.y = Math.max(0, Math.min(100, at.y));
        drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, width: at.box.width };
        pick(current, true);
      }, { signal });
      frame.addEventListener('pointermove', (event) => {
        if (!drag || event.pointerId !== drag.id) return;
        const d = Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
        if (d < 4 && !drag.moved) return;
        drag.moved = true;
        people[current].r = Math.max(1.5, (d / drag.width) * 100);
        pick(current, true);
      }, { signal });
      const drop = (event) => {
        if (!drag || event.pointerId !== drag.id) return;
        drag = null;
        write();
        if (current < people.length - 1) pick(current + 1);
        note();
      };
      frame.addEventListener('pointerup', drop, { signal });
      frame.addEventListener('pointercancel', drop, { signal });

      let reset = 0;
      copy.addEventListener('click', async () => {
        let done = true;
        try {
          await navigator.clipboard.writeText(code.textContent);
        } catch {
          done = false;
          const range = document.createRange();
          range.selectNodeContents(code);
          getSelection().removeAllRanges();
          getSelection().addRange(range);
        }
        roll(copyWord, word(done ? 'copied' : 'copyFailed'), 1);
        clearTimeout(reset);
        reset = setTimeout(() => roll(copyWord, word('copy'), -1), 1800);
      }, { signal });
      signal.addEventListener('abort', () => clearTimeout(reset));
      pick(0);
      write();
      note();
    }

    const watch = new ResizeObserver(settle);
    watch.observe(root);
    signal.addEventListener('abort', () => ghosts.forEach((ghost) => ghost.remove()));
    signal.addEventListener('abort', () => watch.disconnect());
    settle();
    if (current < 0) open();
    cutOut();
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
