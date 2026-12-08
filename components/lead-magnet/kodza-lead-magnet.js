// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Lead Magnet
// Keeps the field honest (it checks the address before anything leaves, turns the ring while it
// is sent), then hands the file over: the button rolls away, the download link rolls in and the
// pill widens to its words, while the field says where the copy went. Sending it is yours, two
// ways:
// - the form's action and method (Mailchimp, Brevo, a WordPress plugin's endpoint): the script
//   posts the fields there. Another site's answer cannot be read, so it counts as sent;
// - or cancel the "kodza:subscribe" event on the form (detail: { data, done, fail }) and send it
//   yourself, then call detail.done(), or detail.done(url) to hand over a link made for this
//   address, or detail.fail("Your message") to show it in place of the hint.
// form.kodzaSubscribe = { done, fail, reset } does the same from anywhere. The failure message
// defaults to data-fail on the form. The words the script writes are data-text-* attributes on the
// root (below). The motion is CSS, but for the pill's width, animated here.
(() => {
  const SELECTOR = '.kodza-lead-magnet';
  // The words the script writes, each one replaced by data-text-<key> on the root:
  // data-text-sent="A copy went to {email}"
  const WORDS = {
    sent: 'Also sent to {email}',
    fail: 'Could not send. Try again.',
  };
  // The ring turns at least this long (ms), so a fast answer never flashes it
  const MIN_SPIN = 700;
  // The pill's width, from the button's words to the download's (ms)
  const RESIZE = 600;
  const RESIZE_EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const fill = (words, values) => words.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));
  let uid = 0;

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const text = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];

    const form = root.querySelector('.kodza-lead-magnet__form');
    if (!form) return;
    const input = form.querySelector('.kodza-lead-magnet__input');
    const box = form.querySelector('.kodza-lead-magnet__box');
    const sent = form.querySelector('.kodza-lead-magnet__sent');
    const action = form.querySelector('.kodza-lead-magnet__action');
    const button = form.querySelector('.kodza-lead-magnet__button');
    const download = form.querySelector('.kodza-lead-magnet__download');
    const hint = form.querySelector('.kodza-lead-magnet__hint');
    const error = form.querySelector('.kodza-lead-magnet__error');
    if (!input || !box || !action || !button || !download || !error) return;
    const minSpin = still ? 0 : MIN_SPIN * pace;
    const href = download.getAttribute('href');
    download.inert = true;

    const prefix = `kodza-lead-magnet-${++uid}`;
    const described = [];
    if (hint) described.push((hint.id = `${prefix}-hint`));
    described.push((error.id = `${prefix}-error`));
    input.setAttribute('aria-describedby', described.join(' '));

    // The script says what is wrong, in the field's own line, instead of the browser's bubble
    const validated = form.noValidate;
    form.noValidate = true;

    // Focus is only moved for a visitor on the keyboard: after a click, a ring would show
    let fromKeyboard = false;
    form.addEventListener('keydown', () => { fromKeyboard = true; }, { signal });
    form.addEventListener('pointerdown', () => { fromKeyboard = false; }, { signal });

    const check = () => {
      const bad = !input.validity.valid;
      error.textContent = bad ? input.dataset.error || input.validationMessage : '';
      input.setAttribute('aria-invalid', String(bad));
      return !bad;
    };

    // The pill's width follows what it shows: measured before and after, then animated between.
    // The line about the copy keeps its final width meanwhile, so it never rewraps on the way
    let resizing = null;
    const resize = (change) => {
      resizing?.cancel();
      if (sent) sent.style.width = '';
      const from = action.offsetWidth;
      change();
      const to = action.offsetWidth;
      if (still || from === to) return;
      if (sent) sent.style.width = `${sent.offsetWidth}px`;
      resizing = action.animate({ width: [`${from}px`, `${to}px`] }, { duration: RESIZE * pace, easing: RESIZE_EASE });
      resizing.finished.then(() => { if (sent) sent.style.width = ''; }, () => {});
    };

    const set = (state) => {
      const swap = (state === 'done') !== (form.dataset.state === 'done');
      const apply = () => {
        if (state) form.dataset.state = state;
        else delete form.dataset.state;
      };
      if (swap) resize(apply);
      else apply();
      input.readOnly = Boolean(state);
      if (state === 'sending') form.setAttribute('aria-busy', 'true');
      else form.removeAttribute('aria-busy');
      box.inert = state === 'done';
      button.inert = state === 'done';
      download.inert = state !== 'done';
      if (sent) sent.textContent = state === 'done' ? fill(text('sent'), { email: input.value.trim() }) : '';
    };

    let token = 0; // a reset or a new send voids the answer of the one before
    let timer = 0;
    let started = 0;
    // An answer lands once the ring has turned long enough
    const later = (id, fn) => {
      clearTimeout(timer);
      timer = setTimeout(() => id === token && form.dataset.state === 'sending' && fn(), Math.max(0, minSpin - (performance.now() - started)));
    };
    const finish = (url) => {
      if (typeof url === 'string' && url) download.setAttribute('href', url);
      set('done');
      if (fromKeyboard) download.focus({ preventScroll: true });
    };
    const failWith = (reason) => {
      set();
      form.dataset.failed = '';
      error.textContent = reason || form.dataset.fail || text('fail');
    };
    const reset = () => {
      token += 1;
      clearTimeout(timer);
      delete form.dataset.failed;
      input.value = '';
      input.removeAttribute('aria-invalid');
      error.textContent = '';
      set();
      if (href === null) download.removeAttribute('href');
      else download.setAttribute('href', href);
    };

    const send = () => {
      const id = ++token;
      started = performance.now();
      const data = new FormData(form);
      set('sending');
      const ok = (url) => later(id, () => finish(url));
      const ko = (reason) => later(id, () => failWith(reason));
      const mine = form.dispatchEvent(new CustomEvent('kodza:subscribe', { bubbles: true, cancelable: true, detail: { data, done: ok, fail: ko } }));
      if (!mine) return; // the page sends it, and calls done or fail
      const target = form.getAttribute('action');
      if (!target) {
        console.warn('Kodza Lead Magnet: the form has no action, and nothing handled kodza:subscribe.');
        return ko();
      }
      const url = new URL(target, location.href);
      const method = (form.getAttribute('method') || 'get').toUpperCase();
      const fields = new URLSearchParams();
      data.forEach((value, name) => typeof value === 'string' && fields.append(name, value));
      if (method === 'GET') fields.forEach((value, name) => url.searchParams.append(name, value));
      const same = url.origin === location.origin;
      fetch(url, {
        method,
        body: method === 'GET' ? undefined : fields,
        mode: same ? 'same-origin' : 'no-cors',
        credentials: same ? 'same-origin' : 'omit',
        signal,
      }).then((response) => (response.type === 'opaque' || response.ok ? ok() : ko()), () => !signal.aborted && ko());
    };

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (form.dataset.state) return;
      delete form.dataset.failed;
      if (check()) send();
      else input.focus();
    }, { signal });
    // Judged when the visitor leaves a filled field, then live while they fix it
    input.addEventListener('blur', () => input.value && !form.dataset.state && check(), { signal });
    input.addEventListener('input', () => {
      if (form.dataset.failed !== undefined) {
        delete form.dataset.failed;
        error.textContent = '';
      }
      if (input.getAttribute('aria-invalid') === 'true') check();
    }, { signal });

    form.kodzaSubscribe = {
      done: (url) => later(token, () => finish(url)),
      fail: (reason) => later(token, () => failWith(reason)),
      reset,
    };
    signal.addEventListener('abort', () => {
      token += 1;
      clearTimeout(timer);
      resizing?.cancel();
      delete form.kodzaSubscribe;
      form.noValidate = validated;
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
