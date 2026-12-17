// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Places List
// Follows the reading: the place crossing the middle of the screen turns to ink and its line rises
// out of its mask, while a map in dots glides to it and draws the route from the place before. Writes
// each place's local time (its data-tz) and keeps it to the minute; the minute that changes rolls in
// from below. The map is built here, from each place's data-lat and data-lon: without the script the
// list stands alone. The tunable numbers are right under SELECTOR, the words the script writes in
// WORDS (data-text-* on the root), the look in the --kz-places-list-* variables of the CSS.
(() => {
  const SELECTOR = '.kodza-places-list';
  // The reading line, as a share of the screen's height from its top
  const MIDDLE = 0.5;
  // Near the top or the end of the page, the first or last places may never reach that line (a
  // footer right after the list): over this share of the screen's height of scroll, the line slides
  // toward them, so every place gets its turn
  const REACH = 1;
  const ROLL = 450; // ms, a new minute rolling in
  const PITCH = 5; // px for one degree: how close the map is
  const DOT = 1.25; // px, the radius of a dot of land
  const PIN = 3; // px, a place's pin (the place being read grows, in the CSS)
  const RING = 13; // px, the ring that closes in on the place being read
  const ROUTE = 1200; // ms, the route drawn from the place before
  const LIFT = 0.28; // how high the route arcs, as a share of its length
  const READ = 650; // ms, the coordinates and the time rolling to the next place
  const FADE = 400; // ms, the route before fading out
  // What the script writes under the map, set from the page with data-text-<key> on the root
  const WORDS = {
    north: 'N',
    south: 'S',
    east: 'E',
    west: 'W',
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const SVG = 'http://www.w3.org/2000/svg';
  const W = 360 * PITCH;
  const H = 138 * PITCH;
  const spot = (lat, lon) => [(lon + 180) * PITCH, (80 - lat) * PITCH];

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const items = [...root.querySelectorAll('.kodza-places-list__item')];
    const inner = root.querySelector('.kodza-places-list__inner');
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    let degrees = null;
    try {
      degrees = new Intl.NumberFormat(root.dataset.locale || document.documentElement.lang || undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    } catch {
      degrees = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    // Each place's local time, after its address
    const formats = items.map((item) => {
      try {
        return item.dataset.tz ? new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: item.dataset.tz }) : null;
      } catch {
        return null; // an unknown time zone: the place stays, without a time
      }
    });
    const timeAt = (index, now = new Date()) => {
      const parts = Object.fromEntries(formats[index].formatToParts(now).map((part) => [part.type, part.value]));
      return `${parts.hour}:${parts.minute}`;
    };
    const clocks = [];
    items.forEach((item, index) => {
      const meta = item.querySelector('.kodza-places-list__meta');
      if (!meta || !formats[index]) return;
      const time = document.createElement('time');
      time.className = 'kodza-places-list__time';
      meta.append(' ', time); // read as "12 quai de Southampton 14:32"
      clocks.push([index, time]);
    });
    let timer = 0;
    let minute = () => {};
    const tick = () => {
      const now = new Date();
      clocks.forEach(([index, time]) => {
        const text = timeAt(index, now);
        if (time.textContent === text) return;
        const first = !time.textContent;
        time.textContent = text;
        time.dateTime = text;
        if (!first && !still) {
          time.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: ROLL * pace, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
        }
      });
      minute(now);
      timer = setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
    };
    signal.addEventListener('abort', () => clearTimeout(timer));

    // The map: the whole world drawn once, in dots, and a window sliding over it. Only the places
    // that say where they are get a pin; with none, there is no map.
    const places = items.map((item) => {
      const lat = parseFloat(item.dataset.lat);
      const lon = parseFloat(item.dataset.lon);
      return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
    });
    let show = () => {};
    let recentre = () => {};
    if (inner && places.some(Boolean)) {
      const aside = document.createElement('div');
      aside.className = 'kodza-places-list__aside';
      aside.setAttribute('aria-hidden', 'true'); // the list says it all: the map is there to be seen
      aside.innerHTML = '<figure class="kodza-places-list__map"><div class="kodza-places-list__window"><div class="kodza-places-list__world"><canvas class="kodza-places-list__land"></canvas></div><i class="kodza-places-list__corner"></i><i class="kodza-places-list__corner"></i><i class="kodza-places-list__corner"></i><i class="kodza-places-list__corner"></i></div><figcaption class="kodza-places-list__read"><span class="kodza-places-list__roll"></span><span class="kodza-places-list__roll"></span></figcaption></figure>';
      // Before the places: on a phone the map sticks above them (on a computer the grid sets it aside)
      const list = inner.querySelector('.kodza-places-list__items');
      inner.insertBefore(aside, list && list.parentNode === inner ? list : null);
      signal.addEventListener('abort', () => aside.remove());
      const lens = aside.querySelector('.kodza-places-list__window');
      const world = aside.querySelector('.kodza-places-list__world');
      const canvas = aside.querySelector('canvas');
      const [where, clock] = aside.querySelectorAll('.kodza-places-list__roll');
      world.style.width = `${W}px`;
      world.style.height = `${H}px`;

      if (!LAND) decode();
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = W * ratio;
      canvas.height = H * ratio;
      const pen = canvas.getContext('2d');
      if (pen) {
        pen.scale(ratio, ratio);
        pen.fillStyle = getComputedStyle(canvas).color;
        pen.beginPath();
        for (let row = 0; row < 138; row++) {
          for (let col = 0; col < 360; col++) {
            if (!LAND[row * 360 + col]) continue;
            const x = (col + 0.5) * PITCH;
            const y = (row + 0.5) * PITCH;
            pen.moveTo(x + DOT, y);
            pen.arc(x, y, DOT, 0, Math.PI * 2);
          }
        }
        pen.fill();
      }

      const marks = document.createElementNS(SVG, 'svg');
      marks.setAttribute('class', 'kodza-places-list__marks');
      marks.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const routes = document.createElementNS(SVG, 'g');
      marks.append(routes);
      const make = (name, attrs) => {
        const el = document.createElementNS(SVG, name);
        Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
        return el;
      };
      const pins = places.map((place, index) => {
        if (!place) return null;
        const [x, y] = spot(place.lat, place.lon);
        const ring = make('circle', { class: 'kodza-places-list__ring', cx: x, cy: y, r: RING });
        const pin = make('circle', { class: 'kodza-places-list__pin', cx: x, cy: y, r: PIN });
        const tag = make('text', { class: 'kodza-places-list__tag', x: x + RING - 1, y: y - RING + 1 });
        tag.textContent = items[index].querySelector('.kodza-places-list__name')?.textContent.trim() || '';
        marks.append(ring, pin, tag);
        return [ring, pin, tag];
      });
      world.append(marks);

      // A rolling line under the map: the old text leaves upward, the new one comes from below
      // (the other way when reading back up)
      const roll = (el, text, dir) => {
        if (el.dataset.value === text) return;
        const first = el.dataset.value === undefined;
        el.dataset.value = text;
        const next = document.createElement('span');
        next.textContent = text;
        if (first || still) {
          el.replaceChildren(next);
          return;
        }
        while (el.children.length > 1) el.firstElementChild.remove();
        const old = el.firstElementChild;
        el.append(next);
        const timing = { duration: READ * pace, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
        if (old) {
          old.animate([{ transform: 'none' }, { transform: `translateY(${-105 * dir}%)` }], { ...timing, fill: 'forwards' })
            .finished.then(() => old.remove(), () => {});
        }
        next.animate([{ transform: `translateY(${105 * dir}%)` }, { transform: 'none' }], timing);
      };
      const coordinates = ({ lat, lon }) =>
        `${degrees.format(Math.abs(lat))}° ${word(lat < 0 ? 'south' : 'north')}  ${degrees.format(Math.abs(lon))}° ${word(lon < 0 ? 'west' : 'east')}`;

      // The place under the crosshair. clientWidth is the window's laid-out size: a parent scaled by
      // a transform (a preview, a theme) does not shift it.
      let shown = -1;
      const aim = (index, glide) => {
        const [x, y] = spot(places[index].lat, places[index].lon);
        world.classList.toggle('is-gliding', glide && !still);
        world.style.transform = `translate(${lens.clientWidth / 2 - x}px, ${lens.clientHeight / 2 - y}px)`;
      };
      const leg = (from, to) => {
        [...routes.children].forEach((old) => {
          if (still) old.remove();
          else old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE * pace, fill: 'forwards' }).finished.then(() => old.remove(), () => {});
        });
        if (still) return;
        const [x1, y1] = spot(places[from].lat, places[from].lon);
        const [x2, y2] = spot(places[to].lat, places[to].lon);
        const lift = Math.hypot(x2 - x1, y2 - y1) * LIFT;
        const path = make('path', { class: 'kodza-places-list__route', d: `M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 - lift} ${x2} ${y2}` });
        routes.append(path);
        const length = path.getTotalLength();
        path.style.strokeDasharray = `${length}`;
        path.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], { duration: ROUTE * pace, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' });
      };
      show = (index) => {
        if (index === shown || !places[index]) return;
        const dir = shown < 0 || index > shown ? 1 : -1;
        if (shown >= 0) leg(shown, index);
        aim(index, shown >= 0);
        shown = index;
        pins.forEach((set, i) => set?.forEach((el) => el.classList.toggle('is-current', i === index)));
        roll(where, coordinates(places[index]), dir);
        roll(clock, formats[index] ? timeAt(index) : '', dir);
      };
      recentre = () => {
        if (shown >= 0) aim(shown, false);
      };
      minute = (now) => {
        if (shown >= 0 && formats[shown]) roll(clock, timeAt(shown, now), 1);
      };
      show(places.findIndex(Boolean));
      window.addEventListener('resize', recentre, { signal });
    }
    if (clocks.length || places.some(Boolean)) tick();

    if (!items.length) return;

    // The place crossing the middle of the screen; between two places, or past the list, none.
    // Measured on scroll rather than observed: an observer's margins follow the top window, so in
    // a frame (a preview, an embed) its middle would not be the frame's.
    let frameId = 0;
    let scroller = document.scrollingElement || document.documentElement;
    const centre = (item) => {
      const box = item.getBoundingClientRect();
      return (box.top + box.bottom) / 2;
    };
    const read = () => {
      frameId = 0;
      const view = window.innerHeight;
      const reach = view * REACH;
      const mid = view * MIDDLE;
      const above = scroller.scrollTop;
      const travel = Math.max(above, scroller.scrollHeight - scroller.clientHeight);
      // In page coordinates, where the line stands at the very top and at the very end: on the
      // first and last places when the page cannot bring them to the middle
      const start = Math.min(mid, centre(items[0]) + above);
      const end = Math.max(travel + mid, centre(items[items.length - 1]) + above);
      let line;
      // A page that scrolls less than the reach shares its scroll between both ends: at the top the
      // first place is read, whatever the length of the page
      if (travel < reach) line = travel ? start + ((end - start) * above) / travel : start;
      else line = above + mid + (start - mid) * Math.max(0, 1 - above / reach) + (end - travel - mid) * Math.max(0, 1 - (travel - above) / reach);
      line -= above;
      const current = items.find((item) => {
        const box = item.getBoundingClientRect();
        return box.top <= line && box.bottom > line;
      });
      items.forEach((item) => item.classList.toggle('is-current', item === current));
      // Above the list or past it, the map waits on the nearest place
      if (current) show(items.indexOf(current));
      else if (line < items[0].getBoundingClientRect().top) show(places.findIndex(Boolean));
      else if (line >= items[items.length - 1].getBoundingClientRect().bottom) show(places.findLastIndex(Boolean));
    };
    const ask = () => {
      if (!frameId) frameId = requestAnimationFrame(read);
    };
    // Captured on the document: a theme that scrolls inside a wrapper is read too, and becomes the
    // scroller whose ends are measured
    const scrolled = (event) => {
      const target = event.target;
      if (target === document) scroller = document.scrollingElement || document.documentElement;
      else if (target.contains?.(root)) scroller = target;
      ask();
    };
    document.addEventListener('scroll', scrolled, { capture: true, passive: true, signal });
    window.addEventListener('resize', ask, { signal });
    read();
    // With no motion asked, every place stays in ink and the map only cuts from place to place
    if (!still) root.classList.add('is-reading');
    // Transitions only once the first state is drawn, so nothing slides in on load
    const frame = still ? 0 : requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-live')));
    signal.addEventListener('abort', () => {
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(frame);
      root.classList.remove('is-reading', 'is-live');
      items.forEach((item) => item.classList.remove('is-current'));
    });
  }

  // The land, one cell per degree from 80 N down to 58 S (Natural Earth, public domain, by way of
  // world-atlas): 360 x 138 cells, west to east from 180 W, north to south. Written as runs that
  // alternate sea and land, sea first; each run is a number in base-64 digits, five bits a digit,
  // low bits first, the sixth bit saying that another digit follows.
  const MASK = [
    '0CXHvBePjCH0EBGFCCDRD1BgBHDBtCFoEDDCXKH0BhBEDCwCClEFBBFCHDBGCKJyBzCFfNjELEECCBNVnBtCHZZXICB5CCIC',
    'QBDKYlBrCEbZ9DIKBEEBFCDBDBEVjBrCDYmBEEOC8CQBDDFBDDJBEVhBqCENEIwBKIhBC1BFBOFGEQThBpCFMEBCB1BDBGLx',
    'BMfQFFDUOeBCtBHlBGB2ClBYEPDQCDBEGEEKNCBcqBObDE9CJEHBM1BGDHBDGCFGHQYsBWOCDKCFBtDMsCBGECCJKVvBbDCC',
    'ZCuDBDGBCvCJMJSwBUCGDcBrDBHExCBBLGDCKNRJaKDKFsEFCHEBpCCEENNLSIZLDLCuEKCHnCEDCBJHNLVCaMC9EQpCICEC',
    'GDRHxBMD-EPoCQGXGwBMEpEBDCJWRC0BQJXDwBNEmEGJbJBCKtBRJDClCNGjEFEmBEQtBPKBE6BBKDCGH1DSDoBCCCSqBPP4',
    'BEOFFBB0DRGlBCZtBLQ3BDLDBEF1DSHiBDcvBHS3BDKCBDH0DSHjCxBDWwBDCDJDBBD5DTFiCBCwBDXuBECEGnEBBNEnCwBC',
    'XuBDCHCrENCqCwBBXzBGCqEBBNCqClCBCzBDDsEBC5C8BDCEE0BuECC7CBB2BBDGGxBwECB9C7BGGyBuEDB9C8BDB6BhBBEC',
    'MD1CEB9CgC7BfDDBLF0CjD5BBD-BOCOJJE1CGB9C2BEB4BQDECMMID0CGE7C1B-BMGBBEDKNHEvCJE8C1B-BMJEDJEFEIFsC',
    'KB_CyBhCKHCFDBFCYDkCBHLC-CyBhCJICGBDDDYDiCCCCDMC_CwBiCJQBEDCXFgCHDLCgDvBjCIOCGCEXEhCBCEDJDhDuBmC',
    'BGKLBGCB5CFEGFiDtBmCBDNWBC0CGDEIjDrBmCSZ0CHBDHoDnBnCTY2CJEtDlBnCYFDM2CJCvDkBnCaEHDBD4CIBxDBCgBnC',
    'kE7DBBTBEGCnC6BCoC8DBBQNClC9BCnC7DDBOODjCvBBODlC-DBCNPCiCwBCOEBC_BgEBCMQBhCyBCPDBD8BhECCKzCyBCPC',
    'DK0BCB_DCCJyC0BCVJxBDCkEIOBBE9B1BDVJuBFBmEIICIC8B2BCULSEQBDuEJGEJE5B2BDSPOFPhDByBJFEOD2B1BERPMIN',
    'DCxEJBGKBEECByB2BDQQLKMDB0EOoC3BDNSKLNNCrELnC4BEKUJMOMCxEJjC5BDJWGSLLCyEJiC6BCHYGSLLC0EHiC7BBEcF',
    'SLMD1EEiC8BgBFSCCHlFCLE1B7BGCYFTBDGNBCB0EDHKCBBBuBiCZESBFELBCC4ECCBDEBKvBhCZDBBRCFBMB-EDBTvB_BbB',
    'CBRCXD5EBCTuB_BeCRCVBBD7EUvB8BfCSCOCGC8EZrBKFsBzBDMEkFZsBBNqBwBCCEKEkFb8BmByBCCCKFjFc9BkB0BCCCHH',
    'jFd7BkB2BFFJJB4Ee7BiB4BEGJCEDC2EhB5BhB6BEFJOByEkB2BhB7BEFHCDJDxEmB1Bf8BFEHCDKCCFqEqByBd-BEICDBBB',
    'EBBCDLnEsBwBd_BDNCBBMKHB-DuBvBbhCCQBPIDD_DuBvBbjCDdKHB8DtBwBakCGZJmEsBwBarCBCCBBECLBBDDClEsBwBbv',
    'CBEBWDkEqBxBbyHpBzBb7CBJBsEnBzBcIBxCGFBtElBzBdHCwCGFDsElBzBdHCrCDBHFEsEkBzBcGEqCMFEuEiBzBcEGqCOD',
    'FVBLBsDhBzBaGGoCYgBBvDe0BYIFpCYwEe1BWJFoCbuEe1BWJFlCfPB9Dd3BVIFjCiBQB8Dc4BWHFiClBrEZ7BWIEiClBqEY',
    '9BVJDiCnBpEX_BSMBkCnBoEX_BSxCnBoEX_BSxCnBoEWhCQyCoBmEWjCO0CmBnEWjCO0CmBnEVlCM2ClBnEUmCL3CKISoETn',
    'CJ4CJLCBOoESpCC_CDQBBOoEQjGNWBxDQlGKYBvDRlGKZBuDQoGCBCcDsDMsHDtDMtHCtDJyGDYCBBuDKxGDXDxDIzGBXDxD',
    'JpHExDIqHEyDIrHCzDJ-KJ_KIpEB3GGiLGID3KGjLGkLGlLBoe',
  ].join('');
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let LAND = null; // decoded once, for every map on the page

  const decode = () => {
    LAND = new Uint8Array(360 * 138);
    for (let i = 0, at = 0, on = 0; i < MASK.length; on ^= 1) {
      let v = 0;
      let shift = 0;
      let d;
      do {
        d = ABC.indexOf(MASK[i++]);
        v |= (d & 31) << shift;
        shift += 5;
      } while (d & 32);
      if (on) LAND.fill(1, at, at + v);
      at += v;
    }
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
