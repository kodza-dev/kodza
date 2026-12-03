// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Scroll Bend
// Bends each picture with the speed of the scroll, like a sheet of paper, in native WebGL. One shared
// context draws every picture into its own canvas, laid over the real img, which stays in the page.
// Settings: the --kz-scroll-bend-* variables in the CSS, and the spring right below.
(() => {
  const SELECTOR = '[data-kodza-scroll-bend]';
  // The spring, stepped 120 times a second whatever the screen's refresh rate. It follows the scroll,
  // not the clock: --kz-motion-scale does not speed it up, and at 0 the picture stays flat
  const STEP = 1000 / 120;
  const SPEED_WINDOW = 100; // ms: the speed is read over this span, so a slow scroll's 0, 1, 0, 2 px reads as one steady speed
  const SPEED_FOLLOW = 0.25; // how fast the measured speed catches up with a faster scroll
  const SPEED_RELEASE = 0.06; // and lets go when the scroll slows or stops: the sheet holds between two wheel notches
  const SPEED_SPAN = 24; // px of scroll per step for a full bend: faster than that, it barely bends more
  const STRONG = 1.7; // the bend at full speed, times --kz-scroll-bend-strength
  const DEPTH = 0.12; // that bend, as a share of the picture's height (about 110px on a 550px picture)
  const PULL = 0.16; // how hard the sheet is pulled towards the bend the speed asks for
  const DAMPING = 0.72; // what the sheet keeps of its own speed at each step: lower settles sooner
  const COLUMNS = 48; // slices of the sheet: enough for a smooth arch at any width
  const KEEP_NEAR = '50%'; // a picture keeps its texture this far from the screen, freed beyond
  const DRAW_NEAR = '20%'; // and is drawn from this far, so it is flat and ready before it shows
  const SCROLL_WINDOW = 120; // ms: a picture that moves this long after a scroll event moved by scrolling, not by a layout shift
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
    frame.className = 'kodza-scroll-bend__frame';
    target.replaceWith(frame);
    frame.append(target);

    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    if (still) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'kodza-scroll-bend__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    frame.append(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const item = {
      root, img, frame, canvas, ctx,
      near: false, seen: false, live: false, dirty: true, tex: null,
      width: 0, height: 0, ratio: 1, radius: 0, crop: [1, 1, 0, 0], edge: [0, 0, 0, 0],
      strength: 1, shade: 0, top: null, speed: 0, bend: 0, velocity: 0, drawn: 0,
    };
    measure(item);
    join(item);

    const load = () => {
      if (!item.near) return;
      if (!engine.gl && !start()) return; // no WebGL: the picture stays as it is
      Promise.resolve(img.decode ? img.decode() : null).catch(() => {}).then(() => {
        if (signal.aborted || !item.near || !engine.gl || !img.naturalWidth) return;
        upload(item);
        measure(item);
        wake();
      });
    };
    item.load = load;

    const near = new IntersectionObserver(([entry]) => {
      item.near = entry.isIntersecting;
      item.top = null; // no jump in speed from where it was when last measured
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
    // A new source (srcset at another width, a swapped src): the sheet takes the new picture
    img.addEventListener('load', load, { signal });

    signal.addEventListener('abort', () => {
      near.disconnect();
      seen.disconnect();
      resized.disconnect();
      drop(item);
      leave(item);
    }, { once: true });
  }

  // The engine, shared by every Scroll Bend on the page: one WebGL context (a page holds only a
  // handful), one frame loop that runs while a sheet moves and sleeps when they all lie flat.
  const engine = { gl: null, canvas: null, program: null, uniforms: null, mips: false, controller: null, items: new Set(), frame: 0, last: 0, scrolledAt: -Infinity };
  let probe = null;

  const VERTEX = `
    attribute vec2 aPos;
    uniform vec2 uSize;
    uniform float uBend;
    varying vec2 vUv;
    void main() {
      vec2 p = aPos * uSize;
      float arc = sin(aPos.x * 3.14159265);
      float pin = uBend > 0.0 ? aPos.y : 1.0 - aPos.y;
      p.y += uBend * (arc - pin);
      vec2 clip = p / uSize * 2.0 - 1.0;
      gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
      vUv = aPos;
    }`;
  const FRAGMENT = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform sampler2D uTex;
    uniform vec2 uSize;
    uniform vec4 uCrop;
    uniform float uRadius;
    uniform float uShade;
    uniform float uLine;
    uniform vec4 uEdge;
    varying vec2 vUv;
    void main() {
      vec2 q = abs(vUv * uSize - uSize * 0.5) - (uSize * 0.5 - uRadius);
      float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
      float inside = clamp(0.5 - d, 0.0, 1.0);
      vec4 c = texture2D(uTex, vUv * uCrop.xy + uCrop.zw);
      c.rgb *= 1.0 - uShade * (1.0 - sin(vUv.x * 3.14159265));
      float line = uEdge.a * clamp(d + uLine + 0.5, 0.0, 1.0);
      c = vec4(uEdge.rgb, 1.0) * line + c * (1.0 - line);
      gl_FragColor = c * inside;
    }`;

  function start() {
    const canvas = document.createElement('canvas');
    const options = { alpha: true, premultipliedAlpha: true, antialias: true, depth: false, stencil: false, powerPreference: 'low-power' };
    // WebGL 2 for mipmaps at any size: a 1400px picture shown at 375px stays smooth
    let gl = canvas.getContext('webgl2', options);
    engine.mips = !!gl;
    gl = gl || canvas.getContext('webgl', options);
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
    const strip = [];
    for (let i = 0; i < COLUMNS; i++) {
      const x0 = i / COLUMNS;
      const x1 = (i + 1) / COLUMNS;
      strip.push(x0, 0, x1, 0, x0, 1, x0, 1, x1, 0, x1, 1);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    engine.uniforms = {};
    ['uSize', 'uBend', 'uTex', 'uCrop', 'uRadius', 'uShade', 'uLine', 'uEdge'].forEach((name) => {
      engine.uniforms[name] = gl.getUniformLocation(program, name);
    });
    gl.uniform1i(engine.uniforms.uTex, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    engine.program = program;
    return true;
  }

  function join(item) {
    if (!engine.items.size) {
      engine.controller = new AbortController();
      const { signal } = engine.controller;
      // Any scroll, the page's or a scrolling box's: the pictures measure their own movement
      document.addEventListener('scroll', () => {
        engine.scrolledAt = performance.now();
        wake();
      }, { capture: true, passive: true, signal });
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
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (engine.mips) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    item.tex = tex;
    item.dirty = true;
  }

  function drop(item) {
    if (item.tex && engine.gl) engine.gl.deleteTexture(item.tex);
    item.tex = null;
    show(item, false);
    item.canvas.width = item.canvas.height = 0;
  }

  function show(item, live) {
    item.live = live;
    item.root.classList.toggle('is-live', live);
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
    if (item.tex && (canvas.width !== w || canvas.height !== h)) {
      // A new size clears the canvas: the picture shows until the sheet is drawn again
      canvas.width = w;
      canvas.height = h;
      show(item, false);
    }
    const style = getComputedStyle(item.root);
    const number = (name, fallback) => {
      const value = parseFloat(style.getPropertyValue(name));
      return Number.isFinite(value) ? value : fallback;
    };
    item.strength = Math.max(number('--kz-scroll-bend-strength', 1), 0);
    item.shade = Math.max(number('--kz-scroll-bend-shade', 0.12), 0);
    item.radius = Math.min(parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0, width / 2, height / 2);
    item.edge = colorOf(getComputedStyle(canvas).color);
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
    item.top = null;
    item.dirty = true;
  }

  function colorOf(value) {
    if (!probe) {
      probe = document.createElement('canvas');
      probe.width = probe.height = 1;
      probe = probe.getContext('2d', { willReadFrequently: true });
    }
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = 'transparent';
    probe.fillStyle = value;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255, a / 255];
  }

  function wake() {
    if (engine.frame || !engine.items.size) return;
    engine.last = performance.now();
    engine.frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    engine.frame = 0;
    if (!engine.program) return;
    const dt = Math.min(Math.max(now - engine.last, 1), 100);
    engine.last = now;
    // One step a frame at 120 Hz, two at 60 Hz: the same spring on every screen
    const steps = Math.max(1, Math.round(dt / STEP));
    const scrolling = now - engine.scrolledAt < SCROLL_WINDOW;
    let moving = false;
    engine.items.forEach((item) => {
      // Every picture near the screen follows the scroll, so one that comes into view is already
      // bent like the others; only those in view are drawn
      if (!item.tex) return;
      const rect = item.frame.getBoundingClientRect();
      const scale = item.height ? rect.height / item.height : 1;
      const top = rect.top / (scale || 1);
      // Scroll speed in px per step, from the picture's own movement over the last SPEED_WINDOW:
      // the page's scroll or any scrolling box around it. A move with no scroll (an image loading
      // above) does not count
      if (item.top === null || !scrolling) item.trail = [];
      item.top = top;
      item.trail.push(now, top);
      while (item.trail.length > 4 && now - item.trail[2] >= SPEED_WINDOW) item.trail.splice(0, 2);
      const span = now - item.trail[0];
      const moved = span > 0 ? ((item.trail[1] - top) * STEP) / span : 0;
      for (let i = 0; i < steps; i++) {
        const faster = Math.abs(moved) > Math.abs(item.speed) && moved * item.speed >= 0;
        item.speed += (moved - item.speed) * (faster || moved * item.speed < 0 ? SPEED_FOLLOW : SPEED_RELEASE);
        const goal = -Math.tanh(item.speed / SPEED_SPAN) * STRONG * item.strength;
        item.velocity += (goal - item.bend) * PULL;
        item.velocity *= DAMPING;
        item.bend += item.velocity;
      }
      if (Math.abs(item.bend) < 1e-4 && Math.abs(item.velocity) < 1e-4 && Math.abs(item.speed) < 0.01) {
        item.speed = item.bend = item.velocity = 0;
      } else {
        moving = true;
      }
      if (item.seen) draw(item);
    });
    if (moving || scrolling) wake();
  }

  function draw(item) {
    const bend = item.bend * item.height * DEPTH;
    if (!item.dirty && Math.abs(bend - item.drawn) < 0.05) return;
    const { gl, uniforms: u } = engine;
    const { canvas, ctx, ratio } = item;
    const w = canvas.width || (canvas.width = Math.round(item.width * ratio));
    const h = canvas.height || (canvas.height = Math.round(item.height * ratio));
    if (!w || !h) return;
    const glCanvas = engine.canvas;
    if (glCanvas.width < w || glCanvas.height < h) {
      glCanvas.width = Math.max(glCanvas.width, w);
      glCanvas.height = Math.max(glCanvas.height, h);
    }
    gl.viewport(0, 0, w, h);
    gl.scissor(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.uSize, w, h);
    gl.uniform1f(u.uBend, bend * ratio);
    gl.uniform4f(u.uCrop, ...item.crop);
    gl.uniform1f(u.uRadius, item.radius * ratio);
    gl.uniform1f(u.uShade, Math.min(Math.abs(item.bend) * item.shade, item.shade));
    gl.uniform1f(u.uLine, ratio);
    gl.uniform4f(u.uEdge, ...item.edge);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, item.tex);
    gl.drawArrays(gl.TRIANGLES, 0, COLUMNS * 6);
    // WebGL draws from the bottom left: the picture is the bottom of the shared canvas
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(glCanvas, 0, glCanvas.height - h, w, h, 0, 0, w, h);
    item.drawn = bend;
    item.dirty = false;
    if (!item.live) show(item, true);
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
