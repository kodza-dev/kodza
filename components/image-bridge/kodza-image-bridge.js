// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Image Bridge
// One picture for two sections. The script lays a rail over the two sections, from the middle of
// the first section's picture to the middle of the second's, and a frame on it that the browser
// pins in the middle of the screen (position: sticky). On scroll it only writes the frame's left
// edge and size, between the two measured frames, turns the ground (--kz-image-bridge-mix) and
// swaps the picture and the caption. Each section keeps its own <img>, unseen: same file twice
// for one picture, two files for a day-to-night handover. The root says which tone the page is
// in (data-header-tone, read by Scroll Header) and sends kodza:tone, for a header of your own.
// Reduced motion, or a site pace of 0: nothing travels, each section shows its own picture.
// Tune it with the --kz-image-bridge-* variables and the constants below.
(() => {
  const SELECTOR = '[data-kodza-image-bridge]';
  // Shares of the pinned travel: 0, the picture sits in the first frame; 1, in the second
  const SLIDE_FROM = 0.04; // the slide and the reframing start here…
  const SLIDE_TO = 0.6;    // …and are over before the second section's text comes level
  const TONE_FROM = 0.06;  // the ground starts turning
  const TONE_TO = 0.46;    // the ground has turned
  const SHIFT_IN = 0.55;   // the text changes ink and the caption rolls past this share of the turn…
  const SHIFT_OUT = 0.45;  // …and go back under this one
  const SMOOTHING = 120;   // ms, how softly the frame follows the scroll (0: locked to it)
  const CAPTION_GAP = 12;  // px, between the frame and its caption

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const clamp01 = (n) => Math.min(1, Math.max(0, n));
  const soft = (t) => t * t * (3 - 2 * t); // slow out of one frame, slow into the other
  const lerp = (a, b, t) => a + (b - a) * t;

  // 'dark' or 'light', for any CSS colour (hex, rgb, oklch…): painted on a 1px canvas and read back,
  // then dark when white text would contrast more with it than black text
  let pixel = null;
  const toneOf = (color) => {
    pixel ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    pixel.clearRect(0, 0, 1, 1);
    pixel.fillStyle = '#fff';
    pixel.fillStyle = color.trim() || '#fff';
    pixel.fillRect(0, 0, 1, 1);
    const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data;
    const linear = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b) < 0.179 ? 'dark' : 'light';
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const part = (side) => root.querySelector(`.kodza-image-bridge__part--${side}`);
    const figure = (side) => root.querySelector(`.kodza-image-bridge__figure--${side}`);
    const imgFrom = figure('from')?.querySelector('img');
    const imgTo = figure('to')?.querySelector('img');
    if (!imgFrom || !imgTo) return;
    const styles = getComputedStyle(root);
    const tones = {
      from: toneOf(styles.getPropertyValue('--kz-image-bridge-from')),
      to: toneOf(styles.getPropertyValue('--kz-image-bridge-to')),
    };

    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    if (still) {
      ['from', 'to'].forEach((side) => { if (part(side)) part(side).dataset.headerTone = tones[side]; });
      return;
    }
    const smoothing = SMOOTHING * pace;

    // The travelling frame: both pictures stacked, and a caption whose words roll in pairs
    const make = (name, parent, tag = 'div') => {
      const el = document.createElement(tag);
      el.className = `kodza-image-bridge__${name}`;
      parent.append(el);
      return el;
    };
    const rail = make('rail', root);
    rail.setAttribute('aria-hidden', 'true');
    const anchor = make('anchor', rail);
    const frame = make('frame', anchor);
    const [first, second] = [imgFrom, imgTo].map((img) => {
      const shot = make('shot', frame, 'img');
      shot.alt = '';
      shot.src = img.currentSrc || img.src;
      shot.style.objectPosition = getComputedStyle(img).objectPosition;
      return shot;
    });
    const captions = ['from', 'to'].map((side) => [...(figure(side).querySelector('figcaption')?.children || [])]);
    const legend = make('legend', anchor);
    for (let index = 0; index < Math.max(captions[0].length, captions[1].length); index += 1) {
      const roll = make('roll', legend, 'span');
      captions.forEach((words) => { make('word', roll, 'span').textContent = words[index]?.textContent || ''; });
    }

    let a = null;       // the first frame, in the root's own pixels
    let b = null;       // the second one
    let travel = 0;     // px scrolled while the picture is pinned
    let scale = 1;
    let shown = 0;      // the share of the travel on screen now
    let shifted = null; // which side the text is on
    let seen = true;
    let raf = 0;
    let last = 0;

    const measure = () => {
      const base = root.getBoundingClientRect();
      scale = base.width / root.offsetWidth || 1; // a scaled parent must not shift the frames
      const box = (el) => {
        const rect = el.getBoundingClientRect();
        return { x: (rect.left - base.left) / scale, y: (rect.top - base.top) / scale, w: rect.width / scale, h: rect.height / scale };
      };
      a = box(imgFrom);
      b = box(imgTo);
      const top = a.y + a.h / 2;
      travel = Math.max(0, b.y + b.h / 2 - top);
      rail.style.top = `${top}px`;
      rail.style.height = `${travel}px`;
    };
    // How far the browser has carried the pinned anchor down its rail
    const read = () => (travel ? clamp01((anchor.getBoundingClientRect().top - rail.getBoundingClientRect().top) / scale / travel) : 0);
    const decide = (mix) => {
      const next = shifted ? mix > SHIFT_OUT : mix > SHIFT_IN;
      if (next === shifted) return;
      const started = shifted !== null;
      shifted = next;
      root.classList.toggle('is-shifted', next);
      const tone = next ? tones.to : tones.from;
      root.dataset.headerTone = tone;
      if (started || next) root.dispatchEvent(new CustomEvent('kodza:tone', { bubbles: true, detail: { tone, shifted: next } }));
    };
    const render = () => {
      const t = soft(clamp01((shown - SLIDE_FROM) / (SLIDE_TO - SLIDE_FROM)));
      const x = lerp(a.x, b.x, t);
      const w = lerp(a.w, b.w, t);
      const h = lerp(a.h, b.h, t);
      frame.style.left = `${x}px`;
      frame.style.top = `${-h / 2}px`;
      frame.style.width = `${w}px`;
      frame.style.height = `${h}px`;
      legend.style.left = `${x}px`;
      legend.style.top = `${h / 2 + CAPTION_GAP}px`;
      legend.style.width = `${w}px`;
      const mix = soft(clamp01((shown - TONE_FROM) / (TONE_TO - TONE_FROM)));
      root.style.setProperty('--kz-image-bridge-mix', mix.toFixed(4));
      second.style.opacity = mix.toFixed(4);
      decide(mix);
    };
    const tick = (now) => {
      raf = 0;
      const target = read();
      const step = Math.min(64, now - last);
      last = now;
      shown = smoothing ? shown + (target - shown) * (1 - Math.exp(-step / smoothing)) : target;
      if (Math.abs(target - shown) < 0.0004) shown = target;
      render();
      if (shown !== target) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (raf || !seen) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    // Measured again and set without easing: at the start, and when the layout changes
    const settle = () => {
      measure();
      shown = read();
      render();
    };

    root.classList.add('is-bridging');
    settle();
    // One frame later, so a page opened half-way down shows its state instead of playing it
    let moving = requestAnimationFrame(() => {
      moving = requestAnimationFrame(() => root.classList.add('is-moving'));
    });

    addEventListener('scroll', wake, { passive: true, signal });
    const resizes = new ResizeObserver(settle);
    [root, imgFrom, imgTo].forEach((el) => resizes.observe(el));
    const watcher = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      wake();
    });
    watcher.observe(root);

    signal.addEventListener('abort', () => {
      resizes.disconnect();
      watcher.disconnect();
      cancelAnimationFrame(raf);
      cancelAnimationFrame(moving);
      rail.remove();
      root.classList.remove('is-bridging', 'is-moving', 'is-shifted');
      root.style.removeProperty('--kz-image-bridge-mix');
      delete root.dataset.headerTone;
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
