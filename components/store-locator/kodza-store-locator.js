// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Store Locator
// The places as a list, and the map of the one you pick. Each place of the list gives its name,
// its address, its written hours, its services and a link; data-lat and data-lon put it on the
// map, data-hours ("mon-fri 09:00-19:00; sat 10:00-17:00") lets the script say whether it is open
// right now, in its own time zone. The script adds the filters (open now, then one per service),
// Near me, which sorts the list by distance and writes it on every line, and the map:
// OpenStreetMap's own embed, in an iframe, with no key and no library. The visitor's browser
// asks openstreetmap.org for it, as for any embedded map.
// Without the script, the list simply shows, hours and directions included.
// Settings: the --kz-store-locator-* variables in the CSS; on the root, data-timezone
// ("Europe/Paris", or on one place), data-unit="mi", data-span (the kilometres of map around a
// place), data-start (the place picked at first, 1 for the first one), data-origin="49.49, 0.11"
// (where Near me measures from, instead of asking the browser) and data-now="tue 14:30" (a fixed
// time, for a demo); the words below (data-text-<key> on the root), the constants under them.
(() => {
  const SELECTOR = '.kodza-store-locator';
  const WORDS = {
    near: 'Near me',
    locating: 'Locating…',
    sorted: 'Nearest first', // on the button once the list is sorted: a second press puts it back
    failed: 'Location unavailable',
    nearest: 'Nearest: {name}, {distance}', // read out once the list is sorted
    all: 'All',
    openNow: 'Open now',
    filters: 'Filter the places',
    open: 'Open · closes {time}',
    closing: 'Closes in {min} min',
    closed: 'Closed · opens {when}',
    opening: 'Opens in {min} min',
    shut: 'Closed', // no opening time to give
    always: 'Open 24/7',
    count: '{n} places',
    one: '1 place',
    empty: 'Nothing open right now.',
    to: 'Directions to {name}',
    map: 'Map of {name}',
    credit: '© OpenStreetMap',
  };
  const SPAN = 1.2; // km of map around a place (data-span)
  const SOON = 60; // minutes: under it, the line counts down to the opening or the closing
  const NARROW = 720; // px of the component: under it, the map goes above the list
  const MOVE = 600; // ms, the lines gliding to their new place
  const OUT = 220; // ms, a line leaving the list
  const STAGGER = 40; // ms between two lines coming in
  const ROLL = 560; // ms, a word rolling to the next
  const CURTAIN = 760; // ms, the old map swept off the new one
  const LAND = 0.33; // share of that sweep after which its edge is at the pin, which lands
  const RING = 900; // ms, the ring around the pin as it lands
  const SETTLE = 140; // ms left to a loaded map to draw its tiles before it shows
  const RESIZE = 60; // ms between the two steps that give a loaded map its size
  const AIM = 40; // ms the pointer rests on a place before its map loads ahead
  const GIVE_UP = 6000; // ms: a map that has not loaded by then shows as it is
  const EQUATOR = 156543.034; // metres in one pixel of the map at zoom 0, on the equator
  const MAX_ZOOM = 19; // the closest the map goes
  const FIT = 212; // px: the side of the box in the 400 × 300 the map starts in (150 to 300 keep the zoom)
  const FADE = 40; // px of the list fading out at an edge while there is more of it past that edge
  const BRIM = 24; // px of the filters fading out at an edge while more of them scroll past it
  const SORRY = 2400; // ms the button says the location is unavailable
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const SWEEP = 'cubic-bezier(0.4, 0, 0.15, 1)';
  const ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 2.5 2.8 6.9l4.6 1.7 1.7 4.6z" fill="currentColor"/></svg>';
  const PIN = '<span class="kodza-store-locator__shadow"></span><span class="kodza-store-locator__ring"></span><svg class="kodza-store-locator__marker" viewBox="0 0 24 30" aria-hidden="true"><path d="M12 29C12 29 2 18.5 2 11.5a10 10 0 0 1 20 0C22 18.5 12 29 12 29z" fill="currentColor"/><circle cx="12" cy="11.5" r="3.5"/></svg>';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const panel = root.querySelector('.kodza-store-locator__panel');
    const list = root.querySelector('.kodza-store-locator__list');
    if (!panel || !list) return;
    const make = maker('kodza-store-locator');
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all);

    const timers = new Set();
    const later = (fn, ms) => {
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
      return id;
    };

    // Numbers and day names in the language of the page
    let locale;
    try {
      [locale] = Intl.DateTimeFormat.supportedLocalesOf(root.closest('[lang]')?.lang || []);
    } catch { /* a lang the browser cannot read: its own language */ }
    const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });

    const places = [...list.children]
      .filter((el) => el.matches('.kodza-store-locator__place') && el.querySelector('.kodza-store-locator__name'))
      .map((el, index) => {
        const lat = parseFloat(el.dataset.lat);
        const lon = parseFloat(el.dataset.lon);
        return {
          el,
          index,
          name: el.querySelector('.kodza-store-locator__name').textContent.trim(),
          hours: el.querySelector('.kodza-store-locator__hours')?.textContent.trim() || '',
          tags: [...el.querySelectorAll('.kodza-store-locator__tag')].map((tag) => tag.textContent.trim()).filter(Boolean),
          lat,
          lon,
          located: Number.isFinite(lat) && Number.isFinite(lon),
          open: el.dataset.hours ? stretches(el.dataset.hours) : null,
          format: zoned(el.dataset.timezone || root.dataset.timezone),
        };
      });
    if (!places.length) return;
    const located = places.filter((p) => p.located);

    // Each line: its name becomes the button that picks it, and it gets a distance and a status
    places.forEach((p) => {
      const name = p.el.querySelector('.kodza-store-locator__name');
      p.pick = make('button', 'pick', { type: 'button' }, p.name);
      name.replaceChildren(p.pick);
      const distance = make('span', 'distance');
      p.distance = make('span', 'roll');
      distance.append(p.distance);
      name.after(distance);
      if (p.open) {
        const status = make('p', 'status');
        p.status = make('span', 'roll');
        status.append(make('span', 'dot', { 'aria-hidden': 'true' }), p.status);
        (p.el.querySelector('.kodza-store-locator__hours') || p.el.querySelector('.kodza-store-locator__address') || distance).after(status);
        p.el.classList.add('has-status');
      }
      const link = p.el.querySelector('.kodza-store-locator__link');
      if (link && !link.hasAttribute('aria-label')) link.setAttribute('aria-label', fill(word('to'), { name: p.name }));
    });

    let head = panel.querySelector('.kodza-store-locator__head');
    if (!head) {
      head = make('div', 'head');
      panel.prepend(head);
    }
    const countLine = make('p', 'count');
    const count = make('span', 'roll');
    countLine.append(count);
    head.append(countLine);
    let near = null;
    let nearWord = null;
    if (located.length) {
      near = make('button', 'near', { type: 'button' });
      near.innerHTML = ARROW;
      nearWord = make('span', 'roll');
      near.append(nearWord);
      head.append(near);
    }

    // The filters: all, the places open now, then one per service, in the order they are written
    const filters = [{ key: 'all', label: word('all') }];
    if (places.some((p) => p.open)) filters.push({ key: 'open', label: word('openNow') });
    places.forEach((p) => p.tags.forEach((tag) => {
      if (!filters.some((f) => f.key === `tag:${tag}`)) filters.push({ key: `tag:${tag}`, label: tag });
    }));
    let pillsBox = null;
    let pills = [];
    if (filters.length > 1) {
      pillsBox = make('div', 'pills', { role: 'group', 'aria-label': word('filters') });
      const mirror = make('span', 'mirror', { 'aria-hidden': 'true' });
      pillsBox.append(make('span', 'indicator', { 'aria-hidden': 'true' }));
      pills = filters.map(({ key, label }) => {
        const pill = make('button', 'pill', { type: 'button', 'aria-pressed': String(key === 'all'), 'data-filter': key }, label);
        pillsBox.append(pill);
        mirror.append(make('span', 'ghost', null, label));
        return pill;
      });
      pillsBox.append(mirror);
      head.after(pillsBox);
    }

    const scroll = make('div', 'scroll');
    const highlight = make('span', 'highlight', { 'aria-hidden': 'true' });
    const empty = make('p', 'empty', { hidden: '' }, word('empty'));
    list.before(scroll);
    scroll.append(highlight, list, empty);
    const live = make('p', 'live', { role: 'status' });
    panel.append(live);
    const say = (text) => {
      live.textContent = text;
    };

    // The map: a picture of the chosen place, out of the reading order (the list says it all)
    let map = null;
    let tiles = null;
    let ring = null;
    let captionName = null;
    let captionHours = null;
    if (located.length) {
      map = make('div', 'map');
      tiles = make('div', 'tiles', { 'aria-hidden': 'true', inert: '' });
      const pin = make('span', 'pin', { 'aria-hidden': 'true' });
      pin.innerHTML = PIN;
      ring = pin.querySelector('.kodza-store-locator__ring');
      const caption = make('div', 'caption', { 'aria-hidden': 'true' });
      const nameLine = make('span', 'caption-name');
      const hoursLine = make('span', 'caption-hours');
      captionName = make('span', 'roll');
      captionHours = make('span', 'roll');
      nameLine.append(captionName);
      hoursLine.append(captionHours);
      caption.append(nameLine, hoursLine);
      map.append(tiles, pin, caption, make('a', 'credit', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, word('credit')));
      root.append(map);
    }
    const narrow = () => !map || root.offsetWidth < NARROW;

    // A word that changes rolls: the old one goes up, the new one comes from below, and the box
    // takes the new width on the way
    const shown = new WeakMap();
    const roll = (box, text, animate = true) => {
      if ((shown.get(box) || '') === text) return;
      shown.set(box, text);
      const from = box.offsetWidth;
      box.getAnimations().forEach((a) => a.cancel());
      const old = box.lastElementChild;
      [...box.children].forEach((el) => el !== old && el.remove());
      const next = text ? make('span', 'word', null, text) : null;
      if (next) box.append(next);
      if (still || !animate) {
        old?.remove();
        return;
      }
      const timing = { duration: ROLL * pace, easing: EASE };
      if (old) {
        old.setAttribute('aria-hidden', 'true');
        const gone = () => old.remove();
        old.animate([{ transform: 'none' }, { transform: 'translateY(-140%)' }], { ...timing, fill: 'forwards' }).finished.then(gone, gone);
      }
      next?.animate([{ transform: 'translateY(140%)' }, { transform: 'none' }], timing);
      const to = next ? next.offsetWidth : 0;
      if (to !== from) box.animate([{ width: `${from}px` }, { width: `${to}px` }], timing);
    };

    // Open or closed, from the week of the place and the time it is there
    const fixed = at(root.dataset.now);
    const now = (p) => {
      if (fixed != null) return fixed;
      const parts = Object.fromEntries(p.format.formatToParts(new Date()).map((part) => [part.type, part.value]));
      return DAYS.indexOf(parts.weekday.toLowerCase().slice(0, 3)) * DAY + minutes(`${parts.hour}:${parts.minute}`);
    };
    const dayName = (n) => weekday.format(new Date(Date.UTC(2024, 0, 1 + Math.floor((((n % WEEK) + WEEK) % WEEK) / DAY)))); // 1 January 2024 was a Monday
    const status = (p) => {
      const n = now(p);
      const inside = p.open.find(([a, b]) => a <= n && n < b);
      if (inside) {
        const left = inside[1] - n;
        if (inside[1] - inside[0] >= 2 * WEEK) return { open: true, text: word('always') };
        if (left <= SOON) return { open: true, text: fill(word('closing'), { min: left }) };
        return { open: true, text: fill(word('open'), { time: left > DAY ? `${dayName(inside[1])} ${clock(inside[1])}` : clock(inside[1]) }) };
      }
      const next = p.open.find(([a]) => a > n);
      if (!next) return { open: false, text: word('shut') };
      const wait = next[0] - n;
      if (wait <= SOON) return { open: false, text: fill(word('opening'), { min: wait }) };
      const today = Math.floor(next[0] / DAY) === Math.floor(n / DAY);
      return { open: false, text: fill(word('closed'), { when: today ? clock(next[0]) : `${dayName(next[0])} ${clock(next[0])}` }) };
    };
    // Says whether a place has just opened or closed
    const refresh = (animate) => places.filter((p) => p.open).reduce((changed, p) => {
      const { open, text } = status(p);
      const turned = p.isOpen !== open;
      p.isOpen = open;
      p.el.classList.toggle('is-open', open);
      roll(p.status, text, animate);
      return changed || turned;
    }, false);

    // As the crow flies
    const between = (a, b) => {
      const rad = (deg) => (deg * Math.PI) / 180;
      const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
      return 2 * 6371 * Math.asin(Math.sqrt(h));
    };
    const far = (km) => {
      const round = (n) => number.format(n < 10 ? Math.round(n * 10) / 10 : Math.round(n));
      if (root.dataset.unit === 'mi') return `${round(km / 1.609344)} mi`;
      const metres = Math.round(km * 100) * 10;
      return metres < 1000 ? `${Math.max(metres, 10)} m` : `${round(km)} km`;
    };

    let order = [...places]; // as the list should read: as written, or the nearest first
    let placed = [...places]; // as the lines stand in the page
    let filter = 'all';
    let chosen = null;
    const matches = (p) => filter === 'all' || (filter === 'open' ? !!p.isOpen : p.tags.includes(filter.slice(4)));
    const counted = (n) => (n === 1 ? word('one') : fill(word('count'), { n }));

    // The ink pill, cut by clip-path on the chosen filter
    const mark = () => {
      const pill = pills.find((el) => el.getAttribute('aria-pressed') === 'true');
      if (!pill) return;
      const end = pills[pills.length - 1];
      const full = Math.max(pillsBox.clientWidth, end.offsetLeft + end.offsetWidth + parseFloat(getComputedStyle(pillsBox).paddingRight));
      pillsBox.style.setProperty('--kz-ind-w', `${full}px`);
      pillsBox.style.setProperty('--kz-ind-l', `${pill.offsetLeft}px`);
      pillsBox.style.setProperty('--kz-ind-r', `${full - pill.offsetLeft - pill.offsetWidth}px`);
    };

    // The highlight: a sheet as tall as the list, cut by clip-path on the chosen place
    const spot = () => {
      const on = !!chosen && !chosen.el.hidden && !chosen.el.classList.contains('is-leaving');
      highlight.classList.toggle('is-on', on);
      if (!on) return;
      const full = list.offsetTop + list.offsetHeight;
      const top = list.offsetTop + chosen.el.offsetTop;
      highlight.style.setProperty('--kz-hl-full', `${full}px`);
      highlight.style.setProperty('--kz-hl-t', `${top}px`);
      highlight.style.setProperty('--kz-hl-b', `${full - top - chosen.el.offsetHeight}px`);
    };
    // A place picked half out of the list comes into it (the list scrolls on itself, never the page)
    const reach = (p) => {
      if (narrow()) return;
      const top = list.offsetTop + p.el.offsetTop;
      const bottom = top + p.el.offsetHeight;
      const behavior = still ? 'auto' : 'smooth';
      if (top < scroll.scrollTop) scroll.scrollTo({ top, behavior });
      else if (bottom > scroll.scrollTop + scroll.clientHeight) scroll.scrollTo({ top: bottom - scroll.clientHeight, behavior });
    };

    // The map of a place: the embed of OpenStreetMap, at the closest zoom that shows `span`
    // kilometres of it. It loads under the one on show (a browser does not draw a hidden
    // frame), and as soon as its place is pointed at or focused: picked, it is there. Then the old
    // map is swept off it, towards the side the list went, and the pin lands as the edge passes
    // under it.
    // The embed takes a box, not a zoom, and fits it to the size its frame has when its script
    // starts: a size that has not always reached it by then, so that one place came back closer or
    // further from a load to the next. The frame therefore starts with no size at all, where the
    // embed falls back on 400 × 300, and the box asked for is the one that gives there the zoom
    // wanted in the real frame
    const address = (p, room) => {
      const span = (parseFloat(root.dataset.span) || SPAN) * 1000;
      const flat = Math.cos((p.lat * Math.PI) / 180);
      const zoom = Math.max(0, Math.min(MAX_ZOOM, Math.floor(Math.log2((EQUATOR * flat * room) / span))));
      const side = room ? (EQUATOR * flat * FIT) / 2 ** zoom : span;
      const half = side / 111320 / 2;
      const wide = half / flat;
      const box = [p.lon - wide, p.lat - half, p.lon + wide, p.lat + half].map((n) => n.toFixed(5)).join(',');
      return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(box)}&layer=mapnik`;
    };
    let next = null; // the map loading under the one on show
    let turn = 0;
    let first = true;
    const drop = () => {
      if (!next) return;
      next.then = null;
      next.layer.remove();
      next = null;
    };
    const load = (p) => {
      if (next?.p === p) return next;
      drop();
      const layer = make('div', 'layer');
      layer.classList.add('is-waiting');
      const frame = make('iframe', 'frame', { title: fill(word('map'), { name: p.name }), tabindex: '-1', referrerpolicy: 'no-referrer' });
      frame.style.width = '0';
      frame.style.height = '0';
      tiles.prepend(layer);
      const entry = { p, layer, ready: false, then: null };
      const done = () => {
        if (entry.ready) return;
        entry.ready = true;
        entry.then?.();
      };
      // Its size comes in two steps: the map does not hear the first change of its frame
      const size = () => {
        if (!frame.style.width) return;
        frame.style.width = '';
        frame.style.height = '';
        frame.style.height = `${frame.offsetHeight + 1}px`;
        later(() => {
          frame.style.height = '';
        }, RESIZE);
      };
      frame.addEventListener('load', () => {
        size();
        later(done, RESIZE + SETTLE);
      }, { once: true, signal });
      later(() => {
        size();
        done();
      }, GIVE_UP);
      const ask = () => {
        if (signal.aborted) return;
        frame.src = address(p, Math.min(layer.offsetWidth, layer.offsetHeight));
        layer.append(frame);
      };
      // The first map is asked for once the root has its two columns, which come as it starts
      if (first) {
        frame.setAttribute('loading', 'lazy');
        queueMicrotask(ask);
      } else ask();
      first = false;
      next = entry;
      return entry;
    };
    // A map already asked for is not given up for the one the pointer passes over
    const ahead = (p) => {
      if (map && p?.located && p !== chosen && !next?.then) load(p);
    };
    const show = (p, down, animate) => {
      const token = ++turn;
      map.classList.toggle('is-lost', !p.located);
      roll(captionName, p.name, animate);
      roll(captionHours, p.hours, animate);
      if (!p.located) {
        drop();
        map.classList.remove('is-loading');
        tiles.replaceChildren();
        return;
      }
      const entry = load(p);
      const { layer } = entry;
      const clear = () => {
        while (layer.nextElementSibling) layer.nextElementSibling.remove();
      };
      if (still || !animate) {
        next = null;
        layer.classList.remove('is-waiting');
        map.classList.remove('is-loading');
        clear();
        return;
      }
      map.classList.add('is-loading');
      const reveal = () => {
        if (next !== entry || signal.aborted) return;
        next = null;
        layer.classList.remove('is-waiting');
        const old = [...tiles.children].filter((el) => el !== layer && !el.classList.contains('is-leaving'));
        const gone = down ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)';
        Promise.all(old.map((el) => {
          el.classList.add('is-leaving');
          return el.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: gone }], { duration: CURTAIN * pace, easing: SWEEP, fill: 'forwards' }).finished;
        })).then(clear, clear);
        later(() => {
          if (token !== turn) return;
          map.classList.remove('is-loading');
          ring.animate([{ opacity: 0.5, transform: 'scale(0.3)' }, { opacity: 0, transform: 'scale(1)' }], { duration: RING * pace, easing: EASE });
        }, CURTAIN * pace * LAND);
      };
      if (entry.ready) reveal();
      else entry.then = reveal;
    };
    const choose = (p, animate = true, told = false) => {
      if (!p || p === chosen) {
        spot();
        return;
      }
      const down = !chosen || order.indexOf(p) > order.indexOf(chosen);
      chosen?.pick.removeAttribute('aria-current');
      chosen = p;
      p.pick.setAttribute('aria-current', 'true');
      spot();
      if (map) show(p, down, animate);
      if (told) root.dispatchEvent(new CustomEvent('kodza:select', { bubbles: true, detail: { index: p.index, name: p.name } }));
    };

    // The list after a filter or a sort, in one move: the lines that leave fade out where they
    // were, out of the flow, while the ones that stay glide to their new place (opaque on the way:
    // two lines that cross cover each other) and the ones that come back rise one after the other.
    // The highlight travels on its line, and the sheet takes over once it has landed
    let pass = 0;
    let running = [];
    const settle = () => {
      running.forEach((a) => a.cancel());
      running = [];
      scroll.classList.remove('is-moving');
      places.forEach((p) => {
        if (!p.el.classList.contains('is-leaving')) return;
        p.el.classList.remove('is-leaving');
        p.el.hidden = true;
      });
    };
    const arrange = (animate = true, first = false) => {
      const token = ++pass;
      const moving = animate && !still;
      settle();
      const scale = list.getBoundingClientRect().width / list.offsetWidth || 1;
      const topOf = (p) => p.el.getBoundingClientRect().top / scale;
      const before = new Map(places.filter((p) => !p.el.hidden).map((p) => [p, { top: topOf(p), offset: p.el.offsetTop }]));
      const height = scroll.offsetHeight;
      const was = chosen;
      const focused = list.contains(document.activeElement) ? document.activeElement : null;
      const out = [];
      places.forEach((p) => {
        const gone = !matches(p);
        if (!gone || !moving || !before.has(p)) {
          p.el.hidden = gone;
          return;
        }
        p.el.style.setProperty('--kz-leave-top', `${before.get(p).offset}px`);
        p.el.classList.add('is-leaving');
        out.push(p);
      });
      if (order.some((p, i) => p !== placed[i])) {
        list.append(...order.map((p) => p.el));
        placed = [...order];
        if (focused && !focused.closest('[hidden]')) focused.focus({ preventScroll: true }); // a line moved in the page loses the focus
      }
      const showing = order.filter(matches);
      const blank = empty.hidden && !showing.length;
      empty.hidden = showing.length > 0;
      roll(count, counted(showing.length), animate);
      if (first) scroll.scrollTop = 0;
      // The sheet goes straight to its new place: the line carries the highlight on the way
      highlight.style.transition = 'none';
      if (showing.length && (first || !chosen || !matches(chosen))) choose(showing[0], animate);
      else spot();
      void highlight.offsetWidth;
      highlight.style.transition = '';
      if (!moving) return;

      const css = getComputedStyle(root);
      const paper = css.getPropertyValue('--kz-store-locator-bg').trim() || 'transparent';
      const lit = `inset 0 0 0 100vmax ${css.getPropertyValue('--kz-store-locator-highlight').trim() || 'transparent'}`;
      const unlit = 'inset 0 0 0 100vmax transparent';
      let hold = MOVE;
      let coming = 0;
      out.forEach((p) => {
        const at = `translateY(${before.get(p).top - topOf(p)}px)`;
        const boxShadow = p === was ? lit : unlit;
        const fade = p.el.animate([{ opacity: 1, transform: at, boxShadow }, { opacity: 0, transform: `${at} scale(0.96)`, boxShadow }], { duration: OUT * pace, easing: 'ease-in', fill: 'forwards' });
        running.push(fade);
        fade.finished.then(() => {
          if (token !== pass) return;
          p.el.hidden = true;
          p.el.classList.remove('is-leaving');
          fade.cancel();
        }, () => {});
      });
      showing.forEach((p, i) => {
        const to = p === chosen ? lit : unlit;
        if (!before.has(p)) {
          const delay = 80 + coming * STAGGER;
          if (p === chosen) hold = delay + MOVE;
          running.push(p.el.animate([{ opacity: 0, transform: 'translateY(12px)', boxShadow: to }, { opacity: 1, transform: 'none', boxShadow: to }], { duration: MOVE * pace, delay: delay * pace, easing: EASE, fill: 'backwards' }));
          coming += 1;
          return;
        }
        const by = before.get(p).top - topOf(p);
        const from = p === was ? lit : unlit;
        if (!by && p !== was && p !== chosen) return;
        const steady = { backgroundColor: paper, zIndex: showing.length - i };
        running.push(p.el.animate([{ ...steady, transform: `translateY(${by}px)`, boxShadow: from }, { ...steady, transform: 'none', boxShadow: to }], { duration: MOVE * pace, easing: EASE }));
      });
      running.push(highlight.animate([{ opacity: 0 }, { opacity: 0 }], { duration: hold * pace }));
      if (blank) running.push(empty.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: MOVE * pace, delay: OUT * pace, easing: EASE, fill: 'backwards' }));
      const to = scroll.offsetHeight;
      if (to === height) return;
      scroll.classList.add('is-moving');
      const grow = scroll.animate([{ height: `${height}px` }, { height: `${to}px` }], { duration: MOVE * pace, easing: EASE });
      running.push(grow);
      const done = () => {
        if (token === pass) scroll.classList.remove('is-moving');
      };
      grow.finished.then(done, done);
    };

    const select = (pill) => {
      if (pill.dataset.filter === filter) return;
      filter = pill.dataset.filter;
      pills.forEach((el) => el.setAttribute('aria-pressed', String(el === pill)));
      mark();
      if (pillsBox.scrollWidth > pillsBox.clientWidth) {
        pillsBox.scrollTo({ left: pill.offsetLeft - (pillsBox.clientWidth - pill.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
      }
      arrange(true);
      const n = places.filter(matches).length;
      say(n ? counted(n) : word('empty'));
      root.dispatchEvent(new CustomEvent('kodza:filter', { bubbles: true, detail: { filter, count: n } }));
    };
    pillsBox?.addEventListener('click', (event) => {
      const pill = event.target.closest('.kodza-store-locator__pill');
      if (pill) select(pill);
    }, { signal });

    const placeOf = (target) => {
      const pick = target.closest('.kodza-store-locator__pick');
      return pick && places.find((place) => place.pick === pick);
    };
    let aim = 0;
    list.addEventListener('pointerover', (event) => {
      if (event.pointerType !== 'mouse') return;
      const p = placeOf(event.target);
      clearTimeout(aim);
      if (p) aim = later(() => ahead(p), AIM);
    }, { signal });
    list.addEventListener('pointerdown', (event) => ahead(placeOf(event.target)), { signal });
    list.addEventListener('focusin', (event) => ahead(placeOf(event.target)), { signal });

    list.addEventListener('click', (event) => {
      const pick = event.target.closest('.kodza-store-locator__pick');
      const p = pick && places.find((place) => place.pick === pick);
      if (!p) return;
      settle();
      choose(p, true, true);
      reach(p);
    }, { signal });

    // Near me: from data-origin when the page gives it, from the browser otherwise (it asks the
    // visitor). A second press puts the list back as written
    let sorted = false;
    let busy = false;
    const locate = () => new Promise((resolve, reject) => {
      const [lat, lon] = (root.dataset.origin || '').split(',').map(parseFloat);
      if (Number.isFinite(lat) && Number.isFinite(lon)) resolve({ lat, lon });
      else if (!navigator.geolocation) reject(new Error('No geolocation'));
      else {
        navigator.geolocation.getCurrentPosition(
          ({ coords }) => resolve({ lat: coords.latitude, lon: coords.longitude }),
          reject,
          { maximumAge: 300000, timeout: 10000 },
        );
      }
    });
    near?.addEventListener('click', async () => {
      if (busy) return;
      if (sorted) {
        sorted = false;
        order = [...places];
        places.forEach((p) => roll(p.distance, ''));
        roll(nearWord, word('near'));
        arrange(true);
        return;
      }
      busy = true;
      // Only said when the answer takes time: a position already known comes at once
      const wait = later(() => {
        near.setAttribute('aria-busy', 'true');
        roll(nearWord, word('locating'));
      }, 150);
      let here = null;
      try {
        here = await locate();
      } catch { /* refused, unavailable or too long: said just below */ }
      clearTimeout(wait);
      timers.delete(wait);
      if (signal.aborted) return;
      near.removeAttribute('aria-busy');
      busy = false;
      if (!here) {
        roll(nearWord, word('failed'));
        say(word('failed'));
        later(() => {
          if (!sorted && !busy) roll(nearWord, word('near'));
        }, SORRY);
        return;
      }
      sorted = true;
      located.forEach((p) => {
        p.km = between(here, p);
        roll(p.distance, far(p.km));
      });
      const reachOf = (p) => (p.located ? p.km : Infinity);
      order = [...places].sort((a, b) => (reachOf(a) === reachOf(b) ? a.index - b.index : reachOf(a) - reachOf(b)));
      roll(nearWord, word('sorted'));
      arrange(true, true);
      const nearest = order.find((p) => p.located && matches(p));
      if (nearest) say(fill(word('nearest'), { name: nearest.name, distance: far(nearest.km) }));
    }, { signal });

    root.classList.toggle('is-narrow', narrow());
    refresh(false);
    if (near) roll(nearWord, word('near'), false);
    roll(count, counted(places.length), false);
    choose(places[(parseInt(root.dataset.start, 10) || 1) - 1] || places[0], false);

    // The statuses follow the clock, minute by minute
    if (fixed == null && places.some((p) => p.open)) {
      const tick = () => {
        if (!document.hidden && refresh(true) && filter === 'open') arrange(true);
        later(tick, 60000 - (Date.now() % 60000) + 50);
      };
      later(tick, 60000 - (Date.now() % 60000) + 50);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && refresh(false) && filter === 'open') arrange(false);
      }, { signal });
    }

    // The room changes (and the root gets its two columns once started): the layout, the pill and
    // the highlight follow
    const edge = () => {
      const rest = narrow() ? 0 : scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop;
      scroll.style.setProperty('--kz-fade', `${Math.max(0, Math.min(FADE, rest))}px`);
      scroll.style.setProperty('--kz-fade-top', `${narrow() ? 0 : Math.max(0, Math.min(FADE, scroll.scrollTop))}px`);
    };
    scroll.addEventListener('scroll', edge, { passive: true, signal });
    // The same for the filters, when there are more of them than the panel is wide
    const brim = () => {
      if (!pillsBox) return;
      const gone = Math.abs(pillsBox.scrollLeft);
      const rest = pillsBox.scrollWidth - pillsBox.clientWidth - gone;
      const sides = getComputedStyle(pillsBox).direction === 'rtl' ? [rest, gone] : [gone, rest];
      ['--kz-fade-left', '--kz-fade-right'].forEach((name, i) => {
        pillsBox.style.setProperty(name, `${Math.max(0, Math.min(BRIM, sides[i]))}px`);
      });
    };
    pillsBox?.addEventListener('scroll', brim, { passive: true, signal });
    const fit = () => {
      root.classList.toggle('is-narrow', narrow());
      mark();
      spot();
      edge();
      brim();
    };
    const watch = new ResizeObserver(fit);
    [root, list, pillsBox].forEach((el) => el && watch.observe(el));
    document.fonts?.ready.then(() => {
      if (!signal.aborted) fit();
    });
    // The pill and the highlight take their first place at once, and glide from then on
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => root.classList.add('is-live'));
    });

    signal.addEventListener('abort', () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      running.forEach((a) => a.cancel());
    });
  }

  const maker = (base) => (tag, classes, attrs, text) => {
    const el = document.createElement(tag);
    if (classes) el.className = classes.split(' ').map((c) => `${base}__${c}`).join(' ');
    if (attrs) Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    if (text != null) el.textContent = text;
    return el;
  };

  // The opening hours. A week is counted in minutes from Monday 00:00
  const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const DAY = 1440;
  const WEEK = 7 * DAY;
  const minutes = (time) => {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + (m || 0);
  };
  const clock = (n) => {
    const m = ((n % DAY) + DAY) % DAY;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  };
  // "mon-fri 09:00-19:00; sat 10:00-17:00" as the open stretches of three weeks in a row (the one
  // before, this one, the next), joined when they touch: a night that ends the next morning and a
  // place open around the clock read like any other
  const stretches = (text) => {
    const week = new Map();
    (text || '').toLowerCase().split(';').forEach((rule) => {
      const m = rule.trim().match(/^([a-z]{3})(?:\s*-\s*([a-z]{3}))?\b(.*)$/);
      const from = DAYS.indexOf(m?.[1]);
      const to = m?.[2] ? DAYS.indexOf(m[2]) : from;
      if (from < 0 || to < 0) return;
      const ranges = [...m[3].matchAll(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/g)].map(([, a, b]) => [minutes(a), minutes(b)]);
      for (let d = from; ; d = (d + 1) % 7) {
        week.set(d, ranges);
        if (d === to) break;
      }
    });
    const all = [];
    [-WEEK, 0, WEEK].forEach((shift) => week.forEach((ranges, d) => ranges.forEach(([a, b]) => {
      const start = shift + d * DAY + a;
      all.push([start, start + ((b - a + DAY - 1) % DAY) + 1]);
    })));
    all.sort((a, b) => a[0] - b[0]);
    return all.reduce((joined, [a, b]) => {
      const last = joined[joined.length - 1];
      if (last && a <= last[1]) last[1] = Math.max(last[1], b);
      else joined.push([a, b]);
      return joined;
    }, []);
  };
  // The day and the time it is in a time zone ("Europe/Paris"); the visitor's own without one
  const zoned = (zone) => {
    const options = { weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
    try {
      return new Intl.DateTimeFormat('en-GB', { ...options, timeZone: zone || undefined });
    } catch {
      return new Intl.DateTimeFormat('en-GB', options);
    }
  };
  // "tue 14:30", the fixed time of data-now
  const at = (text) => {
    const m = (text || '').trim().toLowerCase().match(/^([a-z]{3})\s+(\d{1,2}:\d{2})$/);
    return m && DAYS.includes(m[1]) ? DAYS.indexOf(m[1]) * DAY + minutes(m[2]) : null;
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
