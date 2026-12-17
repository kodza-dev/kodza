// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Footer Donate
// The footer of a charity, where the gift comes first. The CSS lays out the form, the site map and
// the small print; the script adds the motion and the sums. The ink pill slides to the frequency
// and to the amount, its front edge first, the labels turning white exactly at its edges. Other
// unfolds a field for a free amount. What the gift really costs after the tax relief is worked out
// here and its figures roll as the amount changes ("€50 only costs you €17"), as does the button's
// word; the button sends the form to the charity's payment page, the amount in the address. On a
// phone each section of the site map folds under its name, and every part comes in as it is
// scrolled to, as in Footer Split: the hairline draws from the left, each line rises out of its
// own mask.
// The settings: the constants under SELECTOR (timings), the attributes on the root (data-rate, the
// share of the gift the tax gives back, 0 for none; data-currency; data-locale; data-text-*). An
// amount's value is a number, the free one's value is "other", a monthly gift's value is "monthly".
(() => {
  const SELECTOR = '[data-kodza-footer-donate]';
  // The form, in ms (each one times the site's pace)
  const SLIDE = 550; // the ink pill going to a new choice…
  const LEAD = 0.7; // …its front edge there at this share of the time…
  const LAG = 0.14; // …its back edge leaving at this one
  const SAMPLES = 30; // the steps the pill's path is drawn with
  const UNFOLD = 520; // the free amount's field opening…
  const REFOLD = 420; // …and closing
  const ROLL = 700; // a figure or the button's word rolling to its new value…
  const RESIZE = 480; // …and its window taking the new width
  // The entrance. Each part plays as it comes into view, a beat after the one before when several
  // come in together
  const LOGO = 1100; // the logo filling from the bottom up…
  const NAME = 1100; // …and the name rising out of its mask…
  const NAME_AT = 140; // …here
  const RULE = 1100; // the hairline above a row, drawing from the left…
  const LINE = 900; // …and each cell's lines rising out of their own masks as it reaches them…
  const LINE_STEP = 55; // …one after the other
  const CELL_STEP = 120; // the least time between two cells, when they stand one above the other (phone)
  const PART_STEP = 150; // the least time between two parts starting
  const ENTER = 8; // a part plays once its top is this far into the screen, in % of its height
  // The words the script writes, in English. Each one is set on the root by data-text-<key>, with
  // the {names} kept: data-text-cost="{amount} only costs you {cost} after tax"
  const WORDS = {
    cost: '{amount} only costs you {cost}',
    relief: 'The other {rate} comes back off your income tax.',
    empty: 'Type the amount you want to give',
    give: 'Give {amount}',
    giveMonthly: 'Give {amount} a month',
    giveEmpty: 'Give',
    pages: '{name} pages',
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const FOLD = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const GLIDE_AT = [0.6, 0, 0.1, 1]; // slow start, long settle
  const GLIDE = `cubic-bezier(${GLIDE_AT.join(', ')})`;
  // A hairline is a ::before: drawn by the script where the browser animates pseudo-elements,
  // simply there elsewhere
  const canDraw = typeof KeyframeEffect !== 'undefined' && 'pseudoElement' in KeyframeEffect.prototype;
  const part = (name) => `.kodza-footer-donate__${name}`;
  let uid = 0;

  // How far into its time an easing curve has gone a share of its way (0 to 1 both)
  const reached = ([x1, y1, x2, y2], share) => {
    const at = (a, b, s) => 3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * b + s * s * s;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const s = (lo + hi) / 2;
      if (at(y1, y2, s) < share) lo = s;
      else hi = s;
    }
    return at(x1, x2, (lo + hi) / 2);
  };
  const span = (text) => Object.assign(document.createElement('span'), { textContent: text });
  const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));

  // A word or a figure rolls in its window: the old one rises out, the new one comes up from
  // under it, and the window takes the new width
  const resizing = new WeakMap();
  const roll = (box, next, moving, pace) => {
    const old = box.lastElementChild;
    const from = box.offsetWidth;
    [...box.children].forEach((el) => el !== old && el.remove());
    box.append(next);
    if (!old) return;
    if (!moving) return old.remove();
    const y = new DOMMatrixReadOnly(getComputedStyle(old).transform).m42;
    old.getAnimations().forEach((a) => a.cancel());
    old.classList.add('is-leaving');
    old.setAttribute('aria-hidden', 'true');
    const timing = { duration: ROLL * pace, easing: EASE };
    old.animate([{ transform: `translateY(${y}px)` }, { transform: 'translateY(-100%)' }], { ...timing, fill: 'forwards' }).finished.then(() => old.remove(), () => {});
    next.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], timing);
    resizing.get(box)?.cancel();
    const to = box.offsetWidth;
    if (to !== from) resizing.set(box, box.animate([{ width: `${from}px` }, { width: `${to}px` }], { ...timing, duration: RESIZE * pace }));
  };

  // The ink pill of a row of choices, the navigation family's (Segmented Control): two windows
  // slide in the lane, one cut at the pill's left edge, one at its right edge, over a copy of the
  // labels in white that holds still, so a label turns white exactly where the pill covers it
  const ease = (t) => 1 - (1 - t) ** 4;
  function track(set, signal, pace, still) {
    const options = [...set.querySelectorAll(part('option'))];
    if (!options.length || options.some((option) => !option.querySelector(part('input')))) return;
    const inputs = options.map((option) => option.querySelector(part('input')));
    const layer = (name, parent) => parent.appendChild(Object.assign(document.createElement('span'), { className: `kodza-footer-donate__${name}` }));
    const lane = layer('lane', set);
    lane.setAttribute('aria-hidden', 'true');
    const pill = layer('pill', lane);
    const edge = layer('edge', pill);
    const mirror = layer('mirror', edge);
    const ghosts = options.map((option) => {
      const ghost = option.querySelector(part('label'))?.cloneNode(true) || document.createElement('span');
      ghost.classList.add('kodza-footer-donate__ghost');
      return mirror.appendChild(ghost);
    });
    const duration = SLIDE * pace;
    let boxes = [];
    let current = inputs.findIndex((input) => input.checked);
    let move = null;

    // Where each option stands in the lane, in the lane's own pixels (a parent scaled by a
    // transform does not shift the pill)
    const measure = () => {
      const box = lane.getBoundingClientRect();
      const full = lane.offsetWidth;
      const scale = box.width / full || 1;
      boxes = options.map((option) => {
        const r = option.getBoundingClientRect();
        const left = (r.left - box.left) / scale;
        const width = r.width / scale;
        return { left, width, right: full - left - width };
      });
      boxes.forEach(({ left, width }, i) => {
        ghosts[i].style.left = `${left}px`;
        ghosts[i].style.width = `${width}px`;
      });
    };
    const shifts = ({ left, right }) => [left, -left - right, right];
    const rest = ({ left, right }) => {
      set.style.setProperty('--kz-donate-l', `${left}px`);
      set.style.setProperty('--kz-donate-r', `${right}px`);
    };
    const clear = () => {
      set.style.removeProperty('--kz-donate-l');
      set.style.removeProperty('--kz-donate-r');
    };
    // The front edge leaves at once and arrives early, the back edge follows: the pill stretches
    // on the way and settles on the option. From nothing, it grows out of the option's middle
    const edgesAt = ({ from, to, forward, grow }, t) => {
      const front = ease(grow ? t : Math.min(1, t / LEAD));
      const back = grow ? front : ease(Math.max(0, (t - LAG) / (1 - LAG)));
      return {
        left: from.left + (to.left - from.left) * (forward ? back : front),
        right: from.right + (to.right - from.right) * (forward ? front : back),
      };
    };
    const now = () => move && edgesAt(move, Math.min(1, (move.animations[0].currentTime || 0) / duration));
    const stop = () => {
      move?.animations.forEach((a) => a.cancel());
      move = null;
    };
    const slide = (from, to) => {
      stop();
      rest(to);
      if (still) return;
      const grow = !from;
      const start = from || { left: to.left + to.width / 2, right: to.right + to.width / 2 };
      const run = { from: start, to, forward: to.left > start.left, grow };
      const frames = [[], [], []];
      for (let i = 0; i <= SAMPLES; i++) {
        shifts(edgesAt(run, i / SAMPLES)).forEach((x, k) => frames[k].push({ transform: `translateX(${x}px)` }));
      }
      run.animations = [pill, edge, mirror].map((el, k) => el.animate(frames[k], { duration, easing: 'linear' }));
      run.animations[0].finished.then(() => { if (move === run) move = null; }, () => {});
      move = run;
    };
    const update = () => {
      const next = inputs.findIndex((input) => input.checked);
      if (next === current) return;
      if (next < 0) {
        stop();
        clear();
        current = -1;
        return;
      }
      const from = now() || boxes[current] || null;
      current = next;
      slide(from, boxes[next]);
    };
    const place = () => {
      const before = JSON.stringify(boxes);
      measure();
      if (move && JSON.stringify(boxes) === before) return;
      stop();
      if (current < 0) clear();
      else rest(boxes[current]);
    };

    set.addEventListener('change', update, { signal });
    set.form?.addEventListener('reset', () => requestAnimationFrame(update), { signal });
    const ro = new ResizeObserver(place);
    [set, ...options].forEach((el) => ro.observe(el));
    signal.addEventListener('abort', () => {
      ro.disconnect();
      stop();
    });
    place();
    Promise.resolve(document.fonts?.ready).then(() => {
      if (!signal.aborted) place();
    });
  }

  // The sums: what the gift really costs, written into the sentence and the button and rolled as
  // the amount changes, and the field for a free amount, unfolded under the amounts by Other
  function gift(form, root, signal, pace, still, word) {
    const pick = form.querySelector(part('pick'));
    const other = form.querySelector(part('other'));
    const field = form.querySelector(part('amount'));
    const cost = form.querySelector(part('cost'));
    const relief = form.querySelector(part('relief'));
    const label = form.querySelector(part('word'));
    const radios = [...form.querySelectorAll('input[type="radio"]')];
    const free = radios.find((input) => input.value === 'other');
    const amounts = radios.filter((input) => input === free || Number.isFinite(parseFloat(input.value)));
    const monthly = radios.filter((input) => input.value === 'monthly');
    const given = parseFloat(root.dataset.rate);
    const rate = Number.isFinite(given) ? Math.min(100, Math.max(0, given)) : 66;
    const currency = root.dataset.currency || 'EUR';
    const locale = root.dataset.locale || root.closest('[lang]')?.lang || undefined;
    const format = (options) => {
      for (const lang of [locale, 'en']) {
        try {
          return new Intl.NumberFormat(lang, options).format;
        } catch (error) {
          // An unknown language or currency: English, then plain figures
        }
      }
      return String;
    };
    const whole = format({ style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 0 });
    const cents = format({ style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const money = (n) => (Number.isInteger(n) ? whole : cents)(n);
    const says = rate > 0 ? cost : null;
    if (!says) cost?.closest(part('text'))?.setAttribute('hidden', '');
    if (relief) relief.textContent = fill(word('relief'), { rate: format({ style: 'percent', maximumFractionDigits: 1 })(rate / 100) });
    says?.replaceChildren();

    const read = () => {
      const chosen = amounts.find((input) => input.checked);
      if (!chosen) return null;
      if (chosen !== free) return parseFloat(chosen.value);
      const typed = field ? parseFloat(field.value) : NaN;
      return typed > 0 ? typed : null;
    };
    // The sentence is written once; then only its figures roll, each in its own window
    let shown = null;
    let figures = {};
    let button = null;
    const sentence = (values) => {
      const line = document.createElement('span');
      figures = {};
      word('cost').split(/(\{amount\}|\{cost\})/).forEach((bit) => {
        const key = bit.match(/^\{(amount|cost)\}$/)?.[1];
        if (!key) return bit && line.append(bit);
        figures[key] = line.appendChild(Object.assign(document.createElement('span'), { className: 'kodza-footer-donate__num' }));
        figures[key].append(span(values[key]));
      });
      return line;
    };
    const show = (moving) => {
      const amount = read();
      if (says && amount === null && shown !== 'empty') {
        roll(says, span(word('empty')), moving && shown !== null, pace);
        shown = 'empty';
      } else if (says && amount !== null) {
        const values = { amount: money(amount), cost: money(Math.round(amount * (100 - rate)) / 100) };
        if (shown !== 'sum') roll(says, sentence(values), moving && shown !== null, pace);
        else Object.entries(figures).forEach(([key, box]) => box.lastElementChild?.textContent !== values[key] && roll(box, span(values[key]), moving, pace));
        shown = 'sum';
      }
      const key = monthly.some((input) => input.checked) ? 'giveMonthly' : 'give';
      const next = amount === null ? word('giveEmpty') : fill(word(key), { amount: money(amount) });
      if (label && next !== button) roll(label, span(next), moving && button !== null, pace);
      button = next;
    };

    // Other unfolds the field from under the amounts; the gap above it opens with it
    let open = Boolean(free?.checked);
    let folding = null;
    pick?.classList.toggle('is-other', open);
    if (field) field.required = open;
    const unfold = (opening) => {
      if (opening === open) return;
      open = opening;
      if (field) field.required = opening;
      if (!pick || !other || still) return pick?.classList.toggle('is-other', opening);
      const from = other.offsetHeight;
      const margin = folding ? parseFloat(getComputedStyle(other).marginTop) : null;
      folding?.cancel();
      pick.classList.add('is-other', 'is-moving');
      const gap = parseFloat(getComputedStyle(pick).rowGap) || 0;
      const to = opening ? other.offsetHeight : 0;
      folding = other.animate([
        { height: `${from}px`, marginTop: `${margin ?? (opening ? -gap : 0)}px` },
        { height: `${to}px`, marginTop: `${opening ? 0 : -gap}px` },
      ], { duration: (opening ? UNFOLD : REFOLD) * pace, easing: opening ? EASE : FOLD });
      if (opening && from === 0 && field) field.closest(part('field'))?.animate([{ transform: 'translateY(-100%)' }, { transform: 'none' }], { duration: UNFOLD * pace, easing: EASE });
      const run = folding;
      run.finished.then(() => {
        if (folding !== run) return;
        folding = null;
        pick.classList.remove('is-moving');
        if (!open) pick.classList.remove('is-other');
      }, () => {});
    };

    form.addEventListener('change', (event) => {
      if (event.target === field) return;
      unfold(Boolean(free?.checked));
      show(!still);
    }, { signal });
    field?.addEventListener('input', () => show(!still), { signal });
    form.addEventListener('reset', () => requestAnimationFrame(() => {
      unfold(Boolean(free?.checked));
      show(!still);
    }), { signal });
    signal.addEventListener('abort', () => folding?.cancel());
    show(false);
  }

  // On a phone, each section of the site map folds under its name: the link still goes to the
  // section, the button beside it unfolds its pages
  function columns(nav, signal, pace, still, word) {
    nav.querySelectorAll(part('col')).forEach((col) => {
      const parent = col.querySelector(part('parent'));
      const list = col.querySelector(part('subs'));
      if (!parent || !list) return;
      list.id = `kodza-footer-donate-${++uid}-pages`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'kodza-footer-donate__fold';
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', list.id);
      button.setAttribute('aria-label', word('pages').replace('{name}', parent.textContent.trim()));
      const plus = document.createElement('span');
      plus.className = 'kodza-footer-donate__plus';
      plus.setAttribute('aria-hidden', 'true');
      button.append(plus);
      parent.after(button);

      button.addEventListener('click', () => {
        const opening = button.getAttribute('aria-expanded') === 'false';
        const from = list.offsetHeight;
        list.getAnimations().forEach((animation) => animation.cancel());
        button.setAttribute('aria-expanded', String(opening));
        if (opening) {
          col.classList.add('is-open');
          if (still) return col.classList.remove('is-moving');
          col.classList.add('is-moving');
          list.animate([{ height: `${from}px` }, { height: `${list.scrollHeight}px` }], { duration: 520 * pace, easing: EASE }).onfinish = () => col.classList.remove('is-moving');
          if (from === 0) [...list.children].forEach((li, i) => li.animate([
            { opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' },
          ], { duration: 560 * pace, delay: (60 + i * 45) * pace, easing: EASE, fill: 'backwards' }));
        } else {
          if (still) return col.classList.remove('is-open', 'is-moving');
          col.classList.add('is-moving');
          list.animate([{ height: `${from}px`, opacity: 1 }, { height: '0px', opacity: 0.4 }], { duration: 420 * pace, easing: FOLD }).onfinish = () => col.classList.remove('is-open', 'is-moving');
        }
      }, { signal });
    });
  }

  // The entrance. The brand and each row are a part: its motion is set up held at its start, and
  // played as the part comes into view. "kodza:replay" plays the parts on screen again, and sets
  // the others waiting to be scrolled to
  function entrance(root, signal, pace, still) {
    if (still) return root.classList.add('is-shown');
    const brand = root.querySelector(part('brand'));
    const rows = [...root.querySelectorAll(part('row'))];
    const copy = root.querySelector(part('copy'));
    const held = new Map();
    const made = [];
    let last = -Infinity;

    const build = () => {
      made.splice(0).forEach((a) => a.cancel());
      held.clear();
      const animate = (owner, el, keyframes, options) => {
        if (!el) return;
        const a = el.animate(keyframes, { easing: GLIDE, fill: 'backwards', ...options, duration: options.duration * pace, delay: (options.delay || 0) * pace });
        a.pause();
        held.get(owner).push(a);
        made.push(a);
      };
      // A line with no mask around it brings its own: the clip moves with the line, so its bottom
      // edge opening as fast as the line rises stays put where the line ends
      const unmask = (owner, el, delay, duration = LINE) => animate(owner, el, [
        { transform: 'translateY(100%)', clipPath: 'inset(0 -1em 100% -1em)' },
        { transform: 'none', clipPath: 'inset(0 -1em 0 -1em)' },
      ], { duration, delay, easing: EASE });
      // What rises as one line: a list gives its items, a block of text its lines, a row of
      // choices rises whole, and the free amount's field, folded away, stays out
      const linesOf = (el) => {
        if (el.matches('ul, ol')) return [...el.children];
        if (el.matches(part('text'))) return [...el.children].filter((line) => !line.hidden);
        if (el.matches(part('other')) || el.hidden) return [];
        return [el];
      };
      const draw = (owner, el, delay) => {
        if (canDraw && getComputedStyle(el, '::before').content !== 'none') animate(owner, el, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: RULE, delay, pseudoElement: '::before' });
      };

      if (brand) {
        held.set(brand, []);
        // The logo fills from the bottom up, then the name rises beside it
        animate(brand, brand.querySelector(part('logo')), [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: LOGO, easing: EASE });
        [...brand.children].filter((el) => !el.matches(part('logo'))).forEach((el, i) => unmask(brand, el, NAME_AT + i * LINE_STEP, NAME));
      }
      rows.forEach((row) => {
        held.set(row, []);
        draw(row, row, 0);
        const cells = [...row.querySelectorAll(`${part('cell')}, ${part('col')}`)];
        const box = row.getBoundingClientRect();
        cells.forEach((cell, c) => {
          // A cell rises as the hairline reaches its left edge (the first row times itself on the
          // same line, undrawn)
          const share = box.width ? Math.min(1, Math.max(0, (cell.getBoundingClientRect().left - box.left) / box.width)) : 0;
          const at = Math.max(RULE * reached(GLIDE_AT, share), c * CELL_STEP);
          let k = 0;
          [...cell.children].flatMap(linesOf).forEach((el) => {
            if (el.matches(part('fold'))) return unmask(row, el, at);
            unmask(row, el, at + k++ * LINE_STEP);
          });
        });
      });
      if (copy) {
        held.set(copy, []);
        [...copy.children].forEach((el, i) => unmask(copy, el, i * LINE_STEP));
      }
      root.classList.add('is-shown');
    };

    // Rows that come in together play one after the other, a beat apart; the brand, alone in its
    // column, starts with them
    const play = (owner) => {
      const list = held.get(owner);
      if (!list) return;
      held.delete(owner);
      const now = performance.now();
      const wait = owner === brand ? 0 : Math.max(0, last + PART_STEP * pace - now);
      if (owner !== brand) last = now + wait;
      list.forEach((a) => {
        a.effect.updateTiming({ delay: a.effect.getTiming().delay + wait });
        a.play();
      });
    };

    // A part the visitor has jumped past (End key, a link lower down) does not play out of sight:
    // it is simply there when they scroll back up. The watched area reaches far above the screen,
    // so that a jump from below it to above it still counts as coming in
    const skip = (owner) => {
      const list = held.get(owner);
      if (!list) return;
      held.delete(owner);
      list.forEach((a) => a.finish());
    };
    const parts = [brand, ...rows, copy].filter(Boolean);
    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      if (entry.boundingClientRect.bottom <= 0) skip(entry.target);
      else play(entry.target);
    }), { rootMargin: `100000px 0px -${ENTER}% 0px` });
    const start = () => {
      io.disconnect();
      build();
      last = -Infinity;
      parts.forEach((el) => io.observe(el));
    };
    root.addEventListener('kodza:replay', start, { signal });
    signal.addEventListener('abort', () => {
      io.disconnect();
      made.splice(0).forEach((a) => a.cancel());
      root.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    });
    Promise.resolve(document.fonts?.ready).then(() => {
      if (!signal.aborted) start();
    });
  }

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    root.querySelectorAll(part('year')).forEach((year) => { year.textContent = String(new Date().getFullYear()); });
    root.querySelectorAll(part('track')).forEach((set) => track(set, signal, pace, still));
    root.querySelectorAll(part('give')).forEach((form) => gift(form, root, signal, pace, still, word));
    root.querySelectorAll(part('map')).forEach((nav) => columns(nav, signal, pace, still, word));
    entrance(root, signal, pace, still);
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
