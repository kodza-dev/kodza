// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Air Mail
// Send folds the sheet into a plane that flies off behind the headline, and the message leaves with
// it. data-undo="8" on the root holds it eight seconds more, with an Undo that brings the plane back.
// Settings: data-undo on the root; action, method, data-send="fetch", data-failed and data-email on
// the form; the words below through data-text-*; the timings just after them.
// The page hears kodza:submit (cancelable, event.detail.data is the FormData) when it really leaves.
(() => {
  const SELECTOR = '.kodza-air-mail';
  // Every word the script writes: data-text-<key> on the root changes one, | breaks the line
  const WORDS = {
    away: 'It’s in | the air.', gone: 'And it’s | gone.',
    awayNote: 'No stamp. No tracking number. | Just good folding.',
    undoNote: 'Second thoughts? Call it back. | It turns around, words and all.',
    goneNote: 'A human reads it next. | Probably with coffee.',
    undo: 'Undo', again: 'Write another',
    sending: 'Sending.', undoable: 'Sending. You have {n} seconds to undo.', back: 'Message called back.', sent: 'Message sent.', blank: 'New message.',
    message: 'Write something first.', email: 'An email we can answer, please.',
    failed: 'That did not go through. Write to {email} instead.', failedPlain: 'That did not go through. Try again.',
  };

  // Seconds. [start, end] of each move on the folding clock.
  const FLIP = [0, 0.62];
  const FOLD_1 = [0.4, 0.92];
  const FOLD_2 = [0.76, 1.24];
  const KEEL = [1.12, 1.62];
  const ROLL = [1.44, 2.16];
  const DIP = [1.3, 1.96];
  const TAKE_OFF = 1.66;
  const FLIGHT = 2.7;
  const ARRIVAL = 1.5;
  const OVERLAP = 0.5;
  const REWIND = 1.6;
  const HOVER_SCALE = 0.86;
  const FLIGHT_SCALE = 0.52;
  const LENS = 1400;
  const LIGHT = [-0.36, -0.5, 0.79];
  const PLY = 2;
  const SHADE = 0.34;
  const EDGE_TONE = 0.84;
  const PRINT_FADE = 0.9;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  // The scale a parent gives an element (offsetWidth is rounded, so close to 1 is 1)
  const scaleOf = (el, r) => { const s = r.width / el.offsetWidth; return Math.abs(s - 1) < 0.01 ? 1 : s; };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const desk = root.querySelector('.kodza-air-mail__desk');
    const form = root.querySelector('.kodza-air-mail__form');
    const sheet = root.querySelector('.kodza-air-mail__sheet');
    const message = root.querySelector('.kodza-air-mail__message');
    if (!desk || !form || !sheet || !message) return;
    const email = root.querySelector('.kodza-air-mail__from input');
    const trap = root.querySelector('.kodza-air-mail__trap input');
    const sendButton = root.querySelector('.kodza-air-mail__send');
    const error = root.querySelector('.kodza-air-mail__error');
    const head = root.querySelector('.kodza-air-mail__head');
    const title = root.querySelector('.kodza-air-mail__title');
    const seconds = Number(root.dataset.undo) || 0;
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all);
    const lines = (key) => word(key).split('|').map((part) => part.trim());
    const add = (parent, tag, name, text = '') => {
      const el = document.createElement(tag);
      if (name) el.className = `kodza-air-mail__${name}`;
      el.textContent = text;
      parent.append(el);
      return el;
    };

    const after = add(desk, 'div', 'after');
    desk.prepend(after);
    const say = add(after, 'div', 'say');
    [['title', 'away', 'gone'], ['text', seconds ? 'undoNote' : 'awayNote', 'goneNote']].forEach(([kind, now, then], block) => {
      const a = lines(now), b = lines(then);
      for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
        const row = add(say, 'span', `line kodza-air-mail__line--${kind}`);
        row.style.setProperty('--i', block * 2 + i);
        add(row, 'span', '', a[i]);
        add(row, 'span', '', b[i]).setAttribute('aria-hidden', 'true');
      }
    });
    // One button under the sheet: Undo during the countdown, when there is one, then Write another
    const undo = add(add(after, 'div', 'foot'), 'button', 'button kodza-air-mail__undo');
    undo.type = 'button';
    undo.inert = true;
    const undoFace = add(undo, 'span', ''), againFace = add(undo, 'span', '', word('again'));
    undoFace.innerHTML = '<svg class="kodza-air-mail__ring" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5"/><circle cx="9" cy="9" r="7.5" pathLength="1" stroke-dasharray="1"/></svg>';
    if (seconds) undoFace.append(word('undo'));
    else undoFace.style.visibility = 'hidden';
    const ring = undoFace.querySelector('circle + circle');
    const status = add(root, 'p', 'status');
    status.setAttribute('role', 'status');
    const sky = add(root, 'div', 'sky');
    sky.setAttribute('aria-hidden', 'true');
    sky.inert = true;
    sky.innerHTML = '<svg class="kodza-air-mail__shade"><path/></svg><div class="kodza-air-mail__world"></div>';
    // The top layer: above any header, out of a parent that clips or moves
    if ('popover' in sky) sky.popover = 'manual';
    const shade = sky.firstElementChild, shadow = shade.firstElementChild, world = sky.lastElementChild;
    const front = head?.cloneNode(true);
    if (front) {
      front.removeAttribute('id');
      front.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
      front.classList.add('kodza-air-mail__front');
      sky.append(front);
    }
    let W, H, facets = [], outbound, inbound, clock = 0, state = 'idle', raf = 0, before = 0, due = 0, timer = 0, keyboard = false, rate = 1, busy = false, sameInk = false, problem = '';

    const build = () => {
      W = sheet.offsetWidth; H = sheet.offsetHeight;
      const w = W / 2;
      const face = sheet.cloneNode(true);
      face.querySelectorAll('.kodza-air-mail__trap, .kodza-air-mail__error').forEach((el) => el.remove());
      face.querySelectorAll('input, textarea, button').forEach((el) => {
        ['name', 'id', 'required', 'autocomplete', 'aria-invalid'].forEach((name) => el.removeAttribute(name));
        el.tabIndex = -1;
      });
      face.style.cssText = `width:${W}px;height:${H}px`;
      const q = Math.tan(ANGLE_2), r = Math.tan(ANGLE_KEEL);
      const ex = Math.min(w, H * q), ey = Math.min(H, w / q);
      const back = document.createElement('div');
      back.className = 'kodza-air-mail__back';
      back.style.cssText = `width:${W}px;height:${H}px`;
      back.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><path d="M0 ${w}L${w} 0L${W} ${w}"/><path d="M${w - ex} ${ey}L${w} 0L${w + ex} ${ey}"/><path d="M${w - H * r} ${H}L${w} 0L${w + H * r} ${H}M${w} 0V${H}"/></svg>`;
      world.textContent = '';
      sameInk = !!head && getComputedStyle(head).color === getComputedStyle(front).color;
      facets = [];
      for (const f of facetsOf(w, H)) for (const s of [1, -1]) {
        const flat = f.poly.map(([x, y]) => [w + s * x, y]);
        const cx = flat.reduce((n, p) => n + p[0], 0) / flat.length, cy = flat.reduce((n, p) => n + p[1], 0) / flat.length;
        // Neighbours overlap by a pixel, otherwise the page shows through the creases.
        const wide = flat.flatMap(([x, y], i) => {
          const [X, Y] = flat[(i + 1) % flat.length], l = s * Math.hypot(X - x, Y - y);
          const nx = (Y - y) / l, ny = (x - X) / l;
          return [[x + nx, y + ny], [X + nx, Y + ny]];
        });
        const x0 = Math.floor(Math.min(...wide.map((p) => p[0]))), y0 = Math.floor(Math.min(...wide.map((p) => p[1])));
        const x1 = Math.ceil(Math.max(...wide.map((p) => p[0]))), y1 = Math.ceil(Math.max(...wide.map((p) => p[1])));
        const make = (inside, behind) => {
          const clip = `polygon(${wide.map(([x, y]) => `${(behind ? x1 - x : x - x0).toFixed(2)}px ${(y - y0).toFixed(2)}px`).join(',')})`;
          const el = document.createElement('div');
          el.className = 'kodza-air-mail__facet';
          el.style.cssText = `width:${x1 - x0}px;height:${y1 - y0}px;clip-path:${clip}`;
          const c = inside.cloneNode(true);
          c.style.left = `${behind ? x1 - W : -x0}px`; c.style.top = `${-y0}px`;
          el.append(c);
          world.append(el);
          return el;
        };
        const front = make(face);
        front.querySelector('textarea').value = message.value;
        front.querySelector('textarea').scrollTop = message.scrollTop;
        const from = front.querySelector('.kodza-air-mail__from input');
        if (from && email) from.value = email.value;
        facets.push({ f, s, x0, y0, flat, cx, cy, front, back: make(back, true), over: chain(move(x1 - x0, 0), turn([0, 1, 0], Math.PI)) });
      }
    };

    // The two routes, drawn around the headline as it stands on this screen
    const chart = () => {
      const r = sheet.getBoundingClientRect(), t = (title || root).getBoundingClientRect();
      const ox = r.left + r.width / 2, oy = r.top + r.height / 2;
      const vw = sky.clientWidth, vh = sky.clientHeight, reach = H * 0.62;
      const p = (x, y) => [x - ox, y - oy];
      let route;
      if (!title) {
        const way = ox < vw / 2 - 1 ? -1 : 1, edge = (way > 0 ? vw - ox : ox) + reach;
        route = [[0, 120], [0, 0], [0.2 * W, -0.19 * H], [0.03 * W, -0.36 * H], [-0.24 * W, -0.2 * H], [-0.13 * W, 0.02 * H], [0.24 * W, 0.03 * H], [lerp(0.24 * W, edge, 0.5), -0.09 * H], [edge, -0.3 * H], [edge + reach, -0.6 * H]].map(([x, y]) => [x * way, y]);
      } else if (t.right < r.left) {
        route = [[0, 120], [0, 0], [-20, -H * 0.3], p(lerp(t.right, r.left, 0.2), t.top - 10), p(lerp(t.left, t.right, 0.5), t.top + t.height * 0.16), p(t.left + t.width * 0.12, t.top + t.height * 0.55), p(t.left + t.width * 0.34, t.bottom + 60), p(lerp(t.right, r.left, 0.1), t.top + t.height * 0.62), p(vw + reach, r.top - 120), p(vw + reach * 2, r.top - 300)];
      } else {
        route = [[0, 120], [0, 0], [0, -H * 0.36], p(vw * 0.62, t.bottom - 20), p(vw * 0.4, t.top + t.height * 0.35), p(vw * 0.2, t.top + t.height * 0.75), p(vw * 0.42, t.bottom + 50), p(vw * 0.8, t.top + t.height * 0.5), p(vw + reach, t.top - 180), p(vw + reach * 2, t.top - 380)];
      }
      outbound = curve(route, 1.6);
      const low = vh - oy + reach;
      inbound = curve([[-260, low + 200], [-170, low], [-60, low * 0.45], [0, 0], [0, -160]]);
    };

    const pose = (t, sample, u) => {
      const s = { p1: smooth(span(FOLD_1, t)), p2: smooth(span(FOLD_2, t)), p3: smooth(span(KEEL, t)), curl: Math.sin(Math.PI * span([0, 0.7], t)) ** 2, load: Math.abs(sample.bank) };
      const flip = soft(span(FLIP, t)), roll = soft(span(ROLL, t));
      const lift = smooth(span([0, 0.7], t));
      const r = sheet.getBoundingClientRect();
      const scale = scaleOf(sheet, r), vw = sky.clientWidth, vh = sky.clientHeight;
      // On whole screen pixels the words stay as sharp as in the real form.
      const snap = (v) => Math.round(v * devicePixelRatio) / devicePixelRatio;
      const ox = snap(r.left) + (W * scale) / 2, oy = snap(r.top) + (H * scale) / 2;
      const zoom = lerp(1, HOVER_SCALE, smooth(span([0.3, 1.5], t))) * lerp(1, FLIGHT_SCALE / HOVER_SCALE, u) * scale;
      const z = 150 * lift + 130 * u;
      const onScreen = (v, c) => c + ((v - c) * (LENS - z)) / LENS;
      const x = onScreen(ox + sample.x, vw / 2);
      const y = onScreen(oy + sample.y - 64 * smooth(span([0.1, 1.4], t)) + 26 * Math.sin(Math.PI * span(DIP, t)) ** 2, vh / 2);
      const lean = 24 * D * Math.sin(Math.PI * clamp(t / 2)) * 0.9 + 14 * D * soft(span([1.6, 2.2], t));
      const pitch = turn([1, 0, 0], lean);
      const body = chain(move(x, y, z), pitch, turn([0, 0, 1], sample.heading), turn([0, 1, 0], Math.PI * (flip + roll) + sample.bank), size(zoom), move(0, -H / 2));
      // A crease is drawn until it is folded: past that it would show as dashes on the edge.
      const drawn = [s.p1, s.p2, s.p3].map((p) => Math.round(clamp(1 - p * 2.5) * 8) / 8).join(' ');
      if (drawn !== world.dataset.drawn) {
        world.dataset.drawn = drawn;
        drawn.split(' ').forEach((v, i) => world.style.setProperty(`--kz-air-mail-crease-${i + 1}`, v));
      }
      const eye = [vw / 2, vh / 2, LENS];
      const h = head?.getBoundingClientRect();
      const fit = h ? scaleOf(head, h) : 1;
      const near = h && u ? smooth(clamp(u * 5)) * (1 - smooth(clamp((Math.hypot(Math.max(h.left - x, 0, x - h.right), Math.max(h.top - y, 0, y - h.bottom)) - 40) / 170))) : 0;
      const print = (1 - PRINT_FADE * near).toFixed(2);
      if (print !== world.dataset.print) { world.dataset.print = print; world.style.setProperty('--kz-air-mail-print', print); }
      let d = '';
      const outline = [];
      for (const f of facets) {
        const flipX = size(f.s, 1, 1);
        const m = chain(body, flipX, foldOf(f.f, s), flipX, move(-W / 2 + f.x0, f.y0));
        const css = `matrix3d(${m.map((v) => +v.toFixed(5)).join()})`;
        const c = at(m, f.cx - f.x0, f.cy - f.y0);
        const n = [m[8] / zoom, m[9] / zoom, m[10] / zoom];
        const look = [eye[0] - c[0], eye[1] - c[1], eye[2] - c[2]];
        const seen = (n[0] * look[0] + n[1] * look[1] + n[2] * look[2]) / Math.hypot(...look);
        const lit = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
        // Both faces meet at the same grey when the paper is edge-on, or it would flash as it turns.
        const open = soft(clamp(Math.abs(seen) / 0.5));
        const tone = (v) => 1 - (1 - lerp(EDGE_TONE, 1 - clamp((LIGHT[2] - v) * 0.36, 0, SHADE), open)) * smooth(clamp(t / 0.3));
        f.front.style.transform = css;
        f.back.style.transform = `matrix3d(${mul(m, f.over).map((v) => +v.toFixed(5)).join()})`;
        f.front.style.filter = `brightness(${tone(lit).toFixed(3)})`;
        f.back.style.filter = `brightness(${tone(-lit).toFixed(3)})`;
        const spots = f.flat.map(([px, py]) => at(m, px - f.x0, py - f.y0));
        d += trace(spots.map((v) => [v[0] + v[2] * 0.3, v[1] + v[2] * 0.42]));
        if (h) outline.push(spots.map((v) => [0, 1].map((k) => (eye[k] + ((v[k] - eye[k]) * LENS) / (LENS - v[2]) - (k ? h.top : h.left)) / fit)));
      }
      shadow.setAttribute('d', d);
      if (h) { front.style.cssText = `left:${h.left}px;top:${h.top}px;width:${h.width / fit}px;${fit === 1 ? '' : `transform:scale(${fit});`}clip-path:path('${silhouette(outline, sameInk)}')`; }
      shade.style.filter = `blur(${(2 + z * 0.14).toFixed(1)}px)`;
      shadow.style.opacity = ((1 - 0.6 * clamp(z / 200)) * soft(clamp(t / 0.22))).toFixed(3);
      desk.style.setProperty('--kz-air-mail-lying', (1 - soft(clamp(t / 0.22))).toFixed(3));
    };

    const REST = { x: 0, y: 0, heading: 0, bank: 0 };
    const END = TAKE_OFF + FLIGHT;
    const speed = (u) => { const a = 0.42; return (u < a ? (u * u) / (2 * a) : u - a / 2) / (1 - a / 2); };
    const HOME = ARRIVAL - OVERLAP + ROLL[1];
    const level = (p, k) => ({ x: p.x, y: p.y, heading: p.heading * k, bank: p.bank * k });
    const draw = () => {
      if (state === 'home') {
        const e = out(clamp(clock / ARRIVAL));
        pose(clamp(HOME - clock, 0, ROLL[1]), level(inbound(e), 1 - smooth(span([0.55, 1], e))), 1 - e);
        return;
      }
      const u = clamp((clock - TAKE_OFF) / FLIGHT);
      pose(Math.min(clock, ROLL[1]), u ? level(outbound(speed(u)), smooth(clamp(u * 5))) : REST, smooth(clamp(u * 2.2)));
    };

    const show = (on) => {
      sky.classList.toggle('is-open', on);
      try { if (on !== sky.matches(':popover-open')) on ? sky.showPopover() : sky.hidePopover(); } catch { /* no popover here: a plain fixed layer does */ }
    };
    const width = (el) => { undo.style.width = `${el.offsetWidth}px`; };
    const countdown = (now) => { ring.style.strokeDashoffset = (1 - clamp((due - now) / 1000 / (seconds || 1))).toFixed(4); };
    // The words come in once the plane has left, never while the sheet is still folding
    const speak = (on) => { root.classList.toggle('is-said', on); if (seconds || !on) offer(on); };
    const offer = (on) => {
      if (undo.inert !== on) return;
      root.classList.toggle('is-offered', on);
      undo.inert = !on;
      if (on && keyboard) undo.focus({ preventScroll: true });
    };
    const clean = () => { form.removeAttribute('data-error'); [message, email].forEach((el) => el?.removeAttribute('aria-invalid')); };
    const fail = (field, text) => { if (error) error.textContent = text; form.setAttribute('data-error', ''); field?.setAttribute('aria-invalid', 'true'); field?.focus({ preventScroll: true }); };

    const land = () => {
      state = 'idle'; cancelAnimationFrame(raf); raf = 0; show(false); speak(false);
      desk.style.removeProperty('--kz-air-mail-lying');
      root.classList.remove('is-away', 'is-landed', 'is-called');
      form.inert = false;
      if (keyboard) (message.value ? sendButton : message)?.focus({ preventScroll: true });
      if (problem) { fail(null, problem); problem = ''; }
    };
    const ship = async (values, last) => {
      const get = (form.getAttribute('method') || 'get').toLowerCase() === 'get';
      const url = new URL(form.getAttribute('action') || '', location.href);
      if (get) new URLSearchParams(values).forEach((v, k) => url.searchParams.append(k, v));
      const answer = await fetch(url, { method: get ? 'GET' : 'POST', body: get ? undefined : values, headers: { Accept: 'application/json' }, keepalive: last });
      return answer.ok;
    };
    // Hands the message over: to the page (kodza:submit), by fetch, or as a plain form
    const post = (last) => {
      const values = new FormData(form), caught = trap?.value;
      if (trap) values.delete(trap.name);
      if (caught) return true;
      if (!form.dispatchEvent(new CustomEvent('kodza:submit', { detail: { data: values }, bubbles: true, cancelable: true }))) return true;
      if (form.dataset.send === 'fetch') return ship(values, last).catch(() => false);
      if (!last) HTMLFormElement.prototype.submit.call(form);
      return true;
    };
    const waiting = () => state === 'out' || state === 'sky';
    const deliver = async () => {
      if (!waiting()) return;
      state = 'sent'; busy = true; undo.setAttribute('aria-disabled', 'true'); ring.style.strokeDashoffset = 1;
      const answer = post(false), ok = answer === true || await answer;
      if (signal.aborted) return;
      busy = false; undo.removeAttribute('aria-disabled');
      if (ok) { root.classList.add('is-landed'); undo.setAttribute('aria-label', word('again')); width(againFace); offer(true); status.textContent = word('sent'); return; }
      const address = form.dataset.email || root.querySelector('a[href^="mailto:"]')?.getAttribute('href').slice(7).split('?')[0];
      problem = form.dataset.failed || (address ? fill(word('failed'), { email: address }) : word('failedPlain'));
      state = clock < END ? 'out' : 'sky';
      recall();
    };
    const tick = (now) => {
      const dt = clamp((now - before) / 1000, 0, 0.05) / (pace || 1);
      before = now;
      if (waiting()) countdown(now);
      if (state === 'out' || (state === 'sent' && clock < END)) {
        clock = Math.min(END, clock + dt); rate = 1;
        if (clock > TAKE_OFF + 0.1) speak(true);
        draw();
        if (clock >= END) { if (state === 'out') state = 'sky'; show(false); }
      } else if (state === 'back') {
        rate += (-REWIND - rate) * (1 - Math.exp(-dt / 0.11));
        clock = clamp(clock + dt * rate, 0, END);
        if (clock < TAKE_OFF + 0.4) root.classList.remove('is-said');
        draw();
        if (clock <= 0) return land();
      } else if (state === 'home') {
        clock += dt;
        if (clock >= HOME) return land();
        draw();
      }
      raf = state === 'sent' && clock >= END ? 0 : requestAnimationFrame(tick);
    };
    const start = () => { before = performance.now(); if (!raf) raf = requestAnimationFrame(tick); };
    const send = () => {
      // Without Undo the message leaves when the plane is out of sight. With it, the countdown
      // starts when Undo comes in, so its eight seconds are eight
      const wait = seconds * 1000 + (still ? 0 : (seconds ? TAKE_OFF + 0.1 : END) * pace * 1000);
      clock = 0; state = 'out'; due = performance.now() + wait; countdown(performance.now());
      clearTimeout(timer); timer = setTimeout(deliver, wait);
      undo.setAttribute('aria-label', word(seconds ? 'undo' : 'again')); width(seconds ? undoFace : againFace);
      form.inert = true; root.classList.add('is-away');
      status.textContent = seconds ? fill(word('undoable'), { n: seconds }) : word('sending');
      if (still) { desk.style.setProperty('--kz-air-mail-lying', 0); clock = END; state = 'sky'; speak(true); return start(); }
      build(); show(true); chart(); draw(); start(); // shown before chart(): the sky is measured there
    };
    const recall = () => {
      clearTimeout(timer);
      const again = state === 'sent';
      if (again) message.value = '';
      status.textContent = again ? word('blank') : problem ? '' : word('back');
      if (still) return land();
      root.classList.add('is-called');
      if (state === 'out') { state = 'back'; return start(); }
      clock = 0; state = 'home'; root.classList.remove('is-said');
      build(); show(true); chart(); draw(); start();
    };

    form.noValidate = true;
    root.addEventListener('keydown', () => { keyboard = true; }, { signal });
    root.addEventListener('pointerdown', () => { keyboard = false; }, { signal });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (state !== 'idle') return;
      clean();
      if (!message.value.trim()) return fail(message, word('message'));
      if (email && (!email.value.trim() || !email.validity.valid)) return fail(email, word('email'));
      send();
    }, { signal });
    form.addEventListener('input', clean, { signal });
    message.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); form.requestSubmit(); }
    }, { signal });
    undo.addEventListener('click', () => { if ((waiting() || state === 'sent') && !busy) recall(); }, { signal });
    // Leaving during the countdown: the message goes now, or the browser asks first
    window.addEventListener('beforeunload', (event) => { if (waiting() && form.dataset.send !== 'fetch') event.preventDefault(); }, { signal });
    window.addEventListener('pagehide', () => { if (waiting()) { clearTimeout(timer); state = 'sent'; post(true); } }, { signal });
    signal.addEventListener('abort', () => { if (waiting()) post(true); clearTimeout(timer); cancelAnimationFrame(raf); show(false); });
  }

  // The paper: vectors, folds and the outline
  const D = Math.PI / 180;
  const ANGLE_1 = 45 * D, ANGLE_2 = 22.5 * D, ANGLE_KEEL = 7 * D;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const span = ([a, b], t) => clamp((t - a) / (b - a));
  const smooth = (t) => t * t * t * (t * (6 * t - 15) + 10);
  const soft = (t) => t * t * (3 - 2 * t);
  const out = (t) => 1 - (1 - t) ** 3;

  // Column-major 4 × 4 matrices.
  const mul = (a, b) => {
    const r = new Array(16);
    for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) {
      r[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3];
    }
    return r;
  };
  const chain = (...m) => m.reduce(mul);
  const move = (x, y, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const size = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
  const turn = ([x, y, z], a) => {
    const c = Math.cos(a), s = Math.sin(a), k = 1 - c;
    return [c + x * x * k, y * x * k + z * s, z * x * k - y * s, 0,
      x * y * k - z * s, c + y * y * k, z * y * k + x * s, 0,
      x * z * k + y * s, y * z * k - x * s, c + z * z * k, 0, 0, 0, 0, 1];
  };
  const at = (m, x, y) => [m[0] * x + m[4] * y + m[12], m[1] * x + m[5] * y + m[13], m[2] * x + m[6] * y + m[14]];
  const crease = (a) => [Math.sin(a), Math.cos(a), 0];

  // Half a sheet, x from the centre line, y from the top: cut along the creases of a paper dart.
  // `map` says where a point lies once the earlier folds are done.
  const side = (a, [x, y]) => x * Math.cos(a) - y * Math.sin(a);
  const mirror = (a) => (p) => {
    const d = 2 * side(a, p);
    return [p[0] - d * Math.cos(a), p[1] + d * Math.sin(a)];
  };
  const cut = (poly, map, a) => {
    const inner = [], outer = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length];
      const dp = side(a, map(p)), dq = side(a, map(q));
      if (dp <= 1e-6) inner.push(p);
      if (dp >= -1e-6) outer.push(p);
      if ((dp < -1e-6 && dq > 1e-6) || (dp > 1e-6 && dq < -1e-6)) {
        const t = dp / (dp - dq);
        const m = [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
        inner.push(m); outer.push(m);
      }
    });
    return [inner, outer];
  };
  const area = (poly) => Math.abs(poly.reduce((s, p, i) => {
    const q = poly[(i + 1) % poly.length];
    return s + p[0] * q[1] - q[0] * p[1];
  }, 0) / 2);

  const facetsOf = (w, h) => {
    const same = (p) => p;
    let list = [{ poly: [[0, 0], [w, 0], [w, h], [0, h]], map: same, f1: 0, f2: 0, wing: 0 }];
    const split = (a, key, fold) => {
      list = list.flatMap((f) => {
        const [inner, outer] = cut(f.poly, f.map, a);
        const over = fold ? mirror(a) : same;
        return [{ ...f, poly: inner }, { ...f, poly: outer, map: (p) => over(f.map(p)), [key]: 1 }];
      }).filter((f) => f.poly.length > 2 && area(f.poly) > 1);
    };
    split(ANGLE_1, 'f1', true);
    split(ANGLE_2, 'f2', true);
    split(ANGLE_KEEL, 'wing', false);
    return list;
  };

  const foldOf = (f, s) => {
    let m = move(0, 0);
    if (f.f1) m = mul(chain(move(0, 0, -PLY * s.p1), turn(crease(ANGLE_1), Math.PI * s.p1)), m);
    if (f.f2) m = mul(chain(move(0, 0, -3 * PLY * s.p2), turn(crease(ANGLE_2), Math.PI * s.p2)), m);
    const drop = 84 * D * s.p3;
    const shut = Math.atan(Math.tan(ANGLE_KEEL) * Math.cos(drop));
    return chain(turn(crease(0), 10 * D * s.curl), turn([0, 0, 1], ANGLE_KEEL - shut), turn(crease(ANGLE_KEEL), f.wing ? -(9 + 7 * s.load) * D * s.p3 : -drop), m);
  };

  // All outlines turn the same way, so that overlapping facets add up to one shape.
  const trace = (p) => {
    const wound = p.reduce((n, a, i) => { const b = p[(i + 1) % p.length]; return n + a[0] * b[1] - b[0] * a[1]; }, 0);
    return `M${(wound < 0 ? p.reverse() : p).map((v) => `${v[0].toFixed(1)} ${v[1].toFixed(1)}`).join('L')}Z`;
  };

  const holds = (p, [x, y]) => p.reduce((n, a, i) => {
    const b = p[(i + 1) % p.length];
    return n + Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]));
  }, 0);

  // One shape out of all the facets. Where two of them meet, a thin strip covers the seam, or it would
  // show in the letters. It narrows at both ends, and stays off the outer edge: past the paper, black
  // letters would show on the white ones. When the letters keep their colour it is the other way round:
  // the strip goes all around, or the edge of the paper would draw a hairline through them.
  const silhouette = (all, sameInk, r = sameInk ? 0.9 : 1.3) => all.map((p) => trace([...p]) + p.map((a, i) => {
    const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.5) return '';
    const x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l;
    const beside = (d, side) => [a[0] + x * d - y * side, a[1] + y * d + x * side];
    const strip = (e) => [a, beside(e, r), beside(l - e, r), b, beside(l - e, -r), beside(e, -r)];
    if (sameInk) return trace(strip(0));
    const onPaper = (at) => all.some((q) => Math.abs(holds(q, at)) === q.length);
    const inset = [2, 6, 14, 30].find((e) => e < l / 2 && [e, l / 2, l - e].every((d) => onPaper(beside(d, r)) && onPaper(beside(d, -r))));
    return inset ? trace(strip(inset)) : '';
  }).join('')).join('');

  const curve = (points, weight = 0, n = 240) => {
    const raw = [];
    for (let i = 0; i < points.length - 3; i++) {
      const [a, b, c, d] = points.slice(i, i + 4);
      for (let k = 0; k < 60; k++) {
        const t = k / 60;
        raw.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
      }
    }
    raw.push(points[points.length - 2]);
    const run = [0];
    for (let i = 1; i < raw.length; i++) run.push(run[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    const length = run[run.length - 1];
    const even = [];
    for (let i = 0, j = 0; i <= n; i++) {
      const d = (length * i) / n;
      while (j < run.length - 2 && run[j + 1] < d) j++;
      const t = clamp((d - run[j]) / (run[j + 1] - run[j] || 1));
      even.push(raw[j].map((v, k) => lerp(v, raw[j + 1][k], t)));
    }
    let last = 0;
    const heading = even.map((p, i) => {
      const a = even[Math.max(0, i - 1)], b = even[Math.min(n, i + 1)];
      let h = Math.atan2(b[0] - a[0], a[1] - b[1]);
      while (h - last > Math.PI) h -= 2 * Math.PI;
      while (h - last < -Math.PI) h += 2 * Math.PI;
      return (last = h);
    });
    const blur = (list, r) => list.map((_, i) => {
      let s = 0, c = 0;
      for (let k = -r; k <= r; k++) { const v = list[clamp(i + k, 0, n)]; const g = r + 1 - Math.abs(k); s += v * g; c += g; }
      return s / c;
    });
    const course = blur(heading, 8);
    const bend = blur(course.map((_, i) => ((course[Math.min(n, i + 1)] - course[Math.max(0, i - 1)]) / 2) * (n / length)), 14);
    // Gravity: it gains speed on the way down and spends it on the way up.
    const ys = even.map((p) => p[1]), top = Math.min(...ys), drop = Math.max(...ys) - top || 1;
    const clockAt = [0];
    for (let i = 1; i <= n; i++) clockAt.push(clockAt[i - 1] + 1 / Math.sqrt(1 + weight * ((ys[i] - top) / drop)));
    return (u) => {
      const due = clamp(u) * clockAt[n];
      let lo = 0, hi = n;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (clockAt[mid] <= due) lo = mid; else hi = mid; }
      const f = lo + (due - clockAt[lo]) / (clockAt[hi] - clockAt[lo]), i = Math.min(n - 1, Math.floor(f)), t = f - i;
      const mix = (l) => lerp(l[i], l[i + 1], t);
      return { x: lerp(even[i][0], even[i + 1][0], t), y: lerp(even[i][1], even[i + 1][1], t), heading: mix(course), bank: clamp(mix(bend) * 230, -0.95, 0.95) };
    };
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
