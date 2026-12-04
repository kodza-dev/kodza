// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Zoom Through
// Draws the ground with the word cut out on a canvas, every frame, and dives into one letter as
// the page scrolls: the letter stays sharp at any scale. The letter is picked once the font is in,
// from the shape of the glyphs. Settings: the --kz-zoom-through-* variables in the CSS, data-into
// on the root (the index of the character to dive into, 0 first, spaces count), the constants
// under SELECTOR. The dive follows the scroll, so it does not follow --kz-motion-scale; a pace of
// 0 leaves the picture and the title at rest, like reduced motion.
(() => {
  const SELECTOR = '[data-kodza-zoom-through]';
  // Where things happen along the section's scroll, from 0 (it reaches the top) to 1 (it leaves)
  const DIVE_FROM = 0.04;  // the dive starts
  const DIVE_SPAN = 0.66;  // and takes this much of the scroll
  const MOVE_AT = 0.02;    // the labels on the ground lift away
  const IN_AT = 0.8;       // the title rises
  const OUT_AT = 0.74;     // and goes back down, a little earlier on the way up
  const IMAGE_FROM = 1.15; // the picture starts this much larger and settles at 1 with the dive
  const WORD_HEIGHT = 0.5; // the word fills the width, at most this share of the screen height
  const MAX_DPR = 2;       // device pixels per CSS pixel at most, and device pixels in all at most:
  const MAX_PIXELS = 12e6; // a huge screen gets a softer mask, not a slower one
  const SETTLE = 120;      // ms of calm after a resize or a new word before it measures again
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const stage = root.querySelector('.kodza-zoom-through__stage');
    const img = root.querySelector('.kodza-zoom-through__image');
    const src = root.querySelector('.kodza-zoom-through__word');
    if (still || !stage || !img || !src) return; // the picture and the title, at rest

    const veil = document.createElement('canvas');
    veil.className = 'kodza-zoom-through__veil';
    veil.setAttribute('aria-hidden', 'true');
    const ctx = veil.getContext('2d');
    if (!ctx) return;
    img.after(veil);

    let W = 0, H = 0, sx = 1, sy = 1, text = '', font = '', size = 0, track = 0, ink = '#0a0a0a', x0 = 0, base = 0;
    let zx = 0, zy = 0, best = 0, S = 1, letter = -1, ready = false, raf = 0, rt = 0, run = 0, last = -1;
    root.classList.add('is-live', 'is-wait');

    // The word as the page shows it: its case, its font, its tracking (in em, applied at any size)
    function read() {
      const cs = getComputedStyle(src);
      const lang = src.closest('[lang]')?.lang || undefined;
      let w = src.textContent.replace(/\s+/g, ' ').trim();
      try {
        if (cs.textTransform === 'uppercase') w = w.toLocaleUpperCase(lang);
        else if (cs.textTransform === 'lowercase') w = w.toLocaleLowerCase(lang);
      } catch (e) {
        w = cs.textTransform === 'lowercase' ? w.toLowerCase() : cs.textTransform === 'uppercase' ? w.toUpperCase() : w;
      }
      track = parseFloat(cs.letterSpacing) / parseFloat(cs.fontSize) || 0;
      return { w, at: (size) => `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}` };
    }
    const space = (g, size) => { if ('letterSpacing' in g) g.letterSpacing = `${track * size}px`; };

    // The ink map, the target and every frame are drawn by the same canvas text engine at the
    // same font size: an SVG mask is not, Chrome caps SVG text at about 10,000 device pixels and
    // the glyph shrinks under the zoom, so the dive lands between two letters.
    function locate(w, at) {
      const c = document.createElement('canvas');
      const g = c.getContext('2d', { willReadFrequently: true });
      if (!w || !g) return false;
      g.font = at(100);
      space(g, 100);
      const m = g.measureText(w);
      const left = m.actualBoundingBoxLeft || 0, right = m.actualBoundingBoxRight || m.width;
      const asc = m.actualBoundingBoxAscent || 0, desc = m.actualBoundingBoxDescent || 0;
      const iw = left + right, ih = asc + desc;
      if (!(iw > 0 && ih > 0)) return false;
      const gut = clamp(W * 0.04, 16, 40);
      const fs = Math.min(Math.max(1, W - 2 * gut) / iw, H * WORD_HEIGHT / ih) * 100;
      x0 = (W - iw * fs / 100) / 2 + left * fs / 100;
      base = (H - ih * fs / 100) / 2 + asc * fs / 100;
      font = at(fs);
      size = fs;
      const k = 0.5, cw = Math.max(4, Math.round(W * k)), ch = Math.max(4, Math.round(H * k));
      c.width = cw; c.height = ch;
      g.setTransform(k, 0, 0, k, 0, 0);
      g.font = font; space(g, fs); g.fillStyle = '#000'; g.fillText(w, x0, base);
      const d = g.getImageData(0, 0, cw, ch).data;
      const M = new Uint8Array(cw * ch);
      for (let p = 0; p < M.length; p++) M[p] = d[p * 4 + 3] > 200 ? 1 : 0;
      const st = cw + 1, I = new Uint32Array(st * (ch + 1));
      for (let y = 0; y < ch; y++) { let row = 0; for (let x = 0; x < cw; x++) { row += M[y * cw + x]; I[(y + 1) * st + x + 1] = I[y * st + x + 1] + row; } }
      const full = (x1, y1, x2, y2) => x1 >= 0 && y1 >= 0 && x2 <= cw && y2 <= ch &&
        I[y2 * st + x2] - I[y1 * st + x2] - I[y2 * st + x1] + I[y1 * st + x1] === (x2 - x1) * (y2 - y1);
      const fits = (cx, cy, r) => full(Math.floor(cx - cx * r), Math.floor(cy - cy * r), Math.ceil(cx + (cw - cx) * r), Math.ceil(cy + (ch - cy) * r));
      // The last frames of the dive show one and a half to four times the final window. If every
      // ink edge there is upright or level (a stem, a bar, the corner where they meet) the screen
      // opens in clean bands; a diagonal or a curve would sweep a black wedge across it just
      // before the picture. Each edge pixel is measured once: E counts the slanted ones, so a
      // window costs four lookups. A word with no upright stroke falls back to looser counts.
      const sum = (x1, y1, x2, y2) => {
        x1 = Math.max(0, x1); y1 = Math.max(0, y1); x2 = Math.min(cw, x2); y2 = Math.min(ch, y2);
        return x2 <= x1 || y2 <= y1 ? 0 : I[y2 * st + x2] - I[y1 * st + x2] - I[y2 * st + x1] + I[y1 * st + x1];
      };
      const E = new Uint32Array(st * (ch + 1));
      for (let y = 0; y < ch; y++) {
        let row = 0;
        for (let x = 0; x < cw; x++) {
          if (x > 0 && y > 0 && x < cw - 1 && y < ch - 1) {
            const v = M[y * cw + x];
            if (v !== M[y * cw + x + 1] || v !== M[(y + 1) * cw + x]) {
              const gx = sum(x + 1, y - 2, x + 4, y + 3) - sum(x - 2, y - 2, x + 1, y + 3);
              const gy = sum(x - 2, y + 1, x + 3, y + 4) - sum(x - 2, y - 2, x + 3, y + 1);
              const a = Math.atan2(Math.abs(gy), Math.abs(gx));
              if (a > 0.087 && a < 1.484) row++;
            }
          }
          E[(y + 1) * st + x + 1] = E[y * st + x + 1] + row;
        }
      }
      const slant = (cx, cy, r) => {
        const x1 = Math.max(1, Math.floor(cx - cx * r)), y1 = Math.max(1, Math.floor(cy - cy * r));
        const x2 = Math.min(cw - 1, Math.ceil(cx + (cw - cx) * r)), y2 = Math.min(ch - 1, Math.ceil(cy + (ch - cy) * r));
        const n = E[y2 * st + x2] - E[y1 * st + x2] - E[y2 * st + x1] + E[y1 * st + x1];
        return n / Math.max(1, 2 * (x2 - x1 + y2 - y1));
      };
      const clean = (cx, cy, r) => slant(cx, cy, r * 1.5) <= 0.08 && slant(cx, cy, r * 2) <= 0.08
        && slant(cx, cy, r * 3) <= 0.1 && slant(cx, cy, r * 4) <= 0.14;
      const straight = (cx, cy, r, lv) => lv === 2 ? clean(cx, cy, r)
        : lv === 1 ? slant(cx, cy, r * 2) <= 0.1 && slant(cx, cy, r * 3) <= 0.3 && slant(cx, cy, r * 4) <= 0.46 : true;
      const cand = [];
      for (let cy = 1; cy < ch - 1; cy += 2) {
        for (let cx = 1; cx < cw - 1; cx++) {
          if (!M[cy * cw + cx]) continue;
          let lo = 0, hi = 1;
          for (let i = 0; i < 16; i++) { const mid = (lo + hi) / 2; if (fits(cx, cy, mid)) lo = mid; else hi = mid; }
          if (lo > 0) cand.push({ cx, cy, r: lo });
        }
      }
      cand.sort((a, b) => b.r - a.r);
      const search = (xa, xb, lv, floor = 0) => {
        for (const c of cand) {
          if (c.r < floor) break;
          if (c.cx >= xa && c.cx < xb && straight(c.cx, c.cy, c.r * 0.97, lv)) return { ...c, xa, xb, lv };
        }
        return { r: 0, xa, xb, lv };
      };
      const chars = Array.from(w), hint = root.dataset.into;
      const pre = (n) => g.measureText(chars.slice(0, n).join('')).width;
      const span = (i) => [Math.floor((x0 + pre(i)) * k), Math.ceil((x0 + pre(i + 1)) * k)];
      const off = (i) => Math.abs(x0 + (pre(i) + pre(i + 1)) / 2 - W / 2);
      const order = hint != null && hint !== '' ? [clamp(Math.round(+hint) || 0, 0, chars.length - 1)]
        : chars.map((c, i) => i).filter((i) => chars[i].trim()).sort((a, b) => off(a) - off(b)).slice(0, 4);
      let pick = null;
      for (const lv of [2, 1]) {
        const all = search(0, cw, lv);
        if (!(all.r > 0)) continue;
        for (const i of order) { const one = search(...span(i), lv, all.r * 0.6); if (one.r > 0) { pick = one; break; } }
        if (!pick) pick = all;
        break;
      }
      if (!pick) pick = search(0, cw, 0);
      if (!(pick.r > 0)) return false;
      const r0 = pick.r * 0.97, mx = cw / 2, my = ch / 2, near = [];
      for (let cy = 1; cy < ch - 1; cy++) {
        for (let cx = Math.max(1, pick.xa); cx < Math.min(cw - 1, pick.xb); cx++) {
          if (M[cy * cw + cx] && fits(cx, cy, r0)) near.push({ cx, cy, dd: (cx - mx) ** 2 + (cy - my) ** 2 });
        }
      }
      near.sort((a, b) => a.dd - b.dd);
      const hit = near.find((c) => straight(c.cx, c.cy, r0, pick.lv)) || pick;
      zx = hit.cx / k; zy = hit.cy / k; best = r0; S = Math.max(1.5, 1.3 / r0);
      letter = chars.findIndex((c, i) => { const [a, b] = span(i); return hit.cx >= a && hit.cx < b; });
      return true;
    }

    async function measure() {
      const id = ++run;
      const { w, at } = read();
      try { await document.fonts.ready; if (w) await document.fonts.load(at(100), w); } catch (e) {}
      if (id !== run || signal.aborted) return;
      W = stage.clientWidth; H = stage.clientHeight;
      if (!W || !H) return;
      const dpr = Math.min(devicePixelRatio || 1, MAX_DPR, Math.sqrt(MAX_PIXELS / (W * H)));
      const vw = Math.max(1, Math.round(W * dpr)), vh = Math.max(1, Math.round(H * dpr));
      if (veil.width !== vw || veil.height !== vh) { veil.width = vw; veil.height = vh; }
      sx = vw / W; sy = vh / H;
      ink = getComputedStyle(veil).color;
      text = w;
      letter = -1;
      ready = locate(w, at);
      root.dataset.letter = String(letter);
      root.classList.remove('is-wait');
      last = -1;
      update();
    }

    function draw(s) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, veil.width, veil.height);
      if (s * best >= 1.05) return false;
      ctx.fillStyle = ink; ctx.fillRect(0, 0, veil.width, veil.height);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.setTransform(s * sx, 0, 0, s * sy, (zx - s * zx) * sx, (zy - s * zy) * sy);
      ctx.font = font; space(ctx, size);
      ctx.fillStyle = '#000'; ctx.fillText(text, x0, base);
      return true;
    }

    function update() {
      raf = 0;
      const r = root.getBoundingClientRect(), vh = innerHeight;
      if (last >= 0 && (r.bottom <= 0 || r.top >= vh)) return;
      const p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
      const t = clamp((p - DIVE_FROM) / DIVE_SPAN, 0, 1);
      const e = 0.5 - 0.5 * Math.cos(Math.PI * t);
      if (e !== last) {
        last = e;
        const shown = ready && draw(Math.exp(Math.log(S) * e));
        veil.style.visibility = shown ? '' : 'hidden';
        img.style.transform = `scale(${(IMAGE_FROM - (IMAGE_FROM - 1) * e).toFixed(4)})`;
      }
      root.classList.toggle('is-moving', p > MOVE_AT);
      if (p > IN_AT) root.classList.add('is-in');
      else if (p < OUT_AT) root.classList.remove('is-in');
    }

    const later = () => { clearTimeout(rt); rt = setTimeout(measure, SETTLE); };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true, signal });
    let sized = false; // the first call only reports the size measure() starts from
    const ro = new ResizeObserver(() => { if (sized) later(); sized = true; });
    ro.observe(stage);
    const mo = new MutationObserver(later);
    mo.observe(src, { characterData: true, childList: true, subtree: true, attributes: true });
    mo.observe(root, { attributes: true, attributeFilter: ['data-into'] });
    document.fonts?.addEventListener('loadingdone', later, { signal });
    const watchDpr = () => matchMedia(`(resolution: ${devicePixelRatio}dppx)`)
      .addEventListener('change', () => { later(); watchDpr(); }, { once: true, signal });
    watchDpr();
    signal.addEventListener('abort', () => {
      clearTimeout(rt);
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      veil.remove();
      img.style.removeProperty('transform');
      root.classList.remove('is-live', 'is-wait', 'is-moving', 'is-in');
      delete root.dataset.letter;
    }, { once: true });
    measure();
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
