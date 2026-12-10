// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Language Switcher
// Inline: slides the ink to the picked code, a white double of the codes cut to its shape. As a
// menu: opens and closes the list (click, Enter, Space, arrows), moves the highlight from row to
// row, rolls the picked code into the button and closes on Escape, Tab or a click outside.
// Either way the links stay real links: picking one fires "kodza:language" (cancelable, detail
// { lang, href, link }) and, unless it is cancelled, follows the link once the motion has landed.
// A click with a modifier key (new tab, new window) is left to the browser.
// Settings: the --kz-language-* variables in the CSS, the words in data-text-* on the root (each
// key of WORDS below, "{name}" standing for the language) and the durations below.
(() => {
  const SELECTOR = '.kodza-language-switcher';
  const SLIDE = 550; // the ink moving to another code (ms), the --kz-language-slide of the CSS
  const ROLL = 450; // the code rolling in the button
  const ROW_IN = 380; // each row of the menu settling as it unrolls, after ROW_DELAY + ROW_STEP per row
  const ROW_DELAY = 60;
  const ROW_STEP = 30;
  const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
  const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const WORDS = {
    label: 'Language: {name}', // data-text-label, the button's name for screen readers
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  let count = 0;

  // One instance. Everything it starts is tied to `signal`, so kodza:destroy stops it all
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const timers = new Set();
    const later = (fn, ms) => {
      const timer = setTimeout(() => {
        timers.delete(timer);
        fn();
      }, still ? 0 : ms * pace);
      timers.add(timer);
    };
    signal.addEventListener('abort', () => timers.forEach(clearTimeout), { once: true });

    // Tells the page, then follows the link once the motion has landed, unless the page said no
    const follow = (link, wait) => {
      const go = root.dispatchEvent(new CustomEvent('kodza:language', {
        cancelable: true,
        bubbles: true,
        detail: { lang: link.hreflang || link.lang, href: link.href, link },
      }));
      const href = link.getAttribute('href');
      if (go && href && href !== '#') later(() => window.location.assign(link.href), wait);
    };
    const own = (event) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    const current = (links) => links.find((link) => link.getAttribute('aria-current') === 'true');
    const mark = (links, picked) => links.forEach((link) => {
      if (link === picked) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });

    if (!root.classList.contains('kodza-language-switcher--menu')) {
      const links = [...root.querySelectorAll(':scope > .kodza-language-switcher__link')];
      if (!links.length) return;
      const ink = document.createElement('span');
      ink.className = 'kodza-language-switcher__ink';
      ink.setAttribute('aria-hidden', 'true');
      links.forEach((link) => ink.append(Object.assign(document.createElement('span'), { textContent: link.textContent.trim() })));
      root.append(ink);
      // The ink is cut to the picked code: what is left of it, right of it, above and below
      const place = (link, glide) => {
        if (!glide) ink.style.transition = 'none';
        if (!link) ink.style.clipPath = `inset(50% 50% 50% 50% round ${getComputedStyle(root).borderTopLeftRadius})`;
        else {
          const right = root.clientWidth - link.offsetLeft - link.offsetWidth;
          const bottom = root.clientHeight - link.offsetTop - link.offsetHeight;
          ink.style.clipPath = `inset(${link.offsetTop}px ${right}px ${bottom}px ${link.offsetLeft}px round ${getComputedStyle(link).borderTopLeftRadius})`;
        }
        if (!glide) {
          void ink.offsetWidth;
          ink.style.transition = '';
        }
      };
      place(current(links), false);
      const resize = new ResizeObserver(() => place(current(links), false));
      resize.observe(root);
      signal.addEventListener('abort', () => resize.disconnect(), { once: true });
      links.forEach((link) => link.addEventListener('click', (event) => {
        if (!own(event)) return;
        event.preventDefault();
        if (link === current(links)) return;
        mark(links, link);
        place(link, !still);
        follow(link, SLIDE);
      }, { signal }));
      return;
    }

    const button = root.querySelector('.kodza-language-switcher__button');
    const menu = root.querySelector('.kodza-language-switcher__menu');
    if (!button || !menu) return;
    const options = [...menu.querySelectorAll('.kodza-language-switcher__option')];
    const code = button.querySelector('.kodza-language-switcher__code');
    menu.id = `kodza-language-${++count}`;
    button.setAttribute('aria-controls', menu.id);
    menu.tabIndex = -1;
    options.forEach((option) => (option.tabIndex = -1));
    const highlight = document.createElement('span');
    highlight.className = 'kodza-language-switcher__highlight';
    highlight.setAttribute('aria-hidden', 'true');
    menu.prepend(highlight);
    if (code) code.replaceChildren(Object.assign(document.createElement('span'), { textContent: code.textContent.trim() }));

    const nameOf = (option) => [...option.childNodes].filter((node) => node.nodeType === 3).map((node) => node.textContent).join('').trim();
    const codeOf = (option) => (option.querySelector('.kodza-language-switcher__tag')?.textContent || option.hreflang || '').trim().toUpperCase();
    const isOpen = () => root.classList.contains('is-open');

    // The picked code rolls in: the old one leaves upwards (or downwards, going back up the list)
    const roll = (text, dir) => {
      const prev = code.lastElementChild;
      if (!prev || prev.textContent === text) return;
      const next = Object.assign(document.createElement('span'), { textContent: text });
      code.append(next);
      if (still) return prev.remove();
      prev.setAttribute('aria-hidden', 'true');
      const timing = { duration: ROLL * pace, easing: EASE };
      prev.animate([{ transform: 'none' }, { transform: `translateY(${-dir * 105}%)` }], { ...timing, fill: 'forwards' }).finished.then(() => prev.remove(), () => {});
      next.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: 'none' }], timing);
    };

    const light = (option) => {
      if (!option) return menu.style.setProperty('--kz-hl-on', 0);
      menu.style.setProperty('--kz-hl-y', `${option.offsetTop}px`);
      menu.style.setProperty('--kz-hl-h', `${option.offsetHeight}px`);
      menu.style.setProperty('--kz-hl-on', 1);
    };
    const focusOption = (option) => {
      if (!option) return;
      option.focus({ preventScroll: true });
      light(option);
    };

    const open = (which) => {
      if (!isOpen()) {
        const box = button.getBoundingClientRect();
        const height = menu.offsetHeight + 8;
        const above = box.bottom + height > innerHeight - 8 && box.top - height > 8;
        // A closed menu that changes side gets there at once, so it always unrolls from the button
        if (above !== root.classList.contains('is-above')) {
          menu.style.transition = 'none';
          root.classList.toggle('is-above', above);
          void menu.offsetWidth;
          menu.style.transition = '';
        }
        root.classList.toggle('is-start', box.right - menu.offsetWidth < 8);
        root.classList.add('is-open');
        button.setAttribute('aria-expanded', 'true');
        if (!still) {
          const dir = root.classList.contains('is-above') ? 1 : -1;
          options.forEach((option, k) => option.animate(
            [{ opacity: 0, transform: `translateY(${dir * 6}px)` }, { opacity: 1, transform: 'none' }],
            { duration: ROW_IN * pace, delay: (ROW_DELAY + k * ROW_STEP) * pace, easing: OUT, fill: 'backwards' },
          ));
        }
      }
      if (which === 'first') focusOption(current(options) || options[0]);
      else if (which === 'last') focusOption(options[options.length - 1]);
      else light(null);
    };

    const close = (refocus) => {
      if (!isOpen()) return;
      root.classList.remove('is-open');
      button.setAttribute('aria-expanded', 'false');
      light(null);
      if (refocus) button.focus();
    };

    const choose = (option) => {
      const before = options.indexOf(current(options));
      close(true);
      if (option === current(options)) return;
      mark(options, option);
      if (code) roll(codeOf(option), options.indexOf(option) > before ? 1 : -1);
      button.setAttribute('aria-label', word('label').replace('{name}', nameOf(option)));
      follow(option, ROLL);
    };

    button.addEventListener('click', () => (isOpen() ? close() : open()), { signal });
    button.addEventListener('keydown', (event) => {
      if (['ArrowDown', 'Enter', ' '].includes(event.key)) {
        event.preventDefault();
        open('first');
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        open('last');
      }
    }, { signal });

    options.forEach((option) => {
      option.addEventListener('click', (event) => {
        if (!own(event)) return;
        event.preventDefault();
        choose(option);
      }, { signal });
      option.addEventListener('pointermove', () => document.activeElement !== option && focusOption(option), { signal });
    });
    menu.addEventListener('pointerleave', () => {
      if (menu.contains(document.activeElement)) menu.focus({ preventScroll: true });
      light(null);
    }, { signal });

    menu.addEventListener('keydown', (event) => {
      const index = options.indexOf(document.activeElement);
      const moves = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: options.length - 1 };
      if (event.key in moves) {
        event.preventDefault();
        focusOption(options[(moves[event.key] + options.length) % options.length]);
      } else if (event.key === ' ' && index > -1) {
        event.preventDefault();
        choose(options[index]);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        close(true);
      } else if (event.key === 'Tab') {
        close();
      }
    }, { signal });

    document.addEventListener('pointerdown', (event) => {
      if (isOpen() && !root.contains(event.target)) close();
    }, { signal });
    // Escape closes it wherever the focus is: opened with a click, it stays on the button
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !isOpen()) return;
      event.preventDefault();
      close(true);
    }, { signal });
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
