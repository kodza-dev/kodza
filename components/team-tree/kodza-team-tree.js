// Kodza License: free to use, client work included. Not to resell or redistribute, ported or not: https://kodza.dev/docs/#print-license
// Kodza — Team Tree
// An org chart drawn, not pasted as a picture. The script turns the teams into tabs (real
// buttons, arrow keys) under the lead and draws the lines in an SVG behind them. Pick a team: the
// ink pill slides to it, the old branch drains back, and the new line runs from the lead to the
// team at one steady speed, through the button and down to each person, who opens the moment the
// line touches them. When a team no longer fits in a row (a phone), its people stack under a spine.
// Up to four teams side by side on a phone; more, and the buttons get tight.
// Settings: the --kz-team-tree-* variables in the CSS, the texts as data-text-*, and the constants below.
(() => {
  const SELECTOR = '.kodza-team-tree';
  // The words the script writes, set from the page with data-text-<key> on the root
  const WORDS = {
    teams: 'Teams', // the name of the row of team buttons, for screen readers
  };
  const SPEED = 1.5; // px per ms: every line is drawn at this one speed, so branches sharing a stretch stay one line
  const DRAIN = 2.6; // px per ms, a line going back
  const SWITCH = 460; // ms, the pill sliding to the new team
  const ARRIVE = 0.8; // the new line reaches its team at this share of the pill's slide
  const OPEN = 480; // ms, a team button opening where its line touches it
  const RISE = 460; // ms, a face opening and its name rising
  const LAG = 70; // ms between the name and the role
  const CLOSE = 260; // ms, a person closing
  const LEAD = 620; // ms, the lead opening on entry...
  const TRUNK_AT = 200; // ...and the trunk leaving this long after
  const BUS = 28; // px above the team buttons, the line that feeds them
  const DROP = 24; // px above the faces, where a branch splits
  const TICK = 20; // px, the stub from the spine to a face, stacked
  const UNDER = 14; // px under the lead's role, where the trunk starts
  const ENTER_AT = 0.35; // share of the tree in view before it draws
  const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const swing = 'cubic-bezier(0.65, 0, 0.35, 1)';
  const drop = 'cubic-bezier(0.55, 0, 1, 0.45)';
  const NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The site's pace, --kz-motion-scale (set on :root, read on the instance): every duration of the
  // script times it, and 0 moves nothing, like reduced motion
  const paceOf = (el) => {
    const pace = parseFloat(getComputedStyle(el).getPropertyValue('--kz-motion-scale'));
    return pace >= 0 ? pace : 1;
  };
  let serial = 0;

  const wordsOf = (root) => Object.fromEntries(Object.entries(WORDS).map(([key, value]) => {
    const own = root.getAttribute(`data-text-${key}`);
    return [key, own == null ? value : own];
  }));

  const initialsOf = (name = '') => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    const first = Array.from(parts[0] || '')[0] || '';
    const last = parts.length > 1 ? Array.from(parts[parts.length - 1])[0] : '';
    return (first + last).toUpperCase();
  };

  // A path through right angles, each corner rounded to r (less when a stretch is too short)
  const route = (points, r) => {
    const half = (v) => Math.round(v * 2) / 2;
    const pts = points.map(([x, y]) => [half(x), half(y)])
      .filter((p, i, all) => !i || Math.abs(p[0] - all[i - 1][0]) + Math.abs(p[1] - all[i - 1][1]) > 0.5);
    const keep = pts.filter((p, i) => {
      if (!i || i === pts.length - 1) return true;
      const [a, b] = [pts[i - 1], pts[i + 1]];
      return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > 0.5;
    });
    if (keep.length < 2) return '';
    let d = `M${keep[0][0]} ${keep[0][1]}`;
    for (let i = 1; i < keep.length - 1; i++) {
      const [a, b, c] = [keep[i - 1], keep[i], keep[i + 1]];
      const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      const k = Math.min(r, l1 / 2, l2 / 2);
      const s = [b[0] + ((a[0] - b[0]) * k) / l1, b[1] + ((a[1] - b[1]) * k) / l1];
      const e = [b[0] + ((c[0] - b[0]) * k) / l2, b[1] + ((c[1] - b[1]) * k) / l2];
      d += ` L${s[0]} ${s[1]} Q${b[0]} ${b[1]} ${e[0]} ${e[1]}`;
    }
    const end = keep[keep.length - 1];
    return `${d} L${end[0]} ${end[1]}`;
  };

  // One instance, with its own state: two copies on a page never interfere. Everything it
  // starts is tied to `signal` (listeners get { signal }, observers and timers stop on its
  // 'abort' event), so kodza:destroy stops it all.
  function mount(root, signal) {
    const lead = root.querySelector('.kodza-team-tree__lead');
    const sections = [...root.querySelectorAll('.kodza-team-tree__team')];
    if (!lead || !sections.length) return;
    const pace = paceOf(root);
    const still = reduceMotion || !pace; // the still path: no motion asked, by the visitor or the site
    const words = wordsOf(root);
    const n = ++serial;
    const anims = new WeakMap();
    const make = (tag, part, attrs, text) => {
      const el = document.createElement(tag);
      if (part) el.className = `kodza-team-tree__${part}`;
      Object.entries(attrs || {}).forEach(([key, value]) => el.setAttribute(key, value));
      if (text != null) el.textContent = text;
      return el;
    };

    const person = (el, isLead) => {
      let face = el.querySelector('.kodza-team-tree__face');
      if (!face) { face = make('span', 'face'); el.prepend(face); }
      const fill = make('span', 'fill');
      fill.append(...face.childNodes);
      face.append(fill);
      const name = el.querySelector('.kodza-team-tree__name');
      const initials = () => {
        if (!fill.querySelector('.kodza-team-tree__initials')) fill.append(make('span', 'initials', { 'aria-hidden': 'true' }, initialsOf(name?.textContent)));
      };
      const img = fill.querySelector('img');
      const broken = () => { img.classList.add('is-broken'); initials(); };
      if (!img) initials();
      else if (img.complete && img.getAttribute('src') && !img.naturalWidth) broken();
      else img.addEventListener('error', broken, { signal, once: true });
      const lines = [name, el.querySelector('.kodza-team-tree__role')].filter(Boolean).map((p) => {
        const line = make('span', 'line');
        line.append(...p.childNodes);
        p.append(line);
        return line;
      });
      return { el, face, fill, lines, isLead };
    };

    const leads = [...lead.querySelectorAll('.kodza-team-tree__person')].map((el) => person(el, true));
    const poles = make('div', 'poles', { role: 'tablist', 'aria-label': words.teams });
    const pill = make('div', 'pill', { 'aria-hidden': 'true' });
    const teams = sections.map((team, i) => {
      const title = team.querySelector('.kodza-team-tree__team-name');
      const label = title ? title.textContent.trim() : String(i + 1);
      const people = [...team.querySelectorAll('.kodza-team-tree__person')];
      const tab = make('button', 'pole', {
        type: 'button', role: 'tab', id: `kodza-team-tree-${n}-tab-${i}`,
        'aria-controls': `kodza-team-tree-${n}-team-${i}`, 'aria-selected': 'false', tabindex: '-1',
      });
      tab.append(make('span', 'label', null, label), make('span', 'count', { 'aria-hidden': 'true' }, String(people.length)));
      const copy = make('span', 'copy');
      copy.append(make('span', 'label', null, label), make('span', 'count', null, String(people.length)));
      poles.append(tab);
      pill.append(copy);
      team.id = `kodza-team-tree-${n}-team-${i}`;
      team.setAttribute('role', 'tabpanel');
      team.setAttribute('aria-labelledby', tab.id);
      return { tab, copy, team, list: team.querySelector('.kodza-team-tree__people'), people: people.map((el) => person(el, false)) };
    });
    poles.append(pill);
    lead.after(poles);

    // The lines: the branches not taken first (under), then the ink
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'kodza-team-tree__lines');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const line = (base) => {
      const el = document.createElementNS(NS, 'path');
      if (base) el.setAttribute('class', 'kodza-team-tree__base');
      svg.append(el);
      return { el, len: 0 };
    };
    const bases = teams.map(() => line(true));
    const joins = leads.length > 1 ? leads.map(() => line()) : [];
    const trunk = line();
    const links = teams.map(() => line());
    const branches = teams.map((team) => team.people.map(() => line()));
    root.prepend(svg);
    root.classList.add('is-ready');

    let active = 0;
    let entered = still;
    let list = false;
    const at = (p) => {
      if (p.isLead) return 'at 50% 50%';
      return list ? 'at 0% 50%' : 'at 50% 0%';
    };
    const opened = (p) => ({ clipPath: `circle(${p.isLead ? 71 : 100}% ${at(p)})` });
    const closed = (p) => ({ clipPath: `circle(0% ${at(p)})` });
    const pillClip = ({ left, right }, collapsed) => {
      const fold = collapsed ? (pill.offsetWidth - left - right) / 2 : 0;
      return `inset(0 ${right + fold}px 0 ${left + fold}px round var(--kz-radius-pill, calc(999px * var(--kz-radius-scale, 1))))`;
    };
    const poleShut = (team) => `inset(0 50% 0 50% round ${getComputedStyle(team.tab).borderTopLeftRadius})`;
    const poleOpen = (team) => `inset(0 0 0 0 round ${getComputedStyle(team.tab).borderTopLeftRadius})`;

    // Every move starts from where the element is now, so a change of mind mid-way never jumps
    const tween = (el, to, duration, delay, easing) => {
      const now = getComputedStyle(el);
      const from = Object.fromEntries(Object.keys(to).map((key) => [key, now[key]]));
      anims.get(el)?.cancel();
      Object.assign(el.style, to);
      if (still) return null;
      const anim = el.animate([from, to], { duration: duration * pace, delay: delay * pace, easing, fill: 'backwards' });
      anims.set(el, anim);
      return anim;
    };
    // A line drawn (on) or drained, at a steady speed; returns the time it gets there, in ms
    const draw = (path, on, speed, delay = 0) => {
      const el = path.el;
      const target = on ? 0 : path.len;
      const now = parseFloat(getComputedStyle(el).strokeDashoffset) || 0;
      anims.get(el)?.cancel();
      el.style.strokeDashoffset = `${target}px`;
      const distance = Math.abs(target - now);
      if (still || distance < 0.5) return delay;
      const duration = distance / speed;
      anims.set(el, el.animate([{ strokeDashoffset: `${now}px` }, { strokeDashoffset: `${target}px` }], {
        duration: duration * pace, delay: delay * pace, easing: 'linear', fill: 'backwards',
      }));
      return delay + duration;
    };
    const open = (p, delay, duration = RISE) => {
      tween(p.face, opened(p), duration, delay, ease);
      tween(p.fill, { transform: 'none' }, duration + 160, delay, ease);
      p.lines.forEach((l, k) => tween(l, { transform: 'none' }, duration, delay + 60 + k * LAG, ease));
    };
    const close = (p) => {
      tween(p.face, closed(p), CLOSE, 0, drop);
      tween(p.fill, { transform: 'scale(1.2)' }, CLOSE, 0, drop);
      p.lines.forEach((l, k) => tween(l, { transform: 'translateY(110%)' }, CLOSE, (p.lines.length - 1 - k) * 40, drop));
    };
    const place = (p, on) => {
      [p.face, p.fill, ...p.lines].forEach((el) => anims.get(el)?.cancel());
      Object.assign(p.face.style, on ? opened(p) : closed(p));
      p.fill.style.transform = on ? 'none' : 'scale(1.2)';
      p.lines.forEach((l) => { l.style.transform = on ? 'none' : 'translateY(110%)'; });
    };
    const set = (path, on) => {
      anims.get(path.el)?.cancel();
      path.el.style.strokeDashoffset = `${on ? 0 : path.len}px`;
    };

    // Measure everything in the root's own pixels (a parent scaled by transform must not shift it)
    const fit = () => {
      const W = root.offsetWidth;
      if (!W) return;
      const frame = root.getBoundingClientRect();
      const scale = frame.width / W || 1;
      const box = (el) => {
        const b = el.getBoundingClientRect();
        return { x: (b.left - frame.left) / scale, y: (b.top - frame.top) / scale, w: b.width / scale, h: b.height / scale };
      };
      const radius = parseFloat(getComputedStyle(svg).borderTopLeftRadius) || 0;
      const row = box(poles);
      teams.forEach((team) => {
        team.pole = box(team.tab);
        team.cut = { left: team.pole.x - row.x, right: row.w - (team.pole.x - row.x) - team.pole.w };
        team.copy.style.left = `${team.cut.left}px`;
        team.copy.style.width = `${team.pole.w}px`;
        team.list.style.marginLeft = '';
      });
      root.classList.remove('is-list');
      list = teams.some((team) => team.list.offsetWidth > W);
      root.classList.toggle('is-list', list);
      teams.forEach((team) => {
        const w = team.list.offsetWidth;
        team.base = box(team.list).x;
        const cx = team.pole.x + team.pole.w / 2;
        // Centred on the faces, not on the row (names of different widths would pull it aside): the
        // middle face, or the middle of the two middle ones, sits right under the button
        const start = team.list.getBoundingClientRect().left;
        const centres = team.people.map((p) => { const b = p.face.getBoundingClientRect(); return (b.left + b.width / 2 - start) / scale; });
        const n = centres.length;
        const mid = n % 2 ? centres[(n - 1) / 2] : (centres[n / 2 - 1] + centres[n / 2]) / 2;
        const clamp = (l) => Math.max(0, Math.min(W - w, l));
        let left = clamp(list ? cx + TICK : cx - (n ? mid : w / 2));
        // Pushed against an edge, the row is shifted so one face sits right under its button:
        // the line then drops straight to it instead of a small jog beside the button
        if (!list && n && Math.abs(left - (cx - mid)) > 1) {
          const fits = centres.map((c) => cx - c).filter((l) => l >= 0 && l <= W - w);
          if (fits.length) left = fits.reduce((x, y) => (Math.abs(y - left) < Math.abs(x - left) ? y : x));
        }
        team.list.style.marginLeft = `${Math.round(left - team.base)}px`;
        team.spine = left - TICK;
      });

      const cx = W / 2;
      const heads = leads.map((p) => box(p.el));
      const under = Math.max(...heads.map((b) => b.y + b.h)) + UNDER;
      const join = joins.length ? under + 16 : under;
      const bus = row.y - BUS;
      const shape = (path, points) => {
        const d = route(points, radius);
        path.el.setAttribute('d', d);
        path.el.style.display = d ? '' : 'none';
        path.len = d ? path.el.getTotalLength() : 0;
        path.el.style.strokeDasharray = `${path.len}px ${path.len + 1}px`;
      };
      joins.forEach((path, k) => {
        const b = heads[k];
        shape(path, [[b.x + b.w / 2, b.y + b.h + UNDER], [b.x + b.w / 2, join], [cx, join]]);
      });
      shape(trunk, [[cx, join], [cx, bus]]);
      teams.forEach((team, i) => {
        const px = team.pole.x + team.pole.w / 2;
        const top = team.pole.y;
        const bottom = top + team.pole.h;
        shape(bases[i], [[cx, bus], [px, bus], [px, top]]);
        shape(links[i], [[cx, bus], [px, bus], [px, top]]);
        team.people.forEach((p, j) => {
          const f = box(p.face);
          if (list) {
            const y = f.y + f.h / 2;
            shape(branches[i][j], [[px, bottom], [px, bottom + DROP], [team.spine, bottom + DROP], [team.spine, y], [f.x, y]]);
          } else {
            const fx = Math.abs(f.x + f.w / 2 - px) < 2 ? px : f.x + f.w / 2;
            shape(branches[i][j], [[px, bottom], [px, f.y - DROP], [fx, f.y - DROP], [fx, f.y]]);
          }
        });
      });
    };

    // Everything where it belongs right now, no motion: on load, after a resize, on the still path
    const snap = () => {
      joins.forEach((path) => set(path, entered));
      set(trunk, entered);
      bases.forEach((path) => set(path, entered));
      links.forEach((path, i) => set(path, entered && i === active));
      branches.forEach((paths, i) => paths.forEach((path) => set(path, entered && i === active)));
      leads.forEach((p) => place(p, entered));
      teams.forEach((team, i) => {
        team.people.forEach((p) => place(p, entered && i === active));
        anims.get(team.tab)?.cancel();
        team.tab.style.clipPath = entered ? '' : poleShut(team);
      });
      anims.get(pill)?.cancel();
      pill.style.clipPath = pillClip(teams[active].cut, !entered);
    };

    const choose = (i) => {
      teams.forEach((team, k) => {
        team.tab.setAttribute('aria-selected', String(k === i));
        team.tab.tabIndex = k === i ? 0 : -1;
        team.team.inert = k !== i;
      });
    };

    const enter = () => {
      if (entered) return;
      entered = true;
      leads.forEach((p) => open(p, 0, LEAD));
      let joined = TRUNK_AT;
      joins.forEach((path) => { joined = Math.max(joined, draw(path, true, SPEED, TRUNK_AT)); });
      const fed = draw(trunk, true, SPEED, joined);
      teams.forEach((team, i) => {
        const reach = draw(bases[i], true, SPEED, fed);
        const pole = tween(team.tab, { clipPath: poleOpen(team) }, OPEN, reach, ease);
        // the button's outline and focus ring must not stay cut once it has opened
        const loose = () => { team.tab.style.clipPath = ''; };
        if (pole) pole.finished.then(loose, () => {}); else loose();
        if (i !== active) return;
        draw(links[i], true, SPEED, fed);
        tween(pill, { clipPath: pillClip(team.cut) }, OPEN, reach, ease);
        const down = reach + OPEN * 0.45;
        team.people.forEach((p, j) => open(p, draw(branches[i][j], true, SPEED, down)));
      });
    };

    const select = (i) => {
      if (i === active) return;
      const was = active;
      const from = teams[was].cut;
      const to = teams[i].cut;
      active = i;
      choose(i);
      if (!entered || still) { snap(); return; }
      const now = getComputedStyle(pill).clipPath;
      anims.get(pill)?.cancel();
      pill.style.clipPath = pillClip(to);
      const lead = to.left > from.left
        ? { left: from.left + (to.left - from.left) * 0.25, right: to.right }
        : { left: to.left, right: from.right + (to.right - from.right) * 0.25 };
      anims.set(pill, pill.animate([
        { clipPath: now },
        { clipPath: pillClip(lead), offset: 0.55 },
        { clipPath: pillClip(to) },
      ], { duration: SWITCH * pace, easing: swing }));

      teams[was].people.forEach(close);
      let drained = 0;
      branches[was].forEach((path) => { drained = Math.max(drained, draw(path, false, DRAIN)); });
      draw(links[was], false, DRAIN, drained);

      const link = links[i];
      const remain = parseFloat(getComputedStyle(link.el).strokeDashoffset) || 0;
      const reach = draw(link, true, SPEED, Math.max(100, SWITCH * ARRIVE - remain / SPEED));
      const down = reach + teams[i].pole.h / SPEED;
      teams[i].people.forEach((p, j) => open(p, draw(branches[i][j], true, SPEED, down)));
    };

    teams.forEach((team, i) => team.tab.addEventListener('click', () => select(i), { signal }));
    poles.addEventListener('keydown', (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      let i;
      if (step) i = (active + step + teams.length) % teams.length;
      else if (event.key === 'Home') i = 0;
      else if (event.key === 'End') i = teams.length - 1;
      else return;
      event.preventDefault();
      select(i);
      teams[i].tab.focus();
    }, { signal });

    choose(active);
    fit();
    snap();

    let width = root.offsetWidth;
    const resize = new ResizeObserver(() => {
      if (root.offsetWidth === width) return;
      width = root.offsetWidth;
      fit();
      snap();
    });
    resize.observe(root);
    document.fonts?.ready.then(() => { if (!signal.aborted) { fit(); snap(); } });

    const view = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      view.disconnect();
      enter();
    }, { threshold: ENTER_AT });
    if (!entered) view.observe(root);
    signal.addEventListener('abort', () => {
      resize.disconnect();
      view.disconnect();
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
