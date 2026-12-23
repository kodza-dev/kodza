// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Just Pictures
// Gathers the pictures of an article into one wall, and leads each of them back to its passage.
// The article is yours, as it is: the script finds its pictures and its text by itself.
// Settings: the --kz-just-pictures-* variables, the data-text-* words, and the constants below.
(() => {
  const SELECTOR = '[data-kodza-just-pictures]';
  const DURATION = 1250; // ms, from the article to the wall
  const SMALLEST = 160; // px: a narrower picture (an icon, an avatar) stays in the text
  const TEXT_LEAVES = 0.42; // share of the flight during which the text wipes away
  const TEXT_RISES = 0.46; // on the way back, where the first lines start to rise
  const TEXT_LANDS = -0.36; // and where the last ones land, once the pictures are home
  const LINE_LAG = 0.4; // how far the bottom of the screen trails behind the top
  const WORDS_A_MINUTE = 230; // reading speed, for the time on the button
  // What the script writes itself; data-text-<key> on the root replaces each one
  const WORDS = {
    count: '{count}',
    minutes: '{minutes} min',
    read: 'Read this part',
    spot: 'Read the part about: {picture}',
  };

  // The wall keeps the place of the article when it is at most this far (px) from fitting
  const HEAD_ROOM = 72;
  // What a wall taller than the screen costs when the rows are chosen: higher, more rows of smaller
  // pictures. On a phone, what a third picture in a row costs
  const OVERFLOW = 1.6;
  const CROWD = 0.4;
  // Pictures out of sight arrive from past the edge of the screen (px)
  const EDGE = 40;
  // The wall also keeps that place only if its pictures are at least this big there, next to the
  // ones of a wall that takes the whole screen (share of their area)
  const WORTH = 0.6;
  // How much of a picture must show for it to fly from its place, tried in turn, and how soon the
  // others leave the screen
  const PEEKS = [0.02, 0.12, 0.35, 0.62, 0.85];
  const PEEK_LEAVES = 0.24;
  // The share of the screen the pictures should cover once the text has gone
  const FILLED = 0.2;
  // The routes tried for each flight: when the others come in, when the seen ones land, how early
  // they are down to size, and how much they curve. The one with the least crossing, and never an
  // empty screen, is taken
  const ROUTES = [0.05, 0.14, 0.24, 0.34].flatMap((others) => [[0.74, 1], [0.62, 1], [0.74, 0.7], [0.86, 0.5]].flatMap(([seen, lead]) =>
    [0, 0.16, -0.16, 0.3, -0.3].map((bend) => ({ others, seen, lead, bend }))));

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, w) => a + (b - a) * w;
  const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const arrive = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 2.6);
  const settleOut = (t) => 1 - Math.pow(1 - t, 4);
  const span = (p, from, to) => inOut(clamp((p - from) / (to - from), 0, 1));

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const article = root.querySelector('.kodza-just-pictures__article');
    const bar = root.querySelector('.kodza-just-pictures__bar');
    const toggle = root.querySelector('.kodza-just-pictures__toggle');
    const pictures = [...article.querySelectorAll('img')].filter((img) => (img.offsetWidth || img.width) >= SMALLEST);
    if (!toggle) return;
    // One picture makes no wall: the button would do nothing
    if (pictures.length < 2) { bar.hidden = true; return; }

    const say = (key, values) => (root.getAttribute(`data-text-${key}`) || WORDS[key]).replace(/\{(\w+)\}/g, (_, name) => values?.[name] ?? '');
    const captions = pictures.map((img) => img.closest('figure')?.querySelector('figcaption') || null);
    const captionOf = new Set(captions.filter((c, i) => c && captions.indexOf(c) === captions.lastIndexOf(c)));

    // The text, cut into the blocks that leave and come back: paragraphs, titles, lists, tables
    const blocks = [];
    (function collect(el) {
      for (const child of el.children) {
        if (pictures.includes(child)) continue;
        if (pictures.some((img) => child.contains(img))) { collect(child); continue; }
        const own = [...child.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
        if (own || !child.children.length || /^(UL|OL|DL|TABLE|PRE|FIGURE|IFRAME|VIDEO|svg)$/.test(child.tagName)) blocks.push(child);
        else collect(child);
      }
    })(article);

    const [count, minutes] = root.querySelectorAll('.kodza-just-pictures__count');
    if (count) count.textContent = say('count', { count: pictures.length });
    if (minutes) minutes.textContent = say('minutes', { minutes: Math.max(1, Math.round(article.textContent.trim().split(/\s+/).length / WORDS_A_MINUTE)) });

    const words = [...toggle.children];
    // The button takes the width of the words it shows, and only those are read out
    const fit = () => {
      const side = parseFloat(getComputedStyle(toggle).paddingLeft) * 2;
      toggle.style.width = `${Math.ceil(words[root.classList.contains('is-open') ? 1 : 0].offsetWidth + side)}px`;
      words.forEach((el, i) => {
        if (i === (root.classList.contains('is-open') ? 1 : 0)) el.removeAttribute('aria-hidden');
        else el.setAttribute('aria-hidden', 'true');
      });
    };
    fit();
    document.fonts?.ready.then(() => {
      if (signal.aborted) return;
      toggle.style.transition = 'none';
      fit();
      void toggle.offsetWidth;
      toggle.style.transition = '';
    });

    const spots = document.createElement('div');
    spots.className = 'kodza-just-pictures__spots';
    const buttons = pictures.map((img, i) => {
      const spot = document.createElement('button');
      spot.type = 'button';
      spot.className = 'kodza-just-pictures__spot';
      spot.setAttribute('aria-label', say('spot', { picture: captions[i]?.textContent.trim() || img.alt || i + 1 }));
      const read = document.createElement('span');
      read.className = 'kodza-just-pictures__read';
      read.innerHTML = '<span></span><span aria-hidden="true">↓</span>';
      read.firstChild.textContent = say('read');
      spot.append(read);
      spots.append(spot);
      return spot;
    });
    root.append(spots);

    let wall = false;
    let p = 0; // 0 the article, 1 the wall
    let speed = 0;
    let heading = 0;
    let plan = null;
    let now = 0; // where the top of the component is on screen
    let zoom = 1; // a parent scaled by transform: screen pixels are divided by it
    let frame = 0;
    let last = 0;
    let anchor = null;
    let at = null;
    let rising = null;

    const styleOf = (el, props) => { for (const k in props) el.style[k] = props[k]; };
    const bare = () => {
      pictures.forEach((img) => styleOf(img, { transform: '', borderRadius: '', willChange: '', visibility: '', position: '', zIndex: '' }));
      captions.forEach((c) => c && styleOf(c, { transform: '', visibility: '', clipPath: '', willChange: '' }));
      dropLines();
      blocks.forEach((b) => styleOf(b, { visibility: '', clipPath: '', transform: '' }));
      styleOf(article, { transform: '', height: '' });
    };

    function measure() {
      bare();
      readZoom();
      const base = root.getBoundingClientRect();
      const box = (el) => {
        const r = el.getBoundingClientRect();
        return { x: (r.left - base.left) / zoom, y: (r.top - base.top) / zoom, w: r.width / zoom, h: r.height / zoom };
      };
      const range = document.createRange();
      const full = base.height / zoom;
      const framed = pictures.map(box);
      at = {
        width: base.width / zoom,
        full,
        article: article.offsetHeight,
        foot: full - article.offsetHeight,
        pictures: framed,
        captions: captions.map((c, i) => {
          if (!c || !captionOf.has(c)) return null;
          range.selectNodeContents(c);
          const t = range.getBoundingClientRect();
          const b = box(c);
          return { ...b, x: (t.left - base.left) / zoom, text: t.width / zoom, drop: b.y - framed[i].y - framed[i].h };
        }),
        blocks: blocks.map((b) => {
          const s = getComputedStyle(b);
          const r = box(b);
          const line = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.2;
          r.top = parseFloat(s.paddingTop) || 0;
          r.lines = Math.max(1, Math.round((r.h - r.top - (parseFloat(s.paddingBottom) || 0)) / line));
          r.line = line;
          return r;
        }),
        radius: parseFloat(getComputedStyle(pictures[0]).borderTopLeftRadius) || 0,
      };
    }

    // The wall with its captions when each one fits on a line under its picture, without them otherwise
    function hang(room, least) {
      const named = arrange(room, least, true);
      const fits = at.captions.every((c, i) => !c || (c.text <= named.slots[i].w + 1 && c.h < 40));
      return fits ? named : arrange(room, least, false);
    }

    // Rows of whole pictures, in the order of the article, balanced so that they fill the screen
    function arrange(room, least = 0.78, named) {
      const gap = parseFloat(getComputedStyle(root).getPropertyValue('--kz-just-pictures-gap')) || 16;
      const narrow = at.width < 640;
      const between = narrow ? 10 : gap;
      const label = named ? Math.max(0, ...at.captions.map((c) => (c ? c.drop + c.h : 0))) : 0;
      const ratio = at.pictures.map((b) => b.w / b.h);
      const n = ratio.length;
      const solve = (rows, most) => {
        const mean = ratio.reduce((a, b) => a + b, 0) / rows;
        const cost = Array.from({ length: rows + 1 }, () => Array(n + 1).fill(Infinity));
        const cut = Array.from({ length: rows + 1 }, () => Array(n + 1).fill(0));
        cost[0][0] = 0;
        for (let k = 1; k <= rows; k++) for (let j = k; j <= n; j++) {
          let sum = 0;
          for (let i = j - 1; i >= Math.max(k - 1, j - most); i--) {
            sum += ratio[i];
            const c = cost[k - 1][i] + Math.pow(Math.log(sum / mean), 2);
            if (c < cost[k][j]) { cost[k][j] = c; cut[k][j] = i; }
          }
        }
        const list = [];
        for (let k = rows, j = n; k > 0; j = cut[k][j], k--) list.unshift([cut[k][j], j]);
        return list;
      };
      let best = null;
      for (const most of narrow ? [2, 3, 4] : [n]) for (let rows = Math.ceil(n / most); rows <= n; rows++) {
        const list = solve(rows, most);
        const extra = rows * label + (rows - 1) * between;
        const tall = (width) => list.reduce((sum, [a, b]) => sum + (width - (b - a - 1) * between) / ratio.slice(a, b).reduce((x, y) => x + y, 0), extra);
        const full = tall(at.width);
        let width = at.width;
        if (!narrow && full > room) width = Math.max(at.width * least, at.width * (room - extra) / (full - extra));
        const over = Math.max(0, tall(width) - room) / room;
        const score = (width / at.width) * Math.min(1, tall(width) / room) - over * (narrow ? 1 : OVERFLOW) - (narrow ? (most - 2) * CROWD : 0);
        if (!best || score > best.score) best = { score, list, width };
      }
      const slots = [];
      const left = Math.round((at.width - best.width) / 2);
      let y = 0;
      best.list.forEach(([a, b], row) => {
        const inner = best.width - (b - a - 1) * between;
        const h = inner / ratio.slice(a, b).reduce((s, v) => s + v, 0);
        let x = left;
        for (let i = a; i < b; i++) {
          slots.push({ x, y, w: h * ratio[i], h, row });
          x += h * ratio[i] + between;
        }
        y += h + label + (row < best.list.length - 1 ? between : 0);
      });
      return { slots, height: Math.ceil(y), named };
    }

    function readZoom() {
      const seen = root.getBoundingClientRect().width / root.offsetWidth;
      zoom = !seen || Math.abs(seen - 1) < 0.005 ? 1 : seen;
    }
    const viewport = () => document.documentElement.clientHeight / zoom;
    const rootTop = () => root.getBoundingClientRect().top / zoom;
    const scrolled = () => window.scrollY / zoom;
    const topGap = () => parseFloat(getComputedStyle(root).getPropertyValue('--kz-just-pictures-top')) || 0;

    // The whole flight, worked out before it starts: which pictures are seen, where each one goes,
    // and the route on which they cross the least
    function draft(readTop, wallTop, hung) {
      let best = null;
      for (const peek of PEEKS) {
        const next = sketch(readTop, wallTop, hung, peek);
        if (!best || next.route.cost < best.route.cost - 0.01) best = next;
        if (best.route.cost < 0.01) break;
      }
      return best;
    }

    function sketch(readTop, wallTop, hung, least) {
      const vh = viewport();
      const free = document.documentElement.scrollHeight / zoom - root.offsetHeight;
      const docTop = rootTop() + scrolled();
      const lowest = (height) => docTop - Math.max(0, free + height - vh);
      const whole = (top) => now + Math.round(top - now);
      readTop = whole(clamp(readTop, lowest(at.full), docTop));
      wallTop = whole(clamp(wallTop, lowest(hung.height + at.foot), docTop));
      const seen = (y, h) => y + h > 0 && y < vh;
      const enters = { up: Infinity, down: -Infinity };
      const kinds = at.pictures.map((a, i) => {
        const y = a.y + readTop;
        const tail = at.captions[i] ? at.captions[i].drop + at.captions[i].h : 0;
        const shown = Math.min(y + a.h, vh) - Math.max(y, 0);
        if (shown > Math.min(a.h, vh) * least) return 'seen';
        const kind = y > 0 ? 'down' : 'up';
        const g = hung.slots[i];
        if (kind === 'down') enters.up = Math.min(enters.up, g.y + wallTop);
        else enters.down = Math.max(enters.down, g.y + wallTop + g.h + tail);
        return kind;
      });
      const moves = at.pictures.map((a, i) => {
        const g = hung.slots[i];
        const end = { x: g.x, y: g.y + wallTop, w: g.w };
        if (kinds[i] === 'seen') return { from: { x: a.x, y: a.y + readTop, w: a.w }, end, seen: true };
        const shift = kinds[i] === 'down' ? vh + EDGE - enters.up : -EDGE - enters.down;
        const y = a.y + readTop;
        const tail = at.captions[i] ? at.captions[i].drop + at.captions[i].h : 0;
        const peek = seen(y, a.h + tail) && { x: a.x, y, w: a.w, to: kinds[i] === 'down' ? vh + EDGE : -EDGE - a.h - tail };
        return { from: { x: g.x, y: end.y + shift, w: g.w }, end, peek, late: peek ? PEEK_LEAVES : 0 };
      });
      let rStart = readTop;
      let rEnd = wallTop;
      if (readTop <= 0 && wallTop > 0) rStart = 0;
      else if (readTop <= 0) rStart = wallTop;
      else if (wallTop <= 0) rEnd = 0;
      // What comes from above comes down with the page, in one piece: never over the title
      const above = moves.filter((m, i) => kinds[i] === 'up');
      const sheet = above.length > 0 && { late: Math.max(...above.map((m) => m.late)) };
      if (sheet) {
        above.forEach((m) => { m.late = sheet.late; });
        rStart = wallTop - EDGE - enters.down;
      }
      const page = { rStart, rEnd, sheet };
      const route = chart(moves, vh, page);
      return {
        readTop, wallTop, page, moves, route, slots: hung.slots, height: hung.height,
        text: at.blocks.map((b) => seen(b.y + readTop, b.h)),
        named: hung.named,
        // The text leaves first where the pictures come in
        comes: { up: kinds.includes('up') || !kinds.includes('down'), down: kinds.includes('down') },
        footStart: Math.min(readTop + at.full, vh + 160),
        footEnd: rEnd + hung.height + at.foot,
      };
    }

    // The page scrolls while the pictures fly, so that the wall lands on screen and the article
    // comes back where it was left
    function slide(to) {
      const before = window.scrollY;
      if (Math.abs(now - to) < 0.5) return;
      window.scrollTo({ top: before + (now - to) * zoom, behavior: 'instant' });
      now -= (window.scrollY - before) / zoom;
    }

    function lineEdges(b, top, w, comes) {
      const vh = viewport();
      const out = b.w + 24;
      let path = `-24px ${-b.line * 0.3}px`;
      for (let k = 0; k < b.lines; k++) {
        const y0 = k ? b.top + k * b.line : -b.line * 0.3;
        const y1 = k === b.lines - 1 ? b.h + b.line * 0.3 : b.top + (k + 1) * b.line;
        const down = clamp((top + b.top + k * b.line) / vh, 0, 1);
        const late = Math.min(comes.up ? down : 1, comes.down ? 1 - down : 1) * 0.55;
        const e = mix(out, -24, inOut(clamp((w - late) / 0.45, 0, 1)));
        path += `, ${e.toFixed(1)}px ${y0.toFixed(1)}px, ${e.toFixed(1)}px ${y1.toFixed(1)}px`;
      }
      return `polygon(${path}, -24px ${(b.h + b.line * 0.3).toFixed(1)}px)`;
    }

    const INHERITED = ['font', 'fontFeatureSettings', 'fontVariationSettings', 'letterSpacing', 'wordSpacing', 'color', 'textAlign', 'textTransform', 'textDecoration', 'textUnderlineOffset', 'textIndent', 'textWrap', 'whiteSpace', 'hyphens', 'overflowWrap', 'wordBreak', 'direction', 'boxSizing', 'display', 'padding', 'margin', 'listStyle', 'maxWidth', 'opacity'];

    function isPlainText(el) {
      const s = getComputedStyle(el);
      return el.textContent.trim() && !el.querySelector('img, svg, video, iframe, canvas, input, button') && !/^(TABLE|IFRAME|VIDEO|PRE|svg)$/.test(el.tagName)
        && /^rgba\(.*, 0\)$|^transparent$/.test(s.backgroundColor) && s.backgroundImage === 'none'
        && !['Top', 'Right', 'Bottom', 'Left'].some((side) => parseFloat(s[`border${side}Width`]));
    }

    // A copy of a block whose words know their line, as the browser broke it: the article itself
    // is never rewritten
    function splitLines(el) {
      const top = el.getBoundingClientRect().top;
      const copy = el.cloneNode(true);
      const from = [el, ...el.querySelectorAll('*')];
      [copy, ...copy.querySelectorAll('*')].forEach((node, i) => {
        const s = getComputedStyle(from[i]);
        INHERITED.forEach((k) => { node.style[k] = s[k]; });
        node.style.visibility = 'hidden';
        node.removeAttribute('id');
      });
      const texts = (node) => {
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        const list = [];
        while (walker.nextNode()) list.push(walker.currentNode);
        return list;
      };
      const copies = texts(copy);
      const lines = [];
      const range = document.createRange();
      texts(el).forEach((node, n) => {
        const parts = [];
        for (const word of node.data.matchAll(/\S+/g)) {
          const rectOf = (from, to) => {
            range.setStart(node, word.index + from);
            range.setEnd(node, word.index + to);
            return [...range.getClientRects()].filter((rect) => rect.width);
          };
          const { length } = word[0];
          const whole = rectOf(0, length);
          const cut = whole.some((rect) => rect.top >= whole[0].bottom);
          const pieces = cut ? Array.from({ length }, (_, c) => [c, rectOf(c, c + 1)[0]]) : [[0, whole[0]]];
          pieces.forEach(([c, rect]) => {
            if (!rect) return;
            const y0 = (rect.top - top) / zoom;
            const y1 = (rect.bottom - top) / zoom;
            let line = lines[lines.length - 1];
            if (!line || (y0 + y1) / 2 > line.y1 || (y0 + y1) / 2 < line.y0) lines.push(line = { y0, y1 });
            line.y0 = Math.min(line.y0, y0);
            line.y1 = Math.max(line.y1, y1);
            if (!parts.length || parts[parts.length - 1].line !== lines.length - 1) parts.push({ line: lines.length - 1, at: parts.length ? word.index + c : 0 });
          });
        }
        if (!parts.length) return;
        copies[n].replaceWith(...parts.map((part, i) => {
          const piece = document.createElement('span');
          piece.dataset.line = part.line;
          piece.textContent = node.data.slice(part.at, parts[i + 1]?.at);
          return piece;
        }));
      });
      return { copy, lines };
    }

    // The text comes back line by line, each one from behind its own mask
    function raiseLines() {
      const layer = document.createElement('div');
      layer.className = 'kodza-just-pictures__lines';
      layer.inert = true;
      layer.setAttribute('aria-hidden', 'true');
      const vh = viewport();
      const lateOf = (y) => clamp((y + plan.readTop) / vh, 0, 1) * LINE_LAG;
      const rows = [];
      const whole = new Map();
      blocks.forEach((el, i) => {
        const b = at.blocks[i];
        if (!plan.text[i] || (plan.named && captionOf.has(el))) return;
        if (!isPlainText(el)) { whole.set(el, lateOf(b.y)); return; }
        const { copy, lines } = splitLines(el);
        lines.forEach((line, k) => {
          const mask = document.createElement('div');
          mask.className = 'kodza-just-pictures__mask';
          const y0 = line.y0 - 2;
          const y1 = line.y1 + 2;
          styleOf(mask, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px`, clipPath: `inset(${y0}px -24px ${b.h - y1}px)` });
          const text = lines.length > 1 ? copy.cloneNode(true) : copy;
          styleOf(text, { margin: '0', width: `${b.w}px`, maxWidth: 'none', willChange: 'transform' });
          text.querySelectorAll('[data-line]').forEach((piece) => {
            if (+piece.dataset.line !== k) return;
            piece.style.visibility = 'visible';
            for (let up = piece.parentElement; up && up !== text; up = up.parentElement) {
              const all = [...up.querySelectorAll('[data-line]')];
              if (all[0].dataset.line === piece.dataset.line) up.style.visibility = 'visible';
            }
          });
          mask.append(text);
          layer.append(mask);
          rows.push({ text, travel: y1 - y0, late: lateOf(b.y + line.y0) });
        });
      });
      article.before(layer);
      rising = { layer, rows, whole };
    }

    function dropLines() {
      rising?.layer.remove();
      rising = null;
    }

    function paintLines(shift) {
      const t = clamp((TEXT_RISES - p) / (TEXT_RISES - TEXT_LANDS), 0, 1);
      const rise = (late) => settleOut(clamp((t - late) / (1 - LINE_LAG), 0, 1));
      rising.layer.style.transform = `translateY(${shift}px)`;
      rising.rows.forEach(({ text, travel, late }) => { text.style.transform = `translateY(${(travel * (1 - rise(late))).toFixed(2)}px)`; });
      blocks.forEach((el, i) => {
        if (plan.named && captionOf.has(el)) return;
        const late = rising.whole.get(el);
        if (late === undefined) { el.style.visibility = plan.text[i] || p > 0 ? 'hidden' : ''; return; }
        const drop = Math.min(at.blocks[i].h, viewport()) * (1 - rise(late));
        styleOf(el, { visibility: '', clipPath: `inset(-2px -24px ${drop.toFixed(1)}px)`, transform: `translateY(${drop.toFixed(2)}px)` });
      });
    }

    // One instant of the flight. Everything reads p, so it turns back from anywhere
    function draw() {
      const w = span(p, 0, 1);
      const landed = rising && p <= 0;
      if (landed && !rising.landed) {
        article.style.height = '';
        slide(plan.readTop);
      }
      if (rising) rising.landed = landed;
      if (!landed) slide(pageAt(plan.page, plan.route, p));
      else now = rootTop();
      const planned = now;
      const shift = landed ? 0 : Math.round(plan.readTop - planned);
      article.style.transform = `translateY(${shift}px)`;
      article.style.height = p > 0 ? `${Math.max(0, mix(plan.footStart, plan.footEnd, w) - planned - at.foot).toFixed(1)}px` : '';
      const textP = clamp(p / TEXT_LEAVES, 0, 1);
      if (rising) paintLines(shift);
      else blocks.forEach((el, i) => {
        if (captionOf.has(el)) return;
        paintText(el, at.blocks[i], plan.text[i], textP);
      });
      plan.moves.forEach((m, i) => {
        const a = at.pictures[i];
        const { x, y: screenY, size } = where(m);
        const y = landed ? a.y : screenY - planned - shift;
        const s = size / a.w;
        const img = pictures[i];
        img.style.visibility = 'visible';
        img.style.transformOrigin = '0 0';
        img.style.transform = p <= 0 ? '' : `translate(${(x - a.x).toFixed(2)}px, ${(y - a.y).toFixed(2)}px) scale(${s.toFixed(5)})`;
        img.style.willChange = p <= 0 ? '' : 'transform';
        img.style.borderRadius = `${(at.radius / s).toFixed(2)}px`;
        img.style.position = 'relative';
        img.style.zIndex = m.seen ? 2 : 1;
        const c = at.captions[i];
        if (!c) return;
        const el = captions[i];
        if (plan.named) {
          el.style.visibility = 'visible';
          el.style.clipPath = '';
          el.style.transform = `translate(${(x - c.x).toFixed(2)}px, ${(y + a.h * s + c.drop - c.y).toFixed(2)}px)`;
        } else if (!rising) paintText(el, at.blocks[blocks.indexOf(el)], plan.text[blocks.indexOf(el)], textP);
      });
    }

    function pageAt({ rStart, rEnd, sheet }, route, t) {
      const from = sheet && Math.max(route.others, sheet.late);
      return mix(rStart, rEnd, sheet ? arrive((t - from) / (1 - from)) : span(t, 0, 1));
    }

    function where(m, route = plan.route, t = p) {
      if (m.peek && t < PEEK_LEAVES) return { x: m.peek.x, y: mix(m.peek.y, m.peek.to, span(t, 0, PEEK_LEAVES)), size: m.peek.w };
      const from = m.seen ? 0.04 : Math.max(route.others, m.late);
      const to = m.seen ? route.seen : 1;
      const { bend } = route;
      if (!m.seen) {
        const k = arrive((t - from) / (to - from));
        return { x: m.end.x, y: mix(m.from.y, m.end.y, k), size: m.end.w };
      }
      const k = span(t, from, to);
      return {
        x: mix(m.from.x, m.end.x, bend > 0 ? span(t, from + bend, to + bend * 0.6) : k),
        y: mix(m.from.y, m.end.y, bend < 0 ? span(t, from - bend, to - bend * 0.6) : k),
        size: mix(m.from.w, m.end.w, route.lead < 1 ? span(t, from, to * route.lead) : k),
      };
    }

    function chart(moves, vh, page) {
      let best = null;
      for (const [rank, route] of ROUTES.entries()) {
        let worst = 0;
        let empty = 0;
        let over = 0; // a picture on the title above the article
        for (let t = 0.04; t < 1; t += 0.04) {
          const boxes = moves.map((m, i) => {
            const { x, y, size } = where(m, route, t);
            return { x, y, w: size, h: size * at.pictures[i].h / at.pictures[i].w };
          });
          const shown = boxes.reduce((sum, b) => sum + Math.max(0, Math.min(b.y + b.h, vh) - Math.max(b.y, 0)) * b.w, 0);
          if (t > TEXT_LEAVES * 0.6) empty += Math.max(0, 1 - shown / (at.width * vh * FILLED)) * 0.04;
          const top = pageAt(page, route, t);
          if (top > 0) boxes.forEach((b) => { over = Math.max(over, (Math.min(b.y + b.h, top) - Math.max(b.y, 0)) / vh); });
          boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => {
            const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
            const h = Math.min(a.y + a.h, b.y + b.h, vh) - Math.max(a.y, b.y, 0);
            if (w > 0 && h > 0) worst = Math.max(worst, w * h / Math.min(a.w * a.h, b.w * b.h));
          }));
        }
        const seen = worst + empty + over * 2;
        const cost = seen + rank * 0.0004;
        if (!best || cost < best.cost) best = { cost, route: { ...route, cost: seen } };
        if (!seen) break;
      }
      return best.route;
    }

    function paintText(el, b, seen, textP) {
      const gone = !seen || textP >= 1;
      el.style.visibility = gone ? 'hidden' : '';
      el.style.clipPath = gone || textP <= 0 ? '' : lineEdges(b, b.y + plan.readTop, textP, plan.comes);
    }

    function depart() {
      document.documentElement.style.overflowAnchor = 'none';
      root.classList.add('is-moving');
      root.classList.remove('is-wall');
      pictures.forEach((img) => { img.style.willChange = 'transform'; });
    }

    function land() {
      cancelAnimationFrame(frame);
      frame = 0;
      speed = 0;
      if (p >= 1) {
        wall = true;
        draw();
        slide(plan.wallTop);
        settle();
      } else {
        wall = false;
        const landed = rising?.landed;
        bare();
        if (!landed) slide(plan.readTop);
        plan = null;
      }
      root.classList.remove('is-moving');
      root.classList.toggle('is-wall', wall);
      document.documentElement.style.overflowAnchor = '';
    }

    function settle() {
      const { slots, height } = plan;
      dropLines();
      styleOf(article, { transform: '', height: `${height}px` });
      blocks.forEach((el) => { if (!captionOf.has(el)) styleOf(el, { visibility: 'hidden', clipPath: '', transform: '' }); });
      pictures.forEach((img, i) => {
        const a = at.pictures[i];
        const g = slots[i];
        const s = g.w / a.w;
        styleOf(img, { willChange: '', visibility: 'visible', transformOrigin: '0 0', position: 'relative', zIndex: 1, borderRadius: `${(at.radius / s).toFixed(2)}px`, transform: `translate(${(g.x - a.x).toFixed(2)}px, ${(g.y - a.y).toFixed(2)}px) scale(${s.toFixed(5)})` });
        const c = at.captions[i];
        if (c) {
          const el = captions[i];
          if (plan.named) styleOf(el, { visibility: 'visible', transform: `translate(${(g.x - c.x).toFixed(2)}px, ${(g.y + a.h * s + c.drop - c.y).toFixed(2)}px)` });
          else styleOf(el, { visibility: 'hidden', clipPath: '' });
        }
        styleOf(buttons[i], { width: `${g.w}px`, height: `${g.h}px`, transform: `translate(${g.x}px, ${g.y}px)` });
      });
    }

    function step(time) {
      const dt = Math.min(34, last ? time - last : 16);
      last = time;
      advance(dt);
      if (frame) frame = requestAnimationFrame(step);
    }

    function advance(dt) {
      const pace = reduceMotion ? 0 : paceOf(root);
      if (!pace) { p = heading > 0 ? 1 : 0; land(); return; }
      const want = heading / (DURATION * pace);
      speed += (want - speed) * (1 - Math.exp(-dt / (60 * pace)));
      const floor = rising ? TEXT_LANDS : 0;
      p = clamp(p + speed * dt, floor, 1);
      if ((p >= 1 && heading > 0) || (p <= floor && heading < 0)) land();
      else draw();
    }

    function go(open, picture) {
      root.classList.toggle('is-open', open);
      fit();
      heading = open ? 1 : -1;
      if (frame) {
        if (!open && !rising && p >= TEXT_RISES) raiseLines();
        const wandered = rising?.landed && Math.abs(rootTop() - plan.readTop) > 1;
        if (!open || !wandered) return;
        land();
        root.classList.add('is-open');
        heading = 1;
      }
      if (open === wall) return;
      readZoom();
      now = rootTop();
      if (open) {
        measure();
        const vh = viewport();
        now = rootTop();
        remember();
        const [wallTop, hung] = place(vh);
        plan = draft(now, wallTop, hung);
        p = 0;
      } else {
        plan = draft(picture === undefined ? recall() : centre(picture), now, { slots: plan.slots, height: plan.height, named: plan.named });
        p = 1;
        if (!reduceMotion && paceOf(root)) raiseLines();
      }
      speed = 0;
      last = 0;
      depart();
      frame = requestAnimationFrame(step);
      advance(0);
    }

    function place(vh) {
      const docTop = now + scrolled();
      const top = now > topGap() ? now : docTop;
      const full = hang(vh - topGap() - at.foot);
      if (top < vh / 2) {
        const hung = hang(vh - top - at.foot, 1);
        const over = Math.max(0, Math.ceil(hung.height + at.foot + top - vh));
        const area = ({ slots }) => slots.reduce((sum, s) => sum + s.w * s.h, 0);
        if (over <= HEAD_ROOM && top - over > topGap() && area(hung) >= area(full) * WORTH) return [top - over, hung];
      }
      const hung = full;
      const spare = Math.max(0, vh - topGap() * 2 - at.foot - hung.height);
      hung.slots.forEach((slot) => { slot.y += Math.round(spare / 2); });
      hung.height += spare;
      return [topGap(), hung];
    }

    const centre = (i) => {
      const a = at.pictures[i];
      return viewport() / 2 - a.y - a.h / 2;
    };
    function remember() {
      if (now >= 0) { anchor = { top: now }; return; }
      const i = at.blocks.findIndex((b) => b.y + b.h + now > 0);
      const b = at.blocks[Math.max(0, i)];
      anchor = { block: Math.max(0, i), part: (-now - b.y) / b.h };
    }
    function recall() {
      if ('top' in anchor) return anchor.top;
      const b = at.blocks[anchor.block];
      return -(b.y + anchor.part * b.h);
    }

    toggle.addEventListener('click', () => go(!root.classList.contains('is-open')), { signal });
    // Pictures still waiting to load (loading="lazy") start as soon as the button is approached
    const wake = () => pictures.forEach((img) => { img.loading = 'eager'; img.decode?.().catch(() => {}); });
    toggle.addEventListener('pointerenter', wake, { signal, once: true });
    toggle.addEventListener('focus', wake, { signal, once: true });
    buttons.forEach((spot, i) => spot.addEventListener('click', (event) => {
      go(false, i);
      if (event.detail === 0) toggle.focus({ preventScroll: true });
    }, { signal }));
    root.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !root.classList.contains('is-open')) return;
      event.preventDefault();
      go(false);
      toggle.focus({ preventScroll: true });
    }, { signal });

    let width = root.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (root.offsetWidth === width) return;
      width = root.offsetWidth;
      fit();
      if (frame) { p = heading > 0 ? 1 : 0; land(); }
      if (!wall) return;
      const top = rootTop();
      measure();
      plan = draft(0, top, hang(viewport() - topGap() - at.foot));
      settle();
    });
    observer.observe(root);

    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      bare();
      spots.remove();
      root.classList.remove('is-open', 'is-wall', 'is-moving');
      document.documentElement.style.overflowAnchor = '';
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
