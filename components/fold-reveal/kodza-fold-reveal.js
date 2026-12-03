// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Fold Reveal
// A folding phone at its real size, pinned to the scroll: it turns from its back, then opens on its
// hinge, and the page on its screen takes the width that opens. Past 768 px that page leaves its
// column for the wide layout, block after block, while the width and the media query read under it.
// No library and no model: the phone is CSS 3D (faces, a rim of thin strips, a hinge of facets), at
// 1 CSS px per point of the real device, the whole scene scaled to fit. The page is the markup in
// __page, copied onto each screen and placed block by block. The tunable numbers are the constants
// below; the look is in the --kz-fold-reveal-* variables (the shell's colour shades its rim and hinge).
(() => {
  const SELECTOR = '[data-kodza-fold-reveal]';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // The device, in points (1 pt = 1 CSS px on the phone)
  const BW = 494;               // one half's width…
  const BH = 706;               // …its height…
  const T = 28;                 // …and the closed phone's thickness
  const R = 72;                 // the outer corners' radius
  const COVER = 466;            // the cover screen's width…
  const INNER = 951;            // …the inner screen's, open…
  const INNER_H = 669;          // …and its height
  const BREAK = 768;            // the width where the page goes wide: its media query
  const SCENE = [988, 736];     // the scene the phone stands in, its shadow included
  const MAX = 0.8;              // the largest scale on a big screen
  const TURN = [0, 0.3];        // the part of the scroll where it turns from its back…
  const OPEN = [0.32, 0.86];    // …and where it opens
  const YAW = [-150, -24];      // deg it turns through, closed
  const SWAP = 700;             // ms the page takes to go wide (or back), once the width crosses BREAK
  const STAGGER = 0.06;         // the gap between two blocks of that change, as a part of it
  const SPINE = 18;             // facets of the hinge…
  const CAP = 8;                // …and the height of the caps that close it
  const CORNER = 7;             // strips round each outer corner of the rim
  const TITLE_STEP = 110;       // ms between two lines of the title
  const GLIDE = 'cubic-bezier(0.6, 0, 0.1, 1)';
  const SOFT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  // The blocks of the page, in the order they move when it changes layout
  const ORDER = ['nav', 'title', 'text', 'btn', 'img', 'c0', 'c1', 'c2'];
  const PARTS = { nav: 'nav', title: 'title', text: 'text', button: 'btn', image: 'img' };

  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const grey = (l) => {
    const v = Math.round(clamp(l, 0, 255));
    return `rgb(${v},${v},${Math.min(255, v + 3)})`;
  };

  // The page's layouts in CSS px, [x, y, width, height, font size]: one column of width w from x0…
  const column = (x0, w, top) => {
    const x = x0 + 20;
    const cw = w - 40;
    const ih = Math.round(cw * 0.66);
    const L = {
      nav: [x, top + 10, cw, 34, 0],
      title: [x, top + 66, cw, 86, 40],
      text: [x, top + 164, cw, 52, 0],
      btn: [x, top + 230, 168, 46, 0],
      img: [x, top + 298, cw, ih, 0],
    };
    for (let i = 0; i < 3; i++) L['c' + i] = [x, top + 298 + ih + 16 + i * 112, cw, 100, 0];
    return L;
  };
  // …and the wide one, past BREAK: text beside the picture, three cards across
  const WIDE = (() => {
    const top = 40;
    const cw = (INNER - 80 - 32) / 3;
    const L = {
      nav: [40, top + 6, INNER - 80, 34, 0],
      title: [40, top + 66, 420, 118, 56],
      img: [500, top + 66, INNER - 540, 300, 0],
      text: [40, top + 200, 380, 52, 0],
      btn: [40, top + 270, 168, 46, 0],
    };
    for (let i = 0; i < 3; i++) L['c' + i] = [40 + i * (cw + 16), top + 390, cw, 150, 0];
    return L;
  })();

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const q = (s) => root.querySelector(s);
    const head = q('.kodza-fold-reveal__head');
    const track = q('.kodza-fold-reveal__track');
    const pin = q('.kodza-fold-reveal__pin');
    const stage = q('.kodza-fold-reveal__stage');
    const source = q('.kodza-fold-reveal__page');
    const read = q('.kodza-fold-reveal__read');
    const widthOut = q('.kodza-fold-reveal__width');
    const query = q('.kodza-fold-reveal__query');

    // The title rises out of its masks, line after line, the lead after it
    let shown = false;
    const show = () => {
      if (shown) return;
      shown = true;
      root.classList.add('is-shown');
      if (still) return;
      const animate = (el, keyframes, delay, duration, easing = GLIDE) => {
        el?.animate(keyframes, { duration: duration * pace, delay: delay * pace, easing, fill: 'backwards' });
      };
      [...root.querySelectorAll('.kodza-fold-reveal__rise')].forEach((el, i) => {
        animate(el, [{ transform: 'translateY(105%)' }, { transform: 'none' }], i ? 110 + (i - 1) * TITLE_STEP : 0, i ? 1170 : 1000);
      });
      animate(q('.kodza-fold-reveal__lead'), [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], 520, 900, SOFT);
    };
    if (head) {
      const heard = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        show();
        heard.disconnect();
      }, { threshold: 0.25 });
      heard.observe(head);
      signal.addEventListener('abort', () => heard.disconnect());
    } else {
      show();
    }
    if (!track || !pin || !stage || !source) return;
    root.classList.add('is-ready');
    if (still) root.classList.add('is-still');

    const make = (name, parent, tag = 'i') => {
      const el = document.createElement(tag);
      el.className = name.split(' ').map((n) => 'kodza-fold-reveal__' + n).join(' ');
      parent?.append(el);
      return el;
    };

    // The scene, built once: the fixed half (inner right screen, back, cameras), the flap that
    // swings (cover outside, inner left screen inside) and the hinge between them
    const scene = make('scene', stage);
    const floor = make('floor', scene);
    const device = make('device', scene);
    const fixed = make('half', device);
    const flap = make('half', device);
    const spine = make('spine', device);
    const screenOf = (face, ...extras) => {
      const screen = make('screen', face);
      const sheet = make('sheet', screen);
      extras.forEach((name) => make(name, screen));
      make('glass', screen);
      return sheet;
    };
    const innerR = make('face face--inner-r', fixed);
    const sheetR = screenOf(innerR, 'punch');
    const shadeR = make('shade', innerR);
    make('face face--back', fixed);
    const plateau = make('plateau', fixed);
    ['lens', 'lens', 'flash', 'mic'].forEach((name) => make(name, plateau));
    const cover = make('face face--cover', flap);
    const sheetC = screenOf(cover, 'island');
    const shadeC = make('shade', cover);
    const innerL = make('face face--inner-l', flap);
    const sheetL = screenOf(innerL);
    const shadeL = make('shade', innerL);

    // The shell's colour, from --kz-fold-reveal-body: the rim and the hinge are lit from it
    const probe = make('face', stage);
    probe.style.cssText = 'display:none;color:var(--kz-fold-reveal-body)';
    const rgb = (getComputedStyle(probe).color.match(/[\d.]+/g) || [46, 46, 50]).slice(0, 3).map(Number);
    probe.remove();
    const M = ((rgb[0] + rgb[1] + rgb[2]) / 3) * 0.55 + 92; // the rim's mid grey

    // A thin strip standing on the edge of a half, lit by the way it faces
    const strip = (parent, x, y, z, angle, length, depth, fill) => {
      const el = make('strip', parent);
      el.style.cssText = `width:${depth}px;height:${length}px;margin:${-length / 2}px 0 0 ${-depth / 2}px;background:${fill};transform:translate3d(${x}px,${y}px,${z}px) rotateZ(${angle}deg) rotateY(90deg)`;
      return el;
    };
    const metal = (angle) => {
      const r = (angle * Math.PI) / 180;
      const l = M + 62 * -(0.35 * Math.cos(r) + 0.85 * Math.sin(r));
      return `linear-gradient(90deg, ${grey(l - 38)}, ${grey(l + 14)} 22%, ${grey(l)} 50%, ${grey(l + 14)} 78%, ${grey(l - 38)})`;
    };
    // The rim of one half: top edge, rounded outer corners, outer side, bottom edge
    const rim = (half, z) => {
      strip(half, (BW - R) / 2, 0, z, -90, BW - R, T, metal(-90));
      strip(half, (BW - R) / 2, BH, z, 90, BW - R, T, metal(90));
      strip(half, BW, BH / 2, z, 0, BH - 2 * R, T, metal(0));
      [[BW - R, R, -90], [BW - R, BH - R, 0]].forEach(([cx, cy, start]) => {
        for (let i = 0; i < CORNER; i++) {
          const a = start + ((i + 0.5) * 90) / CORNER;
          const r = (a * Math.PI) / 180;
          const chord = 2 * R * Math.sin(Math.PI / 4 / CORNER) + 0.6;
          strip(half, cx + R * Math.cos(r), cy + R * Math.sin(r), z, a, chord, T, metal(a));
        }
      });
    };
    rim(fixed, -T / 2);
    rim(flap, T / 2);
    // The buttons on the fixed half: power on the outer side, volume on the top edge
    const button = (l) => `linear-gradient(90deg, ${grey(M - 48)}, ${grey(l)} 30%, ${grey(l)} 70%, ${grey(M - 48)})`;
    strip(fixed, BW + 1.6, 258, -T / 2, 0, 113, T * 0.55, button(M + 32));
    strip(fixed, 257, -1.6, -T / 2, -90, 66, T * 0.55, button(M + 72));
    strip(fixed, 337, -1.6, -T / 2, -90, 66, T * 0.55, button(M + 72));

    // The hinge: a half cylinder closed by two caps, on the left of the closed phone. It fades
    // piece by piece as it opens: an opacity on its 3D parent would flatten it
    const spineParts = [];
    for (let i = 0; i < SPINE; i++) {
      const phi = 90 + ((i + 0.5) * 180) / SPINE;
      const r = (phi * Math.PI) / 180;
      const chord = 2 * T * Math.sin(Math.PI / 2 / SPINE) + 1.2;
      const el = make('strip', spine);
      const l = M - 78 + 105 * Math.max(0, -0.85 * Math.cos(r) + 0.5 * Math.sin(r)) ** 3;
      el.style.cssText = `width:${chord}px;height:${BH - 2 * CAP}px;margin-left:${-chord / 2}px;background:${grey(l)};transform:translate3d(${T * Math.cos(r)}px,${CAP}px,${T * Math.sin(r)}px) rotateY(${90 - phi}deg)`;
      spineParts.push(el);
    }
    [[CAP, 90], [BH - CAP, -90]].forEach(([y, angle]) => {
      const el = make('strip', spine);
      el.style.cssText = `width:${T}px;height:${2 * T}px;margin:${-T}px 0 0 ${-T}px;border-radius:${T}px 0 0 ${T}px;background:${grey(angle > 0 ? M - 22 : M - 78)};transform:translate3d(0,${y}px,0) rotateX(${angle}deg)`;
      spineParts.push(el);
    });

    // The page on each screen: a copy of the markup's blocks, plus the phone's own status bar
    const pageOn = (sheet) => {
      const blocks = {};
      let cards = 0;
      blocks.time = make('time', sheet, 'span');
      blocks.time.textContent = '9:41';
      blocks.sys = make('sys', sheet, 'span');
      const bars = make('bars', blocks.sys, 'span');
      for (let i = 0; i < 4; i++) bars.append(document.createElement('i'));
      make('batt', blocks.sys, 'span');
      source.querySelectorAll('.kodza-fold-reveal__part').forEach((part) => {
        const name = part.dataset.part;
        const key = name === 'card' ? (cards < 3 ? 'c' + cards++ : null) : PARTS[name];
        if (!key || blocks[key]) return;
        const copy = part.cloneNode(true);
        sheet.append(copy);
        blocks[key] = copy;
        if (key === 'nav') make('burger', copy, 'span');
      });
      blocks.home = make('home', sheet, 'span');
      return blocks;
    };
    const coverPage = pageOn(sheetC);
    const pages = [pageOn(sheetL), pageOn(sheetR)];

    const place = (blocks, L, swap) => {
      ORDER.forEach((key, i) => {
        const el = blocks[key];
        if (!el) return;
        const a = L[key];
        const b = WIDE[key];
        const e = inOut(clamp((swap - i * STAGGER) / (1 - STAGGER * (ORDER.length - 1))));
        el.style.transform = `translate(${lerp(a[0], b[0], e)}px, ${lerp(a[1], b[1], e)}px)`;
        el.style.width = lerp(a[2], b[2], e) + 'px';
        el.style.height = lerp(a[3], b[3], e) + 'px';
        if (a[4]) el.style.fontSize = lerp(a[4], b[4], e) + 'px';
        if (key === 'nav') {
          const links = el.querySelector('.kodza-fold-reveal__links');
          const burger = el.querySelector('.kodza-fold-reveal__burger');
          if (burger) burger.style.opacity = 1 - e;
          if (links) {
            links.style.opacity = e;
            links.style.transform = `translate(${(1 - e) * 14}px, -50%)`;
          }
        }
      });
    };
    // The status bar and the home bar of a screen of width w from x0
    const chrome = (blocks, x0, w, h, top) => {
      const hw = w > 600 ? 200 : 140;
      blocks.time.style.transform = `translate(${x0 + 34}px, ${top}px)`;
      blocks.sys.style.transform = `translate(${x0 + w - 110}px, ${top}px)`;
      blocks.home.style.width = hw + 'px';
      blocks.home.style.transform = `translate(${x0 + (w - hw) / 2}px, ${h - 13}px)`;
    };
    coverPage.time.style.transform = 'translate(40px, 18px)';
    coverPage.sys.style.transform = 'translate(352px, 18px)';
    coverPage.home.style.width = '140px';
    coverPage.home.style.transform = 'translate(163px, 665px)';
    place(coverPage, column(0, COVER, 54), 0);

    // The scale: as large as the pin allows, the closed phone larger than the open one on a narrow screen
    let kClosed = MAX;
    let kOpen = MAX;
    const resize = () => {
      const cs = getComputedStyle(pin);
      const room = pin.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - parseFloat(cs.rowGap || 0) - (read?.offsetHeight || 0);
      const w = stage.clientWidth;
      const h = room / SCENE[1];
      kClosed = Math.max(0.1, Math.min(MAX, w / (BW * 1.2), h));
      kOpen = Math.max(0.1, Math.min(MAX, w / SCENE[0], h));
      stage.style.height = SCENE[1] * kClosed + 'px';
    };

    // The scroll through the track, 0 to 1
    const progress = () => {
      if (still) return 1;
      const r = track.getBoundingClientRect();
      return clamp(-r.top / Math.max(1, r.height - pin.clientHeight));
    };

    let swap = still ? 1 : 0;
    let wide = null;
    let shownWidth = '';
    // One frame; true once nothing moves any more
    const draw = (dt) => {
      const s = progress();
      const turn = smooth(TURN[0], TURN[1], s);
      const p = still ? 1 : smooth(OPEN[0], OPEN[1], s);
      const w = lerp(COVER, INNER, p);
      const width = Math.round(w);
      const on = width >= BREAK;
      swap = still ? 1 : clamp(swap + ((on ? 1 : -1) * dt) / (SWAP * pace));

      scene.style.transform = `scale(${lerp(kClosed, kOpen, p)})`;
      const yaw = lerp(YAW[0], YAW[1], inOut(turn)) * (1 - p) + 2 * Math.sin(Math.PI * p);
      device.style.transform = `rotateY(${yaw}deg) translateX(${(-BW / 2) * (1 - p)}px)`;
      const a = -180 * p;
      flap.style.transform = `rotateY(${a}deg)`;
      const hinge = (1 - smooth(0.04, 0.28, p)).toFixed(3);
      spineParts.forEach((el) => (el.style.opacity = hinge));

      const rad = (Math.abs(a) * Math.PI) / 180;
      shadeC.style.opacity = (0.6 * Math.sin(Math.min(rad, Math.PI / 2))).toFixed(3);
      shadeL.style.opacity = (0.6 * clamp(1 + Math.cos(rad))).toFixed(3);
      shadeR.style.opacity = (0.55 * (1 - p) ** 1.4).toFixed(3);

      const span = BW * (1 + p);
      floor.style.width = span * 1.05 + 'px';
      floor.style.transform = `translateX(${BW - span * 0.525}px)`;

      const x0 = INNER - w;
      const L = column(x0, w, 44);
      pages.forEach((blocks) => {
        chrome(blocks, x0, w, INNER_H, 12);
        place(blocks, L, swap);
      });

      const label = width + ' px';
      if (widthOut && label !== shownWidth) widthOut.textContent = shownWidth = label;
      if (query && on !== wide) query.classList.toggle('is-on', (wide = on));
      return still || swap === (on ? 1 : 0);
    };

    // The loop sleeps until the scroll moves, and runs on while the page changes layout
    let raf = 0;
    let last = 0;
    let visible = false;
    let dead = false;
    const tick = (now) => {
      raf = 0;
      if (dead) return;
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      if (!draw(dt) && visible) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => {
      if (!raf && !dead) raf = requestAnimationFrame(tick);
    };

    resize();
    draw(0);
    const sizes = new ResizeObserver(() => {
      resize();
      wake();
    });
    sizes.observe(stage);
    sizes.observe(pin);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    seen.observe(track);
    if (!still) window.addEventListener('scroll', () => visible && wake(), { passive: true, signal });
    signal.addEventListener('abort', () => {
      dead = true;
      if (raf) cancelAnimationFrame(raf);
      sizes.disconnect();
      seen.disconnect();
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
