// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Not Found
// Reads the address (data-path on the instance or a parent, the page's own otherwise), finds the
// closest page among the links of its map (an edit distance that knows transpositions), and fixes
// the address letter by letter before offering that page. The field fixes any other address the
// same way. Nothing leaves the page. Timings are the constants below; each sentence can be set with
// data-text-<name> on the instance (data-text-swap="…"), {path} standing for the address.
(() => {
  const SELECTOR = '[data-kodza-not-found]';
  const START_DELAY = 650; // ms the wrong address stays on screen before it is fixed (a wait, not motion)
  const TYPE_DELAY = 800; // ms after the last keystroke before the field's address is fixed (a wait)
  const SWAP_MS = 760; // two swapped letters crossing in an arc
  const SWAP_PAUSE = 700; // the other fixes wait for the crossing to land
  const EDIT_MS = 620; // a letter falling out, rising in, or replaced
  const STAGGER = 70; // between two fixes
  const ARC = 0.42; // em, how high the crossing letters lift
  const SAY_MS = 800; // the message and the buttons rising from their masks
  const UNSAY_MS = 420; // and leaving, upwards, when the address changes
  const ROLL_MS = 460; // letters rolling out and in when the demo replays
  const ROLL_STAGGER = 22;
  const MAX_ANIMATED = 40; // a longer address is fixed in one go
  const MAX_SHOWN = 48; // a longer address is cut in the middle
  const MAX_LENGTH = 80;
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const EASE_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const WORDS = {
    nopage: 'No page at {path}.',
    exact: '{path} exists. Nothing to fix.',
    far: 'No page at {path}. Nothing close, so pick one below.',
    swap: 'Two letters swapped.',
    sub: 'One wrong letter.',
    del: 'One letter too many.',
    ins: 'One letter missing.',
    two: 'Two typos.',
    three: 'Three typos.',
    four: 'Four typos.',
    lots: 'Lots of typos.',
    happens: 'Happens.',
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // An address as a path: no accents, lower case, no spaces, only what a URL path holds
  const clean = (raw) => {
    let p = String(raw || '');
    try {
      p = decodeURIComponent(p);
    } catch (error) {
      // a lone % stays as typed, and is dropped below
    }
    p = p
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9\-/._~]/g, '')
      .replace(/\/{2,}/g, '/');
    if (!p.startsWith('/')) p = `/${p}`;
    if (p.length > 1) p = p.replace(/\/+$/, '') || '/';
    return p.slice(0, MAX_LENGTH);
  };

  // Damerau-Levenshtein (optimal string alignment), with the path back: keep, sub, del, ins, swap
  function align(a, b) {
    const n = a.length;
    const m = b.length;
    const D = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = 0; i <= n; i++) D[i][0] = i;
    for (let j = 0; j <= m; j++) D[0][j] = j;
    const crossed = (i, j) => i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] && a[i - 1] !== a[i - 2];
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        let v = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (crossed(i, j)) v = Math.min(v, D[i - 2][j - 2] + 1);
        D[i][j] = v;
      }
    }
    const ops = [];
    let i = n;
    let j = m;
    while (i > 0 || j > 0) {
      if (crossed(i, j) && D[i][j] === D[i - 2][j - 2] + 1) {
        ops.push({ t: 'swap', i: i - 2 });
        i -= 2;
        j -= 2;
      } else if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) {
        ops.push(a[i - 1] === b[j - 1] ? { t: 'keep', i: i - 1 } : { t: 'sub', i: i - 1, c: b[j - 1] });
        i--;
        j--;
      } else if (i > 0 && D[i][j] === D[i - 1][j] + 1) {
        ops.push({ t: 'del', i: i - 1 });
        i--;
      } else {
        ops.push({ t: 'ins', c: b[j - 1] });
        j--;
      }
    }
    return { dist: D[n][m], ops: ops.reverse() };
  }

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const path = root.querySelector('.kodza-not-found__path');
    const probe = root.querySelector('.kodza-not-found__probe');
    const message = root.querySelector('.kodza-not-found__message');
    const said = [...root.querySelectorAll('.kodza-not-found__mask > *')];
    const go = root.querySelector('.kodza-not-found__go');
    const goRoute = root.querySelector('.kodza-not-found__route');
    const host = root.querySelector('.kodza-not-found__host');
    const form = root.querySelector('.kodza-not-found__try');
    const input = root.querySelector('.kodza-not-found__input');
    // Phones would capitalise the first letter; set here because React's JSX types reject the HTML spelling
    if (input) input.autocapitalize = 'off';
    const links = [...root.querySelectorAll('.kodza-not-found__map a')];
    if (!path || !probe || !message) return;

    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const pageAddress = clean(root.closest('[data-path]')?.dataset.path || location.pathname);
    if (host && !host.textContent.trim()) host.textContent = root.closest('[data-host]')?.dataset.host || location.hostname;

    // The pages that exist: each map link's own path, or its text when it reads like one (href="#")
    const routes = links
      .map((link) => {
        const href = link.getAttribute('href') || '';
        let p = '';
        if (href && !href.startsWith('#')) {
          try {
            const url = new URL(href, location.href);
            if (url.origin === location.origin) p = url.pathname;
          } catch (error) {
            // not a URL: the text decides
          }
        }
        const text = link.textContent.trim();
        if (!p && text.startsWith('/')) p = text;
        return { path: p ? clean(p) : '', link };
      })
      .filter((route) => route.path.length > 1);

    const nearest = (p) => {
      let best = null;
      routes.forEach((route) => {
        const a = align(p, route.path);
        if (!best || a.dist < best.dist || (a.dist === best.dist && route.path.length < best.route.path.length)) best = { ...a, route };
      });
      const far = !best || best.dist > Math.max(2, Math.floor(p.length / 3));
      return { best, far };
    };

    let current = pageAddress; // the address on screen, whole
    let asked = pageAddress; // the address the reader asked for, before any fix
    let plan = null; // what the address on screen becomes
    let token = 0; // a newer address cancels what an older one started
    let state = 'idle'; // typed, fixing, fixed
    let timer = 0;
    let hiding = null;
    let io = null;
    const animations = new Set();
    const animate = (el, keyframes, options) => {
      const a = el.animate(keyframes, { easing: EASE, ...options });
      animations.add(a);
      const forget = () => animations.delete(a);
      a.finished.then(forget, forget);
      return a;
    };

    // Screen pixels to the instance's own: a parent scaled by transform (a thumbnail) changes nothing
    const scale = () => root.getBoundingClientRect().width / root.offsetWidth || 1;
    const measure = (text) => {
      probe.textContent = text;
      return probe.getBoundingClientRect().width / scale();
    };
    const widthOf = (el) => el.getBoundingClientRect().width / scale();
    const shown = (p) => (p.length > MAX_SHOWN ? `${p.slice(0, MAX_SHOWN / 2 - 1)}…${p.slice(-MAX_SHOWN / 2)}` : p);

    const glyph = (c) => {
      const g = document.createElement('span');
      g.className = 'kodza-not-found__glyph';
      const s = document.createElement('span');
      s.textContent = c;
      g.append(s);
      return g;
    };

    // The address and what it becomes share one size, so nothing jumps when it is fixed
    const fit = () => {
      path.style.setProperty('--kz-not-found-fit', '1');
      const room = path.clientWidth;
      const need = Math.max(measure(shown(current)), plan && !plan.far ? measure(plan.best.route.path) : 0);
      probe.textContent = '';
      path.style.setProperty('--kz-not-found-fit', String(need > room ? Math.max(0.2, (room / need) * 0.98) : 1));
    };

    const render = (p) => {
      path.querySelectorAll('.kodza-not-found__glyph').forEach((g) => g.remove());
      for (const c of shown(p)) path.append(glyph(c));
      current = p;
      plan = nearest(p);
      fit();
      root.classList.remove('is-far');
      links.forEach((link) => link.classList.remove('is-match'));
      return [...path.querySelectorAll('.kodza-not-found__glyph > span')];
    };

    // The message: the old one leaves upwards before the new one rises
    const say = () => {
      root.classList.add('is-said');
      if (still) return;
      said.forEach((el, k) => animate(el, [{ transform: 'translateY(115%)' }, { transform: 'none' }], { duration: SAY_MS * pace, delay: k * 80 * pace, fill: 'backwards' }));
    };
    const unsay = () => {
      if (!root.classList.contains('is-said')) return hiding || Promise.resolve();
      if (hiding) return hiding;
      if (still) {
        root.classList.remove('is-said');
        return Promise.resolve();
      }
      const runs = said.map((el, k) => {
        const from = getComputedStyle(el).transform;
        el.getAnimations().forEach((a) => a.cancel());
        return animate(el, [{ transform: from === 'none' ? 'none' : from }, { transform: 'translateY(-115%)' }], { duration: UNSAY_MS * pace, delay: k * 40 * pace, easing: EASE_OUT, fill: 'forwards' });
      });
      hiding = Promise.all(runs.map((a) => a.finished)).then(
        () => {
          root.classList.remove('is-said');
          runs.forEach((a) => a.cancel());
          hiding = null;
        },
        () => {
          hiding = null;
        },
      );
      return hiding;
    };

    const sentence = (text, typed) => {
      const parts = text.split('{path}');
      const nodes = [];
      parts.forEach((part, k) => {
        let rest = part;
        if (k) {
          const code = document.createElement('code');
          code.textContent = typed;
          // The full stop stays with the address, never alone at the start of a line
          const stop = rest.match(/^[^\s\w]+/)?.[0];
          if (stop) {
            const keep = document.createElement('span');
            keep.className = 'kodza-not-found__keep';
            keep.append(code, stop);
            nodes.push(keep);
            rest = rest.slice(stop.length);
          } else nodes.push(code);
        }
        if (rest) nodes.push(rest);
      });
      return nodes;
    };

    const done = async (typed, found, my) => {
      if (hiding) await hiding;
      if (my !== token) return;
      const { best, far } = found;
      let nodes;
      if (far) nodes = sentence(word('far'), typed);
      else if (best.dist === 0) nodes = sentence(word('exact'), typed);
      else {
        const fixes = best.ops.filter((o) => o.t !== 'keep');
        const what = fixes.length === 1 ? word(fixes[0].t) : word(['two', 'three', 'four'][fixes.length - 2] || 'lots');
        nodes = [...sentence(word('nopage'), typed), ' ', what, ' ', word('happens')];
      }
      message.replaceChildren(...nodes);
      root.classList.toggle('is-far', far);
      if (!far) {
        goRoute.textContent = best.route.path;
        const href = best.route.link.getAttribute('href');
        if (href) go.setAttribute('href', href);
        best.route.link.classList.add('is-match');
      }
      state = 'fixed';
      say();
    };

    const correct = () => {
      clearTimeout(timer);
      const my = ++token;
      const typed = current;
      const found = plan || nearest(typed);
      const { best, far } = found;
      state = 'fixing';
      // The map points at the target while the letters move, not after
      if (!far) best.route.link.classList.add('is-match');
      if (far || best.dist === 0) return done(typed, found, my);
      if (still || typed.length > MAX_ANIMATED) {
        render(best.route.path);
        plan = found;
        return done(typed, found, my);
      }

      const glyphs = [...path.querySelectorAll('.kodza-not-found__glyph')];
      const runs = [];
      const run = (el, keyframes, delay, duration = EDIT_MS) => runs.push(animate(el, keyframes, { duration: duration * pace, delay: delay * pace, fill: 'both' }));

      // Swapped letters change places in the DOM, then travel back from where they were, in an arc
      const swaps = best.ops.filter((o) => o.t === 'swap');
      const before = swaps.map((o) => [glyphs[o.i].getBoundingClientRect().left, glyphs[o.i + 1].getBoundingClientRect().left]);
      swaps.forEach((o) => glyphs[o.i + 1].after(glyphs[o.i]));
      const k = scale();
      swaps.forEach((o, n) => {
        [
          [glyphs[o.i], before[n][0], -1],
          [glyphs[o.i + 1], before[n][1], 1],
        ].forEach(([el, left, side]) => {
          const dx = (left - el.getBoundingClientRect().left) / k;
          const keyframes = [];
          for (let s = 0; s <= 12; s++) {
            const u = s / 12;
            keyframes.push({ transform: `translate(${(dx * (1 - u)).toFixed(2)}px, ${(side * ARC * Math.sin(Math.PI * u)).toFixed(3)}em)` });
          }
          run(el, keyframes, 0, SWAP_MS);
        });
      });

      const base = swaps.length ? SWAP_PAUSE : 0;
      let prev = probe;
      let n = 0;
      best.ops.forEach((o) => {
        // After a swap, the first letter of the pair is the second one in the line
        if (o.t === 'keep' || o.t === 'swap') {
          prev = glyphs[o.i];
          return;
        }
        const delay = base + n++ * STAGGER;
        if (o.t === 'sub') {
          const g = glyphs[o.i];
          const old = g.lastElementChild;
          const next = document.createElement('span');
          next.textContent = o.c;
          old.dataset.old = '';
          run(g, [{ width: `${widthOf(g)}px` }, { width: `${measure(o.c)}px` }], delay);
          g.append(next);
          run(old, [{ transform: 'translateY(0)' }, { transform: 'translateY(-105%)' }], delay);
          run(next, [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], delay);
          prev = g;
        } else if (o.t === 'del') {
          const g = glyphs[o.i];
          g.dataset.gone = '';
          run(g, [{ width: `${widthOf(g)}px` }, { width: '0px' }], delay);
          run(g.lastElementChild, [{ transform: 'translateY(0)' }, { transform: 'translateY(105%)' }], delay);
          prev = g;
        } else {
          const g = glyph(o.c);
          const w = measure(o.c);
          prev.after(g);
          run(g, [{ width: '0px' }, { width: `${w}px` }], delay);
          run(g.firstElementChild, [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], delay);
          prev = g;
        }
      });
      probe.textContent = '';

      Promise.all(runs.map((a) => a.finished)).then(
        () => {
          if (my !== token) return;
          path.querySelectorAll('[data-old], [data-gone]').forEach((el) => el.remove());
          runs.forEach((a) => a.cancel());
          current = best.route.path;
          done(typed, found, my);
        },
        () => {},
      );
      return undefined;
    };

    // A new address on screen: the message leaves, the letters wait for the reader to stop typing
    const show = (p, wait) => {
      clearTimeout(timer);
      token++;
      path.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      render(p);
      asked = p;
      state = 'typed';
      unsay();
      timer = setTimeout(correct, wait);
    };

    input?.addEventListener(
      'input',
      () => {
        io?.disconnect();
        const raw = input.value;
        const p = raw.trim() ? clean(raw) : pageAddress;
        // Only symbols so far: the address on screen stays, and nothing is fixed yet
        if (p === '/') return clearTimeout(timer);
        if (p === asked && state !== 'idle') return undefined;
        return show(p, TYPE_DELAY);
      },
      { signal },
    );
    form?.addEventListener(
      'submit',
      (event) => {
        event.preventDefault();
        io?.disconnect();
        if (state === 'typed' || state === 'idle') correct();
      },
      { signal },
    );

    // The demo's replay: the address rolls out, the wrong one rolls back in, and is fixed again
    root.addEventListener(
      'kodza:replay',
      () => {
        io?.disconnect();
        clearTimeout(timer);
        const my = ++token;
        if (still) {
          asked = pageAddress;
          render(pageAddress);
          unsay();
          correct();
          return;
        }
        unsay();
        const out = [...path.querySelectorAll('.kodza-not-found__glyph > span')].map((s, n) =>
          animate(s, [{ transform: 'translateY(0)' }, { transform: 'translateY(-105%)' }], { duration: ROLL_MS * pace, delay: n * ROLL_STAGGER * pace, easing: EASE_OUT, fill: 'forwards' }),
        );
        Promise.all(out.map((a) => a.finished)).then(
          () => {
            if (my !== token) return;
            path.getAnimations({ subtree: true }).forEach((a) => a.cancel());
            asked = pageAddress;
            render(pageAddress).forEach((s, n) => animate(s, [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { duration: ROLL_MS * pace, delay: n * ROLL_STAGGER * pace, fill: 'backwards' }));
            state = 'typed';
            timer = setTimeout(correct, START_DELAY + ROLL_MS * pace);
          },
          () => {},
        );
      },
      { signal },
    );

    const resize = new ResizeObserver(() => {
      if (state !== 'fixing') fit();
    });
    resize.observe(root);

    render(pageAddress);
    if (still) correct();
    else {
      io = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          io.disconnect();
          state = 'typed';
          timer = setTimeout(correct, START_DELAY);
        },
        { threshold: 0.75 },
      );
      io.observe(path);
    }

    signal.addEventListener('abort', () => {
      token++;
      clearTimeout(timer);
      io?.disconnect();
      resize.disconnect();
      animations.forEach((a) => a.cancel());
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
