// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Stepper
// Moves between the steps (Next, Back, or a click on a finished step), fills the line, marks
// the steps and swaps the panels: the old one leaves while the new one comes in from the side
// you are heading to. After the last step, Next shows the .kodza-stepper__done panel and
// becomes "Start over", its label rolling to the new word. Fires "kodza:step" with { step }
// (0-based; steps.length means done).
// The words are below; each can be set per stepper with data-text-<name> (data-text-last="…"),
// {n}, {total} and {label} are filled in. data-last and data-again on the button still work.
(() => {
  const SELECTOR = '.kodza-stepper';
  const WORDS = {
    last: 'Finish', // the button, on the last step
    again: 'Start over', // the button, once everything is done
    step: 'Step {n}', // a step with no label of its own
    dot: '{label}, step {n} of {total}', // each dot of the line, as a screen reader reads it
    dotDone: '{label}, step {n} of {total}, done',
    dotCurrent: '{label}, step {n} of {total}, current',
  };
  const format = (words, values) => words.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  // One instance. Everything it starts is tied to `signal`, so kodza:destroy stops it all
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const steps = [...root.querySelectorAll('.kodza-stepper__step')];
    const panels = [...root.querySelectorAll('.kodza-stepper__panel:not(.kodza-stepper__done)')];
    const done = root.querySelector('.kodza-stepper__done');
    const back = root.querySelector('.kodza-stepper__back');
    const next = root.querySelector('.kodza-stepper__next');
    if (!steps.length || !next) return;
    const all = [...panels, done].filter(Boolean);
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const labels = {
      next: next.textContent.trim(),
      last: root.dataset.textLast || next.dataset.last || WORDS.last,
      again: root.dataset.textAgain || next.dataset.again || WORDS.again,
    };
    const style = getComputedStyle(root);
    const duration = (parseFloat(style.getPropertyValue('--kz-stepper-duration')) * 1000 || 600) * pace;
    const ease = style.getPropertyValue('--kz-stepper-ease').trim() || 'ease';
    root.style.setProperty('--kz-stepper-n', steps.length);

    // The label sits in a little window, and the button is as wide as its longest label
    const roll = document.createElement('span');
    roll.className = 'kodza-stepper__roll';
    const shown = document.createElement('span');
    shown.textContent = labels.next;
    roll.append(shown);
    next.replaceChildren(roll);
    next.style.minWidth = `${Math.max(...[labels.next, labels.last, labels.again].map((text) => {
      shown.textContent = text;
      return next.offsetWidth;
    }))}px`;
    shown.textContent = labels.next;

    const setLabel = (text) => {
      const prev = roll.lastElementChild;
      if (prev.textContent === text) return;
      const span = document.createElement('span');
      span.textContent = text;
      roll.append(span);
      if (still) return prev.remove();
      prev.setAttribute('aria-hidden', 'true');
      prev.animate([{ transform: 'none' }, { transform: 'translateY(-110%)' }], { duration: duration * 0.8, easing: ease, fill: 'forwards' }).finished.then(() => prev.remove());
      span.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: duration * 0.8, easing: ease });
    };

    let current = -1;
    const go = (index) => {
      const target = Math.max(0, Math.min(steps.length, index));
      if (target === current) return;
      const forward = target > current;
      const finished = target === steps.length;
      steps.forEach((step, i) => {
        step.classList.toggle('is-done', i < target);
        step.classList.toggle('is-current', i === target);
        const dot = step.querySelector('.kodza-stepper__dot');
        const label = step.querySelector('.kodza-stepper__label')?.textContent.trim() || format(word('step'), { n: i + 1 });
        dot.disabled = i >= target;
        dot.setAttribute('aria-label', format(word(i < target ? 'dotDone' : i === target ? 'dotCurrent' : 'dot'), { label, n: i + 1, total: steps.length }));
        if (i === target) step.setAttribute('aria-current', 'step');
        else step.removeAttribute('aria-current');
      });
      root.style.setProperty('--kz-stepper-progress', steps.length > 1 ? Math.min(target, steps.length - 1) / (steps.length - 1) : 1);

      // The old panel leaves on the side you come from, the new one enters from the other
      const show = finished ? done : panels[target];
      root.style.setProperty('--kz-stepper-leave', forward ? -1 : 1);
      all.forEach((panel) => {
        if (panel !== show) panel.classList.remove('is-active');
      });
      if (show) {
        if (current >= 0) {
          show.classList.add('is-from');
          void show.offsetWidth;
          show.classList.remove('is-from');
        }
        show.classList.add('is-active');
      }

      if (back) back.disabled = target === 0 || finished;
      setLabel(finished ? labels.again : target === steps.length - 1 ? labels.last : labels.next);
      current = target;
      root.dispatchEvent(new CustomEvent('kodza:step', { detail: { step: target }, bubbles: true }));
    };

    next.addEventListener('click', () => go(current === steps.length ? 0 : current + 1), { signal });
    back?.addEventListener('click', () => go(current - 1), { signal });
    steps.forEach((step, i) => step.querySelector('.kodza-stepper__dot')?.addEventListener('click', () => go(i), { signal }));

    // From here, the panels are shown by the script (stacked), not by the hidden attribute
    all.forEach((panel) => panel.removeAttribute('hidden'));
    root.classList.add('is-ready');
    go(0);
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
