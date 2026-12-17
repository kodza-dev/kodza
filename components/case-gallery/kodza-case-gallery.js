// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Case Gallery
// Builds the rail of thumbnails from the pictures, inks the ones on screen and rolls the counter,
// plays each picture's entrance once, and opens a picture large in a viewer that flies from it.
// Settings: the constants under SELECTOR, the --kz-case-gallery-* variables in the CSS, and the
// words below, set from the page with data-text-<key> on the root.
(() => {
  const SELECTOR = '[data-kodza-case-gallery]';
  const WORDS = {
    viewer: 'Image viewer', // the name of the open viewer, for a screen reader
    close: 'Close',
    prev: 'Previous image',
    next: 'Next image',
    rail: 'Project images', // the list of thumbnails, for a screen reader
    thumb: 'Image {n}: {title}', // a thumbnail link of the rail, for a screen reader
  };
  // The entrance of a picture as it reaches the screen: it opens from its top edge while it
  // settles from a slight zoom, then its caption rises
  const DRAW = 1100; // ms, the picture opening
  const SETTLE = 1600; // ms, the zoom settling
  const ZOOM = 1.2;
  const CAPTION_AT = 380; // ms after the picture starts
  const PAIR_STEP = 120; // ms between two pictures arriving together
  const ROLL = 450; // ms, a counter digit rolling
  const GLIDE = 'cubic-bezier(0.6, 0, 0.1, 1)';
  const SOFT = 'cubic-bezier(0.25, 1, 0.5, 1)';
  const ARRIVE = 'cubic-bezier(0.22, 1, 0.36, 1)';

  // The page behind stays put while it is open: a wheel or a swipe only scrolls what can
  // scroll inside, under the pointer. Listening only while open costs nothing the rest of the time.
  const holdPage = (layer, signal) => {
    const inside = (target, x, y, dy) => {
      for (let el = target; el instanceof Element && layer.contains(el); el = el.parentElement) {
        const box = el.getBoundingClientRect();
        if (x < box.left || x > box.right || y < box.top || y > box.bottom) continue;
        if (!/(auto|scroll)/.test(getComputedStyle(el).overflowY) || el.scrollHeight <= el.clientHeight + 1) continue;
        if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
      }
      return false;
    };
    let last = 0;
    const wheel = (event) => !inside(event.target, event.clientX, event.clientY, event.deltaY) && event.preventDefault();
    const touchstart = (event) => (last = event.touches[0].clientY);
    const touchmove = (event) => {
      const touch = event.touches[0];
      const dy = last - touch.clientY;
      last = touch.clientY;
      if (!inside(event.target, touch.clientX, touch.clientY, dy)) event.preventDefault();
    };
    const hold = (on) => {
      const method = on ? 'addEventListener' : 'removeEventListener';
      document[method]('wheel', wheel, { passive: false });
      document[method]('touchstart', touchstart, { passive: true });
      document[method]('touchmove', touchmove, { passive: false });
    };
    const observer = new MutationObserver(() => hold(layer.open));
    observer.observe(layer, { attributes: true, attributeFilter: ['open'] });
    // Stopped while open: the page is let go
    signal.addEventListener('abort', () => {
      observer.disconnect();
      hold(false);
    });
  };

  const ICONS = {
    close: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    prev: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    next: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const pad = (n) => String(n).padStart(2, '0');

  // One instance. Everything it starts is tied to `signal`, so kodza:destroy stops it all
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace;
    const word = (key, values = {}) =>
      (root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key]).replace(/\{(\w+)\}/g, (m, k) => values[k] ?? m);
    const flow = root.querySelector('.kodza-case-gallery__flow');
    const items = [...root.querySelectorAll('.kodza-case-gallery__item')].map((figure) => {
      const img = figure.querySelector('.kodza-case-gallery__img');
      return {
        figure,
        button: figure.querySelector('.kodza-case-gallery__open'),
        img,
        caption: figure.querySelector('.kodza-case-gallery__caption'),
        full: img.dataset.full || img.currentSrc || img.src,
        title: figure.querySelector('.kodza-case-gallery__title')?.textContent.trim() || img.alt,
      };
    });
    if (!flow || !items.length) return;
    const total = pad(items.length);

    // ---------- Rail and counters ----------
    // A number that rolls: the old one leaves upward (downward when going back), the new one takes its place
    const rollHolder = (host) => {
      const holder = document.createElement('span');
      holder.className = 'kodza-case-gallery__roll';
      const digits = document.createElement('b');
      digits.textContent = '01';
      holder.append(digits);
      host.replaceChildren(holder, `\u00a0/ ${total}`); // a no-break space: a flex counter would drop a plain one
      return holder;
    };
    const roll = (holder, text, dir) => {
      const old = holder.lastElementChild;
      if (old.textContent === text) return;
      const next = document.createElement('b');
      next.textContent = text;
      holder.append(next);
      if (still) return old.remove();
      const timing = { duration: ROLL * pace, easing: ARRIVE };
      old.animate([{ transform: 'none' }, { transform: `translateY(${-dir * 100}%)` }], { ...timing, fill: 'forwards' })
        .finished.then(() => old.remove(), () => {});
      next.animate([{ transform: `translateY(${dir * 100}%)` }, { transform: 'none' }], timing);
    };

    const rail = root.querySelector('.kodza-case-gallery__rail');
    const counter = root.querySelector('.kodza-case-gallery__counter');
    const rolls = [];
    let thumbs = [];
    let marker = null;
    if (rail) {
      const count = document.createElement('p');
      count.className = 'kodza-case-gallery__rail-count';
      count.setAttribute('aria-hidden', 'true');
      rolls.push(rollHolder(count));
      const track = document.createElement('div');
      track.className = 'kodza-case-gallery__track';
      const list = document.createElement('ol');
      list.className = 'kodza-case-gallery__thumbs';
      list.setAttribute('aria-label', word('rail'));
      thumbs = items.map((item, i) => {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.className = 'kodza-case-gallery__thumb';
        link.href = item.full;
        link.setAttribute('aria-label', word('thumb', { n: pad(i + 1), title: item.title }));
        const img = document.createElement('img');
        img.src = item.img.currentSrc || item.img.src;
        img.alt = '';
        img.width = item.img.width;
        img.height = item.img.height;
        img.loading = 'lazy';
        img.decoding = 'async';
        link.append(img);
        li.append(link);
        list.append(li);
        return link;
      });
      marker = document.createElement('span');
      marker.className = 'kodza-case-gallery__marker';
      marker.setAttribute('aria-hidden', 'true');
      track.append(list, marker);
      rail.replaceChildren(count, track);
    }
    if (counter) rolls.push(rollHolder(counter));

    // Pictures on the same row (a pair) are one stop: both thumbnails light together
    let rows = [];
    const measureRows = () => {
      rows = [];
      // Measured against the flow, whatever the positioned parent; divided by its scale, so a
      // parent enlarged by a transform does not shift it
      const box = flow.getBoundingClientRect();
      const scale = box.height / flow.offsetHeight || 1;
      items.forEach((item, i) => {
        const top = (item.figure.getBoundingClientRect().top - box.top) / scale;
        const row = rows.find((r) => Math.abs(r.top - top) < 2);
        if (row) row.items.push(i);
        else rows.push({ top, items: [i] });
      });
      rows.sort((a, b) => a.top - b.top);
    };

    let active = null;
    const setActive = (row) => {
      if (row === active) return;
      const dir = !active || row.top >= active.top ? 1 : -1;
      active = row;
      thumbs.forEach((link, i) => {
        const on = row.items.includes(i);
        link.classList.toggle('is-current', on);
        if (on) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
      rolls.forEach((holder) => roll(holder, pad(row.items[0] + 1), dir));
      placeMarker();
    };
    const placeMarker = () => {
      if (!marker || !active) return;
      const first = thumbs[active.items[0]].parentElement;
      const last = thumbs[active.items[active.items.length - 1]].parentElement;
      // A 1 px line scaled to the height of the lit thumbnails: transform only, no layout
      marker.style.transform = `translateY(${first.offsetTop}px) scaleY(${last.offsetTop + last.offsetHeight - first.offsetTop})`;
      // A long rail scrolls on its own to keep the lit thumbnails in sight
      if (rail.scrollHeight > rail.clientHeight + 1) {
        const top = first.offsetTop + marker.parentElement.offsetTop;
        const bottom = last.offsetTop + last.offsetHeight + marker.parentElement.offsetTop;
        if (top < rail.scrollTop) rail.scrollTop = top - 8;
        else if (bottom > rail.scrollTop + rail.clientHeight) rail.scrollTop = bottom - rail.clientHeight + 8;
      }
    };
    // The row on screen: the last one whose top has passed the middle of the screen
    const update = () => {
      if (!rows.length) return;
      const box = flow.getBoundingClientRect();
      const scale = box.height / flow.offsetHeight || 1;
      let row = rows[0];
      rows.forEach((r) => {
        if (box.top + r.top * scale <= window.innerHeight / 2) row = r;
      });
      setActive(row);
    };
    let queued = false;
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (!signal.aborted) update();
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true, signal });
    const resize = new ResizeObserver(() => {
      measureRows();
      placeMarker();
      update();
    });
    resize.observe(flow);
    if (rail) resize.observe(rail);
    signal.addEventListener('abort', () => resize.disconnect());

    // A thumbnail is a real link to the large file; here it glides to its picture instead
    thumbs.forEach((link, i) => {
      link.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
        event.preventDefault();
        const box = items[i].figure.getBoundingClientRect();
        const top = window.scrollY + box.top + Math.min(box.height, window.innerHeight) / 2 - window.innerHeight / 2;
        window.scrollTo({ top, behavior: still ? 'auto' : 'smooth' });
        // From the keyboard, the focus follows to the picture
        if (event.detail === 0) items[i].button.focus({ preventScroll: true });
      }, { signal });
    });
    measureRows();
    update();
    root.classList.add('is-ready');

    // ---------- Entrance ----------
    if (!still) {
      root.classList.add('is-entering');
      const enter = new IntersectionObserver((entries) => {
        let k = 0;
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          enter.unobserve(entry.target);
          const item = items.find((it) => it.figure === entry.target);
          const delay = k++ * PAIR_STEP * pace;
          item.figure.classList.add('is-shown');
          item.button.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: DRAW * pace, delay, easing: GLIDE, fill: 'backwards' });
          item.img.animate([{ transform: `scale(${ZOOM})` }, { transform: 'scale(1.001)' }], { duration: SETTLE * pace, delay, easing: SOFT, fill: 'backwards' });
          item.caption?.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 700 * pace, delay: delay + CAPTION_AT * pace, easing: ARRIVE, fill: 'backwards' });
        });
      }, { rootMargin: '0px 0px -10% 0px' });
      items.forEach((item) => enter.observe(item.figure));
      signal.addEventListener('abort', () => enter.disconnect());
    }

    // ---------- Viewer ----------
    const viewer = document.createElement('dialog');
    viewer.className = 'kodza-case-gallery__viewer';
    holdPage(viewer, signal);
    viewer.setAttribute('aria-label', word('viewer'));
    viewer.innerHTML = `
      <div class="kodza-case-gallery__backdrop"></div>
      <div class="kodza-case-gallery__stage"></div>
      <div class="kodza-case-gallery__bar">
        <span class="kodza-case-gallery__count"><b>01</b> / ${total}</span>
        <button class="kodza-case-gallery__close" type="button">${ICONS.close}</button>
      </div>
      <div class="kodza-case-gallery__info" aria-live="polite">
        <p class="kodza-case-gallery__info-title kodza-case-gallery__line"><span></span></p>
      </div>
      <div class="kodza-case-gallery__nav">
        <button type="button" data-dir="-1">${ICONS.prev}</button>
        <button type="button" data-dir="1">${ICONS.next}</button>
      </div>`;
    // The words go in as text, so a word with a quote or a bracket cannot break the markup
    viewer.querySelector('.kodza-case-gallery__close').prepend(word('close'));
    viewer.querySelector('[data-dir="-1"]').setAttribute('aria-label', word('prev'));
    viewer.querySelector('[data-dir="1"]').setAttribute('aria-label', word('next'));
    root.append(viewer);

    const $ = (sel) => viewer.querySelector(sel);
    const backdrop = $('.kodza-case-gallery__backdrop');
    const stage = $('.kodza-case-gallery__stage');
    const countEl = $('.kodza-case-gallery__count b');
    const lines = [...viewer.querySelectorAll('.kodza-case-gallery__line > span')];
    const chrome = [$('.kodza-case-gallery__bar'), $('.kodza-case-gallery__nav')];

    const style = getComputedStyle(root);
    const duration = reduceMotion || !pace ? 0 : (parseFloat(style.getPropertyValue('--kz-case-gallery-duration')) || 900) * pace;
    const ease = style.getPropertyValue('--kz-case-gallery-ease').trim() || 'cubic-bezier(0.76, 0, 0.24, 1)';

    let current = 0;
    let frame = null;
    let busy = false;
    let closeQueued = false; // Escape pressed mid-animation closes once it lands

    // ---------- Geometry ----------
    const ratioOf = (item) => (item.img.naturalWidth || item.img.width) / (item.img.naturalHeight || item.img.height) || 1.5;

    function fitRect(item) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const padX = Math.max(20, vw * 0.06);
      const top = 78;
      const bottom = vw < 720 ? 168 : 132;
      const maxW = vw - padX * 2;
      const maxH = vh - top - bottom;
      const ratio = ratioOf(item);
      let width = maxW;
      let height = width / ratio;
      if (height > maxH) {
        height = maxH;
        width = height * ratio;
      }
      return { left: (vw - width) / 2, top: top + (maxH - height) / 2, width, height };
    }

    const box = (r) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });

    function makeFrame(item) {
      const el = document.createElement('div');
      el.className = 'kodza-case-gallery__frame';
      const img = document.createElement('img');
      img.alt = item.img.alt;
      img.src = item.img.currentSrc || item.img.src;
      // The thumbnail shows instantly; the large file takes over once loaded
      if (item.full && item.full !== img.src) {
        const hi = new Image();
        hi.onload = () => (img.src = item.full);
        hi.src = item.full;
      }
      el.append(img);
      Object.assign(el.style, box(fitRect(item)));
      stage.append(el);
      return el;
    }

    // ---------- Caption ----------
    function setCaption(item, animate = true) {
      const values = [item.title];
      countEl.textContent = pad(current + 1);
      lines.forEach((span, i) => {
        span.textContent = values[i];
        if (animate && duration) {
          span.animate(
            [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }],
            { duration: duration * 0.8, delay: duration * 0.35 + i * 70 * pace, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }
          );
        }
      });
    }

    // ---------- Open ----------
    async function open(index) {
      if (busy || viewer.open) return;
      busy = true;
      current = index;
      const item = items[index];
      frame = makeFrame(item);
      // Wait until the flying image is ready to paint, so the thumbnail never blinks
      await frame.firstChild.decode().catch(() => {});
      if (signal.aborted) return;
      const from = item.img.getBoundingClientRect();
      viewer.showModal();
      item.img.style.visibility = 'hidden';
      setCaption(item);

      const to = fitRect(item);
      const flight = frame.animate([box(from), box(to)], { duration, easing: ease });
      backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duration * 0.7, easing: 'ease-out' });
      chrome.forEach((el) =>
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duration * 0.6, delay: duration * 0.4, fill: 'backwards' })
      );
      flight.finished.then(settle);
    }

    function settle() {
      busy = false;
      if (closeQueued) {
        closeQueued = false;
        close();
      }
    }

    // ---------- Close ----------
    function close() {
      if (!viewer.open) return;
      if (busy) {
        closeQueued = true;
        return;
      }
      busy = true;
      const item = items[current];
      // The page behind cannot scroll, but we can bring the thumbnail into view for the landing
      const rect = item.img.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) item.button.scrollIntoView({ block: 'center' });
      const to = item.img.getBoundingClientRect();

      const flight = frame.animate([box(frame.getBoundingClientRect()), box(to)], { duration, easing: ease, fill: 'forwards' });
      backdrop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duration * 0.8, easing: 'ease-in', fill: 'forwards' });
      [...chrome, ...lines.map((l) => l.parentElement)].forEach((el) =>
        el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duration * 0.3, fill: 'forwards' })
      );

      flight.finished.then(() => {
        if (signal.aborted) return;
        item.img.style.visibility = '';
        viewer.close();
        stage.replaceChildren();
        viewer.getAnimations({ subtree: true }).forEach((a) => a.cancel());
        item.button.focus({ preventScroll: true });
        frame = null;
        busy = false;
      });
    }

    // ---------- Navigate : curtain wipe ----------
    async function go(dir) {
      if (busy || !viewer.open || items.length < 2) return;
      busy = true;
      const prevItem = items[current];
      current = (current + dir + items.length) % items.length;
      const item = items[current];

      const old = frame;
      frame = makeFrame(item);
      frame.style.clipPath = dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
      await frame.firstChild.decode().catch(() => {});
      frame.style.clipPath = '';
      prevItem.img.style.visibility = '';
      item.img.style.visibility = 'hidden';
      // Push: the new image wipes in while the old one is wiped out by the same edge.
      // Each image only moves inside its own frame, so nothing spills outside.
      const speed = duration * 0.9;
      const timing = { duration: speed, easing: ease };
      const enter = dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
      const leave = dir > 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)';
      const wipeIn = frame.animate([{ clipPath: enter }, { clipPath: 'inset(0 0 0 0)' }], timing);
      frame.firstChild.animate(
        [{ transform: `translateX(${dir * 12}%) scale(1.12)` }, { transform: 'none' }],
        timing
      );
      const wipeOut = old.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: leave }], { ...timing, fill: 'forwards' });
      old.firstChild.animate(
        [{ transform: 'none', opacity: 1 }, { transform: `translateX(${-dir * 18}%)`, opacity: 0.4 }],
        { ...timing, fill: 'forwards' }
      );
      lines.forEach((span) =>
        span.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-105%)' }], {
          duration: speed * 0.35,
          easing: 'ease-in',
        })
      );
      setTimeout(() => setCaption(item), speed * 0.3);
      Promise.all([wipeIn.finished, wipeOut.finished]).then(() => {
        old.remove();
        settle();
      });
    }

    // ---------- Events ----------
    items.forEach((item, i) => {
      item.button.addEventListener('click', () => open(i), { signal });
      // Warm the large file as soon as the visitor shows interest
      const warm = () => {
        if (item.full) new Image().src = item.full;
      };
      item.button.addEventListener('pointerenter', warm, { once: true, signal });
      item.button.addEventListener('focus', warm, { once: true, signal });
    });

    $('.kodza-case-gallery__close').addEventListener('click', close, { signal });
    viewer.querySelectorAll('.kodza-case-gallery__nav button').forEach((b) =>
      b.addEventListener('click', () => go(Number(b.dataset.dir)), { signal })
    );
    backdrop.addEventListener('click', close, { signal });
    viewer.addEventListener('cancel', (event) => {
      event.preventDefault();
      close();
    }, { signal });
    viewer.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') go(1);
      if (event.key === 'ArrowLeft') go(-1);
    }, { signal });

    // Swipe on touch screens
    let startX = null;
    viewer.addEventListener('pointerdown', (event) => (startX = event.clientX), { signal });
    viewer.addEventListener('pointerup', (event) => {
      if (startX === null) return;
      const dx = event.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    }, { signal });

    window.addEventListener('resize', () => {
      if (frame && !busy) Object.assign(frame.style, box(fitRect(items[current])));
    }, { signal });

    // Stopped while open: the viewer closes at once and the page scrolls again
    signal.addEventListener('abort', () => {
      if (!viewer.open) return;
      viewer.close();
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
