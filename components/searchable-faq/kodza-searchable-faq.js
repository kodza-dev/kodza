// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Searchable FAQ
// Filters the questions as you type (answers and questions both count, accents and case aside),
// marks the words found, opens an answer that holds the word, builds the topics from data-topic
// with counters that roll, opens the question named in the address (#slug, the question's data-slug) and writes the
// FAQPage structured data (JSON-LD). Settings: the --kz-searchable-faq-* variables in the CSS, the
// constants below, data-schema="off" on the root (no JSON-LD) and the texts in WORDS, each one
// replaceable by a data-text-* attribute on the root (data-text-label="Search {n} questions").
(() => {
  const SELECTOR = '[data-kodza-searchable-faq]';
  const WORDS = {
    label: 'Search {n} answers', // the field's label, {n} the number of questions
    all: 'All', // the first topic
    topics: 'Topics', // the name of the topics for screen readers
    quote: '“{q}”', // the search, as echoed by "No match for …"
    results: '{n} answers', // announced to screen readers once the typing stops
    result: '1 answer',
    none: 'No answers',
  };
  const SHORTEST = 2; // letters a word needs before it filters
  const OPENS_AT = 3; // letters a word needs before it opens the answers that hold it
  const ANNOUNCE = 600; // ms of quiet before the count is read out (a wait, not motion)
  const FOLD_AWAY = 420; // ms, a question folding out of the list
  const UNFOLD = 520; // ms, a question coming back
  const OPEN = 520; // ms, an answer unfolding to its height
  const RISE = 620; // ms, its paragraphs rising into place
  const STAGGER = 70; // ms between two paragraphs
  const CLOSE = 420; // ms, an answer folding back
  const ROLL = 450; // ms, a counter rolling to its new number
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const FOLD = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const SWAP = 'cubic-bezier(0.76, 0, 0.24, 1)';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));
  const words = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  // Folds a text for the search (lower case, no accents) and keeps, for each folded character,
  // where it came from: a word found in the folded text is marked in the text as written
  const foldMap = (text) => {
    let out = '';
    const at = [];
    for (let i = 0; i < text.length; i += 1) {
      for (const char of text[i].normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()) {
        out += char;
        at.push(i);
      }
    }
    at.push(text.length);
    return { out, at };
  };
  const folded = (text) => foldMap(text).out;

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const own = (el) => el.closest(SELECTOR) === root;
    const pick = (selector) => [...root.querySelectorAll(selector)].filter(own);
    const [input] = pick('.kodza-searchable-faq__input');
    const [label] = pick('.kodza-searchable-faq__label');
    const [list] = pick('.kodza-searchable-faq__list');
    const [empty] = pick('.kodza-searchable-faq__empty');
    const [echo] = pick('.kodza-searchable-faq__echo');
    const items = pick('.kodza-searchable-faq__item').map((item) => {
      const question = item.querySelector('.kodza-searchable-faq__question');
      const panel = item.querySelector('.kodza-searchable-faq__panel');
      const q = folded(words(question));
      const a = folded(words(panel));
      return { item, question, panel, topic: item.dataset.topic?.trim() || '', q, a, hay: `${q} ${a}`, shown: true, auto: false };
    }).filter((entry) => entry.question && entry.panel);
    if (!list || !items.length) return;
    const timers = new Set();
    const later = (fn, ms) => {
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
      return id;
    };

    // The answers: open at their real height, paragraphs rising; close folding back
    const open = (entry) => {
      const { item, panel } = entry;
      item.classList.remove('is-closing');
      panel.getAnimations().forEach((animation) => animation.cancel());
      item.open = true;
      if (still || !entry.shown) return;
      panel.animate([{ height: '0px' }, { height: `${panel.scrollHeight}px` }], { duration: OPEN * pace, easing: EASE });
      [...panel.children].forEach((child, i) => child.animate([
        { opacity: 0, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'none' },
      ], { duration: RISE * pace, delay: (60 + i * STAGGER) * pace, easing: EASE, fill: 'backwards' }));
    };
    const close = (entry) => {
      const { item, panel } = entry;
      if (!item.open || item.classList.contains('is-closing')) return;
      if (still || !entry.shown) {
        item.open = false;
        return;
      }
      item.classList.add('is-closing');
      panel.animate([{ height: `${panel.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0.4 }], { duration: CLOSE * pace, easing: FOLD }).onfinish = () => {
        item.classList.remove('is-closing');
        item.open = false;
      };
    };
    items.forEach((entry) => {
      entry.item.querySelector('.kodza-searchable-faq__trigger')?.addEventListener('click', (event) => {
        event.preventDefault();
        entry.auto = false;
        if (entry.item.open && !entry.item.classList.contains('is-closing')) close(entry);
        else open(entry);
      }, { signal });
    });

    // A question (or the empty state) leaving or joining the list: its height folds to nothing or
    // unfolds from where it is, so the others slide into place
    const showing = new Map();
    const swap = (el, show, instant) => {
      if (showing.has(el) && showing.get(el) === show) return;
      showing.set(el, show);
      const from = el.hidden ? 0 : el.offsetHeight;
      const fade = el.hidden ? 0 : parseFloat(getComputedStyle(el).opacity);
      el.getAnimations().forEach((animation) => animation.cancel());
      el.inert = !show;
      if (show) el.hidden = false;
      if (still || instant) {
        el.hidden = !show;
        el.classList.remove('is-moving');
        return;
      }
      const to = show ? el.offsetHeight : 0;
      el.classList.add('is-moving');
      // The text clears in the first half of a fold and shows in the second half of an unfold,
      // so a half-height row never reads as squashed lines
      const motion = el.animate([
        { height: `${from}px`, opacity: fade },
        { opacity: show ? fade : 0, offset: 0.5 },
        { height: `${to}px`, opacity: show ? 1 : 0 },
      ], { duration: (show ? UNFOLD : FOLD_AWAY) * pace, easing: show ? EASE : FOLD, fill: 'forwards' });
      motion.onfinish = () => {
        el.classList.remove('is-moving');
        if (!show) el.hidden = true;
        motion.cancel();
      };
    };
    if (empty) {
      empty.hidden = true;
      showing.set(empty, false);
    }
    items.forEach((entry) => showing.set(entry.item, true));

    // The words found, marked inside the text nodes: links and markup of the answer stay as they are
    const unmark = (el) => {
      el.querySelectorAll('mark.kodza-searchable-faq__mark').forEach((mark) => mark.replaceWith(...mark.childNodes));
      el.normalize();
    };
    const highlight = (el, tokens) => {
      unmark(el);
      if (!tokens.length) return;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach((node) => {
        const text = node.nodeValue;
        const { out, at } = foldMap(text);
        const hits = [];
        tokens.forEach((token) => {
          for (let i = out.indexOf(token); i > -1; i = out.indexOf(token, i + token.length)) hits.push([at[i], at[i + token.length - 1] + 1]);
        });
        if (!hits.length) return;
        hits.sort((x, y) => x[0] - y[0]);
        const merged = [hits[0]];
        hits.slice(1).forEach((hit) => {
          const last = merged[merged.length - 1];
          if (hit[0] <= last[1]) last[1] = Math.max(last[1], hit[1]);
          else merged.push(hit);
        });
        const parts = document.createDocumentFragment();
        let from = 0;
        merged.forEach(([a, b]) => {
          if (a > from) parts.append(text.slice(from, a));
          const mark = document.createElement('mark');
          mark.className = 'kodza-searchable-faq__mark';
          mark.textContent = text.slice(a, b);
          parts.append(mark);
          from = b;
        });
        if (from < text.length) parts.append(text.slice(from));
        node.replaceWith(parts);
      });
    };

    // The topics: "All", then each data-topic in the order it first appears
    const topics = [];
    items.forEach(({ topic }) => topic && !topics.includes(topic) && topics.push(topic));
    let chosen = 0; // 0 is "All", then 1 + the topic's index
    let buttons = [];
    const slots = [];
    let seg = null;
    let scroller = null;
    const roll = (slot, text) => {
      const old = slot.lastElementChild;
      if (old && old.textContent === text) return;
      const next = document.createElement('span');
      next.textContent = text;
      slot.append(next);
      if (!old) return;
      old.setAttribute('aria-hidden', 'true');
      if (still) {
        [...slot.children].slice(0, -1).forEach((span) => span.remove());
        return;
      }
      const dir = Number(text) < Number(old.textContent) ? -1 : 1; // more: the new number comes from below
      old.animate([{ transform: 'none' }, { transform: `translateY(${-dir * 105}%)` }], { duration: ROLL * pace, easing: SWAP, fill: 'forwards' }).onfinish = () => old.remove();
      next.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: 'none' }], { duration: ROLL * pace, easing: SWAP });
    };
    const place = () => {
      const button = buttons[chosen];
      if (!seg || !button) return;
      const l = button.offsetLeft;
      const t = button.offsetTop;
      seg.style.setProperty('--kz-searchable-faq-l', `${l}px`);
      seg.style.setProperty('--kz-searchable-faq-t', `${t}px`);
      seg.style.setProperty('--kz-searchable-faq-r', `${seg.clientWidth - l - button.offsetWidth}px`);
      seg.style.setProperty('--kz-searchable-faq-b', `${seg.clientHeight - t - button.offsetHeight}px`);
    };
    // The chosen topic scrolls into the row when the row is wider than the screen
    const reveal = () => {
      const button = buttons[chosen];
      if (!scroller || !button || scroller.scrollWidth <= scroller.clientWidth) return;
      const left = seg.offsetLeft + button.offsetLeft;
      const target = Math.min(Math.max(scroller.scrollLeft, left + button.offsetWidth - scroller.clientWidth + 24), left - 24);
      scroller.scrollTo({ left: Math.max(0, target), behavior: still ? 'instant' : 'smooth' });
    };
    if (topics.length > 1) {
      scroller = document.createElement('div');
      scroller.className = 'kodza-searchable-faq__topics';
      seg = document.createElement('div');
      seg.className = 'kodza-searchable-faq__seg';
      seg.setAttribute('role', 'group');
      seg.setAttribute('aria-label', word('topics'));
      const ink = document.createElement('span');
      ink.className = 'kodza-searchable-faq__ink';
      ink.setAttribute('aria-hidden', 'true');
      const names = [word('all'), ...topics];
      const dress = (el, name, i) => {
        const text = document.createElement('span');
        text.textContent = name;
        const count = document.createElement('span');
        count.className = 'kodza-searchable-faq__count';
        roll(count, String(i ? items.filter((entry) => entry.topic === topics[i - 1]).length : items.length));
        (slots[i] ||= []).push(count);
        el.append(text, count);
        return el;
      };
      buttons = names.map((name, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'kodza-searchable-faq__topic';
        button.setAttribute('aria-pressed', String(!i));
        button.tabIndex = i ? -1 : 0;
        return dress(button, name, i);
      });
      names.forEach((name, i) => {
        const ghost = document.createElement('span');
        ghost.className = 'kodza-searchable-faq__ghost';
        ink.append(dress(ghost, name, i));
      });
      seg.append(...buttons, ink);
      scroller.append(seg);
      list.before(scroller);
    }
    const choose = (index, instant) => {
      if (index === chosen) return;
      buttons[chosen]?.setAttribute('aria-pressed', 'false');
      if (buttons[chosen]) buttons[chosen].tabIndex = -1;
      chosen = index;
      buttons[index]?.setAttribute('aria-pressed', 'true');
      if (buttons[index]) buttons[index].tabIndex = 0;
      place();
      reveal();
      run(instant);
    };
    seg?.addEventListener('click', (event) => {
      const button = event.target.closest('.kodza-searchable-faq__topic');
      if (button) choose(buttons.indexOf(button));
    }, { signal });
    seg?.addEventListener('keydown', (event) => {
      const at = buttons.indexOf(event.target);
      if (at < 0) return;
      const last = buttons.length - 1;
      const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: last }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      const index = to > last ? 0 : to < 0 ? last : to;
      buttons[index].focus();
      choose(index);
    }, { signal });

    // The search
    const status = document.createElement('p');
    status.className = 'kodza-searchable-faq__status';
    status.setAttribute('role', 'status');
    root.append(status);
    let announce = 0;
    let typed = false;
    const run = (instant) => {
      const raw = input ? input.value.trim() : '';
      root.classList.toggle('is-filled', !!input?.value);
      const tokens = [...new Set(folded(raw).split(/\s+/).filter((token) => token.length >= SHORTEST))];
      const counts = [0, ...topics.map(() => 0)];
      let shown = 0;
      items.forEach((entry) => {
        const hit = tokens.every((token) => entry.hay.includes(token));
        if (hit) {
          counts[0] += 1;
          if (entry.topic) counts[1 + topics.indexOf(entry.topic)] += 1;
        }
        const show = hit && (!chosen || entry.topic === topics[chosen - 1]);
        if (show) shown += 1;
        swap(entry.item, show, instant);
        entry.shown = show;
        highlight(entry.question, tokens);
        highlight(entry.panel, tokens);
        const inAnswer = hit && tokens.some((token) => token.length >= OPENS_AT && entry.a.includes(token) && !entry.q.includes(token));
        if (inAnswer && show && !entry.item.open) {
          open(entry);
          entry.auto = true;
        } else if (!inAnswer && entry.auto) {
          close(entry);
          entry.auto = false;
        }
      });
      slots.forEach((pair, i) => pair.forEach((slot) => roll(slot, String(counts[i]))));
      if (echo && !shown) echo.textContent = fill(word('quote'), { q: raw });
      if (empty) swap(empty, !shown, instant);
      clearTimeout(announce);
      if (typed) {
        announce = later(() => {
          status.textContent = shown ? fill(word(shown === 1 ? 'result' : 'results'), { n: shown }) : word('none');
        }, ANNOUNCE);
      }
    };
    if (label) label.textContent = fill(word('label'), { n: items.length });
    if (input) {
      input.addEventListener('input', () => {
        typed = true;
        run();
      }, { signal });
      input.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !input.value) return;
        event.preventDefault();
        input.value = '';
        run();
      }, { signal });
    }
    pick('.kodza-searchable-faq__clear').forEach((button) => button.addEventListener('click', () => {
      if (!input) return;
      input.value = '';
      run();
      input.focus();
    }, { signal }));
    pick('.kodza-searchable-faq__hint').forEach((hint) => hint.addEventListener('click', () => {
      if (!input) return;
      input.value = words(hint);
      typed = true;
      run();
    }, { signal }));

    // The FAQPage structured data, written from the questions as they are on the page
    const hasSchema = () => [...document.querySelectorAll('script[type="application/ld+json"]')].some((script) => /FAQPage/.test(script.textContent));
    if (root.dataset.schema !== 'off' && !hasSchema()) {
      const schema = document.createElement('script');
      schema.type = 'application/ld+json';
      schema.setAttribute('data-kodza-searchable-faq-schema', '');
      schema.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: items.map((entry) => ({
          '@type': 'Question',
          name: words(entry.question),
          acceptedAnswer: { '@type': 'Answer', text: words(entry.panel) },
        })).filter((entry) => entry.name && entry.acceptedAnswer.text),
      });
      document.head.append(schema);
      signal.addEventListener('abort', () => schema.remove());
    }

    // A link to #slug (a question's data-slug): the search steps aside if it hides the question, which opens, centred
    const reach = () => {
      const slug = decodeURIComponent(location.hash.slice(1));
      const entry = slug && items.find(({ item }) => item.dataset.slug === slug);
      if (!entry) return;
      if (!entry.shown) {
        if (input) input.value = '';
        if (chosen) choose(0, true);
        else run(true);
      }
      entry.auto = false;
      if (!entry.item.open) open(entry);
      entry.item.scrollIntoView({ block: 'center', behavior: still ? 'instant' : 'smooth' });
    };
    window.addEventListener('hashchange', reach, { signal });

    const observer = new ResizeObserver(place);
    if (seg) {
      observer.observe(seg);
      buttons.forEach((button) => observer.observe(button));
    }
    document.fonts?.ready.then(() => !signal.aborted && place());
    signal.addEventListener('abort', () => {
      observer.disconnect();
      clearTimeout(announce);
      timers.forEach((id) => clearTimeout(id));
    });

    if (input?.value) run(true); // a value the browser kept on a back navigation
    place();
    reach();
    requestAnimationFrame(() => {
      if (signal.aborted) return;
      root.classList.add('is-live');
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
