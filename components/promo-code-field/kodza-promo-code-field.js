// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Promo Code Field
// Unfolds the field, checks the code, turns a good one into a chip and rolls the totals to the
// new price; a wrong one gets its error under the field, and the focus stays in it.
// The codes: data-codes on the root, a JSON object of CODE: { label, percent | amount | shipping }
// (percent off the subtotal, an amount off, or the new shipping cost). The prices come from
// data-subtotal, data-shipping and data-currency, written in the language of the page.
// Checked by the server instead: every code fires "kodza:promo-apply" (cancelable, detail { code,
// wait(promise) }). Cancel it and give wait() a promise that resolves to the same kind of object
// ({ label, percent, amount, shipping, or the ready numbers discount and total }), or to null for
// a code that does not exist; a rejected promise says the check failed. Removing a code fires
// "kodza:promo-remove" (detail { code }). Left alone, the form posts coupon_code like any form.
// Settings: the --kz-promo-* variables in the CSS, the words in data-text-* on the root (each key
// of WORDS below) and the durations below.
(() => {
  const SELECTOR = '.kodza-promo-code';
  const ROLL = 450; // a value or a word rolling (ms)
  const FOLD = 600; // a row folding, the --kz-promo-fold of the CSS: the focus moves once it lands
  const CHECK = 700; // the least time Apply says it is checking: a verdict at once reads as nothing happened (not motion, never scaled)
  const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
  const WORDS = {
    checking: 'Checking…', // data-text-checking
    empty: 'Type a code first.', // data-text-empty
    invalid: '“{code}” isn’t a valid code. Check the spelling.', // data-text-invalid
    failed: 'We couldn’t check the code. Try again.', // data-text-failed
    free: 'Free', // data-text-free, shipping at zero
    remove: 'Remove code {code}', // data-text-remove
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let count = 0;

  // One instance. Everything it starts is tied to `signal`, so kodza:destroy stops it all
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const ms = (value) => (still ? 0 : value * pace);
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const q = (name) => root.querySelector(`.kodza-promo-code__${name}`);
    const form = q('form');
    const input = q('input');
    const apply = q('apply');
    const toggle = q('toggle');
    const error = q('error');
    const chip = q('chip');
    const remove = q('remove');
    if (!form || !input || !apply || !toggle || !error || !chip || !remove) return;
    const folds = {
      toggle: q('fold--toggle'),
      form: q('fold--form'),
      chip: q('fold--chip'),
      discount: q('fold--discount'),
    };
    let codes = {};
    try {
      codes = JSON.parse(root.dataset.codes || '{}');
    } catch {}
    const lang = root.closest('[lang]')?.lang || document.documentElement.lang || undefined;
    const currency = root.dataset.currency || 'EUR';
    let format;
    try {
      format = new Intl.NumberFormat(lang, { style: 'currency', currency });
    } catch {
      format = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'EUR' });
    }
    const money = (n) => format.format(n);
    const subtotal = parseFloat(root.dataset.subtotal) || 0;
    const shipping = parseFloat(root.dataset.shipping) || 0;

    const animations = new Set();
    const keep = (animation) => {
      animations.add(animation);
      animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
      return animation;
    };
    signal.addEventListener('abort', () => animations.forEach((animation) => animation.cancel()), { once: true });

    // Every value that rolls gets its text in a span
    const slot = (el) => {
      if (el && !el.querySelector(':scope > .kodza-promo-code__roll')) {
        el.replaceChildren(Object.assign(document.createElement('span'), { className: 'kodza-promo-code__roll', textContent: el.textContent.trim() }));
      }
      return el;
    };
    const values = {
      shipping: slot(root.querySelector('[data-promo="shipping"]')),
      discount: slot(root.querySelector('[data-promo="discount"]')),
      total: slot(root.querySelector('[data-promo="total"]')),
    };
    // Apply's word rolls inside its own line-high box: the button is taller than the word
    const applyText = apply.querySelector(':scope > .kodza-promo-code__apply-text')
      || apply.appendChild(Object.assign(document.createElement('span'), { className: 'kodza-promo-code__apply-text', textContent: apply.textContent.trim() }));
    [...apply.childNodes].forEach((node) => node !== applyText && node.remove());
    slot(applyText);
    const applyWord = applyText.textContent.trim();
    const roll = (el, text, dir = 1) => {
      if (!el) return;
      const old = el.lastElementChild;
      if (old && old.textContent === text) return;
      const next = Object.assign(document.createElement('span'), { className: 'kodza-promo-code__roll', textContent: text });
      el.append(next);
      if (still || !old) return old?.remove();
      old.setAttribute('aria-hidden', 'true');
      const timing = { duration: ms(ROLL), easing: EASE };
      keep(old.animate([{ transform: 'none' }, { transform: `translateY(${-dir * 105}%)` }], { ...timing, fill: 'forwards' }))
        .finished.then(() => old.remove(), () => {});
      keep(next.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: 'none' }], timing));
    };
    const fold = (el, open) => el?.classList.toggle('is-shut', !open);
    const later = (fn, wait) => {
      const timer = setTimeout(fn, ms(wait));
      signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
    };

    const id = `kodza-promo-${++count}`;
    const hint = q('hint');
    if (hint) hint.id = `${id}-hint`;
    error.id = `${id}-error`;
    input.setAttribute('aria-describedby', [hint?.id, error.id].filter(Boolean).join(' '));
    folds.form.id = `${id}-form`;
    toggle.setAttribute('aria-controls', folds.form.id);
    fold(folds.form, false);
    fold(folds.chip, false);
    fold(folds.discount, false);

    let applied = null;
    let busy = false;

    const totals = (deal, dir) => {
      const ship = deal && Number.isFinite(deal.shipping) ? deal.shipping : shipping;
      let off = 0;
      if (deal && Number.isFinite(deal.discount)) off = deal.discount;
      else if (deal && deal.percent) off = Math.round(subtotal * deal.percent) / 100;
      else if (deal && deal.amount) off = Math.min(deal.amount, subtotal);
      const total = deal && Number.isFinite(deal.total) ? deal.total : subtotal - off + ship;
      roll(values.shipping, ship === 0 ? word('free') : money(ship), dir);
      roll(values.discount, `−${money(off)}`, dir);
      fold(folds.discount, off > 0);
      roll(values.total, money(total), dir);
    };

    const say = (text) => {
      const wasInvalid = input.getAttribute('aria-invalid') === 'true';
      if (wasInvalid && error.textContent !== text && !still) {
        keep(error.animate([{ opacity: 0, transform: 'translateY(40%)' }, { opacity: 1, transform: 'none' }], { duration: ms(ROLL), easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }));
      }
      error.textContent = text;
      input.setAttribute('aria-invalid', 'true');
    };
    const clear = () => input.setAttribute('aria-invalid', 'false');

    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      fold(folds.form, open);
      if (open) later(() => input.focus({ preventScroll: true }), FOLD * 0.4);
    }, { signal });

    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') clear();
    }, { signal });

    form.addEventListener('submit', async (event) => {
      const code = input.value.trim().toUpperCase();
      if (busy) return event.preventDefault();
      if (!code) {
        event.preventDefault();
        say(word('empty'));
        input.focus();
        return;
      }
      let until;
      const local = root.dispatchEvent(new CustomEvent('kodza:promo-apply', {
        bubbles: true,
        cancelable: true,
        detail: { code, wait: (promise) => { until = promise; } },
      }));
      // No codes declared and nobody listening: the form posts, as it would without the script
      if (local && !root.dataset.codes) return;
      event.preventDefault();
      busy = true;
      apply.setAttribute('aria-busy', 'true');
      roll(applyText, word('checking'));
      let deal = null;
      let failed = false;
      const verdict = local ? Promise.resolve(codes[code] || null) : Promise.resolve(until);
      await Promise.all([
        verdict.then((value) => { deal = value || null; }, () => { failed = true; }),
        sleep(CHECK),
      ]);
      if (signal.aborted) return;
      roll(applyText, applyWord, -1);
      apply.removeAttribute('aria-busy');
      busy = false;
      if (failed || !deal) {
        say(failed ? word('failed') : word('invalid').replace('{code}', code));
        input.focus();
        return;
      }
      applied = code;
      clear();
      q('code').textContent = code;
      q('saving').textContent = deal.label || '';
      remove.setAttribute('aria-label', word('remove').replace('{code}', code));
      fold(folds.form, false);
      fold(folds.toggle, false);
      fold(folds.chip, true);
      toggle.setAttribute('aria-expanded', 'false');
      totals(deal, -1);
      remove.focus({ preventScroll: true });
    }, { signal });

    remove.addEventListener('click', () => {
      if (!applied) return;
      root.dispatchEvent(new CustomEvent('kodza:promo-remove', { bubbles: true, detail: { code: applied } }));
      applied = null;
      input.value = '';
      clear();
      fold(folds.chip, false);
      fold(folds.toggle, true);
      fold(folds.form, true);
      toggle.setAttribute('aria-expanded', 'true');
      totals(null, 1);
      // The remove button folds away under the focus: it goes to the field at once
      input.focus({ preventScroll: true });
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
