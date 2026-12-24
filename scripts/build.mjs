// Builds the static site into dist/.
// posts/*.md → dist/posts/<slug>/index.html, plus index.html, 404.html,
// search.json, feed.xml and sitemap.xml. Everything in public/ is copied as-is.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { marked } from 'marked';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');

export async function build({ dev = false } = {}) {
  const config = JSON.parse(await fs.readFile(path.join(ROOT, 'site.config.json'), 'utf8'));
  const posts = await loadPosts({ includeDrafts: dev });

  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(DIST, { recursive: true });
  await fs.cp(path.join(ROOT, 'public'), DIST, { recursive: true });

  // Assets get a content hash in their query string so the server can cache them forever.
  const assets = {};
  for (const file of ['styles.css', 'app.js']) {
    const content = await fs.readFile(path.join(ROOT, 'src', file));
    await fs.writeFile(path.join(DIST, file), content);
    assets[file] = `/${file}?v=${crypto.createHash('sha1').update(content).digest('hex').slice(0, 8)}`;
  }
  // Same for the icons, so browsers drop a cached favicon when it changes.
  for (const file of ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png']) {
    const content = await fs.readFile(path.join(ROOT, 'public', file));
    assets[file] = `/${file}?v=${crypto.createHash('sha1').update(content).digest('hex').slice(0, 8)}`;
  }

  const ctx = { config, posts, assets, dev };

  await write('index.html', page(ctx, { kind: 'home' }));
  await write('404.html', page(ctx, { kind: 'notFound' }));
  for (const post of posts) {
    await write(`posts/${post.slug}/index.html`, page(ctx, { kind: 'post', post }));
  }

  await write('search.json', JSON.stringify(posts.map((p) => ({
    url: p.url, title: p.title, prompt: p.prompt, summary: p.summary, tags: [p.topic, ...p.tags], date: p.date,
  }))));
  await write('feed.xml', feed(ctx));
  await write('sitemap.xml', sitemap(ctx));

  return posts.length;
}

async function write(rel, content) {
  const file = path.join(DIST, rel);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, content);
}

// ---------------------------------------------------------------------------
// Posts

async function loadPosts({ includeDrafts }) {
  const dir = path.join(ROOT, 'posts');
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.md'));
  const posts = [];
  for (const file of files) {
    const raw = await fs.readFile(path.join(dir, file), 'utf8');
    const { data, body } = parseFrontMatter(raw, file);
    if (data.draft && !includeDrafts) continue;

    const slug = data.slug || file.replace(/\.md$/, '').replace(/^\d{4}-\d{2}-\d{2}-/, '');
    const date = String(data.date || file.slice(0, 10));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`${file}: date must be YYYY-MM-DD`);
    if (!data.title) throw new Error(`${file}: missing title`);

    const words = body.split(/\s+/).filter(Boolean).length;
    posts.push({
      slug,
      url: `/posts/${slug}/`,
      title: data.title,
      prompt: data.prompt || data.title,
      summary: data.summary || '',
      tags: data.tags || [],
      topic: data.topic || 'Misc',
      date,
      draft: Boolean(data.draft),
      minutes: Math.max(1, Math.round(words / 220)),
      html: marked.parse(body, { gfm: true }),
    });
  }
  posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

  // Each topic thread has its own counter: its oldest post is 01.
  const counters = new Map();
  for (const post of [...posts].reverse()) {
    counters.set(post.topic, (counters.get(post.topic) || 0) + 1);
    post.number = counters.get(post.topic);
  }
  return posts;
}

// Small front matter parser: `key: value`, `key: [a, b]`, quoted strings, true/false.
function parseFrontMatter(raw, file) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error(`${file}: missing front matter (--- ... ---)`);
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const i = line.indexOf(':');
    if (i === -1) throw new Error(`${file}: invalid front matter line "${line}"`);
    const key = line.slice(0, i).trim();
    let value = line.slice(i + 1).trim();
    if (value.startsWith('[') && value.endsWith(']')) {
      value = value.slice(1, -1).split(',').map((v) => unquote(v.trim())).filter(Boolean);
    } else if (value === 'true' || value === 'false') {
      value = value === 'true';
    } else {
      value = unquote(value);
    }
    data[key] = value;
  }
  return { data, body: match[2] };
}

function unquote(s) {
  return /^(["']).*\1$/.test(s) ? s.slice(1, -1) : s;
}

// ---------------------------------------------------------------------------
// Templates

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

function formatDate(date, lang, opts = { day: 'numeric', month: 'long', year: 'numeric' }) {
  return new Intl.DateTimeFormat(lang, { ...opts, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
}

const icons = {
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  chevron: '<svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  sun: '<svg class="icon-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg class="icon-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
  send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  rss: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8"/><circle cx="6" cy="18" r="1"/></svg>',
};

// The logo: a sun setting behind a mountain, vintage park badge style.
const logo = '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" class="c-sky"/><circle cx="20" cy="15" r="7" class="c-sun"/><rect x="12" y="15" width="16" height="1.5" class="c-sky"/><rect x="12" y="18" width="16" height="2" class="c-sky"/><path d="M0 32V23l9-9 7 7 5-4 11 9v6z" class="c-m1"/><path d="M0 32v-4l7-4 6 4 6-3 13 5v2z" class="c-m2"/></svg>';

// The home poster: striped sunset over two mountain ranges.
const posterArt = `<svg class="poster-art" viewBox="0 0 640 260" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
<circle cx="490" cy="185" r="92" class="c-sun"/>
${[[176, 5], [194, 7], [212, 9], [230, 11]].map(([y, h]) => `<rect x="390" y="${y}" width="200" height="${h}" class="c-sky"/>`).join('')}
<g transform="translate(0 95) scale(1 0.635)">
<path d="M0 260V190l80-50 70 35 90-75 90 70 70-40 80 55 80-65 80 50v90z" class="c-m1"/>
<path d="M0 260v-40l100-40 90 35 100-55 90 55 90-25 90 35 80-30v65z" class="c-m2"/>
</g>
</svg>`;
const waypoint = (n) => String(n).padStart(2, '0');

function page(ctx, view) {
  const { config, assets, dev } = ctx;
  const { post } = view;
  const title = view.kind === 'post' ? `${post.title} · ${config.title}`
    : view.kind === 'notFound' ? `Not found · ${config.title}` : config.title;
  const description = view.kind === 'post' ? (post.summary || post.prompt) : config.description;
  const canonical = config.url + (view.kind === 'post' ? post.url : '/');
  const topbarTitle = view.kind === 'post' ? post.title : '';

  return `<!doctype html>
<html lang="${esc(config.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${view.kind === 'notFound' ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(canonical)}">`}
<meta property="og:type" content="${view.kind === 'post' ? 'article' : 'website'}">
<meta property="og:title" content="${esc(view.kind === 'post' ? post.title : config.title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(config.url + config.avatar)}">
<meta name="theme-color" content="#f4e8cd" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1f1611" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${assets['favicon.ico']}" sizes="48x48">
<link rel="icon" href="${assets['favicon.svg']}" type="image/svg+xml">
<link rel="apple-touch-icon" href="${assets['apple-touch-icon.png']}">
<link rel="alternate" type="application/rss+xml" title="${esc(config.title)}" href="/feed.xml">
<script>try{var t=localStorage.getItem('theme');document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch(e){}</script>
<link rel="preload" href="/fonts/fraunces-soft-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${assets['styles.css']}">
<script defer src="${assets['app.js']}"></script>
${dev ? '<script>new EventSource("/__reload").onmessage=()=>location.reload()</script>' : ''}
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<div class="app">
${sidebar(ctx, view)}
<div class="scrim" data-action="close-sidebar"></div>
<div class="main-wrap">
<header class="topbar">
<button class="icon-btn menu-btn" type="button" data-action="open-sidebar" aria-label="Open menu" aria-controls="sidebar">${icons.menu}</button>
<div class="topbar-title" id="topbar-title">${esc(topbarTitle)}</div>
<button class="icon-btn" type="button" data-action="toggle-theme" aria-label="Toggle theme">${icons.sun}${icons.moon}</button>
<div class="progress" aria-hidden="true"></div>
</header>
<main id="main" data-kind="${view.kind}" data-title="${esc(topbarTitle)}">
${view.kind === 'home' ? home(ctx) : view.kind === 'post' ? postView(ctx, post) : notFound(ctx)}
</main>
</div>
</div>
</body>
</html>
`;
}

// Posts grouped by topic; the topic with the most recent post comes first.
function topics(posts) {
  const groups = new Map();
  for (const p of posts) {
    if (!groups.has(p.topic)) groups.set(p.topic, []);
    groups.get(p.topic).push(p);
  }
  return [...groups].map(([name, items]) => ({ name, items }));
}

const topicId = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function sidebar({ config, posts }, view) {
  const conv = (p) => `<a class="conv${view.post?.slug === p.slug ? ' active' : ''}" href="${p.url}"${view.post?.slug === p.slug ? ' aria-current="page"' : ''}>
<span class="conv-num">${waypoint(p.number)}</span>
<span class="conv-title">${esc(p.title)}</span>${p.draft ? '<span class="badge">draft</span>' : ''}
<span class="conv-date">${esc(formatDate(p.date, config.lang, { month: 'short', year: 'numeric' }))}</span>
</a>`;
  const groups = topics(posts);
  const items = groups.map((g) => `<details class="topic" data-topic="${topicId(g.name)}" open>
<summary><span class="topic-name">${esc(g.name)}</span><span class="topic-count">${g.items.length}</span>${icons.chevron}</summary>
<div class="topic-items">
${g.items.map(conv).join('\n')}
</div>
</details>`).join('\n');

  return `<aside class="sidebar" id="sidebar" aria-label="Conversations">
<div class="sidebar-head">
<a class="brand" href="/">${logo}<span>${esc(config.title)}</span></a>
<button class="icon-btn sidebar-close" type="button" data-action="close-sidebar" aria-label="Close menu">${icons.close}</button>
</div>
<a class="new-chat" href="/">${icons.plus}<span>New conversation</span></a>
<div class="sidebar-label">Threads <span>${groups.length} topics · ${posts.length} posts</span></div>
<nav class="conv-list">
${items}
</nav>
<div class="sidebar-foot">
${config.links.map((l) => l.url.startsWith('mailto:')
  ? `<a href="${esc(l.url)}">${esc(l.label)}</a>`
  : `<a href="${esc(l.url)}" rel="me noopener" target="_blank">${esc(l.label)}</a>`).join('\n')}
<a href="/feed.xml" aria-label="RSS feed">${icons.rss}RSS</a>
</div>
</aside>`;
}

function composer(config, { autofocus = false } = {}) {
  return `<form class="composer" role="search" action="/" data-composer>
<ul class="composer-results" role="listbox" id="composer-results" hidden></ul>
<label class="sr-only" for="composer-input">${esc(config.composerPlaceholder)}</label>
<textarea id="composer-input" name="q" rows="1" placeholder="${esc(config.composerPlaceholder)}" autocomplete="off" aria-controls="composer-results"${autofocus ? ' data-autofocus' : ''}></textarea>
<div class="composer-row">
<span class="composer-hint">Enter to open · ↑↓ to choose</span>
<button class="send-btn" type="submit" aria-label="Open">${icons.send}</button>
</div>
</form>`;
}

function home({ config, posts }) {
  const suggestions = posts.slice(0, 4).map((p) => `<a class="chip" href="${p.url}">${esc(p.prompt)}</a>`).join('\n');
  return `<section class="home">
<div class="poster">
${posterArt}
<div class="poster-text">
<div class="home-id">
<img class="home-avatar" src="${esc(config.avatar)}" alt="${esc(config.author)}" width="56" height="56">
<p class="eyebrow">${esc(config.eyebrow)}</p>
</div>
<h1 class="greeting">${esc(config.greeting)}</h1>
</div>
</div>
<p class="intro">${esc(config.intro)}</p>
${composer(config, { autofocus: true })}
<div class="suggestions">
${suggestions}
</div>
<p class="ai-note">${esc(config.aiNote)}</p>
</section>`;
}

function postView({ config, posts }, post) {
  const i = posts.indexOf(post);
  const others = [...posts.filter((p) => p.topic === post.topic), posts[i + 1], posts[i - 1], ...posts]
    .filter(Boolean).filter((p, j, arr) => arr.indexOf(p) === j && p !== post).slice(0, 3);

  return `<div class="thread">
<div class="msg msg-user"><span class="msg-label">You</span><p class="bubble">${esc(post.prompt)}</p></div>
<article class="msg msg-assistant">
<header class="msg-head">
<img src="${esc(config.avatar)}" alt="" width="28" height="28">
<span class="msg-author">${esc(config.author)}</span>
<span class="msg-meta">${esc(post.topic)} · WP ${waypoint(post.number)} · <time datetime="${post.date}">${esc(formatDate(post.date, config.lang))}</time> · ${post.minutes} min</span>
</header>
<h1 class="sr-only">${esc(post.title)}</h1>
<div class="prose">
${post.html}
</div>
<footer class="msg-actions">
${post.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join('')}
<button class="action-btn" type="button" data-action="copy-link">${icons.link}<span>Copy link</span></button>
</footer>
</article>
${others.length ? `<nav class="followups" aria-label="More conversations">
<div class="followups-label">Keep reading</div>
${others.map((p) => `<a class="chip" href="${p.url}">${esc(p.prompt)}</a>`).join('\n')}
</nav>` : ''}
</div>
<div class="composer-dock">
${composer(config)}
<p class="ai-note">${esc(config.aiNote)}</p>
</div>`;
}

function notFound({ config }) {
  return `<section class="home">
<p class="eyebrow">404 · off trail</p>
<h1 class="greeting">Conversation not found.</h1>
<p class="intro">This page does not exist (anymore). Search for another topic:</p>
${composer(config, { autofocus: true })}
</section>`;
}

function feed({ config, posts }) {
  const items = posts.slice(0, 30).map((p) => `<item>
<title>${esc(p.title)}</title>
<link>${esc(config.url + p.url)}</link>
<guid>${esc(config.url + p.url)}</guid>
<pubDate>${new Date(`${p.date}T00:00:00Z`).toUTCString()}</pubDate>
<description>${esc(p.html)}</description>
</item>`).join('\n');
  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0">
<channel>
<title>${esc(config.title)}</title>
<link>${esc(config.url)}/</link>
<description>${esc(config.description)}</description>
<language>${esc(config.lang)}</language>
${items}
</channel>
</rss>
`;
}

function sitemap({ config, posts }) {
  const urls = [{ loc: '/', lastmod: posts[0]?.date }, ...posts.map((p) => ({ loc: p.url, lastmod: p.date }))];
  return `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `<url><loc>${esc(config.url + u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const count = await build({ dev: process.argv.includes('--dev') });
  console.log(`Built ${count} post(s) into dist/`);
}
