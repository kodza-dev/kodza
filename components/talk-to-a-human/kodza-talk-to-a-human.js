// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Talk to a Human
// Works out, at the person's own time, whether she's there: her week is read from data-hours
// ("mon-thu 09:00-12:30, 14:00-18:30; fri 09:00-13:00", a later rule replaces an earlier one for
// its days) and her time zone from data-timezone (an IANA name such as Europe/Paris). The status
// then reads "Available now · replies within 2 h" (data-reply) or "Away · back Mon 09:00", her
// local time sits after her role, and both are written again on the minute: a change rolls the
// words. A click on her address copies it ("Copy" rolls to "Copied", then back) and fires
// "kodza:copy" with { text, ok }. The words are the root's data-text-available, -here, -away,
// -copy, -copied and -failed, with {reply} and {when} in them; day names follow the page's lang.
// data-now ("tue 22:35") pins her clock, to check a schedule before it goes live.
(() => {
  const SELECTOR = '.kodza-talk-to-a-human';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const WORDS = {
    available: 'Available now · replies within {reply}', // with data-reply
    here: 'Available now', // without it
    away: 'Away · back {when}',
    copy: 'Copy',
    copied: 'Copied',
    failed: "Can't copy here",
  };
  const ROLL = 600; // ms, the status and the clock rolling to new words
  const ROLL_COPY = 450; // ms, "Copy" rolling to "Copied"
  const COPIED_FOR = 2400; // ms "Copied" stays (a time to read, not motion: the pace leaves it)
  const FAILED_FOR = 4000; // ms "Can't copy here" stays
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const ICONS = {
    copy: '<rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 3.5v-.5A1.5 1.5 0 0 0 9 1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5" />',
    tick: '<path d="M3 8.5l3.2 3L13 4.5" />',
  };

  const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const DAY = 1440; // minutes
  const WEEK = 7 * DAY;
  const minutes = (time) => {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + (m || 0);
  };
  const clock = (n) => {
    const m = ((n % DAY) + DAY) % DAY;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  };

  // The stretches she's there over three weeks running (the one before and the one after catch
  // the nights across Sunday), in minutes from this Monday 00:00, joined where one runs into the next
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

  // Her time: the visitor's own when data-timezone is missing or unknown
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

  async function writeText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
      document.body.append(area);
      area.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch {}
      area.remove();
      return ok;
    }
  }

  // A line of words, with an icon in front if it has one
  const line = (text, icon) => {
    const span = document.createElement('span');
    span.textContent = text;
    span.dataset.icon = icon || '';
    if (icon) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 16 16');
      svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = ICONS[icon];
      span.prepend(svg);
    }
    return span;
  };

  // The old words rise out of their window as the new ones come from below, and the window's
  // width goes from one to the other. A change that lands mid-roll drops the words already
  // leaving, and the old ones leave from where they stand
  const roll = (box, next, moving, duration) => {
    const old = box.lastElementChild;
    const from = box.offsetWidth;
    [...box.children].forEach((el) => el !== old && el.remove());
    box.append(next);
    if (!old) return;
    const pace = paceOf(box);
    if (!moving || reduceMotion || !pace) return old.remove();
    const y = new DOMMatrixReadOnly(getComputedStyle(old).transform).m42;
    old.getAnimations().forEach((a) => a.cancel());
    old.classList.add('is-leaving');
    old.setAttribute('aria-hidden', 'true');
    const timing = { duration: duration * pace, easing: EASE };
    old.animate([{ transform: `translateY(${y}px)` }, { transform: 'translateY(-110%)' }], { ...timing, fill: 'forwards' }).finished.then(() => old.remove(), () => {});
    next.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], timing);
    box.getAnimations().forEach((a) => a.cancel());
    box.animate([{ width: `${from}px` }, { width: `${box.offsetWidth}px` }], { ...timing, duration: duration * 0.7 * pace });
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const q = (s) => root.querySelector(s);
    const words = (key) => {
      const name = `text${key[0].toUpperCase()}${key.slice(1)}`;
      return root.dataset[name] || WORDS[key];
    };

    // ---------- Is she there, and what time is it where she is ----------
    const now = q('.kodza-talk-to-a-human__now');
    const time = q('.kodza-talk-to-a-human__clock');
    const lang = root.closest('[lang]')?.lang || undefined;
    let dayName;
    try {
      dayName = new Intl.DateTimeFormat(lang, { weekday: 'short', timeZone: 'UTC' });
    } catch {
      dayName = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });
    }
    const day = (n) => dayName.format(new Date(Date.UTC(2024, 0, 1 + Math.floor((((n % WEEK) + WEEK) % WEEK) / DAY))));

    // The clock rolls in its own window, after the role's "·"
    const face = document.createElement('span');
    face.className = 'kodza-talk-to-a-human__time';
    let open = [];
    let format = null;
    let shown = '';
    const read = () => {
      open = stretches(root.dataset.hours);
      format = zoned(root.dataset.timezone);
    };
    const minute = () => {
      const pinned = at(root.dataset.now);
      if (pinned !== null) return pinned;
      const parts = Object.fromEntries(format.formatToParts(new Date()).map((p) => [p.type, p.value]));
      return DAYS.indexOf(parts.weekday.toLowerCase()) * DAY + minutes(`${parts.hour}:${parts.minute}`);
    };

    const update = (moving) => {
      const t = minute();
      if (time && root.dataset.timezone) {
        if (!face.isConnected) time.replaceChildren(face);
        if (face.lastElementChild?.textContent !== clock(t)) roll(face, line(clock(t)), moving, ROLL);
      } else if (time) {
        time.replaceChildren();
      }
      if (!now || !open.length) return;
      const current = open.find(([a, b]) => a <= t && t < b);
      const next = open.find(([a]) => a > t);
      root.classList.toggle('is-available', Boolean(current));
      root.classList.toggle('is-away', !current);
      let text;
      if (current) {
        text = root.dataset.reply ? words('available').replace(/\{reply\}/g, root.dataset.reply) : words('here');
      } else {
        const today = Math.floor(next[0] / DAY) === Math.floor(t / DAY);
        text = words('away').replace(/\{when\}/g, today ? clock(next[0]) : `${day(next[0])} ${clock(next[0])}`);
      }
      if (text === shown) return;
      shown = text;
      roll(now, line(text), moving, ROLL);
    };

    // The words as written stay for a first paint without the script; they're replaced at once
    if (now && root.dataset.hours) now.replaceChildren();
    read();
    update(false);

    // Every minute on the minute, and at once when the tab comes back or the hours change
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
    watch.observe(root, { attributes: true, attributeFilter: ['data-hours', 'data-timezone', 'data-now', 'data-reply'] });
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      watch.disconnect();
    });

    // ---------- Her address, copied on a click ----------
    const email = q('.kodza-talk-to-a-human__email');
    const said = q('.kodza-talk-to-a-human__said');
    if (email && said) {
      said.replaceChildren(line(words('copy'), 'copy'));
      let back = 0;
      email.addEventListener('click', async () => {
        const value = email.dataset.copy || q('.kodza-talk-to-a-human__address')?.textContent.trim() || '';
        const ok = await writeText(value);
        if (signal.aborted) return;
        clearTimeout(back);
        root.classList.toggle('is-copied', ok);
        roll(said, line(words(ok ? 'copied' : 'failed'), ok ? 'tick' : ''), true, ROLL_COPY);
        root.dispatchEvent(new CustomEvent('kodza:copy', { bubbles: true, detail: { text: value, ok } }));
        back = setTimeout(() => {
          root.classList.remove('is-copied');
          roll(said, line(words('copy'), 'copy'), true, ROLL_COPY);
        }, ok ? COPIED_FOR : FAILED_FOR);
      }, { signal });
      signal.addEventListener('abort', () => clearTimeout(back));
    }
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
