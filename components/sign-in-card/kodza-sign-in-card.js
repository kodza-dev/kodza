// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Sign-in Card
// One card for the three ways in: sign in, create an account, or get a link by email. The ink pill
// slides between the two tabs, the name and password rows fold in and out, every word that changes
// rolls, and the space around the card keeps the height of its tallest mode, so the page below
// never moves. A faulty email gets its error under the field; a good one fires "kodza:submit"
// (cancelable, detail { mode: "in" | "up" | "link", data: FormData, wait(promise) }). Cancel it to
// send the form yourself: the button says it is working until the promise given to wait() settles,
// then the card answers in place (a rejected promise shows the failed message). Otherwise the form
// is sent the usual way, to its action.
// Settings: the --kz-sign-in-* variables in the CSS, the words in data-text-* on the root (each key
// of WORDS below, "{email}" standing for the address) and the durations below.
(() => {
  const SELECTOR = '.kodza-sign-in';
  const ROLL = 450; // a word rolling to the next one (ms)
  const GROW = 700; // the card taking the height of its answer, and back
  const LEAVE = 420; // the form sliding out when the card answers
  const ENTER = 650; // the answer sliding in, after ENTER_DELAY
  const ENTER_DELAY = 140;
  const SLIDE = 48; // how far they slide (px)
  const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
  const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const WORDS = {
    inTitle: 'Welcome back.', // data-text-in-title
    inSubmit: 'Sign in', // data-text-in-submit
    upTitle: 'Start in a minute.', // data-text-up-title
    upSubmit: 'Create account', // data-text-up-submit
    linkTitle: 'No password needed.', // data-text-link-title
    linkSubmit: 'Send link', // data-text-link-submit
    toLink: 'Email me a link instead', // data-text-to-link
    toPassword: 'Use a password instead', // data-text-to-password
    sending: 'One sec…', // data-text-sending
    invalid: "That doesn't look like an email address.", // data-text-invalid
    empty: 'Enter your email to continue.', // data-text-empty
    failed: "That didn't go through. Try again in a moment.", // data-text-failed
    show: 'Show', // data-text-show
    hide: 'Hide', // data-text-hide
    showLabel: 'Show password', // data-text-show-label
    inDone: "You're in.", // data-text-in-done
    inDoneText: 'Signed in as {email}. A real site would take you to your account now.', // data-text-in-done-text
    inBack: 'Sign out', // data-text-in-back
    upDone: 'Account created.', // data-text-up-done
    upDoneText: 'One last step: confirm the address we just emailed to {email}.', // data-text-up-done-text
    upBack: 'Wrong address? Start again', // data-text-up-back
    linkDone: 'Check your inbox.', // data-text-link-done
    linkDoneText: 'We sent a sign-in link to {email}. It works for 15 minutes, once.', // data-text-link-done-text
    linkBack: 'Use a different email', // data-text-link-back
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };

  function mount(root, signal) {
    const card = root.querySelector('.kodza-sign-in__card');
    const tabs = root.querySelector('.kodza-sign-in__tabs');
    const stage = root.querySelector('.kodza-sign-in__stage');
    const main = root.querySelector('.kodza-sign-in__main');
    const done = root.querySelector('.kodza-sign-in__done');
    const form = root.querySelector('.kodza-sign-in__form');
    const email = form?.querySelector('input[name="email"]');
    const submit = form?.querySelector('.kodza-sign-in__submit');
    if (!card || !stage || !main || !done || !form || !email || !submit) return;
    const pace = paceOf(root);
    const still = reduceMotion || !pace;
    const ms = (t) => t * pace;
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];

    const buttons = tabs ? [...tabs.querySelectorAll('.kodza-sign-in__tab')] : [];
    const nameRow = form.querySelector('[data-row="name"]');
    const pwRow = form.querySelector('[data-row="password"]');
    const pw = pwRow?.querySelector('input');
    const pwField = pwRow?.querySelector('.kodza-sign-in__field');
    const message = form.querySelector('.kodza-sign-in__message');
    const note = message?.querySelector('.kodza-sign-in__note');
    const magic = form.querySelector('.kodza-sign-in__magic');
    const forgot = form.querySelector('.kodza-sign-in__forgot');
    const title = main.querySelector('.kodza-sign-in__title');
    const doneTitle = done.querySelector('.kodza-sign-in__title');
    const doneText = done.querySelector('.kodza-sign-in__sub');
    const back = done.querySelector('.kodza-sign-in__back');

    const running = new Set();
    const keep = (anim) => {
      running.add(anim);
      anim.finished.catch(() => {}).then(() => running.delete(anim));
      return anim;
    };
    signal.addEventListener('abort', () => running.forEach((anim) => anim.cancel()), { once: true });

    // Every word the script changes sits in a slot it rolls in
    const slotOf = (el) => {
      if (!el) return null;
      const slot = document.createElement('span');
      const line = document.createElement('span');
      slot.className = 'kodza-sign-in__slot';
      line.textContent = el.textContent;
      slot.append(line);
      el.replaceChildren(slot);
      return slot;
    };
    const roll = (slot, text, dir = 1) => {
      if (!slot) return;
      const old = slot.lastElementChild;
      if (old && old.textContent === text) return;
      const next = document.createElement('span');
      next.textContent = text;
      slot.append(next);
      if (still || !old) {
        old?.remove();
        return;
      }
      keep(old.animate([{ transform: 'none' }, { transform: `translateY(${-dir * 105}%)` }], { duration: ms(ROLL), easing: EASE, fill: 'forwards' }))
        .finished.then(() => old.remove(), () => {});
      keep(next.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: 'none' }], { duration: ms(ROLL), easing: EASE }));
    };
    const titleSlot = slotOf(title);
    const submitSlot = slotOf(submit);
    const magicSlot = slotOf(magic);
    const noteSlot = slotOf(note);

    // The eye of the password, as a word: Show, Hide
    let show = null;
    let showSlot = null;
    if (pw && pwField) {
      show = document.createElement('button');
      show.type = 'button';
      show.className = 'kodza-sign-in__show';
      show.setAttribute('aria-label', word('showLabel'));
      show.setAttribute('aria-pressed', 'false');
      show.textContent = word('show');
      pwField.append(show);
      showSlot = slotOf(show);
      show.addEventListener('click', (event) => {
        event.preventDefault();
        const on = pw.type === 'password';
        pw.type = on ? 'text' : 'password';
        show.setAttribute('aria-pressed', String(on));
        roll(showSlot, word(on ? 'hide' : 'show'), on ? 1 : -1);
      }, { signal });
    }

    // The ink pill, cut by clip-path to the chosen tab
    let ink = null;
    const pressed = () => buttons.find((b) => b.getAttribute('aria-pressed') === 'true') || buttons[0];
    const place = () => {
      if (!ink) return;
      const b = pressed();
      const pad = parseFloat(getComputedStyle(ink).paddingTop) || 4;
      const radius = getComputedStyle(ink).borderTopLeftRadius;
      ink.style.clipPath = `inset(${pad}px ${tabs.clientWidth - b.offsetLeft - b.offsetWidth}px ${pad}px ${b.offsetLeft}px round ${radius})`;
    };
    if (buttons.length > 1) {
      ink = document.createElement('div');
      ink.className = 'kodza-sign-in__ink';
      ink.setAttribute('aria-hidden', 'true');
      buttons.forEach((b) => {
        const copy = document.createElement('span');
        copy.textContent = b.textContent;
        ink.append(copy);
      });
      tabs.append(ink);
      place();
      const watchTabs = new ResizeObserver(place);
      watchTabs.observe(tabs);
      signal.addEventListener('abort', () => watchTabs.disconnect(), { once: true });
    }

    let mode = pressed()?.dataset.mode === 'up' ? 'up' : 'in';
    let link = false;
    let busy = false;
    const now = () => (link ? 'link' : mode);

    // A folded row is out of the form too: not sent, not in the tab order
    const fold = (row, on) => {
      if (!row) return;
      row.classList.toggle('is-shut', !on);
      row.inert = !on;
      row.querySelectorAll('input').forEach((input) => { input.disabled = !on; });
    };
    const sync = (dir = 1) => {
      roll(titleSlot, word(`${now()}Title`), dir);
      roll(submitSlot, word(`${now()}Submit`), dir);
      roll(magicSlot, word(link ? 'toPassword' : 'toLink'), dir);
      fold(nameRow, mode === 'up' && !link);
      fold(pwRow, !link);
      if (forgot) {
        const off = mode === 'up' || link;
        forgot.classList.toggle('is-off', off);
        forgot.tabIndex = off ? -1 : 0;
      }
      if (pw) pw.autocomplete = mode === 'up' ? 'new-password' : 'current-password';
    };
    const error = (text) => {
      if (!message) return;
      message.classList.toggle('is-error', !!text);
      roll(noteSlot, text || ' ', text ? 1 : -1);
      email.setAttribute('aria-invalid', String(!!text));
    };

    // The space keeps the height of the tallest mode: every fold open, measured without transition
    const reserve = () => {
      if (main.hidden) return;
      const rows = [nameRow, pwRow].filter(Boolean);
      const was = rows.map((row) => row.classList.contains('is-shut'));
      root.classList.add('is-measuring');
      root.style.minHeight = '';
      rows.forEach((row) => row.classList.remove('is-shut'));
      const height = root.offsetHeight;
      rows.forEach((row, k) => row.classList.toggle('is-shut', was[k]));
      void root.offsetHeight;
      root.classList.remove('is-measuring');
      root.style.minHeight = `${height}px`;
    };
    sync();
    reserve();
    document.fonts?.ready.then(() => signal.aborted || reserve());
    let width = root.offsetWidth;
    const watch = new ResizeObserver(() => {
      if (root.offsetWidth === width) return;
      width = root.offsetWidth;
      reserve();
    });
    watch.observe(root);
    signal.addEventListener('abort', () => {
      watch.disconnect();
      root.style.minHeight = '';
    }, { once: true });

    buttons.forEach((b, i) => b.addEventListener('click', () => {
      if (b.getAttribute('aria-pressed') === 'true' || busy || main.hidden) return;
      const from = buttons.indexOf(pressed());
      buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      place();
      mode = b.dataset.mode === 'up' ? 'up' : 'in';
      link = false;
      sync(i > from ? 1 : -1);
    }, { signal }));
    magic?.addEventListener('click', () => {
      link = !link;
      sync(link ? 1 : -1);
    }, { signal });
    email.addEventListener('input', () => {
      if (message?.classList.contains('is-error')) error('');
    }, { signal });

    // The form leaves on one side while the answer comes in from the other, and the card eases
    // to its new height
    const swap = (from, to, dir) => {
      const h0 = stage.offsetHeight;
      from.hidden = true;
      to.hidden = false;
      const h1 = stage.offsetHeight;
      if (still) return;
      from.hidden = false;
      from.classList.add('is-leaving');
      stage.classList.add('is-moving');
      const grow = keep(stage.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: ms(GROW), easing: EASE }));
      keep(from.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-dir * SLIDE}px)`, opacity: 0 }], { duration: ms(LEAVE), easing: EASE, fill: 'forwards' }))
        .finished.then((anim) => {
          from.hidden = true;
          from.classList.remove('is-leaving');
          anim.cancel();
        }, () => {});
      keep(to.animate([{ transform: `translateX(${dir * SLIDE}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: ms(ENTER), delay: ms(ENTER_DELAY), easing: OUT, fill: 'backwards' }));
      grow.finished.then(() => stage.classList.remove('is-moving'), () => {});
    };

    form.addEventListener('submit', async (event) => {
      if (busy) {
        event.preventDefault();
        return;
      }
      const value = email.value.trim();
      if (!EMAIL.test(value)) {
        event.preventDefault();
        error(word(value ? 'invalid' : 'empty'));
        email.focus();
        return;
      }
      let until = null;
      const as = now();
      const told = root.dispatchEvent(new CustomEvent('kodza:submit', {
        bubbles: true,
        cancelable: true,
        detail: { mode: as, data: new FormData(form), wait: (promise) => { until = promise; } },
      }));
      if (told) return;
      event.preventDefault();
      busy = true;
      submit.setAttribute('aria-busy', 'true');
      roll(submitSlot, word('sending'));
      let failed = false;
      if (until) await Promise.resolve(until).catch(() => { failed = true; });
      if (signal.aborted) return;
      submit.removeAttribute('aria-busy');
      busy = false;
      if (failed) {
        roll(submitSlot, word(`${as}Submit`), -1);
        error(word('failed'));
        return;
      }
      doneTitle.textContent = word(`${as}Done`);
      doneText.textContent = word(`${as}DoneText`).replace('{email}', value);
      back.textContent = word(`${as}Back`);
      swap(main, done, 1);
      back.focus({ preventScroll: true });
    }, { signal });

    back?.addEventListener('click', () => {
      roll(submitSlot, word(`${now()}Submit`), -1);
      swap(done, main, -1);
      email.focus({ preventScroll: true });
      email.select();
    }, { signal });
  }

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
