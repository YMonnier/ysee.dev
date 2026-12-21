// Progressive enhancement: every page works without JS.
// This adds the theme toggle, the mobile sidebar, in-place navigation between
// conversations, the search composer and copy buttons.
(() => {
  const root = document.documentElement;
  const body = document.body;
  const desktop = matchMedia('(min-width: 861px)');

  // ---------------------------------------------------------------- Theme
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  systemDark.addEventListener('change', (e) => {
    if (!localStorage.getItem('theme')) root.dataset.theme = e.matches ? 'dark' : 'light';
  });
  function toggleTheme() {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    // Back to "follow the system" when the choice matches it.
    if ((next === 'dark') === systemDark.matches) localStorage.removeItem('theme');
    else localStorage.setItem('theme', next);
  }

  // ---------------------------------------------------------------- Sidebar
  const openSidebar = () => body.classList.add('sidebar-open');
  const closeSidebar = () => body.classList.remove('sidebar-open');
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSidebar(); });

  // ---------------------------------------------------------------- Threads
  // Remember which topic threads are collapsed; the current one always stays open.
  const closedKey = 'closed-topics';
  const closed = new Set(JSON.parse(localStorage.getItem(closedKey) || '[]'));
  for (const topic of document.querySelectorAll('details.topic')) {
    if (closed.has(topic.dataset.topic) && !topic.querySelector('.conv.active')) topic.open = false;
    topic.addEventListener('toggle', () => {
      if (topic.open) closed.delete(topic.dataset.topic);
      else closed.add(topic.dataset.topic);
      localStorage.setItem(closedKey, JSON.stringify([...closed]));
    });
  }

  // ---------------------------------------------------------------- Actions
  document.addEventListener('click', async (e) => {
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'toggle-theme') toggleTheme();
    else if (action === 'open-sidebar') openSidebar();
    else if (action === 'close-sidebar') closeSidebar();
    else if (action === 'copy-link') {
      const btn = e.target.closest('button');
      await copy(location.href.split('#')[0]);
      flash(btn.querySelector('span'), 'Link copied');
    }
  });

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); } catch { /* insecure context */ }
  }
  function flash(el, text) {
    const before = el.textContent;
    el.textContent = text;
    setTimeout(() => { el.textContent = before; }, 1400);
  }

  // ---------------------------------------------------------------- Reading progress
  function updateProgress() {
    const article = document.querySelector('.msg-assistant');
    let pct = 0;
    if (article) {
      const { top, height } = article.getBoundingClientRect();
      pct = Math.min(100, Math.max(0, ((innerHeight * 0.6 - top) / height) * 100));
    }
    root.style.setProperty('--progress', `${pct}%`);
  }
  addEventListener('scroll', updateProgress, { passive: true });
  addEventListener('resize', updateProgress);

  // ---------------------------------------------------------------- Page enhancements
  function enhance() {
    for (const pre of document.querySelectorAll('.prose pre')) {
      if (pre.querySelector('.copy-code')) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-code';
      btn.textContent = 'Copy';
      btn.addEventListener('click', async () => {
        await copy(pre.querySelector('code')?.innerText ?? pre.innerText);
        flash(btn, 'Copied');
      });
      pre.appendChild(btn);
    }
    for (const a of document.querySelectorAll('.prose a[href^="http"]')) {
      if (new URL(a.href).origin !== location.origin) {
        a.target = '_blank';
        a.rel = 'noopener';
      }
    }
    updateProgress();
    const input = document.querySelector('[data-autofocus]');
    if (input && desktop.matches) input.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- Navigation
  const isPage = (url) => url.origin === location.origin && (url.pathname === '/' || url.pathname.startsWith('/posts/'));

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || a.target || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = new URL(a.href);
    if (!isPage(url) || (url.pathname === location.pathname && url.hash)) return;
    e.preventDefault();
    navigate(url);
  });

  window.addEventListener('popstate', () => navigate(new URL(location.href), { push: false }));

  let navId = 0;
  async function navigate(url, { push = true } = {}) {
    const id = ++navId;
    closeSidebar();
    let html;
    try {
      const res = await fetch(url.pathname);
      if (!res.ok && res.status !== 404) throw new Error(res.status);
      html = await res.text();
    } catch {
      location.href = url.href;
      return;
    }
    if (id !== navId) return;

    const doc = new DOMParser().parseFromString(html, 'text/html');
    const nextMain = doc.querySelector('main');
    if (!nextMain) { location.href = url.href; return; }

    const swap = () => {
      document.querySelector('main').replaceWith(document.adoptNode(nextMain));
      document.title = doc.title;
      document.getElementById('topbar-title').textContent = nextMain.dataset.title || '';
      for (const sel of ['meta[name="description"]', 'link[rel="canonical"]']) {
        const next = doc.querySelector(sel);
        const cur = document.querySelector(sel);
        if (next && cur) cur.replaceWith(next.cloneNode());
      }
      for (const conv of document.querySelectorAll('.conv')) {
        const active = new URL(conv.href).pathname === url.pathname;
        conv.classList.toggle('active', active);
        if (active) {
          conv.setAttribute('aria-current', 'page');
          conv.closest('details').open = true;
        } else {
          conv.removeAttribute('aria-current');
        }
      }
      if (push) history.pushState(null, '', url.pathname);
      window.scrollTo(0, 0);
      enhance();
    };

    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(swap);
    } else {
      swap();
    }
  }

  // ---------------------------------------------------------------- Composer (search)
  let index;
  const loadIndex = () => (index ??= fetch('/search.json').then((r) => r.json()).catch(() => []));
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function search(posts, query) {
    const terms = norm(query).split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return posts
      .map((p) => {
        const title = norm(`${p.title} ${p.prompt}`);
        const rest = norm(`${p.summary} ${p.tags.join(' ')}`);
        let score = 0;
        for (const t of terms) {
          if (title.includes(t)) score += 3;
          else if (rest.includes(t)) score += 1;
          else return null;
        }
        return { p, score };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || b.p.date.localeCompare(a.p.date))
      .slice(0, 6)
      .map((r) => r.p);
  }

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  async function render(form) {
    const input = form.querySelector('textarea');
    const list = form.querySelector('.composer-results');
    const query = input.value.trim();
    if (!query) { list.hidden = true; list.innerHTML = ''; return; }
    const results = search(await loadIndex(), query);
    if (input.value.trim() !== query) return;
    list.innerHTML = results.length
      ? results.map((p, i) => `<li><a href="${p.url}" role="option" aria-selected="${i === 0}">
          <span class="r-title">${esc(p.title)}</span><span class="r-sub">${esc(p.summary || p.prompt)}</span></a></li>`).join('')
      : '<li class="r-empty">No conversation on this topic… yet.</li>';
    list.hidden = false;
  }

  function autosize(textarea) {
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
  }

  document.addEventListener('input', (e) => {
    const form = e.target.closest('[data-composer]');
    if (!form) return;
    autosize(e.target);
    render(form);
  });

  document.addEventListener('focusin', (e) => { if (e.target.closest('[data-composer]')) loadIndex(); });

  document.addEventListener('keydown', (e) => {
    const form = e.target.closest?.('[data-composer]');
    if (!form || e.target.tagName !== 'TEXTAREA') return;
    const options = [...form.querySelectorAll('.composer-results a')];
    const current = options.findIndex((o) => o.getAttribute('aria-selected') === 'true');

    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && options.length) {
      e.preventDefault();
      const next = (current + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
      options.forEach((o, i) => o.setAttribute('aria-selected', String(i === next)));
      options[next].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    } else if (e.key === 'Escape') {
      form.querySelector('.composer-results').hidden = true;
    }
  });

  document.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-composer]');
    if (!form) return;
    e.preventDefault();
    await render(form);
    const chosen = form.querySelector('.composer-results a[aria-selected="true"]') || form.querySelector('.composer-results a');
    if (chosen) navigate(new URL(chosen.href));
  });

  document.addEventListener('click', (e) => {
    for (const list of document.querySelectorAll('.composer-results')) {
      if (!list.parentElement.contains(e.target)) list.hidden = true;
    }
  });

  enhance();
})();
