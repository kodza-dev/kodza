// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Article Hero
// On load the title rises line by line out of its masks (the lines are found in the page, so any
// title and any width work), the hairline of the article line draws itself column by column, and
// the reading time, counted from the words of the article, rolls to its number. The cover opens
// from the top edge down once it is in view and its picture is decoded, just after the title.
// "Copy link" copies the article's address with a check and the label rolls to "Link copied"; X
// and LinkedIn open in a small window. Every share
// fires "kodza:share" with { network, url } on the root, for your analytics.
// The article is the root's closest <article> (or .entry-content, or <main>); data-target="<CSS
// selector>" on the root picks another. data-url and data-title on the root share another
// address or title. Without an article the reading time stays as written.
// The words are below; each can be set per hero with data-text-<name> (data-text-read-time="…"),
// {minutes} where the number goes. Numbers follow data-locale, else the page's lang.
// The timings are the constants below; the look is in the --kz-article-hero-* variables.
// kodza:replay on the root plays the entrance again.
(() => {
  const SELECTOR = '.kodza-article-hero';
  const WORDS = {
    readTime: '{minutes} min read', // the reading time; {minutes} rolls to the count
    copied: 'Link copied', // the label over the share buttons, and what screen readers hear
    failed: "Couldn't copy. Use the address bar", // and when it could not be copied
  };
  const WORDS_PER_MINUTE = 230; // reading speed for the reading time
  const LINE_STEP = 120; // ms between two lines of the title
  const LINE_RISE = 1100; // ms for a line to rise out of its mask
  const LEAD_AT = 480; // ms: the standfirst comes in
  const META_AT = 620; // ms: the first column of the article line draws its hairline
  const META_STEP = 110; // ms between two columns
  const RULE_DRAW = 900; // ms for a hairline to draw
  const COUNT_ROLL = 1100; // ms for the reading time to roll to its number
  const COVER_OPEN = 1350; // ms for the cover to open, top edge down
  const COVER_SETTLE = 2000; // ms for the picture to settle from its zoom
  const COVER_AT = 520; // ms: when the cover opens, if it is in view as the title comes in
  const RESET_AFTER = 1800; // ms "Link copied" stays (a reading time, not motion: not paced)
  const GLIDE = 'cubic-bezier(0.6, 0, 0.1, 1)';
  const SOFT = 'cubic-bezier(0.25, 1, 0.5, 1)';
  const DRAW = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const ROLL = 'cubic-bezier(0.22, 1, 0.36, 1)';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  // Older browsers cannot animate a pseudo-element: the hairlines are then drawn at once
  const canDraw = typeof KeyframeEffect !== 'undefined' && 'pseudoElement' in KeyframeEffect.prototype;
  const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));
  const decoded = (imgs) => Promise.all(imgs.map((img) => (img.decode ? img.decode().catch(() => {}) : null)));

  async function writeText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Older browsers, pages served over http
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    }
  }

  // The words of the article, the hero's own left out
  function countWords(article, root) {
    let words = 0;
    const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => (root.contains(node) || node.parentElement?.closest('script, style, noscript, template, [hidden], [aria-hidden="true"]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    while (walker.nextNode()) words += (walker.currentNode.data.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
    return words;
  }

  // One instance. Everything it starts is tied to `signal`, so kodza:destroy stops it all
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace;
    const title = root.querySelector('.kodza-article-hero__title');
    const cover = root.querySelector('.kodza-article-hero__cover');
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const locale = root.dataset.locale || root.closest('[lang]')?.lang || undefined;
    const running = [];
    const timers = new Set();
    const animate = (el, keyframes, { duration, delay = 0, easing = GLIDE, ...rest }) => {
      if (!el) return null;
      const animation = el.animate(keyframes, { duration: duration * pace, delay: delay * pace, easing, fill: 'backwards', ...rest });
      running.push(animation);
      return animation;
    };
    const come = (el, delay, distance, duration = 900) => animate(el, [
      { opacity: 0, transform: `translateY(${distance}px)` },
      { opacity: 1, transform: 'none' },
    ], { duration, delay, easing: SOFT });

    // The title is cut into its lines as the page lays it out, each in its own mask, then put back
    // as written once they have risen, so it reflows like any title. A title holding markup (a
    // link, an <em>) rises whole, in one mask
    const written = title ? title.innerHTML : '';
    const plain = title && !title.children.length;
    const putTitleBack = () => {
      if (title && title.innerHTML !== written) title.innerHTML = written;
    };
    const cutTitle = () => {
      putTitleBack();
      if (!title) return [];
      if (!plain) {
        title.innerHTML = `<span class="kodza-article-hero__line"><span class="kodza-article-hero__rise">${written}</span></span>`;
        return [title.firstChild.firstChild];
      }
      const text = title.textContent.trim().split(/\s+/);
      title.textContent = '';
      const spans = text.map((w, i) => {
        const span = document.createElement('span');
        span.textContent = w;
        title.append(span, i < text.length - 1 ? ' ' : '');
        return span;
      });
      const lines = [];
      let top = -Infinity;
      spans.forEach((span) => {
        if (span.offsetTop > top + 2) {
          lines.push([]);
          top = span.offsetTop;
        }
        lines[lines.length - 1].push(span.textContent);
      });
      title.textContent = '';
      return lines.map((words, i) => {
        const line = document.createElement('span');
        line.className = 'kodza-article-hero__line';
        const rise = document.createElement('span');
        rise.className = 'kodza-article-hero__rise';
        rise.style.whiteSpace = 'nowrap';
        rise.textContent = words.join(' ') + (i < lines.length - 1 ? ' ' : '');
        line.append(rise);
        title.append(line);
        return rise;
      });
    };

    // The reading time: the number on a reel of digits for each place, the words around it as
    // written by WORDS.readTime. Screen readers hear the sentence, not the reels
    const time = root.querySelector('.kodza-article-hero__time');
    const article = root.dataset.target ? document.querySelector(root.dataset.target) : root.closest('article, .entry-content, main');
    const minutes = article ? Math.max(1, Math.round(countWords(article, root) / WORDS_PER_MINUTE)) : 0;
    const number = minutes ? new Intl.NumberFormat(locale).format(minutes) : '';
    const sentence = minutes ? fill(word('readTime'), { minutes: number }) : '';
    const reels = [];
    if (time && minutes) {
      const [before, after = ''] = word('readTime').split('{minutes}');
      time.textContent = '';
      const line = document.createElement('span');
      const spoken = Object.assign(document.createElement('span'), { className: 'kodza-article-hero__spoken', textContent: sentence });
      const shown = document.createElement('span');
      shown.setAttribute('aria-hidden', 'true');
      const count = Object.assign(document.createElement('span'), { className: 'kodza-article-hero__count' });
      [...number].forEach((char, place) => {
        if (!/[0-9]/.test(char)) return count.append(char);
        const digit = Object.assign(document.createElement('span'), { className: 'kodza-article-hero__digit' });
        const reel = Object.assign(document.createElement('span'), { className: 'kodza-article-hero__reel' });
        // The last place turns once round before it stops, the others go straight to their digit.
        // Every reel holds full turns whatever it stops on, so the markup has the same elements
        // for any reading time
        const last = place === number.length - 1;
        const stops = (last ? 10 : 0) + Number(char);
        for (let n = 0; n < (last ? 20 : 10); n += 1) reel.append(Object.assign(document.createElement('span'), { textContent: String(n % 10) }));
        reel.style.transform = `translateY(${-stops * 1.45}em)`;
        digit.append(reel);
        count.append(digit);
        reels.push({ reel, stops });
      });
      shown.append(before, count, after);
      line.append(spoken, shown);
      time.append(line);
    }

    const play = () => {
      running.splice(0).forEach((a) => a.cancel());
      root.classList.add('is-shown');
      const lines = cutTitle();
      come(root.querySelector('.kodza-article-hero__back'), 0, 10, 700);
      come(root.querySelector('.kodza-article-hero__category'), 80, 10, 700);
      const rises = lines.map((rise, i) => animate(rise, [{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: LINE_RISE, delay: 110 + i * LINE_STEP }));
      Promise.all(rises.map((a) => a?.finished)).then(() => {
        if (!signal.aborted) putTitleBack();
      }, () => {});
      come(root.querySelector('.kodza-article-hero__lead'), LEAD_AT, 20);
      root.querySelectorAll('.kodza-article-hero__fact').forEach((fact, i) => {
        const at = META_AT + i * META_STEP;
        if (canDraw) animate(fact, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: RULE_DRAW, delay: at, easing: DRAW, pseudoElement: '::before' });
        come(fact.querySelector('dt'), at + 180, 8, 700);
        come(fact.querySelector('dd'), at + 260, 10, 800);
      });
      reels.forEach(({ reel, stops }) => animate(reel, [{ transform: 'none' }, { transform: `translateY(${-stops * 1.45}em)` }], { duration: COUNT_ROLL, delay: META_AT + 2 * META_STEP + 300, easing: ROLL }));
    };

    let coverSeen = false;
    const uncover = (at = 0) => {
      root.classList.add('is-covered');
      if (!cover) return;
      animate(cover.querySelector('.kodza-article-hero__curtain'), [{ transform: 'translateY(-100%)' }, { transform: 'none' }], { duration: COVER_OPEN, delay: at });
      animate(cover.querySelector('.kodza-article-hero__hold'), [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: COVER_OPEN, delay: at });
      animate(cover.querySelector('img'), [{ transform: 'scale(1.2)' }, { transform: 'none' }], { duration: COVER_SETTLE, delay: at, easing: SOFT });
      come(cover.querySelector('.kodza-article-hero__caption'), at + 900, 8, 700);
    };

    // Share: the links are filled with the address and the title, the copy button copies it
    const share = root.querySelector('.kodza-article-hero__share');
    const say = root.querySelector('.kodza-article-hero__say');
    const status = root.querySelector('.kodza-article-hero__status');
    const page = () => ({
      url: root.dataset.url || document.querySelector('link[rel="canonical"]')?.href || location.href,
      title: root.dataset.title || (title ? title.textContent.trim() : document.title),
    });
    const templates = new Map([...(share?.querySelectorAll('a[href]') || [])].map((a) => [a, a.getAttribute('href')]));
    const fillLinks = () => {
      const { url, title: name } = page();
      templates.forEach((href, a) => a.setAttribute('href', fill(href, { url: encodeURIComponent(url), title: encodeURIComponent(name) })));
    };
    fillLinks();
    const told = (network, url) => root.dispatchEvent(new CustomEvent('kodza:share', { bubbles: true, detail: { network, url } }));

    // The label over the share buttons rolls: the old words go up, the new ones come from below
    let label = null;
    if (say) {
      label = Object.assign(document.createElement('span'), { textContent: say.textContent.trim() });
      say.textContent = '';
      say.append(label);
    }
    const rest = label ? label.textContent : '';
    const roll = (text) => {
      if (!say || label.textContent === text) return;
      const next = Object.assign(document.createElement('span'), { textContent: text });
      const old = label;
      label = next;
      say.append(next);
      if (still) return old.remove();
      old.animate([{ transform: 'none' }, { transform: 'translateY(-110%)' }], { duration: 420 * pace, easing: ROLL, fill: 'forwards' }).finished.then(() => old.remove(), () => old.remove());
      next.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 420 * pace, easing: ROLL });
    };

    share?.querySelectorAll('[data-share]').forEach((action) => {
      const network = action.dataset.share;
      if (action.matches('button')) {
        action.addEventListener('click', async () => {
          const { url } = page();
          const ok = await writeText(url);
          if (signal.aborted) return;
          const text = ok ? word('copied') : word('failed');
          action.classList.toggle('is-copied', ok);
          roll(text);
          if (status) status.textContent = text;
          if (ok) told(network, url);
          clearTimeout(action.resetTimer);
          action.resetTimer = setTimeout(() => {
            if (signal.aborted) return;
            action.classList.remove('is-copied');
            roll(rest);
            if (status) status.textContent = '';
          }, RESET_AFTER);
          timers.add(action.resetTimer);
        }, { signal });
        return;
      }
      action.addEventListener('click', (event) => {
        fillLinks();
        told(network, page().url);
        // X and LinkedIn in a small window over the page; a modified click (new tab) is left alone
        if (!action.matches('a[target="_blank"]') || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const width = 600;
        const height = 620;
        const left = Math.round(screenX + (outerWidth - width) / 2);
        const top = Math.round(screenY + (outerHeight - height) / 3);
        const win = window.open(action.href, 'kodza-share', `popup,width=${width},height=${height},left=${left},top=${top}`);
        if (!win) return; // blocked: the link opens a tab instead
        win.opener = null;
        event.preventDefault();
      }, { signal });
    });

    signal.addEventListener('abort', () => {
      running.splice(0).forEach((a) => a.cancel());
      timers.forEach((id) => clearTimeout(id));
    });

    if (still) {
      root.classList.add('is-shown', 'is-covered');
      return;
    }

    root.addEventListener('kodza:replay', () => {
      play();
      if (coverSeen) uncover(COVER_AT);
    }, { signal });

    // The title waits for the fonts (its lines depend on them) and the avatar, the cover for its
    // own picture: opened before it is decoded, it would open on an empty frame, and a heavy
    // picture must not hold the title back. A cover in view opens after the title has started,
    // one further down when it is scrolled to
    let textReady = false;
    let coverReady = !cover;
    let textDue = false;
    let coverDue = false;
    let playedAt = -Infinity;
    const enter = () => {
      if (textDue && textReady) {
        textDue = false;
        play();
        playedAt = performance.now();
      }
      if (coverDue && coverReady && !textDue) {
        coverDue = false;
        uncover(Math.max(0, COVER_AT - (performance.now() - playedAt) / pace));
      }
    };
    const textWatch = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      textWatch.disconnect();
      textDue = true;
      enter();
    }, { rootMargin: '0px 0px -15% 0px' });
    const coverWatch = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      coverWatch.disconnect();
      coverSeen = true;
      coverDue = true;
      enter();
    }, { rootMargin: '0px 0px -12% 0px' });
    signal.addEventListener('abort', () => {
      textWatch.disconnect();
      coverWatch.disconnect();
      putTitleBack();
    });
    const pictures = [...root.querySelectorAll('img')];
    Promise.all([document.fonts?.ready, decoded(pictures.filter((img) => !cover?.contains(img)))]).then(() => {
      if (signal.aborted) return;
      textReady = true;
      enter();
    });
    if (cover) {
      decoded(pictures.filter((img) => cover.contains(img))).then(() => {
        if (signal.aborted) return;
        coverReady = true;
        enter();
      });
    }
    textWatch.observe(root.querySelector('.kodza-article-hero__inner') || root);
    if (cover) coverWatch.observe(cover);
    else coverSeen = true;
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
