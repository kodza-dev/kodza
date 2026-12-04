// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Roll Away
// Rolls the poster away from its bottom edge as the page scrolls, in native WebGL: a tightening curl
// that shows the blank back, a soft shadow on the brief below, the flat part held where it was. The
// texture is printed from the real poster (its picture, its veil, every word where the page laid it
// out), which stays in the page for screen readers. Without WebGL, the poster slides away instead.
// Settings: the --kz-roll-away-* variables in the CSS, and the constants right below.
(() => {
  const SELECTOR = '[data-kodza-roll-away]';
  const START = 0.05; // share of the pinned scroll before the poster starts to roll
  const SPAN = 0.9; // and the share it takes to roll it away; the rest holds the brief alone
  const FOLLOW = 0.12; // how much of the way to the scroll the roll catches up in a 60th of a second: it trails the wheel softly
  const CURL = 0.055; // the roll's radius, as a share of the poster's height
  const CURL_MIN = 22; // px, on a short poster
  const CURL_MAX = 52; // px, on a tall one
  const TIGHTEN = 0.045; // how much tighter each turn of the roll gets
  const EXIT = 2.6; // the roll leaves the top of the screen by this many radii
  const SHADOW_REACH = 3.2; // the shadow on the brief, below the roll, in radii
  const RISE = 40; // px the brief rises as the poster uncovers it
  const ROWS = 420; // slices of the poster from top to bottom: a smooth curl on any height
  const DEPTH = 2.4; // the perspective's distance, as a share of the scene's width
  const DEPTH_MIN = 3200; // px, its shortest
  const REPRINT = 150; // ms of quiet after a resize before the poster is printed again at its new size
  const NEAR = '50%'; // the scene prints its poster this far off screen, so it is ready when it shows
  const TEXTURE_MAX = 4096; // px: the largest side of the printed poster, for older GPUs
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const stage = root.querySelector('.kodza-roll-away__stage');
    const sheet = root.querySelector('.kodza-roll-away__sheet');
    const img = sheet?.querySelector('img');
    const poster = sheet?.querySelector('.kodza-roll-away__poster');
    const brief = root.querySelector('.kodza-roll-away__brief');
    if (!stage || !sheet || !img) return;

    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    if (still) {
      root.classList.add('is-still');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.className = 'kodza-roll-away__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    stage.append(canvas);
    const print = document.createElement('canvas'); // the poster printed in 2D, then uploaded as the texture

    let gl = null;
    let roll = null;
    let shadow = null;
    let mesh = null;
    let quad = null;
    let texture = null;
    let ready = false; // the WebGL poster is drawn and the real one hidden
    let broken = false; // no WebGL, or the picture cannot be printed: the real poster slides away
    let near = false;
    let placed = false;
    let shown = 0;
    let frame = 0;
    let last = 0;
    let drawn = '';
    let printing = 0;
    let printed = '';
    let reprint = 0;
    const view = { w: 0, h: 0, ratio: 1, stick: 0 };
    const box = { x: 0, y: 0, w: 0, h: 0, radius: 0 };
    let back = [0.945, 0.945, 0.935, 1];
    let shade = [0.04, 0.04, 0.04, 0.42];

    // The poster's colours come from its variables, read through the canvas so color-mix() and var()
    // resolve like anywhere in the page
    const colorOf = (name) => {
      canvas.style.color = `var(${name})`;
      const value = getComputedStyle(canvas).color;
      canvas.style.removeProperty('color');
      return rgbaOf(value);
    };

    const measure = () => {
      view.w = stage.offsetWidth;
      view.h = stage.offsetHeight;
      view.stick = parseFloat(getComputedStyle(stage).top) || 0;
      const scale = stage.getBoundingClientRect().width / view.w || 1; // a parent scaled by transform
      view.ratio = Math.min(Math.min(window.devicePixelRatio || 1, 2) * scale, 3);
      box.x = sheet.offsetLeft;
      box.y = sheet.offsetTop;
      box.w = sheet.offsetWidth;
      box.h = sheet.offsetHeight;
      box.radius = parseFloat(getComputedStyle(sheet).borderTopLeftRadius) || 0;
      back = colorOf('--kz-roll-away-back');
      shade = colorOf('--kz-roll-away-shadow');
      const width = Math.max(1, Math.round(view.w * view.ratio));
      const height = Math.max(1, Math.round(view.h * view.ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      drawn = '';
    };

    // Where the scroll is in the pinned run, from 0 (the poster flat) to 1 (rolled away)
    const targetOf = () => {
      const rect = root.getBoundingClientRect();
      const scale = rect.height / root.offsetHeight || 1;
      const run = root.offsetHeight - view.h;
      const progress = run > 0 ? clamp((view.stick - rect.top / scale) / run) : 0;
      return clamp((progress - START) / SPAN);
    };

    const draw = () => {
      const { x, y, w, h } = box;
      const radius = clamp(h * CURL, CURL_MIN, CURL_MAX);
      const travel = h + y + EXIT * radius;
      const d = shown * travel;
      if (brief) brief.style.transform = shown < 1 ? `translate3d(0, ${((1 - shown) * RISE).toFixed(2)}px, 0)` : '';
      if (!ready) {
        sheet.style.transform = d ? `translate3d(0, ${(-d).toFixed(2)}px, 0)` : '';
        return;
      }
      const key = `${canvas.width} ${canvas.height} ${x} ${y} ${w} ${h} ${d.toFixed(2)}`;
      if (key === drawn) return;
      drawn = key;

      const edge = y + h - d; // where the roll sits on the brief
      const cast = clamp(d / (2 * radius)) * clamp((edge + 3 * radius) / (3 * radius));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clearDepth(1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      if (cast > 0.002) {
        gl.disable(gl.DEPTH_TEST);
        gl.useProgram(shadow.program);
        attribute(gl, quad);
        gl.uniform4f(shadow.uniforms.uBox, x, edge, w, SHADOW_REACH * radius);
        gl.uniform2f(shadow.uniforms.uView, view.w, view.h);
        gl.uniform4f(shadow.uniforms.uShadow, shade[0], shade[1], shade[2], shade[3]);
        gl.uniform1f(shadow.uniforms.uAmount, cast);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.useProgram(roll.program);
      attribute(gl, mesh);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      const u = roll.uniforms;
      gl.uniform1i(u.uTex, 0);
      gl.uniform4f(u.uRect, x, y, w, h);
      gl.uniform2f(u.uView, view.w, view.h);
      gl.uniform1f(u.uRoll, d);
      gl.uniform1f(u.uR, radius);
      gl.uniform1f(u.uTighten, TIGHTEN);
      gl.uniform1f(u.uPersp, Math.max(DEPTH_MIN, view.w * DEPTH));
      gl.uniform2f(u.uSize, w, h);
      gl.uniform1f(u.uRadius, box.radius);
      gl.uniform1f(u.uAo, clamp(d / (2 * radius)) * (d < h ? 1 : 0));
      gl.uniform3f(u.uBack, back[0], back[1], back[2]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (ROWS + 1) * 2);
    };

    const tick = (now) => {
      frame = 0;
      // A frame stamp can predate the wake (a 120 Hz screen): never a step back, or the roll runs away
      const dt = Math.min(Math.max(now - last, 0), 64);
      last = now;
      const target = targetOf();
      if (!placed) {
        shown = target; // arriving mid-run (a reload, a link to an anchor): no roll from the start
        placed = true;
      } else {
        shown += (target - shown) * (1 - Math.pow(1 - FOLLOW, dt / (1000 / 60) / pace));
        if (Math.abs(target - shown) < 1e-4) shown = target;
      }
      draw();
      if (shown !== target && near) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (frame || !near) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const show = (on) => {
      ready = on;
      drawn = '';
      if (on) {
        sheet.style.transform = '';
        draw(); // the WebGL poster first, in the same frame the real one hides: no blink
        root.classList.add('is-gl');
      } else {
        root.classList.remove('is-gl');
        if (gl && !gl.isContextLost()) gl.clear(gl.COLOR_BUFFER_BIT);
        draw();
      }
    };
    const fail = () => {
      broken = true;
      show(false);
    };

    const setup = () => {
      roll = program(gl, ROLL_VERTEX, ROLL_FRAGMENT);
      shadow = program(gl, SHADOW_VERTEX, SHADOW_FRAGMENT);
      if (!roll || !shadow) return false;
      const strip = new Float32Array((ROWS + 1) * 4);
      for (let row = 0; row <= ROWS; row++) strip.set([0, row / ROWS, 1, row / ROWS], row * 4);
      mesh = bufferOf(gl, strip);
      quad = bufferOf(gl, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
      texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return true;
    };
    const start = () => {
      gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, stencil: false, powerPreference: 'low-power' });
      if (!gl) return false;
      canvas.addEventListener('webglcontextlost', (event) => {
        event.preventDefault();
        roll = shadow = mesh = quad = texture = null;
        printed = '';
        show(false);
      }, { signal });
      canvas.addEventListener('webglcontextrestored', () => {
        if (setup()) printPoster();
        else fail();
      }, { signal });
      return setup();
    };

    // Prints the poster as the page lays it out: the picture as object-fit: cover, the veil, then each
    // word in its own font and colour, where the browser put it
    const printNow = () => {
      const w = box.w;
      const h = box.h;
      const max = Math.min(TEXTURE_MAX, gl.getParameter(gl.MAX_TEXTURE_SIZE) || TEXTURE_MAX);
      const scale = Math.min(view.ratio, max / w, max / h);
      print.width = Math.max(1, Math.round(w * scale));
      print.height = Math.max(1, Math.round(h * scale));
      const ctx = print.getContext('2d');
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const [fx, fy] = focusOf(img);
      const cover = Math.max(img.offsetWidth / img.naturalWidth, img.offsetHeight / img.naturalHeight);
      const iw = img.naturalWidth * cover;
      const ih = img.naturalHeight * cover;
      ctx.drawImage(img, img.offsetLeft + (img.offsetWidth - iw) * fx, img.offsetTop + (img.offsetHeight - ih) * fy, iw, ih);

      if (!poster) return true;
      // The same stops as the poster's background in the CSS
      const top = colorOf('--kz-roll-away-veil-top');
      const bottom = colorOf('--kz-roll-away-veil-bottom');
      const veil = ctx.createLinearGradient(0, poster.offsetTop, 0, poster.offsetTop + poster.offsetHeight);
      veil.addColorStop(0, cssOf(top));
      veil.addColorStop(0.22, cssOf(top, 0));
      veil.addColorStop(0.5, cssOf(bottom, 0));
      veil.addColorStop(1, cssOf(bottom));
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, w, h);

      const rect = sheet.getBoundingClientRect();
      const ratio = rect.width / w || 1;
      const spaced = 'letterSpacing' in ctx;
      const range = document.createRange();
      const walker = document.createTreeWalker(poster, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!/\S/.test(node.data) || !el.getClientRects().length) continue;
        const style = getComputedStyle(el);
        if (style.visibility !== 'visible') continue;
        ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        ctx.fillStyle = style.color;
        const spacing = parseFloat(style.letterSpacing) || 0;
        if (spaced) ctx.letterSpacing = `${spacing}px`;
        const metrics = ctx.measureText('Hg');
        const ascent = metrics.fontBoundingBoxAscent;
        const descent = metrics.fontBoundingBoxDescent;
        const baseline = ascent + descent > 0 ? ascent / (ascent + descent) : 0.8;
        for (const word of node.data.matchAll(/\S+/g)) {
          // Without canvas letter-spacing, each letter goes where the page put it
          const pieces = spaced || !spacing ? [[word.index, word[0]]] : lettersOf(word[0], word.index);
          for (const [at, text] of pieces) {
            range.setStart(node, at);
            range.setEnd(node, at + text.length);
            const r = range.getClientRects()[0];
            if (!r) continue;
            ctx.fillText(caseOf(text, style.textTransform), (r.left - rect.left) / ratio, (r.top - rect.top + r.height * baseline) / ratio);
          }
        }
      }
      return true;
    };
    const fontsOf = () => {
      const fonts = new Set();
      if (poster) poster.querySelectorAll('*').forEach((el) => {
        const style = getComputedStyle(el);
        fonts.add(`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`);
      });
      return [...fonts];
    };
    const printPoster = () => {
      clearTimeout(reprint);
      const id = ++printing;
      const decoded = img.decode ? img.decode().catch(() => {}) : Promise.resolve();
      decoded
        .then(() => (document.fonts ? Promise.all(fontsOf().map((font) => document.fonts.load(font).catch(() => {}))) : null))
        .then(() => {
          if (id !== printing || signal.aborted || broken || !gl || gl.isContextLost() || !img.naturalWidth) return;
          measure();
          if (!box.w || !box.h) return;
          try {
            printNow();
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, print);
          } catch (error) {
            fail(); // a picture from another site without CORS cannot be printed: the real poster slides away
            return;
          }
          printed = `${box.w}x${box.h}`;
          if (ready) {
            drawn = '';
            draw();
          } else show(true);
        });
    };
    const reprintLater = () => {
      if (broken || !gl) return;
      clearTimeout(reprint);
      reprint = setTimeout(printPoster, printed ? REPRINT * pace : 0);
    };

    const nearby = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      placed = false;
      if (!near) return;
      if (!gl && !broken && !start()) broken = true;
      measure();
      if (!broken && !printed) printPoster();
      wake();
    }, { rootMargin: `${NEAR} 0px` });
    nearby.observe(root);
    const resized = new ResizeObserver(() => {
      measure();
      if (printed && printed !== `${box.w}x${box.h}`) reprintLater();
      wake();
    });
    resized.observe(stage);
    resized.observe(sheet);
    window.addEventListener('scroll', wake, { capture: true, passive: true, signal });
    window.addEventListener('resize', () => {
      measure();
      wake();
    }, { signal });
    // A late web font moves the words, a new source changes the picture: the poster is printed again
    img.addEventListener('load', () => printed && reprintLater(), { signal });
    document.fonts?.addEventListener('loadingdone', () => printed && reprintLater(), { signal });

    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frame);
      clearTimeout(reprint);
      printing++;
      nearby.disconnect();
      resized.disconnect();
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
      sheet.style.removeProperty('transform');
      brief?.style.removeProperty('transform');
    }, { once: true });
  }

  // The curl. Each row of the poster is measured from its bottom edge: the first `uRoll` px of it
  // wind onto a cylinder of radius uR, a little tighter each turn, and the flat rest stays where it
  // was. Past the poster's height, the whole roll keeps rising off the screen.
  const ROLL_VERTEX = `
    attribute vec2 aPos;
    uniform vec4 uRect;
    uniform vec2 uView;
    uniform float uRoll;
    uniform float uR;
    uniform float uTighten;
    uniform float uPersp;
    varying vec2 vUv;
    varying vec2 vN;
    varying float vFlat;
    void main() {
      float H = uRect.w;
      float s = (1.0 - aPos.y) * H;
      float d = min(uRoll, H);
      float lift = max(uRoll - H, 0.0);
      float ys = s;
      float z = 0.0;
      vec2 n = vec2(0.0, 1.0);
      vFlat = s - d;
      if (s < d) {
        float th = (d - s) / uR;
        float rr = max(uR - th * uR * uTighten, uR * 0.35);
        ys = d - rr * sin(th);
        z = uR - rr * cos(th);
        n = vec2(sin(th), cos(th));
        vFlat = -1.0;
      }
      ys += lift;
      vec2 p = vec2(uRect.x + aPos.x * uRect.z, uRect.y + H - ys);
      vec2 c = uView * 0.5;
      p = c + (p - c) * (uPersp / (uPersp - z));
      vec2 clip = p / uView * 2.0 - 1.0;
      gl_Position = vec4(clip.x, -clip.y, -z / 2000.0, 1.0);
      vUv = aPos;
      vN = n;
    }`;
  // The front is lit from above and darkens as it turns away; the flat part takes a soft contact
  // shadow right above the roll; the back is the paper colour, with a trace of the print through it
  const ROLL_FRAGMENT = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform sampler2D uTex;
    uniform vec2 uSize;
    uniform float uRadius;
    uniform float uR;
    uniform float uAo;
    uniform vec3 uBack;
    varying vec2 vUv;
    varying vec2 vN;
    varying float vFlat;
    void main() {
      vec2 q = abs(vUv * uSize - uSize * 0.5) - (uSize * 0.5 - uRadius);
      float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
      float a = clamp(0.5 - edge, 0.0, 1.0);
      if (a < 0.01) discard;
      vec3 tex = texture2D(uTex, vUv).rgb;
      vec2 light = normalize(vec2(0.5, 0.85));
      vec2 n = normalize(vN);
      vec3 col;
      if (n.y >= 0.0) {
        float k = clamp(dot(n, light) / light.y, 0.0, 1.0);
        col = tex * mix(0.45, 1.0, k);
        if (vFlat >= 0.0) {
          float gap = max(vFlat - uR, 0.0);
          col *= 1.0 - uAo * 0.28 * exp(-gap / (uR * 0.6));
        }
      } else {
        float k = clamp(dot(-n, light), 0.0, 1.0);
        float luma = dot(tex, vec3(0.299, 0.587, 0.114));
        vec3 paper = uBack * (1.0 - 0.08 * (1.0 - luma));
        col = paper * mix(0.5, 1.02, k) + pow(k, 24.0) * 0.08;
      }
      gl_FragColor = vec4(col * a, a);
    }`;
  // The shadow the roll casts on the brief: darkest under it, gone SHADOW_REACH radii lower
  const SHADOW_VERTEX = `
    attribute vec2 aPos;
    uniform vec4 uBox;
    uniform vec2 uView;
    varying vec2 vUv;
    void main() {
      vec2 p = uBox.xy + aPos * uBox.zw;
      vec2 clip = p / uView * 2.0 - 1.0;
      gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
      vUv = aPos;
    }`;
  const SHADOW_FRAGMENT = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform vec4 uShadow;
    uniform float uAmount;
    varying vec2 vUv;
    void main() {
      float side = smoothstep(0.0, 0.04, vUv.x) * smoothstep(1.0, 0.96, vUv.x);
      float a = uShadow.a * uAmount * pow(1.0 - vUv.y, 2.2) * side;
      gl_FragColor = vec4(uShadow.rgb * a, a);
    }`;

  const program = (gl, vertex, fragment) => {
    const shaderOf = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    const result = gl.createProgram();
    gl.attachShader(result, shaderOf(gl.VERTEX_SHADER, vertex));
    gl.attachShader(result, shaderOf(gl.FRAGMENT_SHADER, fragment));
    gl.bindAttribLocation(result, 0, 'aPos');
    gl.linkProgram(result);
    if (!gl.getProgramParameter(result, gl.LINK_STATUS)) return null;
    const uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(result, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(result, i);
      uniforms[name] = gl.getUniformLocation(result, name);
    }
    return { program: result, uniforms };
  };
  const bufferOf = (gl, data) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  };
  const attribute = (gl, buffer) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  };

  // Any CSS colour as [r, g, b, a] from 0 to 1, through a 1 px canvas
  let probe = null;
  const rgbaOf = (value) => {
    probe ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = 'transparent';
    probe.fillStyle = value;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255, a / 255];
  };
  const cssOf = ([r, g, b, a], alpha = a) => `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${alpha})`;
  // object-position in percentages (50% 50% by default); other units fall back to the centre
  const focusOf = (img) => {
    const [x = '50%', y = '50%'] = getComputedStyle(img).objectPosition.split(' ');
    const share = (value) => (value.endsWith('%') ? clamp(parseFloat(value) / 100) : 0.5);
    return [share(x), share(y)];
  };
  const caseOf = (text, transform) => {
    if (transform === 'uppercase') return text.toUpperCase();
    if (transform === 'lowercase') return text.toLowerCase();
    if (transform === 'capitalize') return text.replace(/^\p{L}/u, (letter) => letter.toUpperCase());
    return text;
  };
  const lettersOf = (word, start) => {
    const letters = [];
    let at = start;
    for (const letter of word) {
      letters.push([at, letter]);
      at += letter.length;
    }
    return letters;
  };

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
