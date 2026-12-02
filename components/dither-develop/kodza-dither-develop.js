// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Dither Develop
// The hero develops like a print in the tray: a blank sheet, then a coarse 1-bit dither where the
// darks come first, a grain that tightens, and the real page taking over dot by dot. The browser
// draws the live DOM into a WebGL texture (html-in-canvas, Chrome 157+), so nothing is a
// screenshot: once developed, the canvas steps aside and the hero is plain HTML again. Without the
// API, WebGL2, motion (reduced motion, --kz-motion-scale: 0), it simply shows.
// Settings: the --kz-dither-develop-* variables in component.css and the constants below.
// "kodza:replay" on the element develops it again.
(() => {
  const SELECTOR = '[data-kodza-dither-develop]';
  const THRESHOLD = 0.35; // share of the hero on screen before it starts developing
  const PIXEL_CAP = 4.5e6; // canvas pixels at most, the device ratio drops below it
  const MIN_DOT = 4; // the coarsest dot never gets smaller than this, in CSS pixels, on a phone
  const PATIENCE = 1500; // ms to wait for the picture and the browser's first paint, then it simply shows
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const supported = () => typeof HTMLCanvasElement.prototype.requestPaint === 'function'
    && typeof window.WebGL2RenderingContext === 'function'
    && typeof WebGL2RenderingContext.prototype.texElementSubImage2D === 'function';
  // A view transition photographs the page, and Chrome 158 crashes when the photo holds a canvas
  // drawn from the DOM, in this document or in a page framing it: the canvas stays out meanwhile
  const transition = () => {
    for (let win = window; ; win = win.parent) {
      try {
        if (win.document.activeViewTransition) return win.document.activeViewTransition;
      } catch {
        return null;
      }
      if (win === win.parent) return null;
    }
  };

  const VERTEX = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

  // p is the local progress of a spot: the top and the darks get there first, with a little noise
  // so the front is not a straight line. Before the resolve, each cell shows one bit: ink where the
  // page is dark enough for that point of the Bayer matrix, paper elsewhere.
  const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D u_page;
uniform vec2 u_size;
uniform vec2 u_tex;
uniform float u_ratio;
uniform float u_t;
uniform float u_grain;
uniform vec3 u_ink;
uniform vec3 u_paper;
out vec4 outColor;

float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

void main() {
  vec2 px = vec2(gl_FragCoord.x, u_size.y - gl_FragCoord.y);
  vec2 css = px / u_ratio;
  vec2 uv = px / u_size;
  float field = 0.5 * uv.y + 0.5 * noise(css / (u_grain * 14.0));
  float p = clamp(u_t * 1.8 - 0.8 * field, 0.0, 1.0);

  vec4 page = texture(u_page, px / u_tex);
  float cell = max(1.0, floor(mix(u_grain, 1.0, smoothstep(0.2, 0.75, p)) + 0.5));
  vec2 cellId = floor(css / cell);
  vec2 center = (cellId + 0.5) * cell * u_ratio / u_tex;
  vec4 coarse = textureLod(u_page, center, log2(cell * u_ratio));
  vec3 rgb = coarse.a > 0.0 ? coarse.rgb / coarse.a : u_paper;

  float span = lum(u_ink) - lum(u_paper);
  float cover = clamp((lum(rgb) - lum(u_paper)) / span, 0.0, 1.0);
  float ink = step(bayer8(cellId) + 0.001, cover * smoothstep(0.0, 0.5, p));
  vec3 dither = mix(u_paper, u_ink, ink);
  float sheet = page.a;

  float real = step(bayer8(floor(css)) + 0.001, smoothstep(0.6, 1.0, p));
  vec4 bit = vec4(dither * sheet, sheet);
  outColor = mix(bit, page, real);
}`;

  function mount(root, signal) {
    const frame = root.firstElementChild;
    if (!frame || !supported()) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'kodza-dither-develop__canvas';
    canvas.setAttribute('layoutsubtree', '');
    canvas.setAttribute('content', 'drawable');
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const program = compile(gl);
    if (!program) return;

    const u = {};
    ['u_page', 'u_size', 'u_tex', 'u_ratio', 'u_t', 'u_grain', 'u_ink', 'u_paper'].forEach((name) => { u[name] = gl.getUniformLocation(program, name); });
    const texture = gl.createTexture();
    let width = 0;
    let height = 0;
    let texWidth = 0;
    let texHeight = 0;
    let ratio = 1;
    let grain = MIN_DOT;
    let uploaded = false;
    let developing = false;
    let held = false;
    let pictured = false;
    let visible = false;
    let start = 0;
    let duration = 0;
    let frameId = 0;
    let patience = 0;
    let inked = null;

    const scaleOf = () => (root.offsetWidth ? root.getBoundingClientRect().width / root.offsetWidth : 1) || 1;
    const colorOf = (value) => {
      const probe = document.createElement('canvas').getContext('2d');
      probe.fillStyle = '#000';
      probe.fillStyle = value;
      probe.fillRect(0, 0, 1, 1);
      const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
      return [r / 255, g / 255, b / 255];
    };
    const readStyle = () => {
      const style = getComputedStyle(root);
      inked = {
        ink: colorOf(style.getPropertyValue('--kz-dither-develop-dot').trim() || '#0a0a0a'),
        paper: colorOf(style.getPropertyValue('--kz-dither-develop-sheet').trim() || '#ffffff'),
        dots: Math.max(1, parseFloat(style.getPropertyValue('--kz-dither-develop-dots')) || 120),
        seconds: parseFloat(style.getPropertyValue('--kz-dither-develop-duration')) || 2.4,
      };
    };

    // The canvas takes the frame's height; its pixels follow the screen, under the cap, and the
    // coarsest dot follows the width. A frame is rarely a whole number of pixels tall (601.3 px):
    // the canvas takes its exact height, and the texture is rounded up, or the browser refuses a
    // frame larger than it by a fraction
    const resize = () => {
      const scale = scaleOf();
      const cssWidth = canvas.offsetWidth;
      const cssHeight = frame.getBoundingClientRect().height / scale;
      if (!cssWidth || !cssHeight) return;
      canvas.style.height = `${cssHeight}px`;
      grain = Math.max(MIN_DOT, cssWidth / inked.dots);
      ratio = Math.min((window.devicePixelRatio || 1) * scale, 2, Math.sqrt(PIXEL_CAP / (cssWidth * cssHeight)));
      const w = Math.round(cssWidth * ratio);
      const h = Math.round(cssHeight * ratio);
      if (w === width && h === height) return;
      width = canvas.width = w;
      height = canvas.height = h;
      texWidth = Math.ceil(cssWidth * ratio) + 2;
      texHeight = Math.ceil(cssHeight * ratio) + 2;
      uploaded = false;
      canvas.requestPaint();
    };

    const draw = (t) => {
      if (!uploaded) return;
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(u.u_page, 0);
      gl.uniform2f(u.u_size, width, height);
      gl.uniform2f(u.u_tex, texWidth, texHeight);
      gl.uniform1f(u.u_ratio, width / canvas.offsetWidth);
      gl.uniform1f(u.u_t, t);
      gl.uniform1f(u.u_grain, grain);
      gl.uniform3fv(u.u_ink, inked.ink);
      gl.uniform3fv(u.u_paper, inked.paper);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    // The browser hands over the frame's pixels in the paint event, at screen resolution, top row
    // first. Paint and context loss do not bubble: the root catches them on the way down
    root.addEventListener('paint', (event) => {
      if (event.target !== canvas || !width) return;
      try {
        while (gl.getError() !== gl.NO_ERROR);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, texWidth, texHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, frame);
        if (gl.getError() !== gl.NO_ERROR) throw new Error('upload');
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        canvas.updateElementGeometry?.(frame, { canvasTransform: new DOMMatrix() });
        uploaded = true;
        clearTimeout(patience);
      } catch {
        release();
        return;
      }
      if (developing) return;
      if (transition()) return release();
      draw(0);
      if (visible) develop();
    }, { signal, capture: true });

    const tick = (now) => {
      if (transition()) return release();
      if (!start) start = now;
      const x = Math.min(1, (now - start) / duration);
      draw(1 - (1 - x) ** 2);
      if (x < 1) frameId = requestAnimationFrame(tick);
      else release();
    };

    const develop = () => {
      if (developing || !uploaded) return;
      const pace = paceOf(root);
      if (!pace) return release();
      developing = true;
      start = 0;
      duration = inked.seconds * 1000 * pace;
      frameId = requestAnimationFrame(tick);
    };

    // On screen, picture decoded: the frame goes into the canvas, once no view transition is running
    const begin = () => {
      if (!pictured || !visible || !root.classList.contains('is-waiting')) return;
      const running = transition();
      if (running) return void running.finished.finally(begin);
      if (held) develop();
      else hold();
    };

    const watch = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      // A picture that never comes, or a browser that never paints: the hero shows as it is
      if (visible && !patience) patience = setTimeout(release, PATIENCE);
      begin();
    }, { threshold: THRESHOLD });
    const sizes = new ResizeObserver(resize);

    // Developed, or interrupted: the frame goes back to being plain HTML, the canvas leaves the page
    const release = () => {
      root.classList.remove('is-waiting');
      watch.disconnect();
      clearTimeout(patience);
      patience = 0;
      if (!held) return;
      held = false;
      developing = false;
      cancelAnimationFrame(frameId);
      sizes.disconnect();
      const focused = frame.contains(document.activeElement) ? document.activeElement : null;
      frame.removeAttribute('drawable');
      canvas.replaceWith(frame);
      focused?.focus({ preventScroll: true });
    };

    const hold = () => {
      if (held) return;
      held = true;
      uploaded = false;
      width = height = 0;
      readStyle();
      root.insertBefore(canvas, frame);
      root.classList.remove('is-waiting');
      frame.setAttribute('drawable', '');
      canvas.append(frame);
      sizes.observe(canvas);
      sizes.observe(frame);
      resize();
      // Put back in a canvas it already went through, the frame may not paint again on its own
      requestAnimationFrame(() => held && !uploaded && canvas.requestPaint());
    };

    // Until it comes on screen, the hero waits as a blank sheet, its HTML in place
    const wait = () => {
      root.classList.add('is-waiting');
      visible = false;
      watch.observe(root);
    };

    const still = reduceMotion || !paceOf(root); // the still path: no motion asked, by the visitor or the site
    if (still) return;
    wait();
    Promise.all([...frame.querySelectorAll('img')].map((img) => img.decode().catch(() => {}))).then(() => {
      pictured = true;
      if (!signal.aborted) begin();
    });

    root.addEventListener('kodza:replay', () => {
      if (reduceMotion || !paceOf(root)) return;
      release();
      wait();
    }, { signal });

    root.addEventListener('webglcontextlost', (event) => {
      if (event.target !== canvas) return;
      event.preventDefault();
      release();
    }, { signal, capture: true });

    signal.addEventListener('abort', () => {
      release();
      watch.disconnect();
      sizes.disconnect();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    });
  }

  function compile(gl) {
    const shader = (type, source) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = shader(gl.VERTEX_SHADER, VERTEX);
    const fs = shader(gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vs || !fs) return null;
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.bindAttribLocation(program, 0, 'a_pos');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    return program;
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
