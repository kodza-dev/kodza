// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — File Upload
// Wakes the zone up while files are dragged over the page, takes drops and picks, and gives
// each file a row: thumbnail, size, progress, done or error. Files too big (data-max-mb) are
// refused with a reason. If root.kodzaUpload = (file, onProgress) => Promise is set, each file
// is uploaded through it; otherwise the files stay attached to the input for the form.
// root.kodzaAdd(files) adds files from a script. Fires "kodza:files" with { files }.
// The words are below; each can be set per field with data-text-<name> (data-text-toobig="…"),
// {name}, {limit} and {n} are filled in. Sizes are written in the page language (or data-locale
// on the field).
(() => {
  const SELECTOR = '.kodza-upload';
  const WORDS = {
    over: 'Let go. We have got it.', // the zone, while files are held over it
    remove: 'Remove {name}', // the label of a row's remove button
    toobig: 'Too big. The limit is {limit}.', // a file over data-max-mb
    ready: 'Ready', // a file kept for the form, not uploaded
    done: 'Done', // an upload that finished
    failed: 'Upload failed. Try again.', // an upload that failed without a message of its own
    bytes: '{n} B', // the units of a size, {n} written in the page language
    kilobytes: '{n} KB',
    megabytes: '{n} MB',
  };
  // A word with its {values} filled in
  const fill = (words, values) => words.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const tick = '<svg class="kodza-upload__tick" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9.5l3.2 3 6.8-7.5" pathLength="1"/></svg>';
  const cross = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3 3 9"/></svg>';

  // A word rolls to its new value, at the instance's pace
  const roll = (box, text, pace = 1) => {
    const prev = box.lastElementChild;
    if (prev && prev.textContent === text) return;
    const span = Object.assign(document.createElement('span'), { textContent: text });
    box.append(span);
    if (!prev) return;
    if (reduceMotion || !pace) return prev.remove();
    const timing = { duration: 380 * pace, easing: ease };
    prev.animate([{ transform: 'none' }, { transform: 'translateY(-110%)' }], { ...timing, fill: 'forwards' }).finished.then(() => prev.remove());
    span.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], timing);
  };

  const hasFiles = (event) => [...(event.dataTransfer?.types || [])].includes('Files');

  // One instance. Everything it starts is tied to `signal`, so kodza:destroy stops it all
  function mount(root, signal) {
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const input = root.querySelector('.kodza-upload__input');
    const zone = root.querySelector('.kodza-upload__zone');
    const list = root.querySelector('.kodza-upload__list');
    const words = root.querySelector('.kodza-upload__words');
    if (!input || !zone || !list) return;
    const word = (key) => root.dataset[`text${key[0].toUpperCase()}${key.slice(1)}`] || WORDS[key];
    const locale = root.dataset.locale || root.closest('[lang]')?.lang || 'en-US';
    // A size in bytes, written in the page language
    const size = (bytes) => {
      const [key, n] = bytes < 1024 ? ['bytes', bytes] : bytes < 1048576 ? ['kilobytes', Number((bytes / 1024).toFixed(0))] : ['megabytes', Number((bytes / 1048576).toFixed(1))];
      return fill(word(key), { n: n.toLocaleString(locale) });
    };

    // Files dragged anywhere over the page: the zone wakes up
    let depth = 0;
    window.addEventListener('dragenter', (event) => {
      if (!hasFiles(event)) return;
      depth++;
      root.classList.add('is-dragging');
    }, { signal });
    window.addEventListener('dragleave', () => {
      depth = Math.max(0, depth - 1);
      if (!depth) root.classList.remove('is-dragging');
    }, { signal });
    window.addEventListener('drop', () => {
      depth = 0;
      root.classList.remove('is-dragging', 'is-over');
    }, { signal });
    // A drop next to the zone should not open the file in the tab
    window.addEventListener('dragover', (event) => hasFiles(event) && event.preventDefault(), { signal });
    const maxBytes = (Number(root.dataset.maxMb) || 0) * 1048576;
    const idle = words?.firstElementChild?.cloneNode(true);
    const attached = new DataTransfer();

    const setWords = (over) => {
      if (!words) return;
      const prev = words.lastElementChild;
      if (over === prev.classList.contains('is-over')) return;
      const span = over ? Object.assign(document.createElement('span'), { textContent: word('over'), className: 'is-over' }) : idle.cloneNode(true);
      words.append(span);
      if (still) return prev.remove();
      const timing = { duration: 380 * pace, easing: ease };
      prev.animate([{ transform: 'none' }, { transform: 'translateY(-110%)' }], { ...timing, fill: 'forwards' }).finished.then(() => prev.remove());
      span.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], timing);
    };

    const row = (file) => {
      const item = document.createElement('li');
      item.className = 'kodza-upload__item';
      const ext = (file.name.split('.').pop() || '').slice(0, 4);
      item.innerHTML = `
        <div class="kodza-upload__row">
          <span class="kodza-upload__thumb" aria-hidden="true"></span>
          <span class="kodza-upload__info">
            <span class="kodza-upload__name"></span>
            <span class="kodza-upload__meta"><span></span><span class="kodza-upload__status"></span></span>
            <span class="kodza-upload__bar"><span></span></span>
          </span>
          <span class="kodza-upload__end">${tick}<button class="kodza-upload__remove" type="button">${cross}</button></span>
        </div>`;
      item.querySelector('.kodza-upload__name').textContent = file.name;
      item.querySelector('.kodza-upload__meta span').textContent = size(file.size);
      item.querySelector('.kodza-upload__remove').setAttribute('aria-label', fill(word('remove'), { name: file.name }));
      const thumb = item.querySelector('.kodza-upload__thumb');
      if (file.type.startsWith('image/')) {
        const img = document.createElement('img');
        img.alt = '';
        img.src = URL.createObjectURL(file);
        img.onload = () => URL.revokeObjectURL(img.src);
        thumb.append(img);
      } else {
        thumb.textContent = ext;
      }
      return item;
    };

    const remove = (item, file) => {
      item.classList.remove('is-shown');
      item.kzCancel?.();
      // Take it off the input too
      const keep = new DataTransfer();
      [...attached.files].filter((f) => f !== file).forEach((f) => keep.items.add(f));
      attached.items.clear();
      [...keep.files].forEach((f) => attached.items.add(f));
      input.files = attached.files;
      setTimeout(() => item.remove(), still ? 0 : 450 * pace);
    };

    const add = (files) => {
      const added = [...files];
      added.forEach((file, i) => {
        const item = row(file);
        const status = item.querySelector('.kodza-upload__status');
        const bar = item.querySelector('.kodza-upload__bar');
        list.append(item);
        // One after the other: the row opens, then fills (the first 30ms let it be laid out closed)
        setTimeout(() => item.classList.add('is-shown'), still ? 0 : 30 + i * 90 * pace);
        item.querySelector('.kodza-upload__remove').addEventListener('click', () => remove(item, file), { signal });

        if (maxBytes && file.size > maxBytes) {
          item.classList.add('is-error');
          roll(status, fill(word('toobig'), { limit: size(maxBytes) }), pace);
          return;
        }
        attached.items.add(file);
        input.files = attached.files;
        const upload = root.kodzaUpload;
        if (typeof upload !== 'function') {
          item.classList.add('is-ready');
          roll(status, word('ready'), pace);
          return;
        }
        let cancelled = false;
        item.kzCancel = () => (cancelled = true);
        roll(status, '0%', pace);
        upload(file, (fraction) => {
          if (cancelled) return;
          const pct = Math.max(0, Math.min(100, Math.round(fraction * 100)));
          bar.style.setProperty('--kz-progress', pct / 100);
          roll(status, `${pct}%`, pace);
        }).then(() => {
          if (cancelled) return;
          bar.style.setProperty('--kz-progress', 1);
          item.classList.add('is-done');
          roll(status, word('done'), pace);
        }).catch((error) => {
          if (cancelled) return;
          item.classList.add('is-error');
          roll(status, error?.message || word('failed'), pace);
        });
      });
      root.dispatchEvent(new CustomEvent('kodza:files', { detail: { files: added }, bubbles: true }));
    };
    root.kodzaAdd = add;
    signal.addEventListener('abort', () => delete root.kodzaAdd);

    input.addEventListener('change', () => {
      // The picker replaces the input's files: take them, then put the whole set back
      const picked = [...input.files];
      input.files = attached.files;
      add(picked);
    }, { signal });
    zone.addEventListener('dragover', (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      root.classList.add('is-over');
      setWords(true);
    }, { signal });
    zone.addEventListener('dragleave', (event) => {
      if (zone.contains(event.relatedTarget)) return;
      root.classList.remove('is-over');
      setWords(false);
    }, { signal });
    zone.addEventListener('drop', (event) => {
      event.preventDefault();
      root.classList.remove('is-over');
      setWords(false);
      if (event.dataTransfer?.files.length) add(event.dataTransfer.files);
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
