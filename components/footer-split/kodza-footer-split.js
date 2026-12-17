// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Footer Split
// A footer on a twelve-column grid: the name on the left, three rows on the right. The script adds
// four things to the CSS. The hours say whether the place is open right now, and roll their words as
// the minutes go. The letter is sent in place, its button's word rolling to "Sending", then
// "Subscribed". On a phone, each section of the site map folds under its name. And every part comes
// in as it is scrolled to: the logo's shapes rise into their box, the hairlines draw from the left,
// and each line rises out of its own mask as the hairline reaches it.
// The settings: the constants under SELECTOR (timings), the attributes on the root
// (data-timezone, data-now, data-soon, data-text-*), and the kodza:subscribe event to send the
// letter your own way.
(() => {
  const SELECTOR = '[data-kodza-footer-split]';
  // The entrance, in ms (each one times the site's pace). Each part plays as it comes into view,
  // a beat after the one before when several come in together
  const LOGO = 1100; // each shape of the logo rising into its box…
  const SHAPE_STEP = 70; // …the next a beat later
  const NAME = 1100; // each line of the name rising out of its mask…
  const NAME_AT = 140; // …the first one here…
  const NAME_STEP = 110; // …the next a beat later
  const RULE = 1100; // the hairline above a row, drawing from the left…
  const HEAD = 900; // …and each cell rising out of its mask as the hairline reaches it: its small heading first…
  const LINE = 900; // …then its lines, each one out of its own mask…
  const LINE_AT = 90;
  const LINE_STEP = 55; // …one after the other
  const CELL_STEP = 120; // the least time between two cells, when they stand one above the other (phone)
  const PART_STEP = 150; // the least time between two parts starting
  const ENTER = 8; // a part plays once its top is this far into the screen, in % of its height
  // The hours
  const SOON = 60; // "closes in" and "opens in" this many minutes before (data-soon on the root)
  // The letter
  const SENDING = 700; // the least time "Sending" stays, to be read (a time to read, not motion)
  const PASS = 700; // the arrow leaving on the right and coming back from the left, in ms
  // The words the script writes, in English. Each one is set on the root by data-text-<key>:
  // data-text-closing="Ferme dans {min} min", data-text-mon="Lun"
  const WORDS = {
    open: 'Open now · closes {time}',
    closing: 'Closes in {min} min',
    closed: 'Closed · opens {when}',
    opening: 'Opens in {min} min',
    always: 'Open 24/7',
    sending: 'Sending',
    subscribed: 'Subscribed',
    failed: 'Something went wrong. Try again.',
    pages: '{name} pages',
    mon: 'Mon',
    tue: 'Tue',
    wed: 'Wed',
    thu: 'Thu',
    fri: 'Fri',
    sat: 'Sat',
    sun: 'Sun',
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
  const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const DAY = 1440; // minutes
  const WEEK = 7 * DAY;
  const NS = 'http://www.w3.org/2000/svg';
  const part = (name) => `.kodza-footer-split__${name}`;
  let uid = 0;

  const minutes = (time) => {
    const [h, m] = String(time).trim().split(':').map(Number);
    return h * 60 + (m || 0);
  };
  const clock = (n) => {
    const m = ((n % DAY) + DAY) % DAY;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  };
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
  const daysOf = (row) => (row.dataset.day || '').toLowerCase().split(/\s+/).map((d) => DAYS.indexOf(d)).filter((d) => d >= 0);

  // The open stretches of three weeks running (the one before and the one after catch the
  // nights across Sunday), in minutes from this Monday 00:00, joined where one runs into the next.
  // A row gives its times to every day it names; a row with no time (closed) gives none
  const stretches = (rows) => {
    const all = [];
    rows.forEach((row) => {
      const times = [...row.querySelectorAll('time')].map((t) => minutes(t.getAttribute('datetime') || t.textContent));
      if (times.some(Number.isNaN)) return;
      daysOf(row).forEach((d) => {
        for (let i = 0; i + 1 < times.length; i += 2) {
          const [a, b] = [times[i], times[i + 1]];
          [-WEEK, 0, WEEK].forEach((shift) => {
            const start = shift + d * DAY + a;
            all.push([start, start + ((b - a + DAY - 1) % DAY) + 1]);
          });
        }
      });
    });
    all.sort((a, b) => a[0] - b[0]);
    return all.reduce((joined, [a, b]) => {
      const last = joined[joined.length - 1];
      if (last && a <= last[1]) last[1] = Math.max(last[1], b);
      else joined.push([a, b]);
      return joined;
    }, []);
  };

  // Now, at the place: minutes from Monday 00:00
  const zoned = (zone) => {
    const options = { weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
    try {
      return new Intl.DateTimeFormat('en-GB', { ...options, timeZone: zone || undefined });
    } catch {
      return new Intl.DateTimeFormat('en-GB', options);
    }
  };
  const at = (text) => {
    const m = (text || '').trim().toLowerCase().match(/^([a-z]{3})\s+(\d{1,2}:\d{2})$/);
    return m && DAYS.includes(m[1]) ? DAYS.indexOf(m[1]) * DAY + minutes(m[2]) : null;
  };
  const span = (text) => Object.assign(document.createElement('span'), { textContent: text });

  // The old words rise out of their window as the new ones come from below, and the window's
  // width goes from one to the other. A change that lands mid-roll drops the words already
  // leaving, and the old ones leave from where they stand
  const roll = (box, next, moving, pace, still) => {
    const old = box.lastElementChild;
    const from = box.offsetWidth;
    [...box.children].forEach((el) => el !== old && el.remove());
    box.append(next);
    if (!old) return;
    if (!moving || still) return old.remove();
    const y = new DOMMatrixReadOnly(getComputedStyle(old).transform).m42;
    old.getAnimations().forEach((a) => a.cancel());
    old.classList.add('is-leaving');
    old.setAttribute('aria-hidden', 'true');
    const timing = { duration: 700 * pace, easing: EASE };
    old.animate([{ transform: `translateY(${y}px)` }, { transform: 'translateY(-100%)' }], { ...timing, fill: 'forwards' }).finished.then(() => old.remove(), () => {});
    next.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], timing);
    box.getAnimations().forEach((a) => a.cancel());
    box.animate([{ width: `${from}px` }, { width: `${box.offsetWidth}px` }], { ...timing, duration: 480 * pace });
  };

  // Open or closed, now: the line under the hours says it, read from the [data-day] rows. Without
  // the script, the words as written stay
  function hours(root, signal, pace, still, word) {
    const text = root.querySelector(part('state'));
    const rows = [...root.querySelectorAll('[data-day]')];
    if (!text || !rows.length) return;
    const nameOf = (d) => word(DAYS[d]);

    // A line of words, with the minutes in their own window
    const line = (template, values) => {
      const el = document.createElement('span');
      template.split(/(\{min\})/).forEach((piece) => {
        if (piece !== '{min}') return el.append(piece.replace(/\{(time|when)\}/g, (_, key) => values[key]));
        const num = Object.assign(document.createElement('span'), { className: 'kodza-footer-split__num' });
        num.append(span(values.min));
        el.append(num);
      });
      return el;
    };

    let open = [];
    let format = null;
    let said = '';
    const now = () => {
      const pinned = at(root.dataset.now);
      if (pinned !== null) return pinned;
      const parts = Object.fromEntries(format.formatToParts(new Date()).map((p) => [p.type, p.value]));
      return DAYS.indexOf(parts.weekday.toLowerCase()) * DAY + minutes(`${parts.hour}:${parts.minute}`);
    };
    const read = () => {
      open = stretches(rows);
      format = zoned(root.dataset.timezone);
    };

    const update = (moving) => {
      const t = now();
      if (!open.length) return;
      const soon = Number(root.dataset.soon) || SOON;
      const current = open.find(([a, b]) => a <= t && t < b);
      const next = open.find(([a]) => a > t);
      let key;
      let values;
      if (current && current[1] - current[0] >= 2 * WEEK) {
        key = 'always';
      } else if (current) {
        key = current[1] - t < soon ? 'closing' : 'open';
        values = { time: clock(current[1]), min: String(current[1] - t) };
      } else {
        key = next[0] - t < soon ? 'opening' : 'closed';
        const day = Math.floor(next[0] / DAY);
        values = { min: String(next[0] - t), when: day === Math.floor(t / DAY) ? clock(next[0]) : `${nameOf(((day % 7) + 7) % 7)} ${clock(next[0])}` };
      }
      const template = word(key);
      const same = `${key}|${template}|${values?.time}|${values?.when}`;
      if (same === said && template.includes('{min}')) {
        // Only the minutes moved: they roll on their own
        const num = text.lastElementChild?.querySelector(part('num'));
        if (num && num.lastElementChild?.textContent !== values.min) roll(num, span(values.min), moving, pace, still);
        return;
      }
      if (same === said) return;
      said = same;
      roll(text, line(template, values ?? {}), moving, pace, still);
    };

    // The words as written stay for a first paint without the script; they're replaced at once
    text.replaceChildren();
    read();
    update(false);

    // Every minute on the minute, and at once when the tab comes back or a setting changes
    let timer = 0;
    const tick = () => {
      update(true);
      timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    };
    timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) update(true);
    }, { signal });
    const watch = new MutationObserver(() => {
      read();
      update(true);
    });
    watch.observe(root, { attributes: true, attributeFilter: ['data-timezone', 'data-now', 'data-soon'] });
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      watch.disconnect();
    });
  }

  // The letter: checked under the field, sent without leaving the page. The button's word rolls
  // to "Sending", then "Subscribed". Listen to kodza:subscribe and call respondWith(promise) to send
  // it your way; without it, the form posts to its action
  function letter(form, signal, pace, still, word) {
    const inputs = [...form.querySelectorAll(part('input'))];
    const email = inputs.find((el) => el.type === 'email') || inputs[inputs.length - 1];
    const send = form.querySelector(part('send'));
    const box = send?.querySelector(part('word'));
    const message = form.querySelector(part('message'));
    const done = form.querySelector(part('done'));
    if (!email || !send) return;
    const field = email.closest(part('field'));
    if (message) {
      message.id = `kodza-footer-split-${++uid}-error`;
      email.setAttribute('aria-describedby', message.id);
    }
    const idle = box?.textContent.trim() || '';
    const thanks = done?.textContent.trim() || '';
    if (done) done.textContent = ''; // written when it worked, so the status is read out then
    form.noValidate = true; // the message under the field says what is wrong, not the browser's bubble

    const say = (text) => {
      if (box && box.lastElementChild?.textContent !== text) roll(box, span(text), true, pace, still);
    };

    // The arrow passes once when the address holds and under the mouse, and keeps passing while it sends
    const arrow = send.querySelector(part('arrow'))?.firstElementChild;
    let passing = null;
    const pass = (loop) => {
      if (!arrow || still) return;
      if (!passing) {
        const a = arrow.animate([
          { transform: 'none', easing: 'cubic-bezier(0.55, 0, 1, 0.45)' },
          { transform: 'translateX(120%)', offset: 0.45 },
          { transform: 'translateX(-120%)', offset: 0.45, easing: EASE },
          { transform: 'none' },
        ], { duration: PASS * pace });
        const clear = () => { if (passing === a) passing = null; };
        a.finished.then(clear, clear);
        passing = a;
      }
      if (loop) passing.effect.updateTiming({ iterations: Infinity });
    };
    const settle = () => {
      if (passing?.effect.getTiming().iterations !== Infinity) return;
      passing.effect.updateTiming({ iterations: Math.floor((passing.currentTime || 0) / (PASS * pace)) + 1 });
    };
    signal.addEventListener('abort', () => passing?.cancel(), { once: true });
    const arm = () => {
      const ready = email.validity.valid && Boolean(email.value.trim());
      if (ready && !form.classList.contains('is-armed')) pass(false);
      form.classList.toggle('is-armed', ready);
    };
    email.addEventListener('input', arm, { signal });
    const hover = window.matchMedia('(hover: hover)');
    send.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse' && hover.matches) pass(false);
    }, { signal });
    const fail = (text) => {
      if (message && text) message.textContent = text;
      form.classList.toggle('is-error', Boolean(text));
      field?.classList.toggle('is-error', Boolean(text));
    };
    const check = () => {
      const bad = !email.validity.valid;
      email.setAttribute('aria-invalid', String(bad));
      fail(bad ? email.dataset.error || email.validationMessage : '');
      return !bad;
    };
    email.addEventListener('blur', () => email.value.trim() && check(), { signal });
    email.addEventListener('input', () => email.getAttribute('aria-invalid') === 'true' && check(), { signal });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (send.getAttribute('aria-disabled') === 'true') return;
      if (!check()) return email.focus();
      const name = inputs.find((el) => el !== email)?.value.trim() || '';
      let reply = null;
      form.dispatchEvent(new CustomEvent('kodza:subscribe', {
        bubbles: true,
        detail: { form, name, email: email.value.trim(), respondWith: (promise) => { reply = promise; } },
      }));
      const sent = reply
        ? Promise.resolve(reply)
        : fetch(form.action, { method: 'POST', body: new FormData(form), mode: 'no-cors' }).then((res) => {
          if (res.type !== 'opaque' && !res.ok) throw new Error(`HTTP ${res.status}`);
        });
      send.setAttribute('aria-disabled', 'true');
      inputs.forEach((el) => { el.readOnly = true; });
      form.classList.add('is-sending');
      say(word('sending'));
      pass(true);
      const wait = new Promise((resolve) => setTimeout(resolve, still ? 0 : SENDING));
      Promise.all([sent, wait]).then(() => {
        if (signal.aborted) return;
        form.classList.remove('is-sending');
        form.classList.add('is-done');
        settle();
        say(word('subscribed'));
        if (done) done.textContent = thanks;
      }, () => {
        if (signal.aborted) return;
        form.classList.remove('is-sending');
        settle();
        send.removeAttribute('aria-disabled');
        inputs.forEach((el) => { el.readOnly = false; });
        say(idle);
        fail(word('failed'));
      });
    }, { signal });
  }

  // On a phone, each section of the site map folds under its name: the link still goes to the
  // section, the button beside it unfolds its pages
  function columns(nav, signal, pace, still, word) {
    nav.querySelectorAll(part('col')).forEach((col) => {
      const parent = col.querySelector(part('parent'));
      const list = col.querySelector(part('subs'));
      if (!parent || !list) return;
      list.id = `kodza-footer-split-${++uid}-pages`;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'kodza-footer-split__fold';
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', list.id);
      button.setAttribute('aria-label', word('pages').replace('{name}', parent.textContent.trim()));
      const plus = document.createElement('span');
      plus.className = 'kodza-footer-split__plus';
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
      const rise = (owner, el, delay, duration) => animate(owner, el, [{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration, delay });
      // A line with no mask around it brings its own: the clip moves with the line, so its bottom
      // edge opening as fast as the line rises stays put where the line ends
      const unmask = (owner, el, delay, duration = LINE) => animate(owner, el, [
        { transform: 'translateY(100%)', clipPath: 'inset(0 -1em 100% -1em)' },
        { transform: 'none', clipPath: 'inset(0 -1em 0 -1em)' },
      ], { duration, delay, easing: EASE });
      // What rises as one line: a list gives its items, an item holding a list gives its own link
      // then the items below it, a block of text its lines, the form its field and its button
      const linesOf = (el) => {
        if (el.matches('ul, ol') || (el.matches('li') && el.querySelector(':scope > ul, :scope > ol'))) return [...el.children].flatMap(linesOf);
        if (el.matches(part('text'))) return [...el.children];
        if (el.matches(part('form'))) return [...el.children].flatMap(linesOf);
        if (el.matches(part('note'))) return [];
        return [el];
      };
      const draw = (owner, el, delay) => {
        if (canDraw && getComputedStyle(el, '::before').content !== 'none') animate(owner, el, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: RULE, delay, pseudoElement: '::before' });
      };

      if (brand) {
        held.set(brand, []);
        const logo = brand.querySelector(part('logo'));
        const shapes = [...brand.querySelectorAll(part('shape'))];
        if (shapes.length) {
          // The logo's box masks its shapes while they rise, one after the other
          animate(brand, logo, [{ clipPath: 'inset(0)' }, { clipPath: 'inset(0)' }], { duration: LOGO + shapes.length * SHAPE_STEP, easing: 'linear' });
          shapes.forEach((shape, i) => animate(brand, shape, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: LOGO, delay: i * SHAPE_STEP, easing: EASE }));
        } else {
          animate(brand, logo, [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: LOGO, easing: EASE });
        }
        brand.querySelectorAll(`${part('line')} > span`).forEach((line, i) => rise(brand, line, NAME_AT + i * NAME_STEP, NAME));
      }
      rows.forEach((row) => {
        held.set(row, []);
        draw(row, row, 0);
        const cells = [...row.querySelectorAll(`${part('cell')}, ${part('col')}`)];
        const box = row.getBoundingClientRect();
        cells.forEach((cell, c) => {
          // A cell rises as the hairline reaches its left edge; a cell with a hairline of its own
          // draws it then (the first row times itself on the same line, undrawn)
          const share = box.width ? Math.min(1, Math.max(0, (cell.getBoundingClientRect().left - box.left) / box.width)) : 0;
          const at = Math.max(RULE * reached(GLIDE_AT, share), c * CELL_STEP);
          if (cell.matches(part('ruled'))) draw(row, cell, at);
          const head = cell.querySelector(`:scope > ${part('head')}`);
          if (head) unmask(row, head, at, HEAD);
          let k = 0;
          [...cell.children].filter((el) => !el.matches(`${part('head')}, ${part('cols')}`)).flatMap(linesOf).forEach((el) => {
            if (el.matches(part('fold'))) return unmask(row, el, at);
            const t = at + (head ? LINE_AT : 0) + k++ * LINE_STEP;
            if (el.matches(part('field'))) draw(row, el.closest(part('form')), t); // the form's line draws as its field rises
            unmask(row, el, t);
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
    const still = reduceMotion || !pace; // the clock keeps its own time: only the motion follows the pace
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    root.querySelectorAll(part('year')).forEach((year) => {
      year.textContent = String(new Date().getFullYear());
    });
    hours(root, signal, pace, still, word);
    root.querySelectorAll(part('form')).forEach((form) => letter(form, signal, pace, still, word));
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
