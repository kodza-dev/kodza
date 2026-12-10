// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Search Overlay
// The magnifier (or the / key, for the first one of the page) drops a curtain over the screen
// and focuses the field. Empty, it shows the rows marked data-popular; as you type, the rows whose
// title, subtitle or data-tags hold the words stay, sorted in their groups, and each new one rises
// from behind its mask. Arrow keys glide the highlight, Enter opens the row, Escape or the close
// button lift the curtain and give the focus back to the magnifier.
// Results from a server: data-source on the root, an address where {query} stands for the words,
// answering a JSON array. Each item gives title (or title.rendered), url (or link) and, if it
// has them, group (or subtype / type), subtitle, image and aside. The WordPress REST API answers
// that already: data-source="/wp-json/wp/v2/search?search={query}&per_page=8".
// Picking a row fires "kodza:search" (cancelable, detail { href, title, query, row }) and, unless
// it is cancelled, follows the link. With no row to open, Enter sends the form: the site's own
// search page (?s=, the WordPress search), which is also what happens without the script.
// Settings: the --kz-search-overlay-* variables in the CSS, the words in data-text-* on the root
// (each key of WORDS below, {n} and {query} standing for the count and the words) and the
// durations below.
(() => {
  const SELECTOR = '.kodza-search-overlay';
  const CURTAIN_IN = 700; // the curtain coming down (ms)
  const CURTAIN_OUT = 600; // and going back up
  const DRIFT = 40; // the content follows the curtain from this far above (px)
  const RISE = 600; // a new row rising from behind its mask, ROW_STEP after the one above
  const ROW_STEP = 40;
  const ROLL = 450; // the count rolling to its new words
  const GLIDE = 450; // a row that stays glides to its new place
  const LEAVE = 300; // a row that goes sinks back behind its mask, upwards
  const MAKE_WAY = 140; // the rows that stay wait this long, so the ones going are gone before they pass
  const TYPING = 90; // pause in the typing before the rows update (ms, a wait, not motion)
  const ASKING = 220; // pause before asking data-source (ms, a wait)
  const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
  const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const WORDS = {
    popular: 'Popular',
    results: '{n} results',
    result: '1 result',
    none: 'No results',
    searching: 'Searching…',
    empty: 'Nothing for “{query}”. Press Enter to search the whole site.',
    failed: 'The search did not answer. Press Enter to search the whole site.',
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  // The page behind stays put while it is open: a wheel or a swipe only scrolls what can
  // scroll inside, under the pointer. Listening only while open costs nothing the rest of the time.
  const holdPage = (layer, signal) => {
    const inside = (target, x, y, dy) => {
      for (let el = target; el instanceof Element && layer.contains(el); el = el.parentElement) {
        const box = el.getBoundingClientRect();
        if (x < box.left || x > box.right || y < box.top || y > box.bottom) continue;
        if (!/(auto|scroll)/.test(getComputedStyle(el).overflowY) || el.scrollHeight <= el.clientHeight + 1) continue;
        if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
      }
      return false;
    };
    let last = 0;
    const wheel = (event) => !inside(event.target, event.clientX, event.clientY, event.deltaY) && event.preventDefault();
    const touchstart = (event) => (last = event.touches[0].clientY);
    const touchmove = (event) => {
      const touch = event.touches[0];
      const dy = last - touch.clientY;
      last = touch.clientY;
      if (!inside(event.target, touch.clientX, touch.clientY, dy)) event.preventDefault();
    };
    const hold = (on) => {
      const method = on ? 'addEventListener' : 'removeEventListener';
      document[method]('wheel', wheel, { passive: false });
      document[method]('touchstart', touchstart, { passive: true });
      document[method]('touchmove', touchmove, { passive: false });
    };
    const observer = new MutationObserver(() => hold(layer.open));
    observer.observe(layer, { attributes: true, attributeFilter: ['open'] });
    // Stopped while open: the page is let go
    signal.addEventListener('abort', () => {
      observer.disconnect();
      hold(false);
    });
  };
  const PART = 'kodza-search-overlay__';
  const make = (tag, part, text) => {
    const el = document.createElement(tag);
    if (part) el.className = PART + part;
    if (text) el.textContent = text;
    return el;
  };
  // A title with the searched words underlined
  const marked = (text, query) => {
    const at = query ? text.toLowerCase().indexOf(query) : -1;
    if (at < 0) return [text];
    return [text.slice(0, at), make('mark', '', text.slice(at, at + query.length)), text.slice(at + query.length)];
  };
  const plain = (html) => new DOMParser().parseFromString(String(html ?? ''), 'text/html').body.textContent.trim();
  let uid = 0;
  let slashTaken = false;

  // One instance. Everything it starts is tied to `signal`, so kodza:destroy stops it all
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const trigger = root.querySelector(`.${PART}open`);
    const dialog = root.querySelector(`.${PART}dialog`);
    const inner = root.querySelector(`.${PART}inner`) || dialog;
    const form = root.querySelector(`.${PART}form`);
    const input = root.querySelector(`.${PART}input`);
    const meta = root.querySelector(`.${PART}meta`);
    const results = root.querySelector(`.${PART}results`);
    const list = root.querySelector(`.${PART}list`);
    const empty = root.querySelector(`.${PART}empty`);
    if (!trigger || !dialog || !input || !list || !results) return;
    holdPage(dialog, signal);
    const source = root.dataset.source;
    const prefix = `kodza-search-${++uid}`;
    list.id = `${prefix}-list`;
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-controls', list.id);
    input.setAttribute('aria-autocomplete', 'list');

    const groups = [...list.querySelectorAll(`.${PART}group`)];
    const declared = [...list.querySelectorAll(`.${PART}row`)];
    const hasPopular = declared.some((row) => row.hasAttribute('data-popular'));
    const titleOf = (row) => row.querySelector(`.${PART}title`);
    const titles = new Map(declared.map((row) => [row, titleOf(row)?.textContent.trim() || '']));
    const haystack = new Map(declared.map((row) => [row, [row.textContent, row.dataset.tags || ''].join(' ').replace(/\s+/g, ' ').toLowerCase()]));
    let rowCount = 0;
    const prepare = (row, key) => {
      row.id = `${prefix}-row-${rowCount++}`;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', 'false');
      row.tabIndex = -1;
      row.kodzaKey = key;
    };
    declared.forEach((row) => prepare(row, row));

    const highlight = make('span', 'highlight');
    highlight.setAttribute('aria-hidden', 'true');
    list.prepend(highlight);
    if (meta) meta.replaceChildren(make('span', 'meta-text', meta.textContent.trim() || word('popular')));

    let rows = [];
    let active = null;
    let seen = new Set(); // what was on screen before this update: it does not rise again
    let remote = []; // the groups built from data-source
    let request = null;
    let typing = 0;
    let closing = null;

    const roll = (text) => {
      const prev = meta?.lastElementChild;
      if (!prev || prev.textContent === text) return;
      const next = make('span', 'meta-text', text);
      meta.append(next);
      if (still || !dialog.open) return prev.remove();
      prev.setAttribute('aria-hidden', 'true');
      const timing = { duration: ROLL * pace, easing: EASE };
      prev.animate([{ transform: 'none' }, { transform: 'translateY(-105%)' }], { ...timing, fill: 'forwards' }).finished.then(() => prev.remove(), () => {});
      next.animate([{ transform: 'translateY(105%)' }, { transform: 'none' }], timing);
    };

    const activate = (row, scroll = true) => {
      rows.forEach((other) => other.setAttribute('aria-selected', String(other === row)));
      active = row;
      if (!row) {
        input.removeAttribute('aria-activedescendant');
        return list.style.setProperty('--kz-hl-on', 0);
      }
      input.setAttribute('aria-activedescendant', row.id);
      list.style.setProperty('--kz-hl-y', `${row.offsetTop}px`);
      list.style.setProperty('--kz-hl-h', `${row.offsetHeight}px`);
      list.style.setProperty('--kz-hl-on', 1);
      if (!scroll) return;
      const top = list.offsetTop + row.offsetTop;
      const bottom = top + row.offsetHeight;
      if (top < results.scrollTop + 24) results.scrollTop = top - 24;
      else if (bottom > results.scrollTop + results.clientHeight - 24) results.scrollTop = bottom - results.clientHeight + 24;
    };

    // The rows on screen settle: the new ones rise, the count rolls, the first one is lit
    const settle = (query, failed, delay = 0) => {
      rows = [...list.querySelectorAll(`.${PART}row`)].filter((row) => !row.closest('[hidden]'));
      const now = new Set();
      let n = 0;
      rows.forEach((row) => {
        now.add(row.kodzaKey);
        if (still || seen.has(row.kodzaKey)) return;
        row.firstElementChild?.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], {
          duration: RISE * pace,
          delay: delay + Math.min(n++, 8) * ROW_STEP * pace,
          easing: OUT,
          fill: 'backwards',
        });
      });
      [...list.querySelectorAll(`.${PART}heading`)].forEach((heading) => {
        const key = heading.parentElement;
        if (heading.closest('[hidden]') || list.classList.contains('is-popular')) return;
        now.add(key);
        if (!still && !seen.has(key)) heading.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 400 * pace, delay, easing: OUT, fill: 'backwards' });
      });
      if (empty) {
        const wasHidden = empty.hidden;
        empty.hidden = Boolean(rows.length) || !query;
        if (!empty.hidden) {
          empty.textContent = word(failed ? 'failed' : 'empty').replace('{query}', query);
          if (wasHidden && !still) empty.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 500 * pace, easing: OUT });
        }
      }
      seen = now;
      if (!query) roll(word('popular'));
      else if (failed) roll(word('none'));
      else roll(rows.length === 1 ? word('result') : rows.length ? word('results').replace('{n}', rows.length) : word('none'));
      activate(rows[0] || null);
    };

    // Where each row and heading stands before the list changes, to move from there after
    const snap = () => {
      if (still || !dialog.open) return null;
      const places = new Map();
      list.querySelectorAll(`.${PART}row, .${PART}heading`).forEach((el) => {
        if (!el.getClientRects().length) return;
        places.set(el.kodzaKey ?? el, { el, top: el.offsetTop, left: el.offsetLeft, width: el.offsetWidth, height: el.offsetHeight });
      });
      return places;
    };

    // The rows that stay glide to their new place; the ones that go leave a copy that sinks out
    const morph = (before) => {
      if (!before) return;
      const kept = new Set();
      const arriving = [];
      const glides = [];
      list.querySelectorAll(`.${PART}row, .${PART}heading`).forEach((el) => {
        if (!el.getClientRects().length) return;
        const was = before.get(el.kodzaKey ?? el);
        if (!was) return arriving.push(el);
        kept.add(was);
        const dy = was.top - el.offsetTop;
        if (Math.abs(dy) > 0.5) glides.push([el, dy]);
      });
      const wait = before.size > kept.size ? MAKE_WAY * pace : 0;
      glides.forEach(([el, dy]) => el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: GLIDE * pace, delay: wait, easing: OUT, fill: 'backwards' }));
      // New rows rise once the rows passing through their place are nearly there
      if (glides.length) {
        const later = wait + GLIDE * 0.5 * pace;
        arriving.forEach((el) => (el.classList.contains(`${PART}row`) ? el.firstElementChild : el)?.getAnimations().forEach((animation) => {
          animation.effect.updateTiming({ delay: animation.effect.getTiming().delay + later });
        }));
      }
      before.forEach((was) => {
        if (kept.has(was)) return;
        const ghost = was.el.cloneNode(true);
        ghost.hidden = false;
        ['id', 'role', 'aria-selected', 'tabindex', 'href'].forEach((name) => ghost.removeAttribute(name));
        ghost.setAttribute('aria-hidden', 'true');
        ghost.inert = true;
        Object.assign(ghost.style, { position: 'absolute', top: `${was.top}px`, left: `${was.left}px`, width: `${was.width}px`, height: `${was.height}px`, margin: '0', pointerEvents: 'none' });
        list.append(ghost);
        const timing = { duration: LEAVE * pace, easing: EASE, fill: 'forwards' };
        const inside = ghost.classList.contains(`${PART}row`) ? ghost.firstElementChild : ghost;
        inside?.animate([{ transform: 'none' }, { transform: 'translateY(-100%)' }], timing);
        ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: LEAVE * 0.6 * pace, easing: OUT, fill: 'forwards' }).finished.then(() => ghost.remove(), () => ghost.remove());
        signal.addEventListener('abort', () => ghost.remove(), { once: true });
      });
    };

    const clearRemote = () => {
      remote.forEach((group) => group.remove());
      remote = [];
    };

    // The rows declared in the page, kept or hidden
    const filter = (query) => {
      clearRemote();
      list.classList.toggle('is-popular', !query);
      declared.forEach((row) => {
        const hit = query ? haystack.get(row).includes(query) : !hasPopular || row.hasAttribute('data-popular');
        row.hidden = !hit;
        const title = titleOf(row);
        if (title) title.replaceChildren(...marked(titles.get(row), hit ? query : ''));
      });
      groups.forEach((group) => (group.hidden = !group.querySelector(`.${PART}row:not([hidden])`)));
    };

    // The rows a server sent, built like the declared ones
    const build = (items, query) => {
      clearRemote();
      list.classList.remove('is-popular');
      groups.forEach((group) => (group.hidden = true));
      const byGroup = new Map();
      items.forEach((item) => {
        const url = item.url || item.link;
        const title = plain(item.title?.rendered ?? item.title);
        if (!url || !title) return;
        const name = String(item.group || item.subtype || item.type || '');
        if (!byGroup.has(name)) byGroup.set(name, []);
        byGroup.get(name).push({ url, title, item });
      });
      byGroup.forEach((entries, name) => {
        const group = make('div', 'group');
        group.setAttribute('role', 'group');
        if (name) {
          const label = name[0].toUpperCase() + name.slice(1);
          group.setAttribute('aria-label', label);
          group.append(Object.assign(make('p', 'heading', label), { ariaHidden: 'true' }));
        }
        entries.forEach(({ url, title, item }) => {
          const row = make('a', 'row');
          row.href = url;
          const line = make('span', 'line');
          if (item.image) line.append(Object.assign(make('img', 'thumb'), { src: item.image, alt: '', width: 56, height: 42, loading: 'lazy' }));
          const text = make('span', 'text');
          const b = make('b', 'title');
          b.append(...marked(title, query));
          text.append(b);
          if (item.subtitle) text.append(make('small', 'sub', plain(item.subtitle)));
          line.append(text);
          if (item.aside) line.append(make('span', 'aside', plain(item.aside)));
          row.append(line);
          prepare(row, `url ${url}`);
          group.append(row);
        });
        list.append(group);
        remote.push(group);
      });
    };

    const ask = (query) => {
      request?.abort();
      request = new AbortController();
      const mine = request;
      roll(word('searching'));
      fetch(source.replace('{query}', encodeURIComponent(query)), { signal: mine.signal, headers: { Accept: 'application/json' } })
        .then((response) => (response.ok ? response.json() : Promise.reject(new Error(response.status))))
        .then((data) => {
          if (mine !== request) return;
          const before = snap();
          build(Array.isArray(data) ? data : data.results || data.items || [], query);
          settle(query, false);
          morph(before);
        })
        .catch((error) => {
          if (mine !== request || error.name === 'AbortError') return;
          const before = snap();
          clearRemote();
          groups.forEach((group) => (group.hidden = true));
          settle(query, true);
          morph(before);
        });
    };
    signal.addEventListener('abort', () => request?.abort(), { once: true });

    const update = (delay = 0) => {
      const query = input.value.trim().toLowerCase();
      request?.abort();
      request = null;
      if (source && query) return ask(query);
      const before = snap();
      filter(query);
      settle(query, false, delay);
      morph(before);
    };

    const open = () => {
      if (closing) {
        closing.forEach((animation) => animation.cancel());
        closing = null;
      } else if (dialog.open) return;
      else {
        input.value = '';
        seen = new Set();
        dialog.showModal();
        results.scrollTop = 0;
        update(still ? 0 : CURTAIN_IN * 0.3 * pace);
      }
      trigger.setAttribute('aria-expanded', 'true');
      input.focus({ preventScroll: true });
      void list.offsetWidth;
      dialog.classList.add('is-open');
      if (still) return;
      const timing = { duration: CURTAIN_IN * pace, easing: EASE };
      dialog.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], timing);
      inner.animate([{ transform: `translateY(${-DRIFT}px)` }, { transform: 'none' }], timing);
    };

    const shut = () => {
      closing = null;
      if (dialog.open) dialog.close();
      dialog.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.focus({ preventScroll: true });
    };

    const close = () => {
      if (!dialog.open || closing) return;
      clearTimeout(typing);
      request?.abort();
      dialog.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
      if (still) return shut();
      const timing = { duration: CURTAIN_OUT * pace, easing: EASE, fill: 'forwards' };
      const mine = [
        dialog.animate([{ clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)' }], timing),
        inner.animate([{ transform: 'none' }, { transform: `translateY(${-DRIFT}px)` }], timing),
      ];
      closing = mine;
      mine[0].finished.then(() => {
        if (closing !== mine) return;
        shut();
        mine.forEach((animation) => animation.cancel());
      }, () => {});
    };

    const pick = (row) => {
      if (!row) return;
      const go = root.dispatchEvent(new CustomEvent('kodza:search', {
        cancelable: true,
        bubbles: true,
        detail: { href: row.href, title: titleOf(row)?.textContent.trim() || '', query: input.value.trim(), row },
      }));
      close();
      const href = row.getAttribute('href');
      if (go && href && href !== '#') window.location.assign(row.href);
    };

    trigger.addEventListener('click', open, { signal });
    root.querySelector(`.${PART}close`)?.addEventListener('click', close, { signal });
    input.addEventListener('input', () => {
      clearTimeout(typing);
      typing = setTimeout(update, source && input.value.trim() ? ASKING : TYPING);
    }, { signal });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (!rows.length) return;
        const index = rows.indexOf(active);
        activate(rows[(index + (event.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length]);
      } else if (event.key === 'Enter' && !event.isComposing) {
        // A lit row opens; with none, the form goes to the site's search page
        if (active) {
          event.preventDefault();
          pick(active);
        } else if (!input.value.trim()) event.preventDefault();
      }
    }, { signal });
    form?.addEventListener('submit', () => close(), { signal });
    list.addEventListener('pointermove', (event) => {
      const row = event.target.closest(`.${PART}row`);
      if (row && row !== active) activate(row, false);
    }, { signal });
    list.addEventListener('click', (event) => {
      const row = event.target.closest(`.${PART}row`);
      if (!row || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      pick(row);
    }, { signal });

    // Escape lifts the curtain with its motion, not at once
    dialog.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      close();
    }, { signal });
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      close();
    }, { signal });
    // Closed by the browser all the same: the button gets its state and the focus back
    dialog.addEventListener('close', () => dialog.classList.contains('is-open') && shut(), { signal });

    if (!slashTaken) {
      slashTaken = true;
      document.addEventListener('keydown', (event) => {
        if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented || dialog.open) return;
        if (event.target.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
        event.preventDefault();
        open();
      }, { signal });
      // Stopped, it hands the key to the next overlay started
      signal.addEventListener('abort', () => (slashTaken = false));
    }

    // Stopped while open: the page is released at once
    signal.addEventListener('abort', () => {
      clearTimeout(typing);
      closing?.forEach((animation) => animation.cancel());
      if (dialog.open) dialog.close();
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
