// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Sticky Subnav
// Shows the bar once the title is behind you, moves the ink pill to the section you are reading,
// opens the buy button once the page's own one is behind you, and on a click scrolls the page to
// the section with the pill going straight there. Settings: the constants below, and
// data-show-after / data-buy-after on the root (see component.css).
(() => {
  const SELECTOR = '[data-kodza-sticky-subnav]';
  // How far under the bar a section's top has to come before it is the one you read (px)
  const READ_LINE = 120;
  // After a click, the page has landed once it has not moved for this long (ms): for browsers
  // without the scrollend event
  const SETTLE = 180;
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
    const bar = root.querySelector('.kodza-sticky-subnav__bar');
    const nav = root.querySelector('.kodza-sticky-subnav__nav');
    const track = root.querySelector('.kodza-sticky-subnav__track');
    const links = [...root.querySelectorAll('.kodza-sticky-subnav__link')];
    const cta = root.querySelector('.kodza-sticky-subnav__cta');
    if (!bar || !nav || !track || !links.length) return;

    // A selector from an attribute: a broken one finds nothing instead of stopping the script
    const all = (scope, selector) => {
      try {
        return [...scope.querySelectorAll(selector)].filter((el) => !root.contains(el));
      } catch {
        return [];
      }
    };
    // The page it belongs to: the nearest element around it that holds the title
    const showAfter = root.dataset.showAfter || 'h1';
    let scope = root.parentElement;
    while (scope && scope.parentElement && !all(scope, showAfter).length) scope = scope.parentElement;
    scope = scope || document.body;
    const title = all(scope, showAfter)[0];
    const hrefOf = (a) => a.getAttribute('href') || '';
    const targetOf = (a) => {
      const href = hrefOf(a);
      if (!href.startsWith('#') || href.length < 2) return null;
      const id = decodeURIComponent(href.slice(1));
      return scope.querySelector(`#${CSS.escape(id)}`) || document.getElementById(id);
    };
    const sections = links.map(targetOf);
    const buyTarget = cta && targetOf(cta);
    const buyAfter = root.dataset.buyAfter
      ? all(scope, root.dataset.buyAfter)[0]
      : cta && all(scope, 'a[href]').find((a) => hrefOf(a) === hrefOf(cta));
    const known = new Set([...sections, buyTarget].filter(Boolean));

    // The pill: an ink copy of the row, cut down to the active link
    const ink = document.createElement('span');
    ink.className = 'kodza-sticky-subnav__ink';
    ink.setAttribute('aria-hidden', 'true');
    links.forEach((link) => {
      const label = document.createElement('span');
      label.append(...[...link.childNodes].map((node) => node.cloneNode(true)));
      ink.append(label);
    });
    track.append(ink);

    let offset = 0; // where the bar ends when it is stuck: what has gone under it is behind you
    let shown = null; // neither yet: the first update sets the bar either way
    let active = -1;
    let held = false; // after a click, the pill stays on the target until the page lands
    let frame = 0;
    let settle = 0;
    const landed = new Map(); // headings the keyboard landed on → whether the tabindex is ours, both taken back on destroy

    const place = (animate) => {
      const link = links[Math.max(active, 0)];
      const left = link.offsetLeft;
      const right = track.offsetWidth - left - link.offsetWidth;
      if (!animate) ink.style.transition = 'none';
      ink.style.clipPath = `inset(0 ${right}px 0 ${left}px round var(--kz-radius-pill, 999px))`;
      if (!animate) {
        void ink.offsetWidth;
        ink.style.transition = '';
      }
    };
    // On a phone the sections scroll inside the bar: the active one comes to the middle
    const center = (animate) => {
      if (active < 0 || nav.scrollWidth <= nav.clientWidth + 1) return;
      const link = links[active];
      const box = nav.getBoundingClientRect();
      const scale = box.width / nav.offsetWidth || 1;
      const from = (link.getBoundingClientRect().left - box.left) / scale;
      nav.scrollTo({ left: nav.scrollLeft + from - (nav.clientWidth - link.offsetWidth) / 2, behavior: animate ? 'smooth' : 'instant' });
    };
    const setActive = (index) => {
      if (index === active) return;
      active = index;
      links.forEach((link, i) => (i === index ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current')));
      place(shown && !still);
      center(shown && !still);
    };
    // The section you read once the page has scrolled `shift` more: the last one whose top has come
    // up to the reading line, or the last one when the page (or its part of it) has no more to show
    const indexAt = (shift = 0) => {
      const end = window.scrollY + shift + window.innerHeight >= document.documentElement.scrollHeight - 2
        || scope.getBoundingClientRect().bottom - shift <= window.innerHeight + 1;
      let index = 0;
      sections.forEach((section, i) => {
        if (section && (end || section.getBoundingClientRect().top - shift <= offset + READ_LINE)) index = i;
      });
      return index;
    };

    const update = () => {
      frame = 0;
      const show = !title || title.getBoundingClientRect().bottom <= offset;
      if (show !== shown) {
        shown = show;
        root.classList.toggle('is-shown', shown);
        bar.inert = !shown;
      }
      root.classList.toggle('is-buy', !buyAfter || buyAfter.getBoundingClientRect().bottom <= offset);
      if (!held) setActive(indexAt());
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const release = () => {
      if (!held) return;
      held = false;
      clearTimeout(settle);
      schedule();
    };
    const measure = () => {
      offset = (parseFloat(getComputedStyle(root).top) || 0) + root.offsetHeight;
      place(false);
      center(false);
      update();
    };

    document.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.('a[href^="#"]');
      if (!link || !scope.contains(link)) return;
      const target = targetOf(link);
      if (!known.has(target)) return;
      event.preventDefault();
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.max(0, Math.min(max, Math.round(window.scrollY + target.getBoundingClientRect().top - offset)));
      // The pill goes straight to where the page will land, and stays there until it has
      setActive(indexAt(y - window.scrollY));
      held = true;
      clearTimeout(settle);
      settle = setTimeout(release, SETTLE);
      window.scrollTo({ top: y, behavior: still ? 'instant' : 'smooth' });
      if (target.id) history.replaceState(history.state, '', `#${target.id}`);
      // From the keyboard, the focus follows to the section's heading
      if (event.detail === 0) {
        const to = target.querySelector('h1, h2, h3, h4, h5, h6') || target;
        if (!landed.has(to)) {
          landed.set(to, !to.hasAttribute('tabindex'));
          if (landed.get(to)) to.setAttribute('tabindex', '-1');
          to.classList.add('kodza-sticky-subnav__target');
        }
        to.focus({ preventScroll: true });
      }
    }, { signal });
    window.addEventListener('scroll', () => {
      if (held) {
        clearTimeout(settle);
        settle = setTimeout(release, SETTLE);
      }
      schedule();
    }, { passive: true, signal });
    window.addEventListener('scrollend', release, { signal });
    window.addEventListener('resize', schedule, { signal });

    const resize = new ResizeObserver(measure);
    [root, track].forEach((el) => resize.observe(el));
    document.fonts?.ready.then(() => {
      if (!signal.aborted) measure();
    });
    measure();
    // The first state is set at once; only what changes after it moves
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!signal.aborted) root.classList.add('is-live');
    }));

    signal.addEventListener('abort', () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      landed.forEach((ours, el) => {
        el.classList.remove('kodza-sticky-subnav__target');
        if (ours) el.removeAttribute('tabindex');
      });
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
