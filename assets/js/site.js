// DanieLizarTech — progressive enhancement. Every page works as plain HTML: real links, one
// page per section, :target for detail panes. This file turns that into a window manager.
(() => {
  'use strict';
  const d = document.documentElement;
  const root = new URL(d.dataset.root || './', location.href);
  const homeTitle = d.dataset.homeTitle || document.title;
  const page = d.dataset.page;
  const desk = matchMedia('(min-width: 64em)');
  const fine = matchMedia('(pointer: fine)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const ss = {
    get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* storage disabled */ } },
    del: (k) => { try { sessionStorage.removeItem(k); } catch (e) { /* storage disabled */ } },
  };

  /* ---------------------------------------------------------------- theme */
  const theme = () => d.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const toggles = document.querySelectorAll('[data-theme-toggle]');
  const syncTheme = () => toggles.forEach((b) => b.setAttribute('aria-pressed', String(theme() === 'dark')));
  syncTheme();
  toggles.forEach((b) => b.addEventListener('click', () => {
    const next = theme() === 'dark' ? 'light' : 'dark';
    d.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) { /* storage disabled */ }
    syncTheme();
  }));

  /* ---------------------------------------------------------------- contact: copy the address (delegated: windows load later) */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b || !navigator.clipboard) return;
    navigator.clipboard.writeText(b.dataset.copy).then(() => {
      if (!b.dataset.label) b.dataset.label = b.textContent;
      b.textContent = b.dataset.done;
      b.classList.add('is-done');
      clearTimeout(b.copyTimer);
      b.copyTimer = setTimeout(() => { b.textContent = b.dataset.label; b.classList.remove('is-done'); }, 1800);
    }).catch(() => { /* clipboard blocked: the address is still a visible mailto link */ });
  });

  /* ---------------------------------------------------------------- clock: real local time in the taskbar */
  const clock = document.querySelector('[data-clock]');
  if (clock) {
    const hm = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
    const dmy = new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const tick = () => {
      const now = new Date();
      const a = document.createElement('span'); a.textContent = hm.format(now);
      const b = document.createElement('span'); b.textContent = dmy.format(now);
      clock.dateTime = now.toISOString();
      clock.replaceChildren(a, b);
    };
    tick(); clock.hidden = false;
    setInterval(tick, 15000);
  }

  /* ---------------------------------------------------------------- boot: the /login window, about 2 s, skippable, once per session */
  if (d.classList.contains('booting')) {
    const bar = document.querySelector('.boot-bar');
    const DURATION = 1500;
    // Always fills from empty: time is counted from the first frame the bar is drawn (on a first visit the script
    // arrives late, and counting from the page load showed it half full), and each frame adds at most a frame's
    // worth, so a stall while the page loads pauses the bar instead of making it jump.
    let last = -1; let elapsed = 0; let done = false;
    const finish = () => {
      if (done) return; done = true;
      if (bar) bar.value = 100;
      d.classList.replace('booting', 'booted');
      ss.set('booted', '1');
      ss.del('relogin');
      removeEventListener('keydown', finish, true);
      removeEventListener('pointerdown', finish, true);
    };
    const tick = (t) => {
      if (done) return;
      if (last >= 0) elapsed += Math.min(t - last, 34);
      last = t;
      const p = Math.min(1, elapsed / DURATION);
      if (bar) bar.value = p * 100;
      if (p < 1) requestAnimationFrame(tick); else setTimeout(finish, 120);
    };
    requestAnimationFrame(tick);
    addEventListener('keydown', finish, true);
    addEventListener('pointerdown', finish, true);
  }

  /* ---------------------------------------------------------------- start menu */
  const startBtn = document.querySelector('[data-start]');
  const startMenu = document.querySelector('[data-start-menu]');
  const startIsOpen = () => !!startMenu && !startMenu.hidden && !startMenu.classList.contains('is-closing');
  const setStart = (open, refocus = false) => {
    if (!startBtn || !startMenu) return;
    startBtn.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('start-open', open);
    if (open) {
      startMenu.classList.remove('is-closing');
      startMenu.hidden = false;
      const f = startMenu.querySelector('a'); if (f) f.focus();
      return;
    }
    if (startMenu.hidden) return;
    const hide = () => { startMenu.classList.remove('is-closing'); if (startBtn.getAttribute('aria-expanded') === 'false') startMenu.hidden = true; };
    if (reduce.matches) hide();
    else {
      startMenu.classList.add('is-closing');
      startMenu.addEventListener('animationend', function done(e) { if (e.target !== startMenu) return; startMenu.removeEventListener('animationend', done); hide(); });
      setTimeout(hide, 420);
    }
    if (refocus) startBtn.focus();
  };
  // Re-login: back to the desktop with every window closed, through the /login window again.
  document.querySelectorAll('[data-relogin]').forEach((b) => b.addEventListener('click', () => {
    ss.del('booted'); ss.del('returnFocus'); ss.set('relogin', '1');
    location.assign(root.href);
  }));
  if (startBtn && startMenu) {
    startBtn.addEventListener('click', (e) => { e.preventDefault(); setStart(!startIsOpen()); });
    startMenu.addEventListener('click', (e) => { if (e.target.closest('a')) setStart(false); });
    document.addEventListener('pointerdown', (e) => {
      if (startIsOpen() && !startMenu.contains(e.target) && !startBtn.contains(e.target)) setStart(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && startIsOpen()) { e.preventDefault(); e.stopImmediatePropagation(); setStart(false, true); }
    }, true);
  }

  /* ---------------------------------------------------------------- reader: subjects and projects fold into a list; the index stays
     in view and marks the current section. Without JavaScript everything is simply open. */
  if (page === 'reader') {
    const toc = document.querySelector('.r-toc');
    const strip = toc.querySelector('ul');
    const links = [...toc.querySelectorAll('a')];
    const secs = links.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
    let current = null;
    const mark = () => {
      let i = -1;
      const y = toc.getBoundingClientRect().bottom + 32;
      secs.forEach((s, n) => { if (s.getBoundingClientRect().top <= y) i = n; });
      if (scrollY > 0 && scrollY + innerHeight >= d.scrollHeight - 2) i = secs.length - 1;
      const a = links[i] || null;
      if (a === current) return;
      if (current) current.removeAttribute('aria-current');
      current = a;
      if (!a) { strip.scrollLeft = 0; return; }
      a.setAttribute('aria-current', 'true');
      strip.scrollTo({ left: a.offsetLeft - (strip.clientWidth - a.offsetWidth) / 2, behavior: reduce.matches ? 'auto' : 'smooth' });
    };
    let queued = false;
    addEventListener('scroll', () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; mark(); }); }, { passive: true });

    const folds = [];
    const setFold = (f, on) => {
      f.item.classList.toggle('is-open', on);
      f.btn.setAttribute('aria-expanded', String(on));
      // until-found keeps folded text reachable by the browser's «find in page» where supported
      if (on) f.body.removeAttribute('hidden'); else f.body.setAttribute('hidden', 'until-found');
    };
    const buildFolds = () => document.querySelectorAll('#r-learning .r-item, #r-projects .r-item').forEach((item, n) => {
      const h = item.querySelector('.pane-head :is(h3, h4)');
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'r-fold';
      btn.append(...h.childNodes); h.append(btn);
      const body = document.createElement('div');
      body.className = 'r-body'; body.id = `r-body-${n}`;
      body.append(...[...item.children].filter((c) => !c.classList.contains('pane-head')));
      item.append(body);
      btn.setAttribute('aria-controls', body.id);
      const f = { item, btn, body };
      folds.push(f); setFold(f, false);
      btn.addEventListener('click', () => setFold(f, btn.getAttribute('aria-expanded') !== 'true'));
      body.addEventListener('beforematch', () => setFold(f, true));
    });
    buildFolds();
    d.classList.add('r-folds');
    addEventListener('resize', mark);
    addEventListener('beforeprint', () => folds.forEach((f) => setFold(f, true)));
    mark();
    // Folding moves everything below: land again on the section the URL asks for.
    if (location.hash) { const t = secs.find((s) => `#${s.id}` === location.hash); if (t) t.scrollIntoView(); }
  }

  /* ---------------------------------------------------------------- window manager */
  // The launcher a window returns to: its taskbar button on a desktop, its home-screen icon on a phone.
  function launcherLink(app) {
    const sel = `[data-app="${CSS.escape(app)}"]`;
    const tb = document.querySelector(`.tb-app${sel}`);
    if (tb && tb.offsetWidth) return tb;
    return document.querySelector(`.icons a${sel}`);
  }
  // Windows open like an app from its icon: the window starts as the icon's own rounded square
  // (clipped and scaled down onto it) and expands to full size; closing folds it back the same way.
  // The geometry goes to custom properties that the win-in / win-out keyframes read.
  const ZVARS = ['--zx', '--zy', '--zs', '--zt', '--zr', '--zb', '--zl', '--zrad'];
  function rectOf(el) {
    if (!el || !el.getBoundingClientRect) return null;
    const box = (el.querySelector && el.querySelector('.tile, .start-tile, .pi')) || el;
    const e = box.getBoundingClientRect();
    return e.width && e.height ? e : null;
  }
  function zoomFrom(w, src) {
    const st = w.style;
    const e = src && 'width' in src && !(src instanceof Element) ? src : rectOf(src);
    const r = w.getBoundingClientRect();
    const vt = Math.max(0, -r.top); // only the part of the window on screen takes part
    const hv = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    if (!e || !r.width || hv <= 0) { ZVARS.forEach((k) => st.removeProperty(k)); st.transformOrigin = ''; return; }
    const k = Math.max(e.width / r.width, e.height / hv);
    const bw = e.width / k; const bh = e.height / k; // the icon's box, in window coordinates
    const ox = r.width / 2; const oy = vt + hv / 2;
    st.transformOrigin = `${ox}px ${oy}px`;
    st.setProperty('--zx', `${(e.left + e.width / 2 - (r.left + ox)).toFixed(1)}px`);
    st.setProperty('--zy', `${(e.top + e.height / 2 - (r.top + oy)).toFixed(1)}px`);
    st.setProperty('--zs', k.toFixed(4));
    st.setProperty('--zt', `${(oy - bh / 2).toFixed(1)}px`);
    st.setProperty('--zb', `${(r.height - oy - bh / 2).toFixed(1)}px`);
    st.setProperty('--zl', `${(ox - bw / 2).toFixed(1)}px`);
    st.setProperty('--zr', `${(r.width - ox - bw / 2).toFixed(1)}px`);
    st.setProperty('--zrad', `${((Math.min(e.width, e.height) * 0.24) / k).toFixed(1)}px`);
  }
  const layer = document.querySelector('[data-windows]');
  const afterLoad = (fn) => (document.readyState === 'complete' ? requestAnimationFrame(fn) : addEventListener('load', () => requestAnimationFrame(fn), { once: true }));
  const returnTo = ss.get('returnFocus');
  if (returnTo && page === 'home') {
    ss.del('returnFocus');
    afterLoad(() => { const l = launcherLink(returnTo); if (l) l.focus(); });
  }
  if (!layer) return;
  d.classList.add('wm');
  // History entries change the document URL; resolve every link now so they keep pointing where they did.

  const MAX = 3; // windows open at once; opening a fourth closes the least recently used one
  const wins = []; // by recency: last is the window in front
  const APP_RE = /\/desktop\/(aboutme|contact|experience|learning|projects|resume)\.html$/;
  const appOf = (u) => { const m = u.pathname.match(APP_RE); return m ? m[1] : null; };
  const paneOf = (u) => (u.hash ? decodeURIComponent(u.hash.slice(1)) : '');
  const byApp = (app) => wins.find((w) => w.dataset.app === app);
  const top = () => [...wins].reverse().find((w) => !w.classList.contains('is-min') && !w.classList.contains('is-going')) || null;
  const urlFor = (w, pane) => { const u = new URL(w.dataset.href, root); if (pane) u.hash = pane; return u.href; };
  const activePane = (w) => { const p = w.querySelector('.panes > .pane.is-active'); return p ? p.dataset.pane : ''; };

  const visible = (el) => !!(el && (el.offsetWidth || el.offsetHeight));

  function absolutize(el, base) {
    for (const [sel, attr] of [['[href]', 'href'], ['[src]', 'src']]) {
      el.querySelectorAll(sel).forEach((n) => {
        const v = n.getAttribute(attr);
        if (!v || v.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(v)) return;
        n.setAttribute(attr, new URL(v, base).href);
      });
    }
    el.querySelectorAll('[data-pdf]').forEach((n) => { n.dataset.pdf = new URL(n.dataset.pdf, base).href; });
  }
  // Two windows can carry the same detail id (a subject appears in Learning and Projects).
  function dedupeIds(w) {
    const app = w.dataset.app;
    w.querySelectorAll('[id]').forEach((el) => {
      const old = el.id;
      if (!document.getElementById(old)) return;
      const id = `${app}--${old}`;
      el.id = id;
      w.querySelectorAll('[aria-labelledby]').forEach((n) => n.setAttribute('aria-labelledby',
        n.getAttribute('aria-labelledby').split(' ').map((t) => (t === old ? id : t)).join(' ')));
      w.querySelectorAll(`label[for="${CSS.escape(old)}"]`).forEach((l) => { l.htmlFor = id; });
    });
  }

  function frame(el) {
    if (!el || el.querySelector('iframe') || !desk.matches) return;
    const f = document.createElement('iframe');
    f.src = el.dataset.pdf; f.title = el.dataset.title;
    el.append(f);
    el.parentElement.classList.add('has-frame');
  }

  function showPane(w, pane) {
    const panes = w.querySelector('[data-panes]');
    if (!panes) return;
    const all = [...panes.children];
    const target = (pane && all.find((p) => p.dataset.pane === pane)) || panes.querySelector('.home');
    all.forEach((p) => p.classList.toggle('is-active', p === target));
    w.querySelectorAll('.win-nav a[data-pane]').forEach((a) => {
      if (target.dataset.pane && a.dataset.pane === target.dataset.pane) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    const link = target.dataset.pane && w.querySelector(`.tree a[data-pane="${CSS.escape(target.dataset.pane)}"]`);
    for (let det = link && link.closest('details'); det; det = det.parentElement.closest('details')) det.open = true;
    panes.scrollTop = 0;
    target.querySelectorAll('.pdf-frame').forEach(frame);
    // Phones: a detail replaces its list; «Volver» then returns to the list instead of the desktop.
    const detail = !!target.dataset.pane;
    w.querySelector('.body-panes').classList.toggle('has-detail', detail);
    const back = w.querySelector('.win-back');
    if (back) back.setAttribute('aria-label', detail ? back.dataset.labelList : back.dataset.labelDesk);
    return target;
  }

  function focusInto(w, pane) {
    const t = pane && w.querySelector(`.panes > .pane.is-active`);
    const el = t && t.dataset.pane ? t : w;
    if (el !== w) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
    const panes = w.querySelector('[data-panes]');
    if (desk.matches) { if (panes) panes.scrollTop = 0; }
    else scrollTo(0, 0);
  }

  function sync() {
    const t = top();
    wins.forEach((w, i) => {
      w.style.zIndex = String(10 + i);
      w.classList.toggle('is-top', w === t);
      w.classList.toggle('is-blurred', w !== t);
    });
    document.body.classList.toggle('has-window', wins.some((w) => !w.classList.contains('is-min')) || (!desk.matches && wins.length > 0));
    document.querySelectorAll('.tb-app[data-app]').forEach((a) => {
      a.classList.toggle('is-open', !!byApp(a.dataset.app));
      if (t && a.dataset.app === t.dataset.app) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = t ? t.dataset.title : homeTitle;
  }

  function front(w, { url = false } = {}) {
    const i = wins.indexOf(w);
    if (i !== wins.length - 1) { wins.splice(i, 1); wins.push(w); }
    sync();
    if (url) history.replaceState({ app: w.dataset.app }, '', urlFor(w, activePane(w)));
  }

  function setMin(w, on) {
    const b = w.querySelector('[data-minimise]');
    if (b) { b.setAttribute('aria-expanded', String(!on)); b.setAttribute('aria-label', on ? b.dataset.labelOn : b.dataset.labelOff); }
    const tb = document.querySelector(`.tb-app[data-app="${CSS.escape(w.dataset.app)}"]`);
    if (on) {
      zoomFrom(w, tb);
      w.classList.add('is-going', 'is-leaving');
      let done = false;
      const finish = () => { if (done) return; done = true; w.classList.remove('is-going', 'is-leaving'); w.classList.add('is-min'); sync(); };
      w.addEventListener('animationend', finish, { once: true });
      setTimeout(finish, 480);
      const t = top(); sync();
      if (t) { t.focus({ preventScroll: true }); history.replaceState({}, '', urlFor(t, activePane(t))); }
      else { history.replaceState({}, '', page === 'home' ? root.href : location.href); if (tb) tb.focus(); }
    } else {
      w.classList.remove('is-min');
      fitAbout(w);
      zoomFrom(w, tb);
      w.classList.add('is-entering');
      w.addEventListener('animationend', () => w.classList.remove('is-entering'), { once: true });
      front(w, { url: true });
      w.focus({ preventScroll: true });
    }
  }

  function place(w) {
    if (!desk.matches) return;
    const n = wins.filter((x) => !x.classList.contains('is-min')).length;
    w.style.setProperty('--slot', String(n % MAX));
  }

  // About me fits one screen on desktops: when the window is too small for its text, the type scales down
  // in small steps (--fit) until nothing is left below the fold.
  function fitAbout(w) {
    const body = w.querySelector('.body-about');
    if (!body) return;
    body.style.removeProperty('--fit');
    if (!desk.matches || w.classList.contains('is-min')) return;
    let f = 1;
    const about = body.querySelector('.about'); // its own overflow too, so the bottom padding survives
    while ((body.scrollHeight > body.clientHeight + 1 || about.scrollHeight > about.clientHeight + 1) && f > 0.72) { f = Math.round((f - 0.03) * 100) / 100; body.style.setProperty('--fit', String(f)); }
  }
  const fitAll = () => wins.forEach(fitAbout);
  let fitTimer = 0;
  addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitAll, 120); });
  if (document.fonts) document.fonts.ready.then(fitAll);

  function setup(w) {
    requestAnimationFrame(() => fitAbout(w));
    w.addEventListener('pointerdown', () => { if (wins[wins.length - 1] !== w || w.classList.contains('is-blurred')) front(w, { url: true }); });
    const max = w.querySelector('[data-maximise]');
    if (max) max.addEventListener('click', () => {
      const on = !w.classList.contains('is-max');
      w.classList.toggle('is-max', on);
      max.setAttribute('aria-pressed', String(on));
      max.setAttribute('aria-label', on ? max.dataset.labelOn : max.dataset.labelOff);
      fitAbout(w);
    });
    const min = w.querySelector('[data-minimise]');
    if (min) min.addEventListener('click', () => setMin(w, !w.classList.contains('is-min')));
    // Optional drag by the title bar: wide screens and fine pointers only; nothing depends on it.
    const bar = w.querySelector('.win-bar');
    let drag = null;
    bar.addEventListener('pointerdown', (e) => {
      if (!desk.matches || !fine.matches || e.button !== 0 || e.target.closest('a, button, input') || w.classList.contains('is-max') || w.classList.contains('is-min')) return;
      const r = w.getBoundingClientRect();
      const [tx = 0, ty = 0] = (w.dataset.pos || '0px 0px').split(' ').map(parseFloat);
      drag = { x: e.clientX, y: e.clientY, tx, ty, r };
      bar.setPointerCapture(e.pointerId);
      w.classList.add('is-dragging');
    });
    bar.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = Math.max(-drag.r.left, Math.min(innerWidth - drag.r.right, e.clientX - drag.x));
      const dy = Math.max(-drag.r.top, Math.min(innerHeight - drag.r.top - 56, e.clientY - drag.y));
      w.dataset.pos = `${drag.tx + dx}px ${drag.ty + dy}px`;
      w.style.translate = w.dataset.pos;
    });
    const end = () => { drag = null; w.classList.remove('is-dragging'); };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
    setupSearch(w);
    w.querySelectorAll(':scope > .win-body > .cv > .pdf-frame').forEach(frame);
  }

  /* search: Fuse.js loads on first use only */
  let fuseLoading = null;
  const loadFuse = () => fuseLoading || (fuseLoading = new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = new URL('assets/js/fuse.min.js', root).href;
    s.onload = () => ok(window.Fuse); s.onerror = ko;
    document.head.append(s);
  }));
  const FUSE_OPTS = { keys: ['title', 'keywords'], includeScore: true, threshold: 0.225, shouldSort: true, findAllMatches: true,
    includeMatches: true, minMatchCharLength: 1, location: 0, distance: 50 };
  function setupSearch(w) {
    const box = w.querySelector('[data-search]');
    if (!box) return;
    const input = box.querySelector('input');
    const tree = w.querySelector('[data-tree]');
    const results = w.querySelector('[data-results]');
    const list = results.querySelector('ul');
    const status = w.querySelector('[data-status]');
    const data = JSON.parse(w.querySelector('[data-search-index]').textContent);
    let fuse = null;
    const ready = () => (fuse ? Promise.resolve(fuse) : loadFuse().then((F) => (fuse = new F(data, FUSE_OPTS))));
    box.hidden = false;
    input.addEventListener('focus', () => { ready().catch(() => {}); }, { once: true });
    input.addEventListener('input', async () => {
      const q = input.value.trim();
      if (!q) { results.hidden = true; tree.hidden = false; status.textContent = ''; return; }
      try { await ready(); } catch (e) { return; }
      const items = fuse.search(q).map((h) => {
        const src = tree.querySelector(`a[data-pane="${CSS.escape(h.item.id.replace(/_/g, '-'))}"]`);
        if (!src) return null;
        const li = document.createElement('li'); li.append(src.cloneNode(true)); return li;
      }).filter(Boolean);
      list.replaceChildren(...items);
      results.hidden = false; tree.hidden = true;
      status.textContent = items.length ? '' : status.dataset.empty;
    });
  }

  async function open(app, href, { push = true, opener = null } = {}) {
    const target = new URL(href, location.href);
    const pane = paneOf(target);
    let w = byApp(app);
    const isNew = !w;
    const from = rectOf(opener || launcherLink(app)); // read before the desktop rearranges around the window
    if (!w) {
      if (opener) { opener.classList.add('is-loading'); opener.setAttribute('aria-busy', 'true'); }
      try {
        const resp = await fetch(target.pathname + target.search, { credentials: 'same-origin' });
        if (!resp.ok) throw new Error(String(resp.status));
        const doc = new DOMParser().parseFromString(await resp.text(), 'text/html');
        const incoming = doc.querySelector('.window[data-href]');
        if (!incoming) throw new Error('no window');
        absolutize(incoming, resp.url);
        dedupeIds(incoming);
        w = document.importNode(incoming, true);
      } catch (e) {
        location.assign(target.href); // fall back to a normal page load
        return;
      } finally {
        if (opener) { opener.classList.remove('is-loading'); opener.removeAttribute('aria-busy'); }
      }
      while (wins.length >= MAX) close(wins[0], { push: false, refocus: false });
      place(w);
      layer.append(w);
      wins.push(w);
      setup(w);
    }
    if (w.classList.contains('is-min')) setMin(w, false);
    showPane(w, pane);
    front(w);
    if (isNew) {
      zoomFrom(w, from);
      w.classList.add('is-entering');
      w.addEventListener('animationend', () => { w.classList.remove('is-entering'); fitAbout(w); }, { once: true });
      w.querySelectorAll('.body-about img').forEach((i) => { if (!i.complete) i.addEventListener('load', () => fitAbout(w), { once: true }); });
    }
    if (push) history.pushState({ app }, '', urlFor(w, pane));
    focusInto(w, pane);
  }

  function close(w, { push = true, refocus = true } = {}) {
    const app = w.dataset.app;
    const i = wins.indexOf(w);
    if (i >= 0) wins.splice(i, 1);
    let gone = false;
    const remove = () => { if (!gone) { gone = true; w.remove(); } };
    zoomFrom(w, launcherLink(app));
    w.classList.add('is-leaving');
    w.addEventListener('animationend', remove, { once: true });
    setTimeout(remove, 480);
    const t = top();
    if (!t && page !== 'home') { ss.set('returnFocus', app); location.assign(root.href); return; }
    sync();
    if (push) history.pushState({}, '', t ? urlFor(t, activePane(t)) : root.href);
    if (!refocus) return;
    const l = launcherLink(app);
    if (visible(l) && desk.matches) l.focus();
    else if (t) t.focus({ preventScroll: true });
    else if (l) requestAnimationFrame(() => l.focus());
  }

  /* links: launcher, CTA, shortcuts, panes, close */
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    const raw = a.getAttribute('href');
    if (raw.startsWith('#')) { // in-page anchors (skip link) move focus without touching history
      const t = document.getElementById(raw.slice(1));
      if (t) { e.preventDefault(); if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); t.focus(); }
      return;
    }
    const w = a.closest('.window[data-href]');
    if (w && a.hasAttribute('data-close')) {
      e.preventDefault();
      if (!desk.matches && a.classList.contains('win-back') && activePane(w)) {
        showPane(w, ''); history.pushState({ app: w.dataset.app }, '', urlFor(w, '')); scrollTo(0, 0); w.focus({ preventScroll: true });
        return;
      }
      close(w); return;
    }
    if (w && a.dataset.pane !== undefined) {
      e.preventDefault();
      const p = a.dataset.pane;
      const shown = showPane(w, p);
      front(w);
      history.pushState({ app: w.dataset.app }, '', urlFor(w, p));
      if (shown && shown.dataset.pane) { shown.setAttribute('tabindex', '-1'); shown.focus({ preventScroll: true }); if (!desk.matches) scrollTo(0, 0); }
      return;
    }
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin) return;
    const app = appOf(u);
    if (!app) return;
    e.preventDefault();
    const existing = byApp(app);
    if (existing && a.classList.contains('tb-app') && desk.matches) { // taskbar: restore, focus or minimise
      if (existing.classList.contains('is-min')) setMin(existing, false);
      else if (existing === top()) setMin(existing, true);
      else { front(existing, { url: true }); existing.focus({ preventScroll: true }); }
      return;
    }
    open(app, u.href, { opener: a });
  });

  /* Esc closes the window in focus (or in front) and returns focus to its launcher item */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (e.target.matches && e.target.matches('input[type="search"]') && e.target.value) return; // first Esc clears the search
    const w = (e.target.closest && e.target.closest('.window[data-href]')) || top();
    if (!w) return;
    e.preventDefault();
    close(w);
  });

  document.addEventListener('focusin', (e) => {
    const w = e.target.closest && e.target.closest('.window[data-href]');
    if (w && w !== top()) front(w, { url: true });
  });

  /* back and forward */
  addEventListener('popstate', () => {
    const u = new URL(location.href);
    const app = appOf(u);
    if (!app) {
      if (page !== 'home') { location.reload(); return; }
      [...wins].forEach((w) => close(w, { push: false, refocus: false }));
      sync();
      return;
    }
    const w = byApp(app);
    if (!w) { open(app, u.href, { push: false }); return; }
    if (w.classList.contains('is-min')) setMin(w, false);
    showPane(w, paneOf(u));
    front(w);
    focusInto(w, paneOf(u));
  });

  desk.addEventListener('change', () => { sync(); wins.forEach((w) => w.querySelectorAll('.is-active .pdf-frame, .cv > .pdf-frame').forEach(frame)); });

  absolutize(document.body, location.href);

  /* the window rendered by the server for this URL */
  const initial = layer.querySelector('.window[data-href]');
  if (initial) {
    wins.push(initial);
    setup(initial);
    const pane = paneOf(new URL(location.href));
    showPane(initial, pane);
    history.replaceState({ app: initial.dataset.app }, '', location.href);
    sync();
    // Move focus into the window on arrival, unless the visitor has already moved it.
    afterLoad(() => { if (document.activeElement === document.body || !document.activeElement) focusInto(initial, pane); });
  }
})();
