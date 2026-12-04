// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Curved Strip
// A row of photos set on the inside of a cylinder, drawn in native WebGL: in the middle they sit
// back, on the sides they grow, come towards you and fall into shade. The row glides on its own in
// a seamless loop, follows a drag with inertia, and stops under the pointer, the keyboard focus or
// a finger. The arrows move it one photo, and the place under it rolls to the middle photo's.
// The photos stay in the page as real <img>, each link laid by the script over its photo. Without
// WebGL, with reduced motion or for photos from another site without CORS, it stays a flat row you
// scroll by hand. Settings: the --kz-curved-strip-* variables, the data-text-* attributes for the
// arrows' labels, and the constants right below.
(() => {
  const SELECTOR = '[data-kodza-curved-strip]';
  const WORDS = {
    prev: 'Previous photo', // the left arrow's label: data-text-prev on the root
    next: 'Next photo', // the right arrow's label: data-text-next
    drag: 'Drag', // the word on the disc that follows the mouse over the row: data-text-drag
  };
  const CURVE = 0.95; // radians of wall from the middle to each side of the stage: the bend
  const CURVE_WIDTH = 1100; // px of stage under which the bend eases off, down to half on a phone
  const DEPTH = 0.85; // the camera's distance, as a share of the stage's width: lower comes closer
  const SIDE_LIGHT = 0.48; // what the light keeps at the sides of the stage
  const SPEED = 28; // px per second of the glide, measured in the middle of the row
  const RAMP = 900; // ms the glide takes to come back, once nothing holds it
  const FRICTION = 380; // ms the row takes to lose most of its speed: after a drag, under the pointer
  const RESUME = 1600; // ms of rest after a drag, a tap or an arrow before the glide comes back (a wait, not motion)
  const STEP = 700; // ms an arrow takes to bring the next photo to the middle
  const ROLL = 520; // ms the caption takes to roll to the next place
  const ARRIVE = 0.8; // photos the row travels as it comes in, the first time it is seen
  const ENTRANCE = 1500; // ms of that arrival
  const RISE = 1200; // ms each photo takes to rise into the wall from under the stage, as it arrives
  const SPREAD = 450; // ms between the middle photo and the ones on the sides starting to rise
  const WAIT = 1200; // ms the arrival waits at most for the photos in view to load (a wait, not motion)
  const FADE = 450; // ms a photo takes to come in over its placeholder, when it loads late
  const DRAG = 6; // px a pointer travels before it drags the row instead of clicking a photo
  const FOLLOW = 70; // ms the drag disc takes to catch up with the mouse
  const LEAVE = 450; // ms the disc takes to shrink away once the mouse leaves the row: keep it equal to the CSS
  const TEXTURE = 960; // px: the longest side a photo is sent to the GPU at, enough for a retina screen
  const SEGMENTS = 32; // slices of each photo along the curve
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const out = (t) => 1 - Math.pow(1 - t, 4);
  const mod = (a, n) => ((a % n) + n) % n;
  const pad = (n) => String(n).padStart(2, '0');

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const stage = root.querySelector('.kodza-curved-strip__stage');
    const track = root.querySelector('.kodza-curved-strip__track');
    const items = [...root.querySelectorAll('.kodza-curved-strip__item')];
    if (!stage || !track || !items.length) return;
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const n = items.length;
    const photos = items.map((item) => ({
      item,
      link: item.querySelector('.kodza-curved-strip__link'),
      img: item.querySelector('.kodza-curved-strip__img'),
      place: item.querySelector('.kodza-curved-strip__place')?.textContent.trim() || '',
    }));
    const links = photos.map((p) => p.link).filter(Boolean);
    const prev = root.querySelector('.kodza-curved-strip__button--prev');
    const next = root.querySelector('.kodza-curved-strip__button--next');
    prev?.setAttribute('aria-label', word('prev'));
    next?.setAttribute('aria-label', word('next'));
    // A row of plain photos, without links, still takes the focus for its arrow keys
    if (!links.length) stage.tabIndex = 0;

    const total = root.querySelector('.kodza-curved-strip__total');
    if (total) total.textContent = ` / ${pad(n)}`;
    const count = root.querySelector('.kodza-curved-strip__count .kodza-curved-strip__roll');
    const caption = root.querySelector('.kodza-curved-strip__caption .kodza-curved-strip__roll');
    let shown = 0;
    let rolls = [];
    // The old word leaves upwards, the new one comes from below (the other way round going back)
    const roll = (box, text, forward) => {
      if (!box) return;
      [...box.children].slice(0, -1).forEach((el) => el.remove());
      const old = box.lastElementChild;
      if (old && old.textContent === text) return;
      const fresh = document.createElement('span');
      fresh.textContent = text;
      box.append(fresh);
      if (still || !old) {
        old?.remove();
        return;
      }
      const way = forward ? 1 : -1;
      const timing = { duration: ROLL * pace, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' };
      const leave = old.animate({ transform: ['translateY(0)', `translateY(${-110 * way}%)`] }, timing);
      fresh.animate({ transform: [`translateY(${110 * way}%)`, 'translateY(0)'] }, timing);
      rolls = rolls.filter((a) => a.playState !== 'finished');
      rolls.push(leave);
      leave.finished.then(() => old.remove(), () => {});
    };
    const show = (index, forward) => {
      if (index === shown) return;
      shown = index;
      roll(count, pad(index + 1), forward);
      roll(caption, photos[index].place, forward);
    };
    signal.addEventListener('abort', () => rolls.forEach((a) => a.cancel()), { once: true });

    let live = false;

    // The flat row: the arrows scroll it by a photo, the caption follows the photo in the middle
    const middle = () => {
      const mid = track.scrollLeft + track.clientWidth / 2;
      let best = 0;
      items.forEach((item, i) => {
        if (Math.abs(item.offsetLeft + item.offsetWidth / 2 - mid) < Math.abs(items[best].offsetLeft + items[best].offsetWidth / 2 - mid)) best = i;
      });
      return best;
    };
    const bring = (i) => {
      const item = items[mod(i, n)];
      track.scrollTo({ left: item.offsetLeft + item.offsetWidth / 2 - track.clientWidth / 2, behavior: still ? 'auto' : 'smooth' });
    };
    let pending = 0;
    track.addEventListener('scroll', () => {
      if (pending || live) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        const i = middle();
        show(i, i > shown);
      });
    }, { signal, passive: true });
    signal.addEventListener('abort', () => cancelAnimationFrame(pending), { once: true });
    prev?.addEventListener('click', () => live || bring(middle() - 1), { signal });
    next?.addEventListener('click', () => live || bring(middle() + 1), { signal });
    stage.addEventListener('keydown', (event) => {
      if (live || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      const from = links.indexOf(event.target.closest('.kodza-curved-strip__link'));
      const to = (from < 0 ? middle() : from) + (event.key === 'ArrowRight' ? 1 : -1);
      if (from >= 0) links[mod(to, links.length)].focus({ preventScroll: true });
      bring(to);
    }, { signal });
    if (!still) startCurve();

    // The curved wall. Without WebGL, or when it gives up, the flat row stays
    function startCurve() {
      const wall = createWall(stage, signal, () => fallBack());
      if (!wall) return;
      root.classList.add('is-live');

      let near = false;
      let seen = false;
      let seenAt = 0;
      let entered = 0; // when the arrival started
      let frame = 0;
      let last = 0;
      let scroll = 0; // px along the wall: photo i is in the middle at i * pitch
      let speed = 0; // px per ms
      let hovered = false;
      let focused = false;
      let holdUntil = 0;
      let step = null;
      let drag = null;
      let suppress = false;
      let resumeTimer = 0;
      let g = null; // the wall's geometry, measured by layout()

      function fallBack() {
        if (!live) return;
        live = false;
        cancelAnimationFrame(frame);
        root.classList.remove('is-live', 'is-dragging');
        items.forEach((item) => item.removeAttribute('style'));
        bring(shown);
      }
      live = true;
      if (!links.length) stage.tabIndex = 0;
      const wake = () => {
        if (live && near && !document.hidden && !frame) frame = requestAnimationFrame(render);
      };
      signal.addEventListener('abort', () => {
        live = false;
        cancelAnimationFrame(frame);
        clearTimeout(resumeTimer);
      }, { once: true });
      const hold = (ms) => {
        holdUntil = performance.now() + ms;
        clearTimeout(resumeTimer);
        if (ms < Infinity) resumeTimer = setTimeout(wake, ms + 20);
      };

      function layout() {
        const W = stage.clientWidth;
        const H = stage.clientHeight;
        if (!W || !H) return;
        const A = CURVE * Math.min(1, Math.max(0.55, W / CURVE_WIDTH));
        const P = W * DEPTH;
        // The radius that puts the angle A exactly on the stage's sides, seen through the camera
        const R = (W / 2) * P / (P * Math.sin(A) + (W / 2) * (1 - Math.cos(A)));
        const edge = P / (P - R * (1 - Math.cos(A)));
        const css = getComputedStyle(root).getPropertyValue('--kz-curved-strip-ratio').split('/').map(parseFloat);
        const ratio = css.length === 2 && css[0] > 0 && css[1] > 0 ? css[0] / css[1] : css[0] > 0 ? css[0] : 0.8;
        const h = (H - 4) / edge; // the photos on the sides reach the stage's height, the middle ones sit back
        const w = h * ratio;
        const gap = (parseFloat(getComputedStyle(track).columnGap) || 0) * h / H;
        const pitch = w + gap;
        if (g && g.pitch) scroll = scroll / g.pitch * pitch;
        g = { W, H, A, P, R, k: 1 / R, edge, w, h, ratio, pitch, loop: pitch * n, radius: parseFloat(getComputedStyle(items[0]).borderTopLeftRadius) || 0 };
        photos.forEach((p) => wall.crop(p, ratio));
      }
      const sized = new ResizeObserver(() => {
        layout();
        wake();
      });
      sized.observe(stage);
      signal.addEventListener('abort', () => sized.disconnect(), { once: true });
      layout();

      // A point of the wall, s px from the middle along it, through the camera: [x on the stage, scale]
      const project = (s) => {
        const a = s * g.k;
        const f = g.P / (g.P - (1 - Math.cos(a)) / g.k);
        return [g.W / 2 + (Math.sin(a) / g.k) * f, f];
      };
      // Where photo i's middle is along the wall, its nearest copy in the loop
      const placeOf = (i) => mod(i * g.pitch - scroll + g.loop / 2, g.loop) - g.loop / 2;

      // Each photo goes to the GPU once it has loaded, the ones near the stage first
      const load = (p) => {
        if (!p.img) return;
        const send = () => {
          if (!p.img.complete || !p.img.naturalWidth || signal.aborted) return;
          Promise.resolve(p.img.decode ? p.img.decode() : null).catch(() => {}).then(() => {
            if (signal.aborted || !live) return;
            if (!wall.take(p, p.img, g ? g.ratio : 0.8)) return fallBack();
            if (!seen || !entered) p.fadeFrom = -Infinity; // in before the arrival: no fade of its own
            else p.fadeFrom = performance.now();
            wake();
          });
        };
        p.img.addEventListener('load', send, { signal });
        send();
      };
      photos.forEach(load);

      const close = new IntersectionObserver(([entry]) => {
        near = entry.isIntersecting;
        if (near) photos.forEach((p) => {
          if (p.img && p.img.loading === 'lazy') p.img.loading = 'eager';
        });
        last = 0;
        wake();
      }, { rootMargin: '25% 0px' });
      close.observe(stage);
      const inView = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting || seen) return;
        seen = true;
        seenAt = performance.now();
        wake();
      }, { threshold: 0.3 });
      inView.observe(stage);
      signal.addEventListener('abort', () => {
        close.disconnect();
        inView.disconnect();
      }, { once: true });
      document.addEventListener('visibilitychange', () => {
        last = 0;
        wake();
      }, { signal });

      // What holds the glide: the mouse over the row, the keyboard's focus inside, a finger on it
      stage.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'mouse') hovered = true;
      }, { signal });
      stage.addEventListener('pointerleave', (event) => {
        if (event.pointerType !== 'mouse') return;
        hovered = false;
        wake();
      }, { signal });
      root.addEventListener('focusin', (event) => {
        focused = event.target.matches(':focus-visible');
        const link = event.target.closest('.kodza-curved-strip__link');
        // A photo reached with Tab comes to the middle
        if (focused && link) goTo(photos.findIndex((p) => p.link === link));
        wake();
      }, { signal });
      root.addEventListener('focusout', (event) => {
        if (root.contains(event.relatedTarget) && event.relatedTarget.matches(':focus-visible')) return;
        focused = false;
        wake();
      }, { signal });

      // The arrows: one photo, from where the last press was going
      const goTo = (i) => {
        if (g && i >= 0) startStep(scroll + placeOf(i));
      };
      const move = (by) => {
        if (!g) return;
        const from = step ? step.to : Math.round(scroll / g.pitch) * g.pitch;
        startStep(from + by * g.pitch);
      };
      function startStep(to) {
        step = { from: scroll, to, at: performance.now() };
        speed = 0;
        hold(STEP * pace + RESUME);
        wake();
      }
      prev?.addEventListener('click', () => move(-1), { signal });
      next?.addEventListener('click', () => move(1), { signal });
      stage.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const by = event.key === 'ArrowRight' ? 1 : -1;
        const from = links.indexOf(event.target.closest('.kodza-curved-strip__link'));
        // From a photo, the focus goes to the next one, which comes to the middle with it
        if (from >= 0) links[mod(from + by, links.length)].focus({ preventScroll: true });
        else move(by);
      }, { signal });
      // overflow: clip keeps the stage from scrolling to a focused photo; older browsers get it back
      stage.addEventListener('scroll', () => {
        stage.scrollLeft = 0;
      }, { signal, passive: true });

      // The drag: the row follows the pointer, then carries on with its speed
      const scaleOf = () => stage.getBoundingClientRect().width / (stage.offsetWidth || 1) || 1;
      stage.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || !g) return;
        drag = { id: event.pointerId, x: event.clientX, from: scroll, moved: false, lastX: event.clientX, lastT: event.timeStamp, v: 0, scale: scaleOf() };
        if (event.pointerType !== 'mouse') hold(Infinity);
        wake();
      }, { signal });
      stage.addEventListener('pointermove', (event) => {
        if (!drag || event.pointerId !== drag.id) return;
        const dx = (event.clientX - drag.x) / drag.scale;
        if (!drag.moved) {
          if (Math.abs(dx) < DRAG) return;
          drag.moved = true;
          step = null;
          stage.setPointerCapture(event.pointerId);
          root.classList.add('is-dragging');
        }
        const dt = Math.max(1, event.timeStamp - drag.lastT);
        const v = -(event.clientX - drag.lastX) / drag.scale / dt;
        drag.v = drag.v * 0.6 + v * 0.4;
        drag.lastX = event.clientX;
        drag.lastT = event.timeStamp;
        scroll = drag.from - dx;
        wake();
      }, { signal });
      const release = (event) => {
        if (!drag || event.pointerId !== drag.id) return;
        if (drag.moved) {
          suppress = true;
          setTimeout(() => {
            suppress = false;
          }, 0);
          // A pointer that stopped before letting go throws nothing
          speed = event.timeStamp - drag.lastT > 80 ? 0 : Math.max(-4, Math.min(4, drag.v));
          root.classList.remove('is-dragging');
        }
        if (drag.moved || event.pointerType !== 'mouse') hold(RESUME);
        drag = null;
        wake();
      };
      stage.addEventListener('pointerup', release, { signal });
      stage.addEventListener('pointercancel', release, { signal });
      stage.addEventListener('click', (event) => {
        if (!suppress) return;
        event.preventDefault();
        event.stopPropagation();
      }, { signal, capture: true });
      stage.addEventListener('dragstart', (event) => event.preventDefault(), { signal });
      follow();

      // A disc that says Drag follows the mouse over the row, in place of its arrow
      function follow() {
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        const disc = document.createElement('span');
        disc.className = 'kodza-curved-strip__cursor';
        disc.setAttribute('aria-hidden', 'true');
        const chevron = (d) => `<svg viewBox="0 0 8 12"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
        disc.innerHTML = `<span class="kodza-curved-strip__cursor-face">${chevron('M6 2 2 6l4 4')}<span></span>${chevron('M2 2l4 4-4 4')}</span>`;
        disc.querySelector('span > span').textContent = word('drag');
        root.append(disc);
        root.classList.add('has-cursor');
        signal.addEventListener('abort', () => {
          disc.remove();
          root.classList.remove('has-cursor', 'is-cursor');
        }, { once: true });
        let cx = 0;
        let cy = 0;
        let x = null;
        let y = 0;
        let tx = 0;
        let ty = 0;
        let loop = 0;
        let then = 0;
        const aim = () => {
          const box = root.getBoundingClientRect();
          const scale = box.width / (root.offsetWidth || 1) || 1;
          tx = (cx - box.left) / scale;
          ty = (cy - box.top) / scale;
          if (x === null) {
            x = tx;
            y = ty;
          }
          if (!loop) loop = requestAnimationFrame(tick);
        };
        const tick = (now) => {
          const dt = then ? Math.min(100, now - then) : 16;
          then = now;
          const k = 1 - Math.exp(-dt / (FOLLOW * pace));
          x += (tx - x) * k;
          y += (ty - y) * k;
          disc.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
          if (Math.abs(tx - x) + Math.abs(ty - y) > 0.2) loop = requestAnimationFrame(tick);
          else {
            loop = 0;
            then = 0;
          }
        };
        signal.addEventListener('abort', () => cancelAnimationFrame(loop), { once: true });
        let left = -Infinity;
        const leave = () => {
          root.classList.remove('is-cursor');
          left = performance.now();
        };
        // The disc keeps following the pointer while it shrinks away, so it leaves with it
        document.addEventListener('pointermove', (event) => {
          if (event.pointerType !== 'mouse') return;
          if (!root.classList.contains('is-cursor') && performance.now() - left > LEAVE * pace) return;
          cx = event.clientX;
          cy = event.clientY;
          aim();
        }, { signal, passive: true });
        stage.addEventListener('pointermove', (event) => {
          if (event.pointerType !== 'mouse') return;
          if (!root.classList.contains('is-cursor') && performance.now() - left > LEAVE * pace) x = null;
          cx = event.clientX;
          cy = event.clientY;
          aim();
          root.classList.add('is-cursor');
        }, { signal });
        stage.addEventListener('pointerleave', (event) => {
          if (event.pointerType !== 'mouse' || drag) return;
          leave();
        }, { signal });
        stage.addEventListener('lostpointercapture', () => {
          if (!stage.matches(':hover')) leave();
        }, { signal });
        window.addEventListener('scroll', () => {
          if (root.classList.contains('is-cursor')) aim();
        }, { signal, passive: true });
      }

      // Each link is laid over its photo, so a click, the hover and the focus ring land on it
      const lay = (p, mid) => {
        const s0 = mid - g.w / 2;
        const s1 = mid + g.w / 2;
        const reach = (g.A + 0.5) / g.k;
        let x0;
        let x1;
        let f;
        if (Math.abs(mid) > reach) {
          // Far round the wall: waiting just off the stage, on its side
          f = g.edge;
          x0 = mid > 0 ? g.W + 40 : -40 - g.w * f;
          x1 = x0 + g.w * f;
        } else {
          const [a, fa] = project(s0);
          const [b, fb] = project(s1);
          x0 = a;
          x1 = b;
          f = Math.max(fa, fb);
        }
        const height = g.h * f;
        const box = `${(x1 - x0).toFixed(1)}|${height.toFixed(1)}|${x0.toFixed(1)}`;
        if (p.box === box) return;
        p.box = box;
        p.item.style.width = `${(x1 - x0).toFixed(1)}px`;
        p.item.style.height = `${height.toFixed(1)}px`;
        p.item.style.transform = `translate(${x0.toFixed(1)}px, ${((g.H - height) / 2).toFixed(1)}px)`;
      };

      function render(now) {
        frame = 0;
        if (!live || !near || signal.aborted || !g) return;
        const dt = last ? Math.min(100, now - last) : 16;
        last = now;

        // The arrival, once the photos in view are in (or after WAIT)
        if (seen && !entered) {
          const ready = photos.every((p) => p.ready || Math.abs(placeOf(photos.indexOf(p))) > g.A / g.k + g.w);
          if (ready || now - seenAt > WAIT) entered = now;
        }
        const arrival = entered ? clamp((now - entered) / (ENTRANCE * pace)) : 0;

        const cruise = SPEED / 1000 / pace;
        const held = hovered || focused || drag || step || now < holdUntil;
        const target = held ? 0 : cruise;
        if (step) {
          const t = clamp((now - step.at) / (STEP * pace));
          scroll = step.from + (step.to - step.from) * out(t);
          if (t >= 1) step = null;
        } else if (!drag || !drag.moved) {
          const tau = Math.abs(speed) > Math.abs(target) ? FRICTION * pace : RAMP * pace;
          speed += (target - speed) * (1 - Math.exp(-dt / tau));
          if (Math.abs(speed - target) < 1e-4) speed = target;
          scroll += speed * dt;
        }
        // Kept within one loop, so a page left open all day never loses precision
        if (Math.abs(scroll) > g.loop * 4) {
          const wrap = Math.trunc(scroll / g.loop) * g.loop;
          scroll -= wrap;
          if (drag) drag.from -= wrap;
        }
        const offset = -ARRIVE * g.pitch * (1 - out(arrival));
        const at = scroll + offset;

        // During the arrival, the caption already names the photo the row is coming to
        const middle = Math.round((arrival < 1 ? scroll : at) / g.pitch);
        if (g.middle === undefined) g.middle = middle;
        if (middle !== g.middle) {
          show(mod(middle, n), middle > g.middle);
          g.middle = middle;
        }

        let fading = false;
        const cards = [];
        const reach = g.A / g.k + g.w;
        // The photos rise in a wave, from the middle out to the sides, each where it will stop
        const since = entered ? now - entered : -1;
        const rising = since >= 0 && since < (SPREAD + RISE) * pace;
        photos.forEach((p, i) => {
          const mid = mod(i * g.pitch - at + g.loop / 2, g.loop) - g.loop / 2;
          lay(p, mid);
          const fade = p.ready ? clamp((now - p.fadeFrom) / (FADE * pace)) : 0;
          if (p.ready && fade < 1) fading = true;
          for (let m = -2; m <= 2; m++) {
            const c = mid + m * g.loop;
            if (Math.abs(c) >= reach) continue;
            const side = Math.min(1, Math.abs(c + offset) * g.k / g.A);
            const rise = since < 0 ? 0 : 1 - Math.pow(1 - clamp((since - side * SPREAD * pace) / (RISE * pace)), 3);
            cards.push({ p, s: c - g.w / 2, fade, rise });
          }
        });
        wall.draw({
          scale: scaleOf(),
          g,
          cards,
          shown: since >= 0,
          color: wall.placeholder(),
        });

        const moving = speed !== 0 || target !== 0 || step || (drag && drag.moved) || fading || rising || (seen && arrival < 1);
        if (moving) wake();
        else last = 0;
      }
      wake();
    }
  }

  // The wall: every photo a strip of SEGMENTS slices bent onto a cylinder of curvature uK, the middle
  // furthest away, then seen through a camera uPersp away. The light falls off towards the sides.
  const VERTEX = `
attribute vec2 aPos;
uniform vec2 uView;
uniform vec3 uCard;
uniform float uK;
uniform float uPersp;
uniform float uRise;
varying vec2 vUv;
varying float vAngle;
void main() {
  float s = uCard.x + aPos.x * uCard.y;
  float a = s * uK;
  float x = sin(a) / uK;
  float z = (1.0 - cos(a)) / uK;
  vec2 p = vec2(x, (aPos.y - 0.5) * uCard.z) * (uPersp / (uPersp - z)) + uView * 0.5;
  p.y += (1.0 - uRise) * uView.y;
  vec2 clip = p / uView * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vUv = aPos;
  vAngle = a;
}`;
  const FRAGMENT = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uSize;
uniform float uRadius;
uniform float uEdge;
uniform float uSide;
uniform float uFade;
uniform float uRise;
uniform vec4 uBase;
varying vec2 vUv;
varying float vAngle;
void main() {
  vec2 q = abs(vUv * uSize - uSize * 0.5) - (uSize * 0.5 - uRadius);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float a = clamp(0.5 - d, 0.0, 1.0);
  if (a < 0.01) discard;
  // While it rises, the photo lags behind its frame and settles from a slight zoom
  float lag = 1.0 - uRise;
  vec2 uv = (vUv - 0.5) / (1.0 + 0.18 * lag) + vec2(0.5, 0.5 - 0.07 * lag);
  vec4 c = mix(uBase, vec4(texture2D(uTex, uv).rgb, 1.0), uFade);
  float t = min(abs(vAngle) / uEdge, 1.3);
  c.rgb *= mix(1.0, uSide, t * t);
  gl_FragColor = c * a;
}`;

  // A CSS colour as premultiplied [r, g, b, a] from 0 to 1: rgb(), rgba() or color(srgb …)
  const parseColor = (value) => {
    const nums = (value.match(/[\d.]+/g) || []).map(Number);
    if (/^color\(/.test(value)) {
      const [r = 0, g = 0, b = 0, a = 1] = nums;
      return [r * a, g * a, b * a, a];
    }
    const [r = 0, g = 0, b = 0, a = 1] = nums;
    return [(r / 255) * a, (g / 255) * a, (b / 255) * a, a];
  };

  function createWall(stage, signal, onLost) {
    const canvas = document.createElement('canvas');
    canvas.className = 'kodza-curved-strip__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const options = { alpha: true, premultipliedAlpha: true, antialias: true, depth: false, stencil: false, powerPreference: 'low-power' };
    const gl = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
    if (!gl) return null;
    const two = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    const shader = (type, source) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.bindAttribLocation(program, 0, 'aPos');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const strip = [];
    for (let i = 0; i <= SEGMENTS; i++) strip.push(i / SEGMENTS, 0, i / SEGMENTS, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = {};
    ['uView', 'uCard', 'uK', 'uPersp', 'uTex', 'uSize', 'uRadius', 'uEdge', 'uSide', 'uFade', 'uRise', 'uBase'].forEach((name) => {
      u[name] = gl.getUniformLocation(program, name);
    });
    gl.uniform1i(u.uTex, 0);
    gl.uniform1f(u.uSide, SIDE_LIGHT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const empty = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, empty);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const textures = [];
    let lost = false;
    let base = null;
    stage.prepend(canvas);
    // The photo, cropped to its frame as object-fit: cover would, at no more than TEXTURE px
    const sheet = document.createElement('canvas');
    const pen = sheet.getContext('2d');

    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      lost = true;
      canvas.remove();
      onLost();
    }, { signal });
    signal.addEventListener('abort', () => {
      textures.forEach((t) => gl.deleteTexture(t));
      if (!lost) gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    }, { once: true });

    const upload = (p) => {
      const img = p.source;
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const r = p.ratio;
      const cw = Math.min(iw, ih * r);
      const ch = cw / r;
      const scale = Math.min(1, TEXTURE / Math.max(cw, ch));
      sheet.width = Math.max(1, Math.round(cw * scale));
      sheet.height = Math.max(1, Math.round(ch * scale));
      pen.imageSmoothingQuality = 'high';
      pen.drawImage(img, (iw - cw) / 2, (ih - ch) / 2, cw, ch, 0, 0, sheet.width, sheet.height);
      if (!p.texture) {
        p.texture = gl.createTexture();
        textures.push(p.texture);
      }
      gl.bindTexture(gl.TEXTURE_2D, p.texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      // pen.getImageData throws for a photo from another site without CORS: the flat row stays
      pen.getImageData(0, 0, 1, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
      if (two) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      } else {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      }
      p.cropped = r;
    };

    return {
      // A loaded photo as its texture. False when it cannot be read (another site, no CORS)
      take(p, img, ratio) {
        if (lost) return false;
        p.source = img;
        p.ratio = ratio;
        try {
          upload(p);
        } catch {
          return false;
        }
        p.ready = true;
        return true;
      },
      // The frame's shape changed (the ratio variable): the photos are cropped again
      crop(p, ratio) {
        p.ratio = ratio;
        if (!lost && p.ready && p.cropped !== ratio) {
          try {
            upload(p);
          } catch {
            onLost();
          }
        }
      },
      // The placeholder's colour, read once from the canvas (its CSS colour is the variable)
      placeholder() {
        if (!base) base = parseColor(getComputedStyle(canvas).color);
        return base;
      },
      draw({ scale, g, cards, shown, color }) {
        if (lost) return;
        const dpr = Math.min(3, Math.min(window.devicePixelRatio || 1, 2) * scale);
        const cw = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const ch = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }
        gl.viewport(0, 0, cw, ch);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (!shown) return;
        gl.uniform2f(u.uView, g.W, g.H);
        gl.uniform1f(u.uK, g.k);
        gl.uniform1f(u.uPersp, g.P);
        gl.uniform1f(u.uEdge, g.A);
        gl.uniform2f(u.uSize, g.w, g.h);
        gl.uniform1f(u.uRadius, Math.min(g.radius, g.w / 2, g.h / 2));
        gl.uniform4f(u.uBase, color[0], color[1], color[2], color[3]);
        cards.forEach(({ p, s, fade, rise }) => {
          gl.bindTexture(gl.TEXTURE_2D, p.ready ? p.texture : empty);
          gl.uniform3f(u.uCard, s, g.w, g.h);
          gl.uniform1f(u.uFade, fade);
          gl.uniform1f(u.uRise, rise);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, (SEGMENTS + 1) * 2);
        });
      },
    };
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
