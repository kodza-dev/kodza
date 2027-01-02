// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Short Version
// Folds an article down to the sentences wrapped in <mark>, and opens it again around them. The
// reading time is counted from the words that are really on screen.
// Colours and sizes are in the CSS; the reading speed and the timings are here.
(() => {
  const SELECTOR = '[data-kodza-short-version]';
  // Every text the script writes. Each one can be set on the root: data-text-seconds="{sec} Sek."
  const WORDS = {
    seconds: '{sec} sec read', // under a minute
    minutes: '{min} min {sec} sec read',
  };
  const SPEED = 230; // words per minute
  const WIPE = 380; // ms, for a line to go
  const LINES = 240; // ms, from the first line to go to the last
  const PULL = 800; // ms, for a key sentence to reach its place
  const WAIT = 400; // ms, before the first one leaves
  const STEP = 45; // ms, from one key sentence to the next
  const ROLL = 420; // ms, for the reading time to change
  const IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // The line each word is on, from where the words are
  const linesOf = (spots) => {
    let line = -1;
    let y = -Infinity;
    return spots.map((spot) => {
      if (Math.abs(spot.y - y) > spot.h / 2) { line += 1; y = spot.y; }
      return line;
    });
  };
  // Words side by side that share an id, as one piece
  const runsOf = (list, idOf) => list.reduce((runs, word, i) => {
    const id = idOf(i);
    const run = runs.at(-1);
    if (run && run.id === id && run.parent === word.parentNode) run.words.push(word.textContent);
    else runs.push({ id, at: i, parent: word.parentNode, words: [word.textContent] });
    return runs;
  }, []);

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const text = root.querySelector('.kodza-short-version__text');
    const toggle = root.querySelector('.kodza-short-version__toggle');
    const time = root.querySelector('.kodza-short-version__time');
    const labels = [...root.querySelectorAll('.kodza-short-version__label')];
    const keys = [...(text?.querySelectorAll('mark') || [])];
    if (!toggle || !keys.length) return;

    // Every word gets its own box, so each line can be found again once the text has reflowed
    const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (walker.currentNode.data.trim()) nodes.push(walker.currentNode);
    const words = nodes.flatMap((node) => {
      const boxes = node.data.split(/(?<=\s)(?=\S)/).map((piece) => {
        const box = document.createElement('span');
        box.className = 'kodza-short-version__word';
        box.textContent = piece.replace(/\s+/g, ' ');
        return box;
      });
      node.replaceWith(...boxes);
      return boxes;
    });
    const kept = keys.map((key) => words.filter((box) => key.contains(box))).filter((list) => list.length);
    const rest = words.filter((box) => !box.closest('mark'));
    rest.forEach((box) => box.classList.add('is-left-out'));
    const blocks = [...text.children];
    blocks.forEach((block) => { if (!block.querySelector('mark') && !block.matches('mark')) block.classList.add('is-left-out'); });
    blocks.find((block) => !block.classList.contains('is-left-out'))?.classList.add('is-first');
    const pictures = [...text.querySelectorAll('img')];
    // How many key sentences come before a word: one line can hold both sides of a sentence
    const sideOf = rest.map((box) => keys.filter((key) => key.compareDocumentPosition(box) & 4).length);

    const readingTime = (list) => {
      const total = list.map((box) => box.textContent).join('').trim().split(/\s+/).length;
      const seconds = Math.max(1, Math.round((total * 60) / SPEED));
      return word(seconds < 60 ? 'seconds' : 'minutes')
        .replace('{min}', Math.floor(seconds / 60))
        .replace('{sec}', seconds % 60);
    };
    const times = [readingTime(words), readingTime(kept.flat())];

    let short = false;
    let moves = []; // one Web Animation per piece, all the same length: played backwards, they undo it

    // How much a parent scaled by a transform enlarges the text. offsetWidth is rounded: under a
    // pixel apart, nothing is scaled
    const scaleOf = (box) => (Math.abs(box.width - text.offsetWidth) < 1 ? 1 : box.width / text.offsetWidth);
    const heightOf = () => {
      const box = text.getBoundingClientRect();
      return box.height / scaleOf(box); // not rounded, or the page moves by a fraction when it lands
    };
    const spotsOf = (list) => {
      const box = text.getBoundingClientRect();
      const scale = scaleOf(box);
      return list.map((el) => {
        const r = el.getBoundingClientRect();
        return { x: (r.left - box.left) / scale, y: (r.top - box.top) / scale, w: r.width / scale, h: r.height / scale };
      });
    };

    function build() {
      const total = Math.max(LINES + WIPE, WAIT + (kept.length - 1) * STEP + PULL);
      const layer = document.createElement('div');
      layer.className = 'kodza-short-version__layer';
      layer.setAttribute('aria-hidden', 'true');
      layer.style.margin = 0; // inline: the gap between two paragraphs would push it down
      const play = (el, frames, delay, duration) => {
        const move = el.animate(frames, { delay, duration, easing: IN_OUT, endDelay: total - delay - duration, fill: 'both' });
        move.pause();
        moves.push(move);
        return move;
      };
      const add = (tag, name, parent) => {
        const el = document.createElement(tag);
        el.className = `kodza-short-version__${name}`;
        parent.append(el);
        return el;
      };
      // A piece of a line, written like the words it stands for, one box each (their widths add up
      // the same way, to the pixel): a link keeps its underline
      const write = (run, spot, parent) => {
        const el = add('span', 'run', parent);
        const style = getComputedStyle(run.parent);
        run.words.forEach((piece, i) => {
          const box = document.createElement('span');
          box.textContent = i < run.words.length - 1 ? piece : piece.trimEnd();
          el.append(box);
        });
        ['fontFamily', 'fontSize', 'fontStyle', 'fontWeight', 'letterSpacing', 'textTransform', 'textDecorationLine', 'color']
          .forEach((name) => { el.style[name] = style[name]; });
        el.style.lineHeight = `${spot.h}px`;
        el.style.left = `${spot.x}px`;
        return el;
      };

      text.classList.remove('is-folded');
      const tall = heightOf();
      const restSpots = spotsOf(rest);
      const pictureSpots = spotsOf(pictures);
      const before = kept.map(spotsOf);
      text.classList.add('is-folded');
      const low = heightOf();
      const after = kept.map(spotsOf);
      text.classList.remove('is-folded');

      // What is not kept goes line after line, wiped in the direction it is read
      const gone = [{ clipPath: 'inset(-10% -2% -10% 0)' }, { clipPath: 'inset(-10% -2% -10% 102%)' }];
      const lines = linesOf(restSpots);
      runsOf(rest, (i) => `${lines[i]} ${sideOf[i]}`).forEach((run) => {
        const spot = restSpots[run.at];
        const el = write(run, spot, layer);
        el.style.top = `${spot.y}px`;
        play(el, gone, (spot.y / tall) * LINES, WIPE);
      });
      pictures.forEach((picture, i) => {
        const spot = pictureSpots[i];
        const el = picture.cloneNode();
        el.classList.add('kodza-short-version__run');
        Object.assign(el.style, { left: `${spot.x}px`, top: `${spot.y}px`, width: `${spot.w}px`, height: `${spot.h}px`, margin: 0 });
        layer.append(el);
        play(el, gone, (spot.y / tall) * LINES, WIPE);
      });

      // A kept sentence is a ribbon pulled back to the margin: what leaves a line on the left
      // enters the line above on the right
      const width = text.clientWidth;
      // A browser paints a line on whole pixels of the screen: the ribbon leaves and lands on the
      // same ones, or its lines would jump by a pixel when the real text takes over
      const box = text.getBoundingClientRect();
      const dot = scaleOf(box) * devicePixelRatio;
      const top = box.top * devicePixelRatio;
      const onPixel = (y) => (Math.round(top + y * dot) - top) / dot;
      kept.forEach((list, n) => {
        const a = before[n];
        const b = after[n];
        const from = linesOf(a);
        const to = linesOf(b);
        const delay = WAIT + n * STEP;
        const leading = parseFloat(getComputedStyle(list[0]).lineHeight) || b[0].h;
        const ribbon = add('div', 'ribbon', layer);
        ribbon.style.top = `${b[0].y}px`;
        const rows = Array.from({ length: Math.max(from.at(-1), to.at(-1)) + 1 }, (_, i) => {
          const row = add('div', 'row', ribbon);
          row.style.top = `${i * leading}px`;
          row.style.height = `${b[0].h}px`;
          return row;
        });
        const shift = rows.map((_, i) => {
          const at = list.findIndex((_, j) => from[j] === i && to[j] === i);
          return at < 0 ? 0 : a[at].x - b[at].x;
        });
        const drop = onPixel(a[0].y) - onPixel(b[0].y);
        const slide = (run, row, spot, start, end, nudge = 0) => play(
          write(run, spot, rows[row]),
          [{ transform: `translate(${start}px, ${nudge}px)` }, { transform: `translate(${end}px, 0)` }],
          delay,
          PULL,
        );
        play(ribbon, [{ transform: `translateY(${drop}px)` }, { transform: 'none' }], delay, PULL);
        runsOf(list, (i) => `${from[i]} ${to[i]}`).forEach((run) => {
          const row = from[run.at];
          const next = to[run.at];
          const old = a[run.at];
          const spot = b[run.at];
          const nudge = onPixel(old.y) - drop - onPixel(b[0].y + row * leading);
          if (row === next) return slide(run, row, spot, old.x - spot.x, 0, nudge);
          slide(run, row, old, 0, -Math.max(shift[row], old.x + run.words.join('').length * old.h), nudge);
          slide(run, next, spot, Math.max(shift[next], width - spot.x), 0);
        });
      });

      text.append(layer);
      text.classList.add('is-moving');
      play(text, [{ height: `${tall}px` }, { height: `${low}px` }], WAIT + (kept.length - 1) * STEP, PULL).onfinish = settle;
      moves.forEach((move) => { move.currentTime = short ? 0 : total; });
    }

    function settle() {
      text.classList.toggle('is-folded', short);
      text.classList.remove('is-moving');
      text.querySelector(':scope > .kodza-short-version__layer')?.remove();
      moves.forEach((move) => { move.onfinish = null; move.cancel(); });
      moves = [];
    }

    // The reading time rolls: up when the text gets short, down when it opens
    function say(value, moving) {
      const next = document.createElement('span');
      next.textContent = value;
      const old = [...time.children];
      if (!moving) return time.replaceChildren(next);
      time.append(next);
      const away = short ? -115 : 115;
      const timing = { duration: ROLL * pace, easing: IN_OUT, fill: 'both' };
      old.forEach((el) => {
        const from = getComputedStyle(el).transform;
        el.getAnimations().forEach((move) => move.cancel());
        el.setAttribute('aria-hidden', 'true');
        el.animate([{ transform: from }, { transform: `translateY(${away}%)` }], timing).onfinish = () => el.remove();
      });
      next.animate([{ transform: `translateY(${-away}%)` }, { transform: 'none' }], timing);
    }

    toggle.addEventListener('click', () => {
      short = !short;
      root.classList.toggle('is-short', short);
      labels.forEach((label, i) => label.setAttribute('aria-hidden', String(i !== Number(short))));
      if (time) say(times[Number(short)], !still);
      if (still) return settle();
      if (!moves.length) build();
      moves.forEach((move) => { move.playbackRate = (short ? 1 : -1) / pace; move.play(); });
    }, { signal });
    // The lines are not the same any more: straight to the end
    let width = text.clientWidth;
    const observer = new ResizeObserver(() => {
      if (text.clientWidth === width) return;
      width = text.clientWidth;
      if (moves.length) settle();
    });
    observer.observe(text);
    if (time) say(times[0]);

    signal.addEventListener('abort', () => {
      observer.disconnect();
      moves.forEach((move) => { move.onfinish = null; move.cancel(); });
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
