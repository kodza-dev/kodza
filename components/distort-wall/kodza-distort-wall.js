// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Distort Wall
// Draws the section's own pictures as one endless wall in native WebGL, slides it slowly, and bends
// it under a lens that follows the pointer (and wanders on its own while nobody points). The radios
// and the slider stay native: the script reads them, and slides an ink pill to the chosen effect.
// Settings: the --kz-distort-wall-* variables in the CSS, data-mode and data-amount on the section
// (when it has no controls), and the constants right below.
(() => {
  const SELECTOR = '[data-kodza-distort-wall]';
  const MODES = ['off', 'prism', 'wave', 'bend']; // the effects, in the shader's order
  const AMOUNT = 0.9; // the amount with no slider and no data-amount (1 is 100%)
  const FOLLOW = 0.08; // how far the lens closes on the pointer every 60th of a second
  const WANDER = [0.45, 0.37]; // the lens's own path while nobody points: its two speeds, in radians a second
  const WANDER_SPAN = [0.2, 0.16]; // and how far it strays from the middle, as a share of the section
  const DRIFT = [0.012, 0.005]; // the wall's slide each second at --kz-distort-wall-drift 1, in tile widths and heights
  const COLUMNS = 8; // pictures across the tile drawn once and repeated endlessly (even, so it wraps)
  const ROWS = 3; // and down
  const MAX_RATIO = 2; // the canvas's pixel ratio, at most
  const NEAR = '25%'; // the pictures load and the wall is drawn from this far off screen
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  let count = 0;

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const wall = root.querySelector('.kodza-distort-wall__wall');
    const images = wall ? [...wall.querySelectorAll('img')] : [];
    if (!images.length) return;
    const pace = paceOf(root);
    // The still path (no motion asked, by the visitor or the site): the wall holds and the lens
    // only moves when the visitor moves it, drawn once per move
    const still = reduceMotion || !pace;

    // The controls. Each wall gets its own radio name, so two on a page keep their own choice
    const radios = [...root.querySelectorAll('.kodza-distort-wall__input')];
    const range = root.querySelector('.kodza-distort-wall__range');
    const output = root.querySelector('.kodza-distort-wall__value');
    const name = `kodza-distort-wall-${(count += 1)}`;
    radios.forEach((radio) => { radio.name = name; });
    if (MODES.includes(root.dataset.mode)) radios.forEach((radio) => { radio.checked = radio.value === root.dataset.mode; });
    const given = parseFloat(root.dataset.amount);
    if (range && given >= 0) range.value = String(Math.round(given * 100));

    const state = { mode: 3, amount: AMOUNT };
    const readMode = () => {
      const picked = radios.find((radio) => radio.checked);
      const index = MODES.indexOf(picked ? picked.value : root.dataset.mode);
      state.mode = index < 0 ? 3 : index;
      root.dataset.mode = MODES[state.mode];
    };
    const readAmount = () => {
      if (range) {
        const value = Number(range.value);
        const share = (value - Number(range.min || 0)) / ((Number(range.max || 100) - Number(range.min || 0)) || 1);
        state.amount = value / 100;
        range.style.setProperty('--kz-distort-wall-fill', `calc(7px + ${share} * (100% - 14px))`);
        if (output) output.value = `${value}%`;
      } else if (given >= 0) {
        state.amount = given;
      }
    };
    readMode();
    readAmount();

    // The ink pill: a copy of the labels on ink, cut to the chosen option by clip-path
    const track = root.querySelector('.kodza-distort-wall__track');
    const options = radios.map((radio) => radio.closest('.kodza-distort-wall__mode'));
    let ink = null;
    let copies = [];
    if (track && radios.length && options.every(Boolean)) {
      ink = document.createElement('span');
      ink.className = 'kodza-distort-wall__ink';
      ink.setAttribute('aria-hidden', 'true');
      copies = options.map((option) => {
        const label = option.querySelector('.kodza-distort-wall__label');
        const copy = label ? label.cloneNode(true) : document.createElement('span');
        ink.append(copy);
        return copy;
      });
      track.append(ink);
    }
    const placeInk = (slide) => {
      if (!ink || !ink.offsetWidth) return;
      // In the ink's own pixels: a parent scaled by a transform (a thumbnail) changes nothing
      const box = ink.getBoundingClientRect();
      const scale = box.width / ink.offsetWidth || 1;
      options.forEach((option, i) => {
        const rect = option.getBoundingClientRect();
        copies[i].style.left = `${(rect.left - box.left + rect.width / 2) / scale}px`;
      });
      const picked = radios.findIndex((radio) => radio.checked);
      let clip = 'inset(0 50% 0 50% round var(--kz-radius-pill, 999px))';
      if (picked >= 0) {
        const rect = options[picked].getBoundingClientRect();
        const left = (rect.left - box.left) / scale;
        const right = (box.right - rect.right) / scale;
        clip = `inset(0 ${right}px 0 ${left}px round var(--kz-radius-pill, 999px))`;
      }
      if (!slide) ink.style.transition = 'none';
      ink.style.clipPath = clip;
      if (!slide) {
        void ink.offsetWidth;
        ink.style.removeProperty('transition');
      }
    };
    placeInk(false);
    if (document.fonts?.ready) document.fonts.ready.then(() => { if (!signal.aborted) placeInk(false); });

    const canvas = document.createElement('canvas');
    canvas.className = 'kodza-distort-wall__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
    if (!gl) return; // no WebGL: the pictures stay a plain grid, and the controls stay hidden
    wall.after(canvas);

    const view = {
      gl, canvas, program: null, uniforms: null, texture: null,
      ratio: 1, k: 1, atlas: [2048, 1024], key: '', bg: [0.95, 0.95, 0.94], fade: 0.55, drift: 1,
    };
    let live = false;
    let near = false;
    let seen = false;
    let loading = null;
    let ready = false;
    let frame = 0;
    let last = 0;
    let time = 0;
    let pointing = false;
    const shift = [0, 0];
    const lens = [0.62, 0.45]; // in the wall's own coordinates: 0 to 1, from the bottom left
    const goal = [0.62, 0.45];

    const draw = () => {
      if (!live || !view.program) return;
      const u = view.uniforms;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform2f(u.uLens, lens[0], lens[1]);
      gl.uniform2f(u.uAtlas, view.atlas[0], view.atlas[1]);
      gl.uniform2f(u.uShift, shift[0], shift[1]);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uAmount, state.amount);
      gl.uniform1f(u.uMode, state.mode);
      gl.uniform1f(u.uK, view.k);
      gl.uniform1f(u.uFade, view.fade);
      gl.uniform3f(u.uBg, view.bg[0], view.bg[1], view.bg[2]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const running = () => live && seen && !document.hidden && !still;
    const tick = (now) => {
      frame = 0;
      const dt = Math.min(Math.max(now - last, 0), 100) / 1000;
      last = now;
      time = (time + dt * pace) % 10000;
      shift[0] = (shift[0] + DRIFT[0] * view.drift * dt * pace / COLUMNS) % 1;
      shift[1] = (shift[1] + DRIFT[1] * view.drift * dt * pace / ROWS) % 1;
      if (!pointing) {
        goal[0] = 0.55 + Math.sin(time * WANDER[0]) * WANDER_SPAN[0];
        goal[1] = 0.48 + Math.cos(time * WANDER[1]) * WANDER_SPAN[1];
      }
      const follow = 1 - (1 - FOLLOW) ** (dt * 60 * pace);
      lens[0] += (goal[0] - lens[0]) * follow;
      lens[1] += (goal[1] - lens[1]) * follow;
      draw();
      if (running()) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (still) return draw();
      if (frame || !running()) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const sleep = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    // Everything the wall reads from the page: the tile, the gap and the corners of the plain grid
    // (so both look alike), the colours and the variables. The tile is drawn again only when they change
    const measure = () => {
      const width = root.clientWidth;
      const height = root.clientHeight;
      const scale = width ? root.getBoundingClientRect().width / width : 1;
      view.ratio = Math.min((window.devicePixelRatio || 1) * scale, MAX_RATIO);
      const w = Math.max(1, Math.round(width * view.ratio));
      const h = Math.max(1, Math.round(height * view.ratio));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const style = getComputedStyle(root);
      const number = (prop, fallback) => {
        const value = parseFloat(style.getPropertyValue(prop));
        return Number.isFinite(value) ? value : fallback;
      };
      view.fade = Math.min(Math.max(number('--kz-distort-wall-fade', 0.55), 0), 1);
      view.drift = Math.max(number('--kz-distort-wall-drift', 1), 0);
      view.bg = colorOf(style.backgroundColor);
      const sample = images[0];
      const tile = sample.offsetWidth || 200;
      const gap = parseFloat(getComputedStyle(wall).columnGap) || 0;
      const radius = parseFloat(getComputedStyle(sample).borderTopLeftRadius) || 0;
      const max = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048;
      const side = (tile + gap) * COLUMNS * view.ratio > 2048 && max >= 4096 ? 4096 : 2048;
      view.atlas = [side, side / 2];
      view.k = side / COLUMNS / (tile + gap) / view.ratio;
      return `${side} ${tile} ${gap} ${radius} ${view.bg.join(',')}`;
    };

    // The tile of the wall: COLUMNS × ROWS pictures, every other column half a row lower, drawn once
    // into a canvas and repeated by the texture in both directions
    const paint = () => {
      const pictures = images.filter((img) => img.naturalWidth);
      if (!pictures.length) return null;
      const [width, height] = view.atlas;
      const sample = images[0];
      const tile = sample.offsetWidth || 200;
      const gap = parseFloat(getComputedStyle(wall).columnGap) || 0;
      const radius = parseFloat(getComputedStyle(sample).borderTopLeftRadius) || 0;
      const cellW = width / COLUMNS;
      const cellH = height / ROWS;
      const s = cellW / (tile + gap);
      const g = gap * s;
      const w = cellW - g;
      const h = cellH - g;
      const r = Math.min(radius * s, w / 2, h / 2);
      const tileCanvas = document.createElement('canvas');
      tileCanvas.width = width;
      tileCanvas.height = height;
      const ctx = tileCanvas.getContext('2d');
      ctx.fillStyle = `rgb(${view.bg.map((c) => Math.round(c * 255)).join(',')})`;
      ctx.fillRect(0, 0, width, height);
      ctx.imageSmoothingQuality = 'high';
      for (let col = 0; col < COLUMNS; col++) {
        const offset = (col % 2) * cellH * 0.5;
        // From one row above: the lowered columns wrap their last picture back to the top
        for (let row = -1; row < ROWS; row++) {
          const wrapped = (row + ROWS) % ROWS;
          const img = pictures[(col * 5 + wrapped * 7) % pictures.length];
          const x = col * cellW + g / 2;
          const y = row * cellH + offset + g / 2;
          // Cut like object-fit: cover
          const iw = img.naturalWidth;
          const ih = img.naturalHeight;
          const fit = Math.max(w / iw, h / ih);
          const sw = w / fit;
          const sh = h / fit;
          ctx.save();
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
          else ctx.rect(x, y, w, h);
          ctx.clip();
          ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
          ctx.restore();
        }
      }
      return tileCanvas;
    };

    const upload = () => {
      const tileCanvas = paint();
      if (!tileCanvas) return false;
      const texture = view.texture || gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, tileCanvas);
      } catch {
        // Pictures from another site without CORS cannot be read: the plain grid stays
        gl.deleteTexture(texture);
        view.texture = null;
        return false;
      }
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      view.texture = texture;
      return true;
    };

    const refresh = () => {
      if (!view.program || !ready) return;
      const key = measure();
      if (key !== view.key || !view.texture) {
        if (!upload()) return show(false);
        view.key = key;
      }
      show(true);
      draw();
    };

    const show = (on) => {
      live = on;
      root.classList.toggle('is-live', on);
      if (on) {
        placeInk(false);
        wake();
      } else {
        sleep();
      }
    };

    // The pictures load once the wall is near the screen; lazy ones are asked for right away, as
    // a picture clipped by the section might never count as seen
    const load = () => {
      if (loading) return;
      loading = Promise.all(images.map((img) => {
        if (img.loading === 'lazy') img.loading = 'eager';
        return (img.decode ? img.decode() : Promise.resolve()).catch(() => {});
      })).then(() => {
        if (signal.aborted) return;
        if (!view.program && !setup(view)) return;
        ready = true;
        refresh();
      });
    };

    const nearBy = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (near) load();
    }, { rootMargin: `${NEAR} 0px` });
    nearBy.observe(root);
    const inView = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen) wake();
      else sleep();
    });
    inView.observe(root);
    const resized = new ResizeObserver(() => {
      refresh();
      placeInk(false);
    });
    resized.observe(root);
    document.addEventListener('visibilitychange', () => (document.hidden ? sleep() : wake()), { signal });

    // The pointer, anywhere on the section: the lens closes on it, and wanders again once it leaves
    const point = (event) => {
      const box = root.getBoundingClientRect();
      if (!box.width || !box.height) return;
      goal[0] = (event.clientX - box.left) / box.width;
      goal[1] = 1 - (event.clientY - box.top) / box.height;
      pointing = true;
      if (still) {
        lens[0] = goal[0];
        lens[1] = goal[1];
      }
      wake();
    };
    root.addEventListener('pointermove', point, { signal });
    root.addEventListener('pointerdown', point, { signal });
    root.addEventListener('pointerleave', () => { pointing = false; }, { signal });
    root.addEventListener('pointercancel', () => { pointing = false; }, { signal });
    root.addEventListener('pointerup', (event) => {
      if (event.pointerType !== 'mouse') pointing = false;
    }, { signal });

    radios.forEach((radio) => radio.addEventListener('change', () => {
      readMode();
      placeInk(true);
      wake();
    }, { signal }));
    range?.addEventListener('input', () => {
      readAmount();
      wake();
    }, { signal });

    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      view.program = null;
      view.texture = null;
      view.key = '';
      show(false);
    }, { signal });
    canvas.addEventListener('webglcontextrestored', () => {
      if (setup(view)) refresh();
    }, { signal });

    signal.addEventListener('abort', () => {
      sleep();
      nearBy.disconnect();
      inView.disconnect();
      resized.disconnect();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    }, { once: true });
  }

  const VERTEX = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }`;
  // Each effect moves the point where the wall is read, around the lens: Prism splits red and blue
  // apart (the only one in colour), Wave ripples the wall and rings out from the lens, Bend swells
  // it like a drop of water. The edges melt into the background colour
  const FRAGMENT = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec2 vUv;
    uniform sampler2D uTex;
    uniform vec2 uRes;
    uniform vec2 uLens;
    uniform vec2 uAtlas;
    uniform vec2 uShift;
    uniform float uTime;
    uniform float uAmount;
    uniform float uMode;
    uniform float uK;
    uniform float uFade;
    uniform vec3 uBg;
    vec2 wall(vec2 uv) {
      return (uv - 0.5) * uRes * uK / uAtlas + uShift;
    }
    vec3 split(vec2 a, vec2 o) {
      return vec3(texture2D(uTex, wall(a + o)).r, texture2D(uTex, wall(a)).g, texture2D(uTex, wall(a - o)).b);
    }
    void main() {
      vec2 uv = vUv;
      // In units of the shorter side: the lens keeps its size on a tall phone as on a wide screen
      vec2 aspect = uRes / min(uRes.x, uRes.y);
      vec2 d = (uv - uLens) * aspect;
      float r = length(d);
      vec2 dir = d / max(r, 1e-4) / aspect;
      vec3 col;
      if (uMode < 0.5) {
        col = texture2D(uTex, wall(uv)).rgb;
      } else if (uMode < 1.5) {
        float s = uAmount * 0.05 * smoothstep(0.0, 1.0, r);
        vec2 w = uLens + (uv - uLens) * (1.0 - uAmount * 0.12 * exp(-r * r * 3.0));
        col = split(w, dir * s);
      } else if (uMode < 2.5) {
        vec2 w = uv;
        w.x += sin(uv.y * 9.0 + uTime * 1.3) * 0.022 * uAmount;
        w.y += sin(uv.x * 7.0 - uTime * 1.1) * 0.018 * uAmount;
        w += dir * sin(r * 30.0 - uTime * 4.0) * 0.008 * uAmount * exp(-r * 2.2);
        col = texture2D(uTex, wall(w)).rgb;
      } else {
        float f = 1.0 - uAmount * 0.5 * exp(-r * r * 1.8);
        vec2 w = uLens + (uv - uLens) * f;
        vec2 c = (w - 0.5) * aspect;
        w = 0.5 + c * (1.0 + uAmount * 0.16 * dot(c, c)) / aspect;
        col = texture2D(uTex, wall(w)).rgb;
      }
      float edge = smoothstep(1.3, 0.3, length((uv - 0.5) * aspect));
      col = mix(uBg, col, mix(1.0 - uFade, 1.0, edge));
      gl_FragColor = vec4(col, 1.0);
    }`;

  function setup(view) {
    const { gl } = view;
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
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    view.uniforms = {};
    ['uTex', 'uRes', 'uLens', 'uAtlas', 'uShift', 'uTime', 'uAmount', 'uMode', 'uK', 'uFade', 'uBg'].forEach((uniform) => {
      view.uniforms[uniform] = gl.getUniformLocation(program, uniform);
    });
    gl.uniform1i(view.uniforms.uTex, 0);
    view.program = program;
    return true;
  }

  // A CSS colour as 0–1 channels, whatever its syntax (color-mix, oklch…): the canvas reads it
  let probe = null;
  function colorOf(value) {
    if (!probe) {
      const c = document.createElement('canvas');
      c.width = c.height = 1;
      probe = c.getContext('2d', { willReadFrequently: true });
    }
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = '#f2f2f0';
    probe.fillStyle = value;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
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
