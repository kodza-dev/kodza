// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Halftone Develop
// Prints each picture as a halftone screen that develops into the photo as it crosses the screen,
// in native WebGL. One shared context draws every picture into its own canvas, laid over the real
// img, which stays in the page and takes over once the picture is developed.
// Settings: the --kz-halftone-develop-* variables in the CSS, and the timing right below.
(() => {
  const SELECTOR = '[data-kodza-halftone-develop]';
  // Where the picture is on the screen sets how far it is developed, both ways: 0 as its top edge
  // comes in at the bottom of the screen, 1 once it has risen this share of the screen's height
  // plus half its own (about the middle of the screen)
  const DEVELOPED_AT = 0.48;
  const GROW_UNTIL = 0.55; // the dots have all grown, in their wave from the top left, by this point
  const FINE_FROM = 0.5; // then the screen gets finer, from here
  const FINE_TO = 0.92; // to here
  const FINEST = 1.6; // px between two dots at the finest screen, just before the photo shows through
  const REVEAL_FROM = 0.86; // the continuous-tone photo shows through the dots from here to the end
  const FOLLOW = 130; // ms: how closely the picture follows the scroll, so a wheel notch does not jump
  const KEEP_NEAR = '50%'; // a picture keeps its texture this far from the screen, freed beyond
  const DRAW_NEAR = '20%'; // and is drawn from this far, so it is ready before it shows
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
    const img = root.querySelector('img');
    if (!img) return;
    const picture = img.closest('picture');
    const target = picture && root.contains(picture) ? picture : img;
    const frame = document.createElement('span');
    frame.className = 'kodza-halftone-develop__frame';
    target.replaceWith(frame);
    frame.append(target);

    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    if (still || !window.WebGLRenderingContext) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'kodza-halftone-develop__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    frame.append(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // The picture waits for its first screen, so it never shows developed before turning to dots
    root.classList.add('is-pending');

    const item = {
      root, img, frame, canvas, ctx, pace,
      near: false, seen: false, live: false, developed: false, dirty: true, tex: null,
      width: 0, height: 0, ratio: 1, crop: [1, 1, 0, 0], cell: 11,
      ink: [0, 0, 0], paper: [1, 1, 1], tone: [1, -1], shown: null, drawn: -1,
    };
    measure(item);
    join(item);

    const settle = () => root.classList.remove('is-pending');
    const load = () => {
      if (!item.near) return;
      // No WebGL: the picture stays as it is
      if (!engine.gl && !start()) return settle();
      Promise.resolve(img.decode ? img.decode() : null).catch(() => {}).then(() => {
        if (signal.aborted || !item.near || !engine.gl) return;
        if (!img.naturalWidth) return img.complete && settle();
        upload(item);
        if (!item.tex) return settle();
        measure(item);
        wake();
      });
    };
    item.load = load;

    const near = new IntersectionObserver(([entry]) => {
      item.near = entry.isIntersecting;
      if (item.near) load();
      else drop(item);
    }, { rootMargin: `${KEEP_NEAR} 0px` });
    near.observe(frame);
    const seen = new IntersectionObserver(([entry]) => {
      item.seen = entry.isIntersecting;
      item.dirty = true;
      if (item.seen) wake();
    }, { rootMargin: `${DRAW_NEAR} 0px` });
    seen.observe(frame);
    const resized = new ResizeObserver(() => {
      measure(item);
      wake();
    });
    resized.observe(frame);
    // A new source (srcset at another width, a swapped src) is printed again; a broken one shows as it is
    img.addEventListener('load', load, { signal });
    img.addEventListener('error', settle, { signal });

    signal.addEventListener('abort', () => {
      near.disconnect();
      seen.disconnect();
      resized.disconnect();
      drop(item);
      leave(item);
      root.classList.remove('is-pending', 'is-live', 'is-developed');
    }, { once: true });
  }

  // The engine, shared by every Halftone Develop on the page: one WebGL context (a page holds only a
  // handful), one frame loop that runs while a picture moves and sleeps when they all rest.
  const engine = { gl: null, canvas: null, program: null, uniforms: null, controller: null, items: new Set(), frame: 0, last: 0 };
  let probe = null;

  const VERTEX = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos;
      gl_Position = vec4(aPos.x * 2.0 - 1.0, 1.0 - aPos.y * 2.0, 0.0, 1.0);
    }`;
  // The screen is a grid turned 45 degrees. Each pixel finds the centre of its cell, reads the
  // photo's grey around that centre, and lies inside or outside the dot that grey asks for
  const FRAGMENT = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform sampler2D uTex;
    uniform vec2 uSize;
    uniform vec4 uCrop;
    uniform float uCell;
    uniform float uGrow;
    uniform float uReveal;
    uniform vec3 uInk;
    uniform vec3 uPaper;
    uniform vec2 uTone;
    varying vec2 vUv;
    vec3 photo(vec2 p) {
      vec2 uv = clamp(p / uSize, 0.0, 1.0);
      return texture2D(uTex, uv * uCrop.xy + uCrop.zw).rgb;
    }
    float grey(vec2 p) {
      return dot(photo(p), vec3(0.2126, 0.7152, 0.0722));
    }
    void main() {
      const float s = 0.70710678;
      vec2 px = vUv * uSize;
      vec2 g = vec2(s * px.x + s * px.y, s * px.y - s * px.x) / uCell;
      vec2 cell = floor(g) + 0.5;
      vec2 centre = vec2(s * cell.x - s * cell.y, s * cell.x + s * cell.y) * uCell;
      float q = uCell * 0.25;
      float lum = (grey(centre) + grey(centre + vec2(q, 0.0)) + grey(centre - vec2(q, 0.0)) + grey(centre + vec2(0.0, q)) + grey(centre - vec2(0.0, q))) * 0.2;
      float dark = clamp((lum - uTone.x) / uTone.y, 0.0, 1.0);
      vec2 at = clamp(centre / uSize, 0.0, 1.0);
      float grow = smoothstep(0.0, 1.0, clamp(uGrow * 1.8 - (at.x + at.y) * 0.4, 0.0, 1.0));
      float r = (0.08 + sqrt(dark) * 0.66) * grow;
      float ink = clamp((r - length(g - cell)) * uCell + 0.5, 0.0, 1.0) * clamp(r * uCell * 2.0, 0.0, 1.0);
      vec3 printed = mix(uPaper, uInk, ink);
      gl_FragColor = vec4(mix(printed, photo(px), uReveal), 1.0);
    }`;

  function start() {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl) return false;
    engine.canvas = canvas;
    engine.gl = gl;
    if (!setup()) {
      engine.gl = null;
      return false;
    }
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      engine.program = null;
      engine.items.forEach((item) => {
        item.tex = null;
        show(item, false);
      });
    }, { signal: engine.controller.signal });
    canvas.addEventListener('webglcontextrestored', () => {
      if (!setup()) return;
      engine.items.forEach((item) => item.load?.());
    }, { signal: engine.controller.signal });
    return true;
  }

  function setup() {
    const { gl } = engine;
    const shader = (type, source) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    engine.uniforms = {};
    ['uTex', 'uSize', 'uCrop', 'uCell', 'uGrow', 'uReveal', 'uInk', 'uPaper', 'uTone'].forEach((name) => {
      engine.uniforms[name] = gl.getUniformLocation(program, name);
    });
    gl.uniform1i(engine.uniforms.uTex, 0);
    gl.enable(gl.SCISSOR_TEST);
    engine.program = program;
    return true;
  }

  function join(item) {
    if (!engine.items.size) {
      engine.controller = new AbortController();
      const { signal } = engine.controller;
      // Any scroll, the page's or a scrolling box's: each picture reads where it is on the screen
      document.addEventListener('scroll', wake, { capture: true, passive: true, signal });
      window.addEventListener('resize', () => engine.items.forEach((each) => measure(each)), { signal });
    }
    engine.items.add(item);
  }

  function leave(item) {
    engine.items.delete(item);
    if (engine.items.size) return;
    // The last one gone: the context goes too, it is not kept for nothing
    cancelAnimationFrame(engine.frame);
    engine.frame = 0;
    engine.controller?.abort();
    engine.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    Object.assign(engine, { gl: null, canvas: null, program: null, uniforms: null, controller: null });
  }

  function upload(item) {
    const { gl } = engine;
    if (!engine.program) return;
    const tex = item.tex || gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, item.img);
    } catch {
      // A picture from another site without CORS cannot be read: it stays as it is
      gl.deleteTexture(tex);
      item.tex = null;
      return;
    }
    // No mipmaps: each dot reads its own cell of the photo, never a blur of its neighbours
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    item.tex = tex;
    item.dirty = true;
  }

  function drop(item) {
    if (item.tex && engine.gl) engine.gl.deleteTexture(item.tex);
    item.tex = null;
    item.shown = null;
    show(item, false);
    item.canvas.width = item.canvas.height = 0;
  }

  function show(item, live) {
    item.live = live;
    item.root.classList.toggle('is-live', live);
  }

  function develop(item, developed) {
    if (item.developed === developed) return;
    item.developed = developed;
    item.root.classList.toggle('is-developed', developed);
  }

  // Everything the drawing reads from the page, read again when the frame changes size
  function measure(item) {
    const { frame, img, canvas } = item;
    const width = frame.offsetWidth;
    const height = frame.offsetHeight;
    // A parent scaled by transform (a thumbnail, a theme): the canvas keeps its sharpness
    const scale = width ? frame.getBoundingClientRect().width / width : 1;
    item.ratio = Math.min(Math.min(window.devicePixelRatio || 1, 2) * scale, 3);
    item.width = width;
    item.height = height;
    const w = Math.round(width * item.ratio);
    const h = Math.round(height * item.ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const cell = parseFloat(getComputedStyle(item.root).getPropertyValue('--kz-halftone-develop-cell'));
    item.cell = Math.max(Number.isFinite(cell) ? cell : 11, FINEST);
    item.ink = colorOf(getComputedStyle(canvas).color);
    item.paper = colorOf(getComputedStyle(frame).color);
    // The photo's grey maps onto the pair: on dark paper with light ink, a dark photo is little ink
    const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const span = lum(item.ink) - lum(item.paper);
    item.tone = Math.abs(span) < 0.05 ? [1, -1] : [lum(item.paper), span];
    // object-fit: cover on the picture (a site that crops it to a ratio) is cut the same way
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    item.crop = [1, 1, 0, 0];
    if (iw && ih && width && height && getComputedStyle(img).objectFit === 'cover') {
      const box = width / height;
      const own = iw / ih;
      const sx = own > box ? box / own : 1;
      const sy = own > box ? 1 : own / box;
      item.crop = [sx, sy, (1 - sx) / 2, (1 - sy) / 2];
    }
    item.dirty = true;
  }

  function colorOf(value) {
    if (!probe) {
      probe = document.createElement('canvas');
      probe.width = probe.height = 1;
      probe = probe.getContext('2d', { willReadFrequently: true });
    }
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = '#000';
    probe.fillStyle = value;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  }

  function wake() {
    if (engine.frame || !engine.items.size) return;
    engine.last = performance.now();
    engine.frame = requestAnimationFrame(tick);
  }

  const clamp = (v) => Math.min(Math.max(v, 0), 1);
  const smooth = (t) => t * t * (3 - 2 * t);

  function tick(now) {
    engine.frame = 0;
    if (!engine.program) return;
    const dt = Math.min(Math.max(now - engine.last, 1), 100);
    engine.last = now;
    const screen = window.innerHeight || document.documentElement.clientHeight;
    let moving = false;
    engine.items.forEach((item) => {
      if (!item.tex) return;
      const rect = item.frame.getBoundingClientRect();
      const goal = clamp((screen - rect.top) / (DEVELOPED_AT * screen + rect.height / 2));
      if (item.shown === null) {
        // A picture already on the screen develops in front of you; one out of sight is where its place says
        item.shown = rect.bottom > 0 && rect.top < screen ? 0 : goal;
      }
      if (item.seen) item.shown += (goal - item.shown) * (1 - Math.exp(-dt / (FOLLOW * item.pace)));
      else item.shown = goal;
      if (Math.abs(goal - item.shown) < 0.001) item.shown = goal;
      else moving = true;
      draw(item);
    });
    if (moving) wake();
  }

  function draw(item) {
    const shown = item.shown;
    const reveal = smooth(clamp((shown - REVEAL_FROM) / (1 - REVEAL_FROM)));
    if (reveal >= 1) {
      // Developed: the real picture takes over, sharper than any texture
      develop(item, true);
      item.root.classList.remove('is-pending');
      return;
    }
    if (!item.seen || (!item.dirty && item.drawn === shown)) return;
    const { gl, uniforms: u } = engine;
    const { canvas, ctx, ratio } = item;
    const w = canvas.width;
    const h = canvas.height;
    if (!w || !h) return;
    const glCanvas = engine.canvas;
    if (glCanvas.width < w || glCanvas.height < h) {
      glCanvas.width = Math.max(glCanvas.width, w);
      glCanvas.height = Math.max(glCanvas.height, h);
    }
    const fine = smooth(clamp((shown - FINE_FROM) / (FINE_TO - FINE_FROM)));
    const cell = Math.exp(Math.log(item.cell) + (Math.log(FINEST) - Math.log(item.cell)) * fine);
    gl.viewport(0, 0, w, h);
    gl.scissor(0, 0, w, h);
    gl.uniform2f(u.uSize, w, h);
    gl.uniform4f(u.uCrop, ...item.crop);
    gl.uniform1f(u.uCell, cell * ratio);
    gl.uniform1f(u.uGrow, clamp(shown / GROW_UNTIL));
    gl.uniform1f(u.uReveal, reveal);
    gl.uniform3f(u.uInk, ...item.ink);
    gl.uniform3f(u.uPaper, ...item.paper);
    gl.uniform2f(u.uTone, ...item.tone);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, item.tex);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    // WebGL draws from the bottom left: the picture is the bottom of the shared canvas
    ctx.drawImage(glCanvas, 0, glCanvas.height - h, w, h, 0, 0, w, h);
    item.drawn = shown;
    item.dirty = false;
    if (!item.live) show(item, true);
    develop(item, false);
    item.root.classList.remove('is-pending');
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
