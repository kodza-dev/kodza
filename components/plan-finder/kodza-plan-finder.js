// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Plan Finder
// One question at a time over the real radio buttons. Picking an answer (a click, a tap, Enter
// or Space) slides to the next question; the arrows only move the choice, so the keyboard can
// look before it commits. After the last one, every answer's data-points are added up, plan by
// plan: the most points wins and the second shows as "Also fits", a tie goes to the plan first
// in the markup. The chips say why, from each answer's data-reason. Start over is the form's
// own reset. The words and timings are below; each word can be set per finder with
// data-text-<name> (data-text-step="Step {n}/{total}"), {n} and {total} are filled in.
(() => {
  const SELECTOR = '[data-kodza-plan-finder]';
  const WORDS = {
    step: 'Question {n} of {total}',
    done: 'Your plan', // the step line, on the result
  };
  const PICK = 340; // ms between a pick and the next question: the check draws in first
  const SLIDE = 700; // ms, the next question's answers sliding in, and the height following
  const EXIT = 380; // ms, the answers leaving
  const RISE = 900; // ms, the result card rising
  const ROLL = 450; // ms, the step line rolling to its new words
  const SHIFT = 44; // px the answers travel coming in (36 going out)
  const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const fill = (words, values) => words.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));
  const pointsOf = (input) => (input.dataset.points || '').trim().split(/\s+/).filter(Boolean).map((pair) => {
    const [plan, value] = pair.split(':');
    return [plan, parseFloat(value) || 0];
  });

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const $ = (selector, scope = root) => scope.querySelector(selector);
    const view = $('.kodza-plan-finder__view');
    const questions = [...root.querySelectorAll('.kodza-plan-finder__question')];
    const result = $('.kodza-plan-finder__result');
    if (!view || !questions.length || !result) return;
    const panels = [...questions, result];
    const total = questions.length;
    const back = $('.kodza-plan-finder__back');
    const bar = $('.kodza-plan-finder__fill');
    const step = $('.kodza-plan-finder__step');
    const card = $('.kodza-plan-finder__card', result);
    const plans = [...result.querySelectorAll('.kodza-plan-finder__plan[data-plan]')];
    const chips = $('.kodza-plan-finder__chips', result);
    const alt = $('.kodza-plan-finder__alt', result);
    const altName = $('.kodza-plan-finder__alt-name', result);
    const altPrice = $('.kodza-plan-finder__alt-price', result);
    const timers = new Set();
    const later = (fn, ms) => {
      const timer = setTimeout(() => {
        timers.delete(timer);
        fn();
      }, ms);
      timers.add(timer);
    };
    signal.addEventListener('abort', () => timers.forEach(clearTimeout));
    let current = 0;
    let busy = false;
    let keyboard = false; // the last gesture came from the keyboard: focus follows the question

    const slot = document.createElement('span');
    slot.className = 'kodza-plan-finder__slot';
    step?.replaceChildren(slot);
    const roll = (text, dir) => {
      const old = slot.lastElementChild;
      if (old?.textContent === text) return;
      const next = document.createElement('span');
      next.textContent = text;
      slot.append(next);
      if (!old) return;
      if (still) return old.remove();
      old.animate([{ transform: 'none' }, { transform: `translateY(${-dir * 105}%)` }], { duration: ROLL * pace, easing: EASE, fill: 'forwards' })
        .finished.then(() => old.remove(), () => {});
      next.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: 'none' }], { duration: ROLL * pace, easing: EASE });
    };
    const stepText = (index) => (index === total ? word('done') : fill(word('step'), { n: index + 1, total }));
    const progress = (index) => {
      if (bar) bar.style.transform = `scaleX(${Math.min(index + 1, total) / total})`;
    };

    result.hidden = false;
    panels.forEach((panel, i) => {
      panel.classList.toggle('is-on', i === 0);
      panel.inert = i !== 0;
    });
    if (back) back.disabled = true;
    roll(stepText(0), 1);
    progress(0);

    // The plan with the most points, then the runner-up; a stable sort keeps a tie in markup order
    const showResult = () => {
      const picked = questions.map((question) => $('.kodza-plan-finder__input:checked', question)).filter(Boolean);
      const score = new Map(plans.map((plan) => [plan.dataset.plan, 0]));
      picked.forEach((input) => pointsOf(input).forEach(([plan, value]) => {
        if (score.has(plan)) score.set(plan, score.get(plan) + value);
      }));
      const [best, second] = plans.slice().sort((a, b) => score.get(b.dataset.plan) - score.get(a.dataset.plan));
      plans.forEach((plan) => (plan.hidden = plan !== best));
      chips?.replaceChildren(...picked.map((input) => {
        const chip = document.createElement('span');
        chip.className = 'kodza-plan-finder__chip';
        chip.textContent = input.dataset.reason || input.closest('.kodza-plan-finder__option')?.querySelector('.kodza-plan-finder__name')?.textContent || input.value;
        return chip;
      }));
      if (altName) altName.textContent = second?.querySelector('.kodza-plan-finder__plan-name')?.textContent || '';
      if (altPrice) altPrice.textContent = second?.querySelector('.kodza-plan-finder__price')?.textContent || '';
      alt?.querySelectorAll(':scope > :not(button)').forEach((el) => (el.hidden = !second));
    };

    const partsOf = (panel) => (panel === result
      ? [...panel.children]
      : [$('.kodza-plan-finder__title > span', panel), ...panel.querySelectorAll('.kodza-plan-finder__option')].filter(Boolean));

    const focusIn = (panel) => {
      const target = panel === result
        ? $('.kodza-plan-finder__plan:not([hidden]) .kodza-plan-finder__cta', panel) || $('.kodza-plan-finder__again', panel)
        : $('.kodza-plan-finder__input:checked', panel) || $('.kodza-plan-finder__input', panel);
      target?.focus({ preventScroll: true });
    };

    const go = (to, dir) => {
      if (busy || to === current || to < 0 || to > total) return;
      const from = panels[current];
      const next = panels[to];
      if (next === result) showResult();
      const h0 = view.offsetHeight;
      from.classList.remove('is-on');
      from.classList.add('is-off');
      from.inert = true;
      next.classList.add('is-on');
      next.inert = false;
      const h1 = view.offsetHeight;
      current = to;
      if (back) back.disabled = to === 0;
      progress(to);
      roll(stepText(to), dir);
      if (keyboard) focusIn(next);
      const done = () => from.classList.remove('is-off');
      if (still) return done();
      busy = true;
      view.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: SLIDE * pace, easing: EASE });
      const exits = partsOf(from).map((el, i) => el.animate(
        i === 0 && from !== result
          ? [{ transform: 'none' }, { transform: 'translateY(-110%)' }]
          : [{ transform: 'none', opacity: 1 }, { opacity: 0, offset: 0.55 }, { transform: `translateX(${-dir * (SHIFT - 8)}px)`, opacity: 0 }],
        { duration: EXIT * pace, delay: i * 35 * pace, easing: EASE, fill: 'forwards' },
      ));
      const enter = (el, frames, duration, delay) => el.animate(frames, { duration: duration * pace, delay: delay * pace, easing: OUT, fill: 'backwards' });
      if (next === result) {
        const round = getComputedStyle(card).borderTopLeftRadius;
        enter(card, [
          { transform: 'translateY(56px)', opacity: 0, clipPath: `inset(0 0 100% 0 round ${round})` },
          { transform: 'none', opacity: 1, clipPath: `inset(0 0 0 0 round ${round})` },
        ], RISE, 220);
        card.querySelectorAll('.kodza-plan-finder__plan:not([hidden]) .kodza-plan-finder__head > *, .kodza-plan-finder__why, .kodza-plan-finder__plan:not([hidden]) .kodza-plan-finder__features, .kodza-plan-finder__plan:not([hidden]) .kodza-plan-finder__cta')
          .forEach((el, i) => enter(el, [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], SLIDE, 420 + i * 60));
        card.querySelectorAll('.kodza-plan-finder__chip')
          .forEach((el, i) => enter(el, [{ transform: 'scale(0.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], 500, 700 + i * 110));
        if (alt) enter(alt, [{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], SLIDE, 1000);
      } else {
        const title = $('.kodza-plan-finder__title > span', next);
        if (title) enter(title, [{ transform: 'translateY(110%)' }, { transform: 'none' }], 800, 180);
        next.querySelectorAll('.kodza-plan-finder__option')
          .forEach((el, i) => enter(el, [{ transform: `translateX(${dir * SHIFT}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], SLIDE, 280 + i * 60));
      }
      Promise.all(exits.map((a) => a.finished)).then(() => {
        exits.forEach((a) => a.cancel());
        done();
        busy = false;
      }, () => {});
    };

    // A pick moves on once its check has drawn in; the arrows only move the choice
    const pick = (input) => {
      const index = questions.indexOf(input.closest('.kodza-plan-finder__question'));
      if (busy || index !== current) return;
      later(() => {
        if (current === index && input.checked) go(index + 1, 1);
      }, still ? 0 : PICK * pace);
    };

    root.addEventListener('pointerdown', () => (keyboard = false), { signal });
    root.addEventListener('keydown', (event) => {
      keyboard = true;
      const input = event.target.closest?.('.kodza-plan-finder__input');
      if (!input || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      if (!input.checked) {
        input.checked = true;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
      pick(input);
    }, { signal });
    view.addEventListener('click', (event) => {
      const input = event.target.closest?.('.kodza-plan-finder__input');
      if (input && !keyboard) pick(input);
    }, { signal });
    back?.addEventListener('click', () => go(current - 1, -1), { signal });
    root.addEventListener('reset', () => go(0, -1), { signal });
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
