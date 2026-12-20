// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — CTA Dock
// One button for the whole page. In the hero it scrolls away with the page; once it is gone, it
// comes back up from the bottom of the screen and follows the reading, taking the word of each
// section it reaches. The word rolls inside a window that grows or shrinks around it: the old one
// goes up as the new one comes up behind it, a full window apart, so they never overlap. The last section's slot catches it exactly where it floats, and from there
// it scrolls with the page. Over a section marked data-cta-invert, the button's other colours are
// cut to the part of it over that section, so the section's edge sweeps across it.
// Settings: the --kz-cta-dock-* variables in the CSS; on the page, data-cta-say (and
// data-cta-href) on each section, data-cta-land on the last section's slot, data-cta-invert on
// sections in the other colours; data-cta-page around each part when one page holds several docks
// (each reads only its own part); and the constants below.
(() => {
  const SELECTOR = '[data-kodza-cta-dock]';
  const READ = 0.7; // a section takes the button once its top passes this share of the screen
  const LEAD = 160; // px, the last section's word comes this far before its slot catches the button
  const OUT = 8; // px past the top of the screen before the hero's button counts as gone
  const SHADOW = 96; // px, the shadow fades over this last stretch before the slot
  const ENTER = 560; // ms, coming up from the bottom of the screen
  const LEAVE = 260; // ms, going back down when the hero returns
  const RISE = 420; // ms, back in the hero: it rises from its own bottom edge
  const WORD_OUT = 200; // ms, the old word going up and out
  const WORD_IN = 320; // ms, the new word coming up from below
  const CROSS = 0.4; // share of WORD_OUT after which the new word starts: the two cross, the pill is never empty
  const RESIZE = 240; // ms, the button growing (at once) or shrinking (once the old word has gone)
  // Its own variables, carried along when it leaves its root (to float, or into the last section)
  const VARS = ['bg', 'fg', 'invert-bg', 'invert-fg', 'height', 'padding', 'offset', 'layer', 'shadow'].map((v) => `--kz-cta-dock-${v}`);
  const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const swing = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const leave = 'cubic-bezier(0.55, 0, 0.75, 0.2)';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const settled = (animations) => Promise.all(animations.map((a) => a.finished.catch(() => {})));

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, the button and its strip go back on
  // 'abort'), so kodza:destroy stops it all.
  function mount(root, signal) {
    const button = root.querySelector('.kodza-cta-dock__button');
    if (!button) return;
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const ms = (t) => (still ? 0 : t * pace);
    const scope = root.closest('[data-cta-page]') || document;
    const markers = [...scope.querySelectorAll('[data-cta-say]')];
    const zones = [...scope.querySelectorAll('[data-cta-invert]')];
    const slot = scope.querySelector('[data-cta-land]');
    const slotStyle = slot?.getAttribute('style');
    const home = { say: button.textContent.trim(), href: button.getAttribute('href') };

    const wordOf = (text) => {
      const span = document.createElement('span');
      span.className = 'kodza-cta-dock__word';
      span.textContent = text;
      return span;
    };
    const windowOf = (text) => {
      const win = document.createElement('span');
      win.className = 'kodza-cta-dock__window';
      win.append(wordOf(text));
      return win;
    };
    const invert = document.createElement('span');
    invert.className = 'kodza-cta-dock__invert';
    invert.setAttribute('aria-hidden', 'true');
    const windows = [windowOf(home.say), windowOf(home.say)];
    invert.append(windows[1]);
    button.replaceChildren(windows[0], invert);

    // The strip along the bottom of the screen, on the page itself so no transformed parent
    // (a hero's entrance) can hold a fixed button in place
    const layer = document.createElement('div');
    layer.className = 'kodza-cta-dock__layer';
    document.body.append(layer);
    const carry = (on) => {
      const style = getComputedStyle(root);
      VARS.forEach((name) => {
        const value = style.getPropertyValue(name);
        layer.style.setProperty(name, value);
        if (on) button.style.setProperty(name, value);
        else button.style.removeProperty(name);
      });
    };
    carry(false);
    if (slot) slot.style.minHeight = `${button.offsetHeight}px`; // its room is kept before it lands

    let state = 'home'; // home: in the hero; float: on the strip; land: in the last section's slot
    let move = null; // what carries it between those places
    const place = (parent) => {
      if (button.parentNode === parent) return;
      const focused = document.activeElement === button;
      parent.append(button);
      if (focused) button.focus({ preventScroll: true });
    };
    const lifted = () => new DOMMatrixReadOnly(getComputedStyle(button).transform).m42;
    const halt = () => {
      const at = move ? lifted() : 0;
      move?.cancel();
      move = null;
      return at;
    };
    const dock = () => layer.getBoundingClientRect().top;
    const below = () => innerHeight - dock() + 12; // just under the screen's bottom edge

    // The strip lines up with the slot, so the button already floats where the slot will catch it
    const align = () => {
      let left = 0;
      let width = document.documentElement.clientWidth;
      let justify = 'center';
      if (slot) {
        const r = slot.getBoundingClientRect();
        const s = getComputedStyle(slot);
        const side = (a, b) => parseFloat(s[`padding${a}`]) + parseFloat(s[`border${a}Width`]) + (b || 0);
        left = r.left + side('Left');
        width = r.width - side('Left') - side('Right');
        justify = s.display.includes('flex')
          ? (/center|end|right/.exec(s.justifyContent) || ['start'])[0]
          : { justify: 'start' }[s.textAlign] || s.textAlign;
      }
      layer.style.left = `${left}px`;
      layer.style.width = `${Math.max(0, width)}px`;
      layer.style.justifyContent = justify;
    };

    // The word: a section's, once its top passes the reading line; the last one's, just before its
    // slot catches the button
    const target = () => {
      let edge = innerHeight * READ;
      const top = slot?.getBoundingClientRect().top;
      if (slot && top <= dock() + LEAD) edge = Math.max(edge, top + 1);
      let pick = home;
      markers.forEach((m) => {
        if (m.getBoundingClientRect().top <= edge) pick = { say: m.dataset.ctaSay, href: m.dataset.ctaHref || home.href };
      });
      return pick;
    };

    let shown = home.say;
    let wanted = home.say;
    let turn = 0; // a new turn drops the roll under way
    const say = (pick, now) => {
      if (pick.href) button.setAttribute('href', pick.href);
      else button.removeAttribute('href');
      wanted = pick.say;
      if (now || !ms(WORD_IN)) {
        turn++;
        windows.forEach((win) => {
          win.getAnimations({ subtree: true }).forEach((a) => a.cancel());
          win.style.width = '';
          win.replaceChildren(wordOf(wanted));
        });
        shown = wanted;
        return;
      }
      if (shown !== wanted && !rolling) roll();
    };
    let rolling = false;
    const roll = async () => {
      rolling = true;
      const mine = turn;
      while (shown !== wanted && mine === turn) {
        const next = wanted;
        const from = windows[0].offsetWidth;
        // A full window height, padding included, so neither word shows a sliver at the edge
        const shift = `${windows[0].offsetHeight}px`;
        const olds = windows.map((win) => win.lastElementChild);
        const news = windows.map((win) => {
          const span = wordOf(next);
          span.style.transform = `translateY(${shift})`;
          win.append(span);
          return span;
        });
        const to = news[0].offsetWidth;
        const grow = to > from;
        olds[0].setAttribute('aria-hidden', 'true');
        windows.forEach((win) => { win.style.width = `${from}px`; });
        const moves = [
          ...olds.map((o) => o.animate([{ transform: 'none' }, { transform: `translateY(-${shift})` }], { duration: ms(WORD_OUT), easing: leave, fill: 'forwards' })),
          ...news.map((n) => n.animate([{ transform: `translateY(${shift})` }, { transform: 'none' }], { duration: ms(WORD_IN), delay: ms(WORD_OUT * CROSS), easing: ease, fill: 'forwards' })),
          ...windows.map((win) => win.animate([{ width: `${from}px` }, { width: `${to}px` }], { duration: ms(RESIZE), delay: grow ? 0 : ms(WORD_OUT), easing: swing, fill: 'forwards' })),
        ];
        await settled(moves);
        if (mine !== turn) break;
        windows.forEach((win, i) => {
          olds[i].remove();
          news[i].style.transform = '';
          win.style.width = '';
        });
        moves.forEach((a) => a.cancel());
        shown = next;
      }
      rolling = false;
    };

    const toFloat = (from) => {
      state = 'float';
      const at = halt();
      carry(true);
      place(layer);
      align();
      button.style.transform = '';
      const start = from === undefined ? below() : at;
      if (!ms(ENTER) || !start) return;
      move = button.animate([{ transform: `translateY(${start}px)` }, { transform: 'none' }], {
        duration: ms(ENTER) * Math.min(1, Math.abs(start) / below()),
        easing: ease,
      });
    };
    const toHome = () => {
      state = 'home';
      const at = halt();
      const done = () => {
        place(root);
        carry(false);
        say(home, true);
        if (!ms(RISE)) return;
        const r = getComputedStyle(button).borderRadius;
        move = button.animate([
          { clipPath: `inset(100% 0 0 0 round ${r})`, transform: 'translateY(12px)' },
          { clipPath: `inset(0 0 0 0 round ${r})`, transform: 'none' },
        ], { duration: ms(RISE), easing: ease });
      };
      if (button.parentNode !== layer || !ms(LEAVE)) return done();
      const end = below();
      move = button.animate([{ transform: `translateY(${at}px)` }, { transform: `translateY(${end}px)` }], {
        duration: ms(LEAVE) * Math.max(0.2, 1 - at / end),
        easing: swing,
        fill: 'forwards',
      });
      const mine = move;
      mine.finished.then(() => {
        if (move !== mine) return;
        move = null;
        mine.cancel();
        done();
      }, () => {});
    };
    const toLand = () => {
      state = 'land';
      halt();
      place(slot);
      carry(true);
    };

    // Only the part of the button over a section in the other colours shows them
    const paint = () => {
      const b = button.getBoundingClientRect();
      const k = b.height / button.offsetHeight || 1;
      let best = null;
      let most = 0;
      zones.forEach((zone) => {
        const r = zone.getBoundingClientRect();
        const over = Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top);
        if (over > most) [best, most] = [r, over];
      });
      invert.style.clipPath = best
        ? `inset(${Math.max(0, best.top - b.top) / k}px 0 ${Math.max(0, b.bottom - best.bottom) / k}px 0)`
        : '';
    };

    let queued = false;
    const kick = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    };
    function update() {
      queued = false;
      if (signal.aborted) return;
      const r = root.getBoundingClientRect();
      if (state === 'home' && r.bottom < -OUT) toFloat();
      else if (state !== 'home' && r.bottom > OUT) toHome();
      if (state !== 'home') {
        if (state === 'float') align();
        if (slot) {
          const top = slot.getBoundingClientRect().top;
          if (state === 'float' && top <= dock()) toLand();
          else if (state === 'land' && top > dock()) toFloat(0);
        }
        say(target());
        const gap = slot ? (slot.getBoundingClientRect().top - dock()) / SHADOW : 1;
        button.style.setProperty('--kz-cta-dock-lift', state === 'float' ? Math.min(1, Math.max(0, gap)).toFixed(3) : '0');
      } else {
        button.style.removeProperty('--kz-cta-dock-lift');
      }
      paint();
      if (move?.playState === 'running') kick();
    }

    addEventListener('scroll', kick, { passive: true, signal });
    addEventListener('resize', kick, { signal });
    signal.addEventListener('abort', () => {
      move?.cancel();
      button.remove();
      layer.remove();
      if (!slot) return;
      if (slotStyle === null) slot.removeAttribute('style');
      else slot.setAttribute('style', slotStyle);
    });
    update();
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
