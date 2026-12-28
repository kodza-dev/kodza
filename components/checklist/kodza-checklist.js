// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Checklist
// Tick a line: it is struck out and goes down with the ones done, while the title counts what is left.
// The list comes back as the visitor left it, and what is left can be copied or printed. The settings
// are the constants below, the variables of the CSS, the texts (data-text-* on the root) and
// data-save, the name the ticks are kept under in this browser (its address and its place on the
// page if you give none, "off" to forget them).
(() => {
  const SELECTOR = '[data-kodza-checklist]';
  const MOVE = 640; // ms, a line goes to its new place
  const WAIT = 420; // ms, time to see the stroke before the line leaves
  const BACK = 180; // ms, the same when a line is unticked
  const COUNT = 520; // ms, the title rolls to its new count
  const ROLL = 380; // ms, a word or a number rolls to the next
  const TOLD = 1800; // ms, how long the button says Copied
  const WORDS = {
    left: '{count} to go', // the title
    clear: 'All set.', // the title, once everything is ticked
    done: 'Done', // above the lines ticked
    copy: 'Copy what’s left',
    copied: 'Copied',
    refused: 'Copy refused',
    nothing: 'Nothing left', // the button, once everything is ticked
    print: 'Print',
    again: 'Start over',
  };
  const IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all);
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
    const list = root.querySelector('.kodza-checklist__list');
    const title = root.querySelector('.kodza-checklist__title');
    const side = root.querySelector('.kodza-checklist__side');
    const items = [...(list?.querySelectorAll('.kodza-checklist__item') ?? [])];
    if (!items.length || !title || !side) return;

    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const say = (key, values = {}) => fill(root.getAttribute(`data-text-${key}`) ?? WORDS[key], values);
    const scale = () => root.getBoundingClientRect().width / root.offsetWidth || 1;
    const part = (name, tag = 'span') => {
      const el = document.createElement(tag);
      el.className = `kodza-checklist__${name}`;
      if (tag === 'button') el.type = 'button';
      return el;
    };
    const box = (item) => item.querySelector('.kodza-checklist__input');
    const names = new Map(items.map((item) => {
      const text = item.querySelector('.kodza-checklist__text');
      const name = part('name');
      name.append(...text.childNodes);
      text.append(name);
      return [item, name.textContent.trim().replace(/\s+/g, ' ')];
    }));

    const count = part('roll');
    title.replaceChildren(count);
    const acts = part('acts', 'div');
    const copy = part('copy', 'button');
    const word = part('roll');
    word.dataset.room = ['copy', 'copied', 'refused', 'nothing'].map((key) => say(key)).reduce((a, b) => (b.length > a.length ? b : a));
    copy.append(word);
    const print = part('link', 'button');
    print.textContent = say('print');
    const again = part('link', 'button');
    again.textContent = say('again');
    acts.append(copy, print, again);
    side.append(acts);
    const cut = part('cut', 'li');
    const total = part('roll');
    cut.append(say('done'), total);
    const live = part('live', 'p');
    live.setAttribute('role', 'status');
    root.append(live);

    // The old text leaves on one side while the new one comes in from the other
    const roll = (el, text, up, duration = ROLL) => {
      if (el.lastElementChild?.textContent === text) return;
      const next = part('word');
      next.textContent = text;
      const old = [...el.children];
      if (!old.length || still) {
        el.replaceChildren(next);
        return;
      }
      const timing = { duration: duration * pace, easing: IN_OUT };
      const away = up ? -115 : 115;
      el.append(next);
      old.forEach((o) => {
        const from = getComputedStyle(o).transform;
        o.getAnimations().forEach((a) => a.cancel());
        o.animate([{ transform: from }, { transform: `translateY(${away}%)` }], { ...timing, fill: 'forwards' })
          .finished.then(() => o.remove(), () => {});
      });
      next.animate([{ transform: `translateY(${-away}%)` }, { transform: 'none' }], timing);
    };

    // What the visitor ticked, kept by the text of the lines: a line you add or reword comes back unticked
    const rank = [...document.querySelectorAll(SELECTOR)].indexOf(root);
    const name = root.dataset.save || `${location.pathname}#${rank}`;
    const key = `kodza-checklist:${name}`;
    const save = () => {
      if (name === 'off') return;
      try {
        localStorage.setItem(key, JSON.stringify(ticked.map((item) => names.get(item))));
      } catch {}
    };
    const load = () => {
      try {
        const kept = name === 'off' ? null : JSON.parse(localStorage.getItem(key));
        if (Array.isArray(kept)) return kept.map((text) => items.find((item) => names.get(item) === text)).filter(Boolean);
      } catch {}
      return items.filter((item) => box(item).defaultChecked);
    };
    let ticked = load(); // the last one ticked comes first
    const left = () => items.filter((item) => !ticked.includes(item));

    let before = left().length;
    let told = 0;
    const heading = () => {
      const n = left().length;
      return n ? say('left', { count: n }) : say('clear');
    };
    const write = () => {
      const n = left().length;
      const up = n <= before;
      before = n;
      clearTimeout(told);
      roll(count, heading(), up, COUNT);
      roll(total, String(ticked.length), up);
      roll(word, say(n ? 'copy' : 'nothing'), up);
      copy.setAttribute('aria-disabled', String(!n));
      print.setAttribute('aria-disabled', String(!n));
      again.setAttribute('aria-disabled', String(!ticked.length));
    };

    // The lines left first, then the ones done; each one slides from where it was
    const arrange = () => {
      const all = [...list.children];
      const order = [...left(), cut, ...ticked];
      if (order.every((item, i) => item === all[i])) return;
      const ratio = scale();
      const top = list.getBoundingClientRect().top;
      const at = (item) => (item.getBoundingClientRect().top - top) / ratio;
      const seen = new Map(all.map((item) => [item, at(item)]));
      const wasDone = new Set(all.slice(all.indexOf(cut)));
      const going = items.filter((item) => ticked.includes(item) !== wasDone.has(item));
      const on = document.activeElement;
      const focused = items.find((item) => box(item) === on);
      const keys = focused && on.matches(':focus-visible');
      const spot = all.indexOf(focused);
      all.forEach((item) => item.getAnimations().forEach((a) => a.cancel()));
      list.append(...order);
      if (focused) {
        const rest = left();
        const leaves = keys && going.includes(focused) && ticked.includes(focused);
        const next = (leaves && rest[Math.min(spot, rest.length - 1)]) || focused;
        box(next).focus({ preventScroll: true });
      }
      if (still) return;
      items.forEach((item) => item.classList.toggle('is-going', going.includes(item)));
      order.forEach((item) => {
        const by = seen.get(item) - at(item);
        if (Math.abs(by) < 0.5) {
          item.classList.remove('is-going');
          return;
        }
        item.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], { duration: MOVE * pace, easing: IN_OUT })
          .finished.then(() => item.classList.remove('is-going'), () => {});
      });
    };
    let soon = 0;
    const plan = (ms) => {
      clearTimeout(soon);
      soon = setTimeout(arrange, still ? 0 : ms * pace);
    };
    const changed = (item) => {
      save();
      write();
      live.textContent = heading();
      root.dispatchEvent(new CustomEvent('kodza:check', {
        detail: {
          item: item ? names.get(item) : null,
          checked: ticked.includes(item),
          left: left().map((one) => names.get(one)),
          done: ticked.map((one) => names.get(one)),
        },
        bubbles: true,
      }));
    };

    list.addEventListener('change', (event) => {
      const item = items.find((one) => box(one) === event.target);
      if (!item) return;
      ticked = ticked.filter((one) => one !== item);
      if (event.target.checked) ticked.unshift(item);
      changed(item);
      plan(event.target.checked ? WAIT : BACK);
    }, { signal });

    copy.addEventListener('click', async () => {
      const rest = left();
      if (!rest.length) return;
      const done = await Promise.resolve()
        .then(() => navigator.clipboard.writeText(rest.map((item) => `[ ] ${names.get(item)}`).join('\n')))
        .then(() => true, () => false);
      if (signal.aborted) return;
      const answer = say(done ? 'copied' : 'refused');
      roll(word, answer, true);
      live.textContent = answer;
      clearTimeout(told);
      told = setTimeout(() => roll(word, say(left().length ? 'copy' : 'nothing'), true), TOLD);
    }, { signal });

    again.addEventListener('click', () => {
      if (!ticked.length) return;
      ticked.forEach((item) => { box(item).checked = false; });
      ticked = [];
      changed(null);
      plan(BACK);
    }, { signal });

    // Only what is left goes on paper, on a sheet of its own: the rest of the page is not printed
    print.addEventListener('click', () => {
      if (!left().length) return;
      root.querySelector('.kodza-checklist__sheet')?.remove();
      const plain = (text) => text.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);
      const intro = root.querySelector('.kodza-checklist__intro')?.textContent.trim() ?? '';
      const sheet = part('sheet', 'iframe');
      sheet.tabIndex = -1;
      sheet.setAttribute('aria-hidden', 'true');
      sheet.srcdoc = `<!doctype html><html lang="${plain(root.closest('[lang]')?.lang || 'en')}"><title>${plain(document.title)}</title><style>
        @page { margin: 20mm }
        body { margin: 0; color: #000; font: 16px/1.5 ${getComputedStyle(root).fontFamily.replace(/[<>{};]/g, '')} }
        h1 { margin: 0; font-size: 52px; font-weight: 500; line-height: 1.1; letter-spacing: -0.045em }
        p { max-width: 60ch; margin: 10px 0 32px }
        ul { margin: 0; padding: 0; border-bottom: 1px solid #aaa; list-style: none }
        li { display: flex; align-items: center; gap: 16px; padding: 13px 0; border-top: 1px solid #aaa; font-size: 18px; break-inside: avoid }
        li::before { content: ""; flex: none; box-sizing: border-box; width: 20px; height: 20px; border: 1.5px solid #000; border-radius: 5px }
      </style><h1>${plain(heading())}</h1><p>${plain(intro)}</p><ul>${left().map((item) => `<li>${plain(names.get(item))}</li>`).join('')}</ul></html>`;
      sheet.addEventListener('load', () => {
        sheet.contentWindow.addEventListener('afterprint', () => setTimeout(() => sheet.remove()), { signal });
        sheet.contentWindow.focus();
        sheet.contentWindow.print();
      }, { once: true, signal });
      root.append(sheet);
    }, { signal });

    signal.addEventListener('abort', () => {
      clearTimeout(soon);
      clearTimeout(told);
    });

    items.forEach((item) => { box(item).checked = ticked.includes(item); });
    list.append(...left(), cut, ...ticked);
    write();
    root.getBoundingClientRect(); // the ticks kept are drawn before the transitions start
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
