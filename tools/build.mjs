// Static site generator. Zero dependencies (Node 18+). Run from the repository root:
//   node tools/build.mjs
// Reads _content/ (the owner's content, edited by hand) and writes the published HTML:
// index.html, desktop/*.html, lectura.html and 404.html.
// Interface labels come only from _content/ui-strings.json. Content is inserted as written.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const C = (p) => path.join(ROOT, '_content', p);
const json = (p) => JSON.parse(fs.readFileSync(C(p), 'utf8'));
const html = (p) => fs.readFileSync(C(p), 'utf8').trim();
// No line ever ends in a hyphen: compounds (Científico-Tecnológico) in the visible text stay in one piece,
// and a loose dash (Lab1 - Arduino) moves down with the word after it.
const keepCompounds = (s) => { const [h, ...rest] = s.split(/(?=<body)/); let skip = false;
  return [h, ...rest.map((b) => b.replace(/<[^>]*>|[^<]+/g, (t) => {
    if (t[0] === '<') { if (/^<script/.test(t)) skip = true; else if (/^<\/script/.test(t)) skip = false; return t; }
    return skip ? t : t.replace(/(?<=\s)[-–—]\s+\S+|[^\s>]*[^\s-]-[^\s-]\S*/g, (w) => `<span class="nb${w.length > 24 ? ' nb-long' : ''}">${w}</span>`);
  }))].join(''); };
const out = (rel, s) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, keepCompounds(s)); };

const UI = json('ui-strings.json');
const SITE = json('site.json');
const IMG = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/img/manifest.json'), 'utf8'));
const EXP = json('experience/manifest.json');
const LRN = json('learning/manifest.json');
const PRJ = json('projects/manifest.json');
const ABOUT = json('aboutme.json');
const CONTACT = json('contact.json');
const RESUME = json('resume.json');
const SEARCH = { learning: json('learning/search.json'), projects: json('projects/search.json') };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = (s) => String(s).replace(/<[^>]+>/g, '').trim();
const res = (p) => String(p).replace(/^(\.\.\/|\.\/)+/, '');
const slug = (id) => id.replace(/_/g, '-');
const APP_IDS = { project: 'projects' };
const APPS = SITE.launcher.map((a) => ({ id: APP_IDS[a.id] || a.id, label: a.label }));

// ---------------------------------------------------------------- icons
// UI glyphs: one 24-unit grid, 2px rounded stroke.
const UI_ICON = {
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  minimise: '<path d="M5 16h14"/>',
  maximise: '<rect x="5" y="5" width="14" height="14" rx="2.5"/>',
  theme: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>',
  reader: '<path d="M7 3.5h10a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5zM9 8.5h6M9 12h6M9 15.5h4"/>',
  external: '<path d="M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  cap: '<path d="M2.5 9.5L12 5l9.5 4.5L12 14zM6.5 11.5v4.3c1.6 1.5 3.4 2.2 5.5 2.2s3.9-.7 5.5-2.2v-4.3M21.5 9.5v5"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  relogin: '<path d="M12 3.5v7"/><path d="M7.2 6.3a7.5 7.5 0 1 0 9.6 0"/>',
  apps: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
};
const icon = (name, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${UI_ICON[name]}</svg>`;
// App glyphs: one 48-unit grid, two tones (a: primary, b: secondary) plus white detail (c).
const APP_ICON = {
  learning: '<rect class="b" x="9" y="8" width="22" height="8" rx="2.5"/><rect class="a" x="9" y="20" width="27" height="8" rx="2.5"/><rect class="a" x="9" y="32" width="31" height="8" rx="2.5"/>',
  projects: '<path class="b" d="M6 13a3 3 0 0 1 3-3h10l4 4h16a3 3 0 0 1 3 3v4H6z"/><rect class="a" x="6" y="18" width="36" height="22" rx="3.5"/><rect class="c" x="12" y="24" width="10" height="10" rx="2"/><rect class="c" x="25" y="24" width="11" height="4" rx="2"/><rect class="c" x="25" y="30" width="8" height="4" rx="2"/>',
  experience: '<rect class="a" x="6" y="8" width="21" height="8" rx="2.5"/><rect class="b" x="15" y="20" width="27" height="8" rx="2.5"/><rect class="a" x="10" y="32" width="19" height="8" rx="2.5"/>',
  resume: '<path class="a" d="M13 5h16l9 9v27a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z"/><path class="b" d="M29 5v6a3 3 0 0 0 3 3h6z"/><rect class="c" x="15" y="22" width="17" height="3" rx="1.5"/><rect class="c" x="15" y="28" width="17" height="3" rx="1.5"/><rect class="c" x="15" y="34" width="11" height="3" rx="1.5"/>',
  aboutme: '<circle class="a" cx="24" cy="16.5" r="8.5"/><path class="b" d="M8 42c0-8.8 7.2-15 16-15s16 6.2 16 15z"/>',
  contact: '<rect class="a" x="5" y="10" width="38" height="28" rx="4.5"/><path class="c" d="M8.5 13.5L24 25.2l15.5-11.7v4.6L24 29.8 8.5 18.1z"/>',
};
const appIcon = (id, cls = 'ai') => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${APP_ICON[id]}</svg>`;
// The owner's hand-painted app icons (exported by tools/optimize_images.py --apps). Decorative: the label names the app.
const paint = (ctx, id, cls = 'pi') => { const m = IMG[`resources/${id}.png`];
  return `<img class="${cls}" src="${ctx.root}${m.src}" width="${m.w}" height="${m.h}" alt="" decoding="async">`; };
// Monogram: the owner's initials drawn as two shapes.
const monogram = (cls = 'mono') => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path fill-rule="evenodd" d="M7 9h9.5a15 15 0 0 1 0 30H7zM13.5 15.5v17h3a8.5 8.5 0 0 0 0-17z"/><path d="M29 9h6.5v23.5H42V39H29z"/></svg>`;

// ---------------------------------------------------------------- head, CSP
const EARLY = "(function(d){var t;try{t=localStorage.getItem('theme')}catch(e){}if(t)d.dataset.theme=t;d.classList.add('js');try{if(d.dataset.boot==='1'&&!sessionStorage.getItem('booted')&&(sessionStorage.getItem('relogin')||!matchMedia('(prefers-reduced-motion: reduce)').matches))d.classList.add('booting')}catch(e){}})(document.documentElement)";
const EARLY_HASH = crypto.createHash('sha256').update(EARLY).digest('base64');
const CSP = [
  "default-src 'none'", `script-src 'self' 'sha256-${EARLY_HASH}'`, "style-src 'self'", "img-src 'self'", "font-src 'self'",
  "connect-src 'self'", "frame-src 'self'", "form-action 'none'", "base-uri 'none'", 'upgrade-insecure-requests',
].join('; ');

// Versioned by content, so browsers never mix new pages with an old stylesheet or script.
const ver = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, p))).digest('hex').slice(0, 10);
const VER = { css: ver('assets/css/site.css'), js: ver('assets/js/site.js') };

function head(ctx, title) {
  const r = ctx.root;
  return `<!doctype html>
<html lang="es" data-page="${ctx.page}" data-root="${r || './'}" data-home-title="${esc(SITE.titles.index)}"${ctx.boot ? ' data-boot="1"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="color-scheme" content="light dark">
<title>${esc(title)}</title>
<link rel="icon" href="${r}resources/favicon.ico">
<link rel="preload" href="${r}assets/fonts/dlt-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}assets/css/site.css?v=${VER.css}">
<script>${EARLY}</script>
<script src="${r}assets/js/site.js?v=${VER.js}" defer></script>
</head>`;
}

// ---------------------------------------------------------------- shared pieces
function img(ctx, src, { alt = '', cls = '', lazy = true } = {}) {
  const key = res(src); const m = IMG[key];
  const c = [cls, m && m.h < 160 ? 'is-small' : ''].filter(Boolean).join(' ');
  const a = ` alt="${esc(alt ?? '')}"${c ? ` class="${c}"` : ''}${lazy ? ' loading="lazy"' : ''} decoding="async"`;
  return m ? `<img src="${ctx.root}${m.src}" width="${m.w}" height="${m.h}"${a}>` : `<img src="${ctx.root}${key}"${a}>`;
}
const appHref = (ctx, id) => `${ctx.root}desktop/${id}.html`;
const home = (ctx) => ctx.root || './';

function desktopIcons(ctx) {
  return `<nav class="icons" aria-label="${esc(UI.apps)}">
<ul role="list">${APPS.map((a) => `
<li><a class="icon" href="${appHref(ctx, a.id)}" data-app="${a.id}"><span class="tile">${paint(ctx, a.id)}</span><span class="lbl" lang="en">${esc(a.label)}</span></a></li>`).join('')}
</ul>
</nav>`;
}
function widget(ctx, isHome) {
  // The home card previews About me: the same title, photo and «Online Now» status, then the name, role and Resume.
  const a = ABOUT;
  const name = isHome ? `<h1 id="owner">${esc(SITE.owner)}</h1>` : `<p class="owner" id="owner">${esc(SITE.owner)}</p>`;
  return `<section class="widget" aria-labelledby="owner">
<a class="widget-bar" href="${appHref(ctx, 'aboutme')}" data-app="aboutme"><span lang="en">${esc(strip(a.title))}</span>${icon('arrow')}</a>
<div class="widget-body">
<p class="widget-photo">${img(ctx, a.photo.src, { alt: a.photo.alt, lazy: !isHome })}</p>
<div class="widget-id">
<p class="widget-status"><img src="${ctx.root}${res(a.status.src)}" alt="${esc(a.status.alt)}" width="728" height="200"></p>
${name}
<p class="role">${esc(SITE.role)}</p>
<p class="cta-row"><a class="cta" href="${appHref(ctx, SITE.cta.app)}" data-app="${SITE.cta.app}"><span lang="en">${esc(SITE.cta.label)}</span>${icon('arrow')}</a></p>
</div>
</div>
</section>`;
}
function taskbar(ctx, current) {
  return `<nav class="taskbar" aria-label="${esc(UI.taskbar)}">
<a class="tb-start" href="${home(ctx)}" data-start aria-label="${esc(UI.start)}" aria-controls="start-menu" aria-expanded="false">${monogram()}${icon('apps', 'i tb-glyph tb-glyph-menu')}${icon('close', 'i tb-glyph tb-glyph-close')}</a>
<ul role="list" class="tb-apps">${APPS.map((a) => `
<li><a class="tb-app" href="${appHref(ctx, a.id)}" data-app="${a.id}"${a.id === current ? ' aria-current="page"' : ''}>${paint(ctx, a.id)}<span class="vh" lang="en">${esc(a.label)}</span></a></li>`).join('')}
</ul>
<div class="tb-sys">
<a class="tb-link" href="${ctx.root}lectura.html">${icon('reader')}<span>${esc(UI.reader)}</span></a>
<button class="theme-toggle" type="button" data-theme-toggle aria-label="${esc(UI.theme)}" aria-pressed="false">${icon('theme')}</button>
<time class="clock" data-clock hidden></time>
</div>
</nav>
<div class="start" id="start-menu" data-start-menu hidden>
<p class="start-name">${esc(SITE.owner)}</p>
<p class="start-role">${esc(SITE.role)}</p>
<ul role="list" class="start-apps">${APPS.map((a) => `
<li><a class="start-app" href="${appHref(ctx, a.id)}" data-app="${a.id}"><span class="start-tile">${paint(ctx, a.id)}</span><span lang="en">${esc(a.label)}</span></a></li>`).join('')}
</ul>
<p class="start-foot"><a class="start-link" href="${ctx.root}lectura.html">${icon('reader')}<span>${esc(UI.reader)}</span></a><button class="start-link" type="button" data-relogin>${icon('relogin')}<span class="on-wide">${esc(UI.relogin)}</span><span class="on-phone">${esc(UI.lock)}</span></button></p>
</div>`;
}

function windowEl(ctx, { app, title, extra = '', search = '', bodyClass = '', body, pageTitle, managed = true }) {
  const h = home(ctx);
  return `<section class="window win-${app}" id="w-${app}" data-app="${app}"${managed ? ` data-href="desktop/${app}.html"` : ''} data-title="${esc(pageTitle)}" aria-labelledby="w-${app}-t" tabindex="-1">
<header class="win-bar">
<a class="win-back" href="${h}" data-close aria-label="${esc(UI.backLabel)}" data-label-desk="${esc(UI.backLabel)}" data-label-list="${esc(UI.backToList)}">${icon('back')}<span>${esc(UI.back)}</span></a>
${APP_ICON[app] ? `<span class="win-ico">${paint(ctx, app)}</span>` : ''}<h1 class="win-title" id="w-${app}-t" lang="en">${esc(title)}</h1>${extra}${search}
<div class="win-ctl">${managed ? `
<button type="button" class="win-btn" data-minimise aria-expanded="true" aria-label="${esc(UI.minimise)}" data-label-off="${esc(UI.minimise)}" data-label-on="${esc(UI.restore)}">${icon('minimise')}</button>
<button type="button" class="win-btn" data-maximise aria-pressed="false" aria-label="${esc(UI.maximise)}" data-label-off="${esc(UI.maximise)}" data-label-on="${esc(UI.restore)}">${icon('maximise')}</button>` : ''}
<a class="win-btn win-close" href="${h}" data-close aria-label="${esc(UI.close)}">${icon('close')}</a>
</div>
</header>
<div class="win-body ${bodyClass}">
${body}
</div>
</section>`;
}

// ---------------------------------------------------------------- content renderers
const navLabel = (s) => s.replace(/<br\s*\/?>/g, ' ').replace(/<b>\((O)\)<\/b>/g, '<span class="tag tag-o">($1)</span>')
  .replace(/<b>\((MH)\)<\/b>/g, '<span class="tag tag-mh">($1)</span>').replace(/\s+/g, ' ').trim();
const legend = (s) => s.replace(/^<b>\((O|MH)\)(.*)<\/b>$/, (m, t, rest) => `<span class="tag tag-${t.toLowerCase()}">(${t})</span>${rest}`);
// Wrap each "<h3>…</h3> + following" run in a block; demote headings in nested contexts.
function prose(body, level = 3) {
  const parts = body.split(/(?=<h3>)/);
  const wrapped = parts.map((p) => (p.startsWith('<h3>') ? `<section class="blk">\n${p.trim()}\n</section>` : p.trim())).filter(Boolean).join('\n');
  return level === 3 ? wrapped : wrapped.replace(/<(\/?)h3>/g, `<$1h${level}>`);
}
const pdfAlt = (ctx, href, lines, cls = '') => `<p class="pdf-alt ${cls}"><a class="dl-btn" href="${ctx.root}${res(href)}" download>${icon('download')}${lines.map((l) => (/^⬇/.test(l) ? `<span class="dl-emoji" aria-hidden="true">${l}</span>` : `<span>${l}</span>`)).join('')}</a></p>`;

function pane(ctx, app, p, { level = 2, reader = false } = {}) {
  const hl = `h${level}`;
  const tid = `${reader ? 'r-' : ''}${app}-${p.id}-t`;
  if (p.pdf) {
    const [title, ...rest] = p.mobile.lines;
    if (reader) return `<li><a href="${ctx.root}${res(p.pdf)}">${icon('download')}<span>${title}</span></a></li>`;
    return `<article class="pane pane-pdf" id="${p.id}" data-pane="${p.id}" aria-labelledby="${tid}">
<header class="pane-head"><${hl} id="${tid}">${title}</${hl}></header>
<div class="pdf-frame" data-pdf="${ctx.root}${res(p.pdf)}#view=FitH" data-title="${esc(title)}"></div>
${pdfAlt(ctx, p.mobile.href, rest)}
</article>`;
  }
  const meta = p.meta.length ? `<p class="pane-meta">${p.meta.map((m) => `<span>${m}</span>`).join(' ')}</p>` : '';
  const body = prose(html(`${app}/${p.id}.html`), level + 1);
  const media = p.images.length ? `<div class="pane-media">${p.images.map((i) => img(ctx, i.src, { alt: i.alt })).join('')}</div>` : '';
  const links = p.imageLinks.length ? `<div class="pane-links">${p.imageLinks.map((i) => `<a href="${i.href}" target="_blank" rel="noopener">${img(ctx, i.src, { alt: i.alt })}</a>`).join('')}</div>` : '';
  const tag = reader ? 'article class="r-item"' : `article class="pane" id="${p.id}" data-pane="${p.id}"`;
  return `<${tag} aria-labelledby="${tid}">
<header class="pane-head"><${hl} id="${tid}">${p.title}</${hl}>${meta}</header>
<div class="prose">
${body}
</div>${media}${links}
</article>`;
}

function tree(nodes, app, depth = 0) {
  return `<ul role="list" class="tree${depth ? '' : ' tree-root'}">${nodes.map((n) => {
    if (n.type === 'folder') return `\n<li class="t-folder"><details${depth === 0 ? ' open' : ''}><summary>${icon('folder')}<span>${navLabel(n.label)}</span></summary>${tree(n.children, app, depth + 1)}</details></li>`;
    if (n.type === 'label') return `\n<li class="t-label">${navLabel(n.label)}</li>`;
    return `\n<li><a href="${app}.html#${slug(n.id)}" data-pane="${slug(n.id)}"${n.featured ? ' class="is-featured"' : ''}>${n.featured ? icon('cap') : ''}${navLabel(n.label)}</a></li>`;
  }).join('')}\n</ul>`;
}

function searchBox(app, placeholder) {
  return `<div class="win-search" data-search hidden>
<input type="search" id="q-${app}" placeholder="${esc(placeholder)}" aria-label="${esc(UI.search)}" autocomplete="off" spellcheck="false">${icon('search')}
</div>`;
}
const results = `<div class="nav-results" data-results hidden><ul role="list"></ul></div>
<p class="nav-status" role="status" data-status data-empty="${esc(UI.noResults)}"></p>`;

function areaPane(ctx, app, m) {
  const [t1, t2, ...more] = m.area.lines;
  const legendHtml = app === 'learning' ? `<p class="area-legend">${more.map((l) => `<span>${legend(l)}</span>`).join(' ')}</p>` : '';
  const moreHtml = app === 'projects' ? `<p class="area-more">${more.join(' ')} ${m.area.links.map((l) => `<a href="${l.href}" target="_blank" rel="noopener">${l.html}${icon('external')}</a>`).join(' ')}</p>` : '';
  return `<section class="pane home" id="${app}-area" data-pane="" aria-labelledby="${app}-area-t">
<p class="area-title" id="${app}-area-t" lang="en"><span>${t1}</span> <span>${t2}</span></p>
${legendHtml}${moreHtml}${paint(ctx, app, 'area-icon')}
</section>`;
}

function panesApp(ctx, app, m) {
  const nav = app === 'experience'
    ? `<ul role="list" class="jobs">${m.nav.map((n) => `
<li><a href="${app}.html#${slug(n.id)}" data-pane="${slug(n.id)}">${img(ctx, n.logo, { lazy: false })}<span class="n-name">${n.name.replace(/\s+/g, ' ')}</span>${n.sub ? `<span class="n-sub">${n.sub.replace(/\s+/g, ' ')}</span>` : ''}</a></li>`).join('')}
</ul>`
    : `<div class="nav-tree" data-tree>${tree(m.nav, app)}</div>
${results}
<script type="application/json" data-search-index>${JSON.stringify(SEARCH[app]).replace(/</g, '\\u003c')}</script>`;
  return `<nav class="win-nav" aria-labelledby="w-${app}-t">
${nav}
</nav>
<div class="panes" data-panes>
${areaPane(ctx, app, m)}
${m.panes.map((p) => pane(ctx, app, p)).join('\n')}
</div>`;
}

function aboutBody(ctx, idp = '') {
  const a = ABOUT;
  return `<div class="about">
<div class="about-card">
<h2 class="about-name" id="${idp}about-name">${strip(a.name)}</h2>
<p class="about-photo">${img(ctx, a.photo.src, { alt: a.photo.alt, lazy: !!idp })}</p>
<p class="about-status"><img src="${ctx.root}${res(a.status.src)}" alt="${esc(a.status.alt)}" width="728" height="200"></p>
<section class="about-contact" aria-labelledby="${idp}about-contact-t">
<h3 id="${idp}about-contact-t">${strip(a.contactTitle)}</h3>
<ul role="list">${a.contacts.map((c) => `
<li><a href="${c.href}"${c.kind === 'profile' ? ' target="_blank" rel="noopener"' : ''}>${appIcon(c.kind === 'email' ? 'contact' : 'aboutme', 'ci')}<span class="colon" aria-hidden="true">:</span><span>${c.html}</span></a></li>`).join('')}
</ul>
</section>
</div>
<div class="about-text">
<h2 id="${idp}about-intro">${strip(a.introTitle)}</h2>
<p class="about-bio">${a.bio}</p>
<ul role="list" class="about-links">${a.shortcuts.map((s) => `
<li><span class="bul" aria-hidden="true">•</span> ${s.pre.replace(/[•\s]+/g, ' ').trim()} <a href="${appHref(ctx, s.target)}" data-app="${s.target}" lang="en">${s.label}</a></li>`).join('')}
</ul>
</div>
</div>`;
}

// Contact: an airmail letter. No form, so the site collects nothing: each subject is a mailto link
// that opens the visitor's own mail app; LinkedIn sits apart as a calling card.
function contactBody(ctx, idp = '') {
  const c = CONTACT;
  const mail = (s) => `mailto:${c.email}${s ? `?subject=${encodeURIComponent(s)}` : ''}`;
  return `<div class="contact">
<article class="letter" aria-labelledby="${idp}letter-t">
<span class="letter-stamp" role="img" aria-label="${esc(c.stamp)}">${appIcon('contact', 'ci')}</span>
<h2 class="letter-title" id="${idp}letter-t">${c.headline}</h2>
<p class="letter-row"><span class="letter-k">${c.to}</span><a class="letter-to" href="${mail()}">${c.email}</a><button class="letter-copy" type="button" data-copy="${esc(c.email)}" data-done="${esc(c.copied)}" aria-live="polite">${c.copy}</button></p>
<div class="letter-row letter-row-subj"><span class="letter-k" id="${idp}letter-subj">${c.subject}</span><ul role="list" class="letter-subjects" aria-labelledby="${idp}letter-subj">${c.subjects.map((s) => `<li><a href="${mail(s)}">${s}</a></li>`).join('')}<li><a class="is-plain" href="${mail()}">${c.write}</a></li></ul></div>
</article>
<a class="card-li" href="${c.linkedin.href}" target="_blank" rel="noopener">${appIcon('aboutme', 'ci')}<span class="cl-text"><span class="cl-kicker">${c.linkedin.kicker}</span><span class="cl-name">${c.linkedin.name}</span></span>${icon('external')}</a>
</div>`;
}

function resumeBody(ctx, reader = false) {
  const r = RESUME;
  const dl = `<a class="cv-dl" href="${ctx.root}${res(r.mobile.href)}" download aria-label="${esc(UI.downloadCv)}" title="${esc(UI.downloadCv)}">${icon('download')}</a>`;
  const pages = `<div class="cv-pages">${dl}${r.pages.map((p) => img(ctx, p.src, { alt: p.alt })).join('')}</div>`;
  // Reader: each page opens the PDF full size, and the download button carries its label (phones show it).
  if (reader) return `<div class="cv"><div class="cv-pages">${dl.replace('</a>', `<span class="cv-dl-t">${esc(UI.downloadCv)}</span></a>`)}${r.pages.map((p) => `<a class="cv-page" href="${ctx.root}${res(r.pdf)}" target="_blank" rel="noopener">${img(ctx, p.src, { alt: p.alt })}</a>`).join('')}</div></div>`;
  return `<div class="cv">
<div class="pdf-frame" data-pdf="${ctx.root}${res(r.pdf)}" data-title="${esc(r.mobile.lines[1])}"></div>
<div class="pdf-alt-wrap">${pages}</div>
</div>`;
}

const WIN = {
  aboutme: (ctx) => ({ title: strip(ABOUT.title), bodyClass: 'body-about', body: aboutBody(ctx) }),
  contact: (ctx) => ({ title: strip(CONTACT.title), bodyClass: 'body-contact', body: contactBody(ctx) }),
  resume: (ctx) => ({ title: strip(RESUME.title), bodyClass: 'body-resume', body: resumeBody(ctx) }),
  experience: (ctx) => ({ title: EXP.title, bodyClass: 'body-panes', body: panesApp(ctx, 'experience', EXP) }),
  learning: (ctx) => ({ title: LRN.title, bodyClass: 'body-panes', body: panesApp(ctx, 'learning', LRN), search: `
${searchBox('learning', LRN.searchPlaceholder)}` }),
  projects: (ctx) => ({ title: PRJ.title, bodyClass: 'body-panes', body: panesApp(ctx, 'projects', PRJ), search: `
${searchBox('projects', PRJ.searchPlaceholder)}`,
    extra: `\n${PRJ.titleLinks.map((l) => `<a class="win-link" href="${l.href}" target="_blank" rel="noopener">${l.html}${icon('external')}</a>`).join('')}` }),
};

// ---------------------------------------------------------------- pages
const skip = `<a class="skip" href="#main">${esc(UI.skip)}</a>`;
// Night desktop: two drifting light beams and two layers of motes, painted by CSS.
const wallpaper = '<div class="wallpaper" aria-hidden="true"><span class="beam"></span><span class="beam"></span><span class="motes"></span><span class="motes"></span></div>';

function deskPage(key, { boot = false, root = '' } = {}) {
  const ctx = { root, page: 'home', boot };
  return `${head(ctx, SITE.titles[key])}
<body class="desktop-home">
${skip}
${wallpaper}
${boot ? `<div class="boot"><div class="boot-win"><p class="boot-title" lang="en">${esc(UI.login)}</p><div class="boot-body">${monogram('boot-mono')}<progress class="boot-bar" max="100" value="0" aria-label="${esc(UI.loading)}"></progress><button class="boot-skip" type="button" data-boot-skip>${esc(UI.skipBoot)}</button></div></div></div>` : ''}
<main id="main" class="desk" tabindex="-1">
${desktopIcons(ctx)}
${widget(ctx, true)}
</main>
<div class="windows" data-windows></div>
${taskbar(ctx, null)}
</body>
</html>
`;
}

function windowPage(app) {
  const ctx = { root: '../', page: 'window' };
  const w = WIN[app](ctx);
  return `${head(ctx, SITE.titles[app])}
<body class="has-window">
${skip}
${wallpaper}
<div class="desk">
${desktopIcons(ctx)}
${widget(ctx, false)}
</div>
<main id="main" class="windows" data-windows tabindex="-1">
${windowEl(ctx, { app, pageTitle: SITE.titles[app], ...w })}
</main>
${taskbar(ctx, app)}
</body>
</html>
`;
}

function readerPage() {
  const ctx = { root: '', page: 'reader' };
  const sec = (id, title, body) => `<section class="r-sec" id="r-${id}" aria-labelledby="r-${id}-t">
<h2 id="r-${id}-t" lang="en">${esc(title)}</h2>
${body}
</section>`;
  const flat = (nodes, panes, app) => nodes.map((n) => {
    if (n.type === 'folder') return `<div class="r-group"><p class="r-group-t">${navLabel(n.label)}</p>${flat(n.children, panes, app)}</div>`;
    if (n.type === 'label') return `<p class="r-group-t r-group-sub">${navLabel(n.label)}</p>`;
    const p = panes.find((x) => x.id === slug(n.id));
    if (!p) return '';
    return p.pdf ? `<ul role="list" class="r-files">${pane(ctx, app, p, { level: 3, reader: true })}</ul>` : pane(ctx, app, p, { level: 3, reader: true }).replace('class="r-item"', n.featured ? 'class="r-item is-featured"' : 'class="r-item"');
  }).join('\n').replace(/<\/ul>\s*<ul role="list" class="r-files">/g, '\n'); // files in a row share one list
  const toc = [['aboutme', strip(ABOUT.title)], ['experience', EXP.title], ['learning', LRN.title], ['projects', PRJ.title], ['resume', strip(RESUME.title)], ['contact', strip(CONTACT.title)]];
  return `${head(ctx, `${UI.reader} | DanieLizarTech`)}
<body class="reader">
${skip}
${wallpaper}
<header class="r-bar">
<a class="r-home" href="./">${icon('back')}<span>${esc(UI.backLabel)}</span></a>
<button class="theme-toggle" type="button" data-theme-toggle aria-label="${esc(UI.theme)}" aria-pressed="false">${icon('theme')}</button>
</header>
<main id="main" class="r-main" tabindex="-1">
<header class="r-id">
<h1>${esc(SITE.owner)}</h1>
<p class="role">${esc(SITE.role)}</p>
</header>
<nav class="r-toc" aria-label="${esc(UI.readerIndex)}"><ul role="list">${toc.map(([id, t]) => `<li><a href="#r-${id}" lang="en">${esc(t)}</a></li>`).join('')}</ul></nav>
${sec('aboutme', strip(ABOUT.title), aboutBody(ctx, 'r-'))}
${sec('experience', EXP.title, EXP.panes.map((p) => pane(ctx, 'experience', p, { level: 3, reader: true })).join('\n'))}
${sec('learning', LRN.title, `<p class="area-legend">${LRN.area.lines.slice(2).map((l) => `<span>${legend(l)}</span>`).join(' ')}</p>\n${flat(LRN.nav, LRN.panes, 'learning')}`)}
${sec('projects', PRJ.title, `<p class="area-more">${PRJ.area.lines.slice(2).join(' ')} ${PRJ.area.links.map((l) => `<a href="${l.href}" target="_blank" rel="noopener">${l.html}${icon('external')}</a>`).join(' ')}</p>\n${flat(PRJ.nav, PRJ.panes, 'projects')}`)}
${sec('resume', strip(RESUME.title), resumeBody(ctx, true))}
${sec('contact', strip(CONTACT.title), contactBody(ctx, 'r-'))}
</main>
</body>
</html>
`;
}

function notFoundPage() {
  const ctx = { root: '/', page: 'window' };
  const body = `<div class="nf">
<p class="nf-title">${esc(UI.notFound)}</p>
<p><a class="cta" href="/">${icon('back')}<span>${esc(UI.backLabel)}</span></a></p>
</div>`;
  return `${head(ctx, `${UI.notFound} | DanieLizarTech`)}
<body class="has-window">
${skip}
${wallpaper}
<div class="desk">
${desktopIcons(ctx)}
${widget(ctx, false)}
</div>
<main id="main" class="windows" tabindex="-1">
${windowEl(ctx, { app: 'nf', title: UI.notFoundCode, pageTitle: UI.notFound, body, bodyClass: 'body-nf', managed: false })}
</main>
${taskbar(ctx, null)}
</body>
</html>
`;
}

// ---------------------------------------------------------------- write
out('index.html', deskPage('index', { boot: true }));
out('desktop/logged.html', deskPage('logged', { root: '../' }));
out('desktop/index_logged.html', deskPage('index_logged', { root: '../' }));
for (const app of ['aboutme', 'contact', 'experience', 'learning', 'projects', 'resume']) out(`desktop/${app}.html`, windowPage(app));
out('lectura.html', readerPage());
out('404.html', notFoundPage());
console.log('built: index.html, desktop/*.html (8), lectura.html, 404.html');
console.log('CSP script hash:', EARLY_HASH);
