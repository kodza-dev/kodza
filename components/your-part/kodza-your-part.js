// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Your Part
// Shows what a project asks of the client. On a click, an inverted panel takes the right half of the
// section and the steps marked data-yours cross over to it; a second click, or Escape, gives it back.
// The panel is a copy of the section, laid on top of it, so both halves always line up.
// Settings: the steps, their times and both titles are in the HTML, the colours and the pace are
// the CSS variables. Screen readers hear the second title and the client's steps when the panel
// opens; data-text-status on the root sets how that is said.
(() => {
  const SELECTOR = '[data-kodza-your-part]';
  const WORDS = {
    status: '{answer} {steps}.', // read out when the panel opens
    step: '{name}, {time}', // each of the steps in it
  };
  const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all);

  // The text of an element on one line, a <br> read as a space
  const lineOf = (el) => {
    if (!el) return '';
    const copy = el.cloneNode(true);
    copy.querySelectorAll('br').forEach((br) => br.replaceWith(' '));
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }), so kodza:destroy stops it all.
  function mount(root, signal) {
    const inner = root.querySelector('.kodza-your-part__inner');
    const toggle = root.querySelector('.kodza-your-part__toggle');
    if (!inner || !toggle) return;
    const words = [...toggle.querySelectorAll('.kodza-your-part__word')];
    const yours = [...inner.querySelectorAll('.kodza-your-part__step[data-yours]')];
    const say = (key, values) => fill(root.getAttribute(`data-text-${key}`) ?? WORDS[key], values);
    const steps = yours.map((step) => say('step', {
      name: lineOf(step.querySelector('.kodza-your-part__name')),
      time: lineOf(step.querySelector('.kodza-your-part__time')),
    }));
    const message = say('status', { answer: lineOf(inner.querySelector('.kodza-your-part__answer')), steps: steps.join('. ') });
    let open = false;

    yours.forEach((step, n) => step.style.setProperty('--n', n + 1));
    toggle.setAttribute('aria-expanded', 'false');

    const panel = document.createElement('div');
    panel.className = 'kodza-your-part__panel';
    panel.setAttribute('aria-hidden', 'true');
    panel.inert = true;
    panel.append(inner.cloneNode(true));
    panel.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    const status = document.createElement('p');
    status.className = 'kodza-your-part__status';
    status.setAttribute('role', 'status');
    root.append(panel, status);

    function set(next) {
      open = next;
      root.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      words.forEach((word, n) => {
        if (n === Number(open)) word.removeAttribute('aria-hidden');
        else word.setAttribute('aria-hidden', 'true');
      });
      status.textContent = open ? message : '';
    }

    toggle.addEventListener('click', () => set(!open), { signal });
    root.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && open) set(false);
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
