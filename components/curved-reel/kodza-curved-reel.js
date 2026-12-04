// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Curved Reel
// A showreel on a curved cinema screen, drawn in native WebGL: a strip of 160 columns bent around a
// cylinder and seen in perspective, so the edges come towards you, grow, and fall into shade. The
// scroll straightens the cylinder out and stretches it to the stage while the video keeps playing:
// each new frame of the page's own video, hidden under the canvas, goes to the texture.
// Without WebGL, with reduced motion or for a video from another site without CORS, the video
// stays flat in the page. Settings: the --kz-curved-reel-* variables, the data-text-* attributes
// for the button's labels, and the constants right below.
(() => {
  const SELECTOR = '[data-kodza-curved-reel]';
  const WORDS = {
    pause: 'Pause', // the button's label while the reel plays: data-text-pause on the root
    play: 'Play', // and while it is paused: data-text-play
  };
  const START_WIDTH = 0.76; // the curved screen's width at rest, as a share of the flat one
  const START_WIDTH_SMALL = 0.9; // the same, on a stage under 640px wide
  const START_RATIO_TALL = 0.66; // its shape at rest on a stage taller than wide: upright, so a phone is filled
  const START_HEIGHT = 0.66; // and its height at most, as a share of the stage's
  const CURVE = 1; // radians from the middle of the screen to each edge at rest: 1 is a 115° arc
  const SIDE_LIGHT = 0.42; // what the light keeps at the far ends of the curve
  const DEPTH = 0.95; // the camera's distance, as a share of the stage's width
  const FROM = 0.08; // the screen starts to straighten at this share of the section's scroll
  const TO = 0.88; // and is flat at this one
  const FLAT_AT = 0.96; // the caption rises past this share of the way
  // ms: how long the screen takes to cover two thirds of the way to where the scroll puts it. It
  // follows the scroll, not the clock, so --kz-motion-scale leaves it alone (0 keeps it flat)
  const FOLLOW = 160;
  const COLUMNS = 160; // slices of the strip: enough for a smooth curve at any width
  const BUTTON_ROOM = 16; // px between the screen's lower right corner and the Pause button
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  const clamp = (v) => Math.min(1, Math.max(0, v));
  const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const mix = (a, b, t) => a + (b - a) * t;

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const stage = root.querySelector('.kodza-curved-reel__stage');
    const screen = root.querySelector('.kodza-curved-reel__screen');
    const video = root.querySelector('.kodza-curved-reel__video');
    const toggle = root.querySelector('.kodza-curved-reel__toggle');
    const head = root.querySelector('.kodza-curved-reel__head');
    if (!stage || !screen || !video) return;
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];

    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    let wanted = !still; // the visitor's say: a reel they paused is never started again by the page

    const sync = () => {
      root.classList.toggle('is-paused', video.paused);
      toggle?.setAttribute('aria-label', word(video.paused ? 'play' : 'pause'));
    };
    const play = () => video.play().catch(sync);
    video.addEventListener('play', sync, { signal });
    video.addEventListener('pause', sync, { signal });
    sync();
    if (toggle) {
      toggle.hidden = false;
      toggle.addEventListener('click', () => {
        wanted = video.paused;
        if (wanted) play();
        else video.pause();
      }, { signal });
    }

    // It plays on screen and rests off screen
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && wanted && video.paused) play();
      else if (!entry.isIntersecting && !video.paused) video.pause();
    });
    watch.observe(root);
    signal.addEventListener('abort', () => {
      watch.disconnect();
      video.pause();
    }, { once: true });

    if (still) return;
    let live = true;
    let near = false;
    let frame = 0;
    let last = 0;
    let shown = null;
    let fresh = true; // the video has a frame the texture does not
    const curve = createCurve(stage, signal, () => fallBack());
    if (!curve) return;
    root.classList.add('is-live');

    function fallBack() {
      live = false;
      cancelAnimationFrame(frame);
      root.classList.remove('is-live', 'is-flat');
      if (toggle) toggle.style.transform = '';
    }
    const wake = () => {
      if (live && near && !frame) frame = requestAnimationFrame(render);
    };
    signal.addEventListener('abort', () => {
      live = false;
      cancelAnimationFrame(frame);
    }, { once: true });

    // The poster holds the screen until the video has a frame of its own
    const poster = new Image();
    poster.decoding = 'async';
    if (video.crossOrigin !== null) poster.crossOrigin = video.crossOrigin;
    poster.addEventListener('load', wake, { signal, once: true });
    if (video.poster) poster.src = video.poster;

    const frames = 'requestVideoFrameCallback' in video;
    const onFrame = () => {
      if (signal.aborted) return;
      fresh = true;
      wake();
      video.requestVideoFrameCallback(onFrame);
    };
    if (frames) video.requestVideoFrameCallback(onFrame);
    ['loadeddata', 'seeked', 'play'].forEach((type) => video.addEventListener(type, () => {
      fresh = true;
      wake();
    }, { signal }));

    const close = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      last = 0;
      wake();
    }, { rootMargin: '25% 0px' });
    close.observe(root);
    signal.addEventListener('abort', () => close.disconnect(), { once: true });
    window.addEventListener('scroll', wake, { signal, passive: true });
    window.addEventListener('resize', wake, { signal });

    function render(now) {
      frame = 0;
      if (!live || !near || signal.aborted) return;
      const dt = last ? Math.min(100, now - last) : 16;
      last = now;

      const rootBox = root.getBoundingClientRect();
      const stageBox = stage.getBoundingClientRect();
      const room = rootBox.height - stageBox.height;
      const target = clamp((clamp(room > 0 ? (stageBox.top - rootBox.top) / room : 0) - FROM) / (TO - FROM));
      shown = shown === null ? target : shown + (target - shown) * (1 - Math.exp(-dt / FOLLOW));
      if (Math.abs(target - shown) < 1e-4) shown = target;
      root.classList.toggle('is-flat', shown > FLAT_AT);

      if (video.readyState >= 2 && (fresh || !frames)) {
        if (!curve.take(video, video.videoWidth, video.videoHeight)) return fallBack();
        fresh = false;
      } else if (!curve.ready && poster.complete && poster.naturalWidth) {
        if (!curve.take(poster, poster.naturalWidth, poster.naturalHeight)) return fallBack();
      }

      if (curve.ready) {
        const e = inOut(shown);
        const fullW = screen.offsetWidth;
        const fullH = screen.offsetHeight;
        const viewW = stage.clientWidth;
        const share = viewW < 640 ? START_WIDTH_SMALL : START_WIDTH;
        const ratio = fullH > fullW ? Math.min(curve.ratio, START_RATIO_TALL) : curve.ratio;
        const startW = Math.min(fullW * share, stage.clientHeight * START_HEIGHT * ratio);
        const w = mix(startW, fullW, e);
        const h = mix(startW / ratio, fullH, e);
        const cx = screen.offsetLeft + fullW / 2;
        // At rest, a tall stage centres the screen in the room left under the labels
        const under = fullH > fullW && head ? Math.max(0, head.offsetTop + head.offsetHeight - screen.offsetTop) : 0;
        const cy = screen.offsetTop + mix(under ? (under + fullH) / 2 : fullH * 0.53, fullH / 2, e);
        const half = CURVE * (1 - Math.pow(e, 0.8));
        const k = half / (w / 2);
        const persp = Math.max(viewW * DEPTH, startW * 0.9);
        curve.draw({
          scale: stageBox.width / (stage.offsetWidth || 1),
          rect: [cx - w / 2, cy - h / 2, w, h],
          k,
          persp,
          radius: parseFloat(getComputedStyle(screen).borderTopLeftRadius) || 0,
          fall: 1 - e,
        });
        // The button rides the screen's lower right corner, through the same perspective as the shader
        if (toggle) {
          const x = k > 1e-6 ? Math.sin(half) / k : w / 2;
          const z = k > 1e-6 ? (1 - Math.cos(half)) / k : 0;
          const f = persp / (persp - z);
          const size = toggle.offsetWidth;
          toggle.style.transform = `translate(${cx + x * f - BUTTON_ROOM - size}px, ${cy + (h / 2) * f - BUTTON_ROOM - size}px)`;
        }
      }
      if (shown !== target || !curve.ready || (!frames && !video.paused)) wake();
      else last = 0;
    }
  }

  // The curved screen: a strip of COLUMNS slices, each bent onto a cylinder of curvature uK and
  // pushed back in depth, then seen through a camera uPersp away. At uK = 0 it is a flat rectangle,
  // exactly where the page's own screen is. Its light falls off with the angle to the camera.
  const VERTEX = `
attribute vec2 aPos;
uniform vec4 uRect;
uniform vec2 uView;
uniform float uK;
uniform float uPersp;
varying vec2 vUv;
varying float vFace;
void main() {
  float s = (aPos.x - 0.5) * uRect.z;
  float a = s * uK;
  float x = uK > 1e-6 ? sin(a) / uK : s;
  float z = uK > 1e-6 ? (1.0 - cos(a)) / uK : 0.0;
  vec2 c = uRect.xy + uRect.zw * 0.5;
  vec2 p = vec2(c.x + x, uRect.y + aPos.y * uRect.w);
  p = c + (p - c) * (uPersp / (uPersp - z));
  vec2 clip = p / uView * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vUv = aPos;
  vFace = cos(a);
}`;
  const FRAGMENT = `
precision highp float;
uniform sampler2D uTex;
uniform vec4 uCover;
uniform vec2 uSize;
uniform float uRadius;
uniform float uFall;
uniform float uSide;
varying vec2 vUv;
varying float vFace;
void main() {
  vec2 q = abs(vUv * uSize - uSize * 0.5) - (uSize * 0.5 - uRadius);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float a = clamp(0.5 - d, 0.0, 1.0);
  if (a < 0.01) discard;
  vec3 col = texture2D(uTex, uCover.zw + vUv * uCover.xy).rgb;
  float light = mix(1.0, pow(max(vFace, 0.0), 2.2), uFall);
  col *= mix(uSide, 1.0, light);
  gl_FragColor = vec4(col * a, a);
}`;

  // The share of the picture a w x h screen shows, centred, as object-fit: cover would
  const cover = (iw, ih, w, h) => {
    const r = (w / h) / (iw / ih);
    return r > 1 ? [1, 1 / r, 0, (1 - 1 / r) / 2] : [r, 1, (1 - r) / 2, 0];
  };

  function createCurve(stage, signal, onLost) {
    const canvas = document.createElement('canvas');
    canvas.className = 'kodza-curved-reel__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const options = { alpha: true, premultipliedAlpha: true, antialias: true, depth: false, stencil: false, powerPreference: 'low-power' };
    const gl = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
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
    const strip = [];
    for (let i = 0; i <= COLUMNS; i++) strip.push(i / COLUMNS, 0, i / COLUMNS, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = {};
    ['uRect', 'uView', 'uK', 'uPersp', 'uTex', 'uCover', 'uSize', 'uRadius', 'uFall', 'uSide'].forEach((name) => {
      u[name] = gl.getUniformLocation(program, name);
    });
    gl.uniform1i(u.uTex, 0);
    gl.uniform1f(u.uSide, SIDE_LIGHT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    let size = [0, 0];
    let lost = false;
    stage.prepend(canvas);

    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      lost = true;
      canvas.remove();
      onLost();
    }, { signal });
    signal.addEventListener('abort', () => {
      if (!lost) gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    }, { once: true });

    const api = {
      ready: false,
      ratio: 16 / 9,
      // A picture or a video frame as the texture. False when it cannot be read (another site, no CORS)
      take(source, w, h) {
        if (lost || !w || !h) return !lost;
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        } catch {
          return false;
        }
        size = [w, h];
        api.ratio = w / h;
        api.ready = true;
        return true;
      },
      draw(r) {
        if (lost) return;
        const dpr = Math.min(3, Math.min(window.devicePixelRatio || 1, 2) * r.scale);
        const cw = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const ch = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }
        gl.viewport(0, 0, cw, ch);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(u.uView, canvas.clientWidth || 1, canvas.clientHeight || 1);
        gl.uniform4fv(u.uRect, r.rect);
        gl.uniform1f(u.uK, r.k);
        gl.uniform1f(u.uPersp, r.persp);
        gl.uniform4fv(u.uCover, cover(size[0], size[1], r.rect[2], r.rect[3]));
        gl.uniform2f(u.uSize, r.rect[2], r.rect[3]);
        gl.uniform1f(u.uRadius, Math.min(r.radius, r.rect[2] / 2, r.rect[3] / 2));
        gl.uniform1f(u.uFall, r.fall);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (COLUMNS + 1) * 2);
      },
    };
    return api;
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
