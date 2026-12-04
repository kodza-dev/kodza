// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Elastic Open
// Opens a project's photo from its slot in the grid to the whole stage, as a rubber sheet pulled by
// its edges, in native WebGL: a 48 x 48 mesh whose every row and column has its own delay, so the
// picture stretches unevenly on the way, which a CSS transform (one uniform scale) cannot do. Once
// it lands, the page's own img takes over, pixel for pixel, and WebGL draws nothing until the next
// open or close. Without WebGL the photo opens from its slot by a clip-path.
// Settings: the --kz-elastic-open-* variables in the CSS, and the constants right below.
(() => {
  const SELECTOR = '[data-kodza-elastic-open]';
  const OPEN_MS = 1400; // the pull, slot to stage (times the site's pace)
  const CLOSE_MS = 1150; // and back into the slot
  const TEXT_AT = 0.7; // the project's lines start rising at this share of the pull, before the sheet lands
  const CLOSE_WAIT = 220; // ms: on close, the lines go back into their masks before the sheet leaves
  const SPREAD = 0.55; // how unevenly the edges travel: 0 opens in one block, more lets the far edge lag further
  const OVERSHOOT = 0.7; // how far the sheet goes past its place before it settles: 0.7 is about 2 %, 0 none
  const MESH = 48; // rows and columns of the sheet: enough for a smooth stretch at any size
  const FALLBACK_SHARE = 0.7; // without WebGL, the clip-path takes this share of the pull's time
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const smooth = (t) => t * t * (3 - 2 * t);
  const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const mix = (a, b, t) => a + (b - a) * t;

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const stage = root.querySelector('.kodza-elastic-open__stage');
    const grid = root.querySelector('.kodza-elastic-open__grid');
    const cover = root.querySelector('.kodza-elastic-open__cover');
    const cards = [...root.querySelectorAll('.kodza-elastic-open__card')];
    if (!stage || !cover || !cards.length) return;
    const photo = cover.querySelector('.kodza-elastic-open__photo');
    const closeButton = cover.querySelector('.kodza-elastic-open__close');
    const slots = ['kind', 'place', 'name', 'text'].map((key) => [key, cover.querySelector(`[data-${key}]`)]);

    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    let sheet = null;
    let noSheet = still;
    let current = null;
    let busy = false;
    let pulled = false; // the open photo came out by WebGL, so it goes back the same way
    let returnFocus = false; // the card had focus when it opened: the grid going inert dropped it

    const wait = (ms) => new Promise((resolve) => {
      const timer = setTimeout(resolve, ms);
      signal.addEventListener('abort', () => {
        clearTimeout(timer);
        resolve();
      }, { once: true });
    });

    const thumbOf = (card) => card.querySelector('.kodza-elastic-open__thumb');

    const fill = (card) => {
      const img = card.querySelector('img');
      const name = card.querySelector('.kodza-elastic-open__name')?.textContent.trim() || img?.alt || '';
      slots.forEach(([key, el]) => {
        if (el) el.textContent = key === 'name' ? name : card.dataset[key] || '';
      });
      cover.setAttribute('aria-label', name);
      const src = card.dataset.src || img?.currentSrc || img?.src || '';
      if (photo.getAttribute('src') !== src) photo.src = src;
      photo.alt = img?.alt || '';
    };

    // The slot and the stage, in the stage's own pixels: a parent scaled by a transform (a theme,
    // a thumbnail) does not shift them
    const rects = (card) => {
      const box = stage.getBoundingClientRect();
      const scale = box.width / stage.offsetWidth || 1;
      const slot = thumbOf(card).getBoundingClientRect();
      return {
        from: [(slot.left - box.left) / scale - stage.clientLeft, (slot.top - box.top) / scale - stage.clientTop, slot.width / scale, slot.height / scale],
        to: [0, 0, stage.clientWidth, stage.clientHeight],
        radius: parseFloat(getComputedStyle(thumbOf(card)).borderTopLeftRadius) || 0,
        scale,
      };
    };

    // The stage taller than what shows of it: the page brings it to the middle of the screen, and
    // takes it back on close if the visitor has not scrolled meanwhile
    let scrolledFrom = null;
    let scrolledTo = null;
    const recentre = () => {
      scrolledFrom = null;
      const box = stage.getBoundingClientRect();
      if (box.top >= 0 && box.bottom <= window.innerHeight) return;
      const by = box.top - Math.max(0, (window.innerHeight - box.height) / 2);
      const top = Math.min(Math.max(0, window.scrollY + by), document.documentElement.scrollHeight - window.innerHeight);
      if (Math.abs(top - window.scrollY) < 1) return;
      scrolledFrom = window.scrollY;
      scrolledTo = top;
      window.scrollTo({ top, behavior: still ? 'auto' : 'smooth' });
    };
    const scrollBack = () => {
      if (scrolledFrom === null) return;
      if (Math.abs(window.scrollY - scrolledTo) < 2) window.scrollTo({ top: scrolledFrom, behavior: still ? 'auto' : 'smooth' });
      scrolledFrom = null;
    };

    const sheetOf = () => {
      if (sheet || noSheet) return sheet;
      sheet = createSheet(stage, signal, () => {
        sheet = null;
        noSheet = true;
      });
      if (!sheet) noSheet = true;
      return sheet;
    };

    // Without WebGL: the cover is cut to the slot, then the cut opens to the stage
    const clipFor = (r) => {
      const [x, y, w, h] = r.from;
      const [, , W, H] = r.to;
      return `inset(${y}px ${W - x - w}px ${H - y - h}px ${x}px round ${r.radius}px)`;
    };
    const unclip = (card, opening) => {
      const r = rects(card);
      const frames = [{ clipPath: clipFor(r) }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }];
      const run = cover.animate(opening ? frames : frames.reverse(), {
        duration: (opening ? OPEN_MS : CLOSE_MS) * FALLBACK_SHARE * pace,
        easing: 'cubic-bezier(0.76, 0, 0.24, 1)',
      });
      signal.addEventListener('abort', () => run.cancel(), { once: true });
      return run.finished.catch(() => {});
    };

    async function open(card, fromKeyboard) {
      if (busy || current) return;
      busy = true;
      current = card;
      returnFocus = document.activeElement === card;
      root.classList.add('is-busy');
      card.setAttribute('aria-expanded', 'true');
      fill(card);
      recentre();
      const img = card.querySelector('img');
      await Promise.all([decoded(photo, signal), img ? decoded(img, signal) : null]);
      if (signal.aborted) return;
      grid.inert = true;
      const engine = sheetOf();
      pulled = !!engine && engine.take(photo.naturalWidth ? photo : img);
      if (pulled) {
        card.classList.add('is-out');
        await engine.run(card, rects(card), 0, 1, OPEN_MS * pace, () => {
          cover.classList.add('is-veiled', 'is-early');
          cover.hidden = false;
          requestAnimationFrame(() => cover.classList.add('is-in'));
        });
        if (signal.aborted) return;
        cover.hidden = false;
        cover.classList.add('is-in');
        cover.classList.remove('is-early');
        engine.clear();
      } else {
        cover.hidden = false;
        if (still) {
          cover.classList.add('is-in');
        } else {
          card.classList.add('is-out');
          const run = unclip(card, true);
          requestAnimationFrame(() => cover.classList.add('is-in'));
          await run;
          if (signal.aborted) return;
        }
      }
      if (fromKeyboard) closeButton?.focus({ preventScroll: true });
      busy = false;
    }

    async function close() {
      if (busy || !current) return;
      busy = true;
      const card = current;
      const active = document.activeElement;
      const hadFocus = cover.contains(active) || (returnFocus && (!active || active === document.body));
      cover.classList.remove('is-in');
      // Focus goes home at once, not after the sheet has flown back; open() waits on busy meanwhile
      grid.inert = false;
      if (hadFocus) card.focus({ preventScroll: true });
      scrollBack();
      if (still) {
        cover.hidden = true;
      } else {
        await wait(CLOSE_WAIT * pace);
        if (signal.aborted) return;
        const engine = pulled ? sheet : null;
        if (engine) {
          const run = engine.run(card, rects(card), 1, 0, CLOSE_MS * pace);
          cover.hidden = true;
          cover.classList.remove('is-veiled');
          await run;
          if (signal.aborted) return;
          engine.clear();
        } else {
          await unclip(card, false);
          if (signal.aborted) return;
          cover.hidden = true;
          cover.classList.remove('is-veiled');
        }
      }
      card.classList.remove('is-out');
      card.setAttribute('aria-expanded', 'false');
      current = null;
      busy = false;
      root.classList.remove('is-busy');
    }

    // A click from the keyboard (Enter, Space) has no pointer: detail is 0
    cards.forEach((card) => card.addEventListener('click', (event) => open(card, event.detail === 0), { signal }));
    closeButton?.addEventListener('click', () => close(), { signal });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && current && !event.defaultPrevented) close();
    }, { signal });
  }

  const VERTEX = `
    attribute vec2 aPos;
    uniform vec4 uFrom;
    uniform vec4 uTo;
    uniform vec2 uView;
    uniform float uP;
    uniform float uSpread;
    uniform float uLift;
    uniform float uOvershoot;
    varying vec2 vUv;
    // Smooth both ways, then a little past 1 before settling on it
    float ease(float l) {
      float m = l * l * (3.0 - 2.0 * l) - 1.0;
      return 1.0 + (1.0 + uOvershoot) * m * m * m + uOvershoot * m * m;
    }
    void main() {
      vec2 a = uFrom.xy + aPos * uFrom.zw;
      vec2 b = uTo.xy + aPos * uTo.zw;
      // The farther a point of the sheet has to go, the later it leaves: the near edge arrives first
      vec2 lag = clamp(abs(b - a) / uLift, 0.0, 1.0);
      vec2 l = clamp(uP * (1.0 + uSpread) - lag * uSpread, 0.0, 1.0);
      vec2 p = vec2(mix(a.x, b.x, ease(l.x)), mix(a.y, b.y, ease(l.y)));
      vec2 clip = p / uView * 2.0 - 1.0;
      gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
      vUv = aPos;
    }`;
  const FRAGMENT = `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D uTex;
    uniform vec4 uCrop;
    uniform vec2 uSize;
    uniform float uRadius;
    uniform float uVeil;
    // The veil of the CSS, stop for stop
    float veil(float y) {
      if (y < 0.28) return mix(0.4, 0.0, y / 0.28);
      if (y < 0.5) return 0.0;
      return mix(0.0, 0.66, (y - 0.5) / 0.5);
    }
    void main() {
      vec2 q = abs(vUv * uSize - uSize * 0.5) - (uSize * 0.5 - uRadius);
      float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
      float inside = clamp(0.5 - d, 0.0, 1.0);
      if (inside < 0.01) discard;
      vec3 c = texture2D(uTex, uCrop.zw + vUv * uCrop.xy).rgb;
      c = mix(c, vec3(10.0 / 255.0), veil(vUv.y) * uVeil);
      gl_FragColor = vec4(c * inside, inside);
    }`;

  // The part of the picture object-fit: cover shows in a w x h box: scale and offset of its uv
  const crop = (iw, ih, w, h) => {
    const sx = iw / ih > w / h ? (w / h) / (iw / ih) : 1;
    const sy = iw / ih > w / h ? 1 : (iw / ih) / (w / h);
    return [sx, sy, (1 - sx) / 2, (1 - sy) / 2];
  };

  const decoded = (img, signal) => {
    if (img.complete && img.naturalWidth) return img.decode().catch(() => {});
    return new Promise((resolve) => {
      img.addEventListener('load', () => resolve(img.decode().catch(() => {})), { once: true, signal });
      img.addEventListener('error', resolve, { once: true, signal });
      signal.addEventListener('abort', resolve, { once: true });
    });
  };

  // The sheet: one canvas over the stage, made on the first open and kept for the closes. It is in
  // the page and draws only while the photo travels; the rest of the time the page's img shows
  function createSheet(stage, signal, onLost) {
    const canvas = document.createElement('canvas');
    canvas.className = 'kodza-elastic-open__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const options = { alpha: true, premultipliedAlpha: true, antialias: true, depth: false, stencil: false, powerPreference: 'low-power' };
    // WebGL 2 for mipmaps at any size: a 1400px photo in a 300px slot stays smooth
    let gl = canvas.getContext('webgl2', options);
    const mips = !!gl;
    gl = gl || canvas.getContext('webgl', options);
    if (!gl) return null;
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
    const mesh = [];
    for (let j = 0; j < MESH; j++) {
      for (let i = 0; i < MESH; i++) {
        const x0 = i / MESH;
        const x1 = (i + 1) / MESH;
        const y0 = j / MESH;
        const y1 = (j + 1) / MESH;
        mesh.push(x0, y0, x1, y0, x0, y1, x1, y0, x1, y1, x0, y1);
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = {};
    ['uFrom', 'uTo', 'uView', 'uP', 'uSpread', 'uLift', 'uOvershoot', 'uTex', 'uCrop', 'uSize', 'uRadius', 'uVeil'].forEach((name) => {
      u[name] = gl.getUniformLocation(program, name);
    });
    gl.uniform1i(u.uTex, 0);
    gl.uniform1f(u.uSpread, SPREAD);
    gl.uniform1f(u.uOvershoot, OVERSHOOT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    const texture = gl.createTexture();
    let taken = null;
    let size = [0, 0];
    let frame = 0;
    let lost = false;

    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      lost = true;
      cancelAnimationFrame(frame);
      canvas.remove();
      onLost();
    }, { signal });
    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frame);
      if (!lost) gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    }, { once: true });

    const fit = (scale) => {
      const dpr = Math.min(3, Math.min(window.devicePixelRatio || 1, 2) * scale);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(u.uView, canvas.clientWidth || 1, canvas.clientHeight || 1);
    };

    const draw = (p, r) => {
      const e = inOut(clamp(p));
      const from = crop(size[0], size[1], r.from[2], r.from[3]);
      const to = crop(size[0], size[1], r.to[2], r.to[3]);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u.uP, p);
      gl.uniform4fv(u.uCrop, from.map((v, i) => mix(v, to[i], e)));
      gl.uniform2f(u.uSize, mix(r.from[2], r.to[2], e), mix(r.from[3], r.to[3], e));
      gl.uniform1f(u.uRadius, mix(r.radius, 0, e));
      gl.uniform1f(u.uVeil, smooth(clamp((p - 0.2) / 0.7)));
      gl.drawArrays(gl.TRIANGLES, 0, MESH * MESH * 6);
    };

    return {
      // The photo as a texture, once per picture. False when it cannot be read (another site, no CORS)
      take(img) {
        if (lost || !img?.naturalWidth) return false;
        const src = img.currentSrc || img.src;
        if (taken === src) return true;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        } catch {
          taken = null;
          return false;
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        if (mips) {
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        } else {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        }
        taken = src;
        size = [img.naturalWidth, img.naturalHeight];
        return true;
      },
      // From p to q in ms; cue() once the pull passes TEXT_AT. The first frame is drawn right away,
      // so the page can hide its own img in the same frame
      run(card, r, p, q, ms, cue) {
        if (lost) return Promise.resolve();
        if (!canvas.isConnected) stage.append(canvas);
        fit(r.scale);
        // The farthest any edge travels: the sheet's lag is measured against it
        const far = Math.max(1, ...[0, 1].flatMap((k) => [
          Math.abs(r.to[0] + k * r.to[2] - r.from[0] - k * r.from[2]),
          Math.abs(r.to[1] + k * r.to[3] - r.from[1] - k * r.from[3]),
        ]));
        gl.uniform4fv(u.uFrom, r.from);
        gl.uniform4fv(u.uTo, r.to);
        gl.uniform1f(u.uLift, far);
        draw(p, r);
        return new Promise((resolve) => {
          const start = performance.now();
          const step = (now) => {
            if (lost || signal.aborted) return resolve();
            const t = ms > 0 ? clamp((now - start) / ms) : 1;
            draw(mix(p, q, t), r);
            if (cue && t >= TEXT_AT) {
              cue();
              cue = null;
            }
            if (t < 1) frame = requestAnimationFrame(step);
            else resolve();
          };
          frame = requestAnimationFrame(step);
          signal.addEventListener('abort', () => resolve(), { once: true });
        });
      },
      clear() {
        if (!lost) gl.clear(gl.COLOR_BUFFER_BIT);
        canvas.remove();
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
