/* Mïam — public blog renderer (reads /data/blogs.json) */
(function () {
  'use strict';

  const DATA_URL = (typeof miamResolvePath === 'function') ? miamResolvePath('/frontend/component/blog/blogs.json') : '/frontend/component/blog/blogs.json';

  function escapeHtml(s) {
    return (s || '').toString().replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  // Sanitise a URL for use inside CSS url('...') — strip chars that could escape the value.
  // Also block javascript: and data: URI schemes.
  function safeCssUrl(s) {
    const clean = (s || '').replace(/['"()\\]/g, '');
    return /^javascript:|^data:/i.test(clean.trim()) ? '' : clean;
  }

  // Sanitises admin-authored HTML before injecting into the DOM.
  // Allowlists safe tags and strips all event handlers and javascript: hrefs.
  function sanitizePostContent(html) {
    const ALLOWED = new Set(['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'ul', 'ol', 'li',
      'a', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'img', 'span', 'div', 'hr',
      'table', 'thead', 'tbody', 'tr', 'td', 'th', 'figure', 'figcaption', 'caption']);
    const TAG_ATTRS = {
      a: ['href', 'target', 'rel', 'title'],
      img: ['src', 'alt', 'width', 'height', 'loading', 'style'],
      td: ['colspan', 'rowspan'], th: ['colspan', 'rowspan', 'scope'],
    };
    const GLOBAL_ATTRS = ['class', 'id', 'style'];

    function isSafeUrl(val) {
      return /^(https?:|mailto:|tel:|\/|#)/i.test(val.trim()) &&
        !/javascript:|data:/i.test(val);
    }

    function cleanNode(node, doc) {
      if (node.nodeType === Node.TEXT_NODE) return doc.createTextNode(node.textContent);
      if (node.nodeType !== Node.ELEMENT_NODE) return null;

      const tag = node.tagName.toLowerCase();
      if (!ALLOWED.has(tag)) {
        const frag = doc.createDocumentFragment();
        node.childNodes.forEach(c => { const n = cleanNode(c, doc); if (n) frag.appendChild(n); });
        return frag;
      }

      const el = doc.createElement(tag);
      const allowed = [...GLOBAL_ATTRS, ...(TAG_ATTRS[tag] || [])];
      allowed.forEach(attr => {
        if (!node.hasAttribute(attr)) return;
        const val = node.getAttribute(attr);
        if ((attr === 'href' || attr === 'src') && !isSafeUrl(val)) return;
        // Strip event handlers embedded in style
        if (attr === 'style' && /expression\s*\(|javascript:/i.test(val)) return;
        el.setAttribute(attr, val);
      });
      if (tag === 'a' && el.getAttribute('target') === '_blank') {
        el.setAttribute('rel', 'noopener noreferrer');
      }
      node.childNodes.forEach(c => { const n = cleanNode(c, doc); if (n) el.appendChild(n); });
      return el;
    }

    try {
      const parsed = new DOMParser().parseFromString(html, 'text/html');
      const frag = document.createDocumentFragment();
      parsed.body.childNodes.forEach(c => { const n = cleanNode(c, parsed); if (n) frag.appendChild(n); });
      const wrap = document.createElement('div');
      wrap.appendChild(frag);
      return wrap.innerHTML;
    } catch (_) {
      return ''; // fail closed
    }
  }

  function fmtDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  async function fetchPosts() {
    try {
      const r = await fetch(DATA_URL + '?_=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const arr = await r.json();
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') console.error('Failed to load blogs.json:', e);
      return null;
    }
  }

  function readMoreUrl(post) {
    // Prioritise local content — use external_url only when no local content exists.
    if (post.content && post.content.trim()) return 'blog-post.html?slug=' + encodeURIComponent(post.slug || '');
    if (post.external_url && /^https?:/i.test(post.external_url)) return post.external_url;
    return 'blog-post.html?slug=' + encodeURIComponent(post.slug || '');
  }

  function renderCard(post) {
    const cover = post.cover_image
      ? `<div class="blog-card__cover" style="background-image:url('${safeCssUrl(post.cover_image)}'); background-size:cover; background-position:center"></div>`
      : `<div class="blog-card__cover ${post.cover_color === 'coral' || post.cover_color === 'amber' ? escapeHtml(post.cover_color) : ''}">
            <span class="material-icons-outlined">${escapeHtml(post.icon || 'article')}</span>
         </div>`;

    const target = post.external_url ? ' target="_blank" rel="noopener"' : '';

    return `
      <article class="blog-card">
        ${cover}
        <div class="blog-card__body">
          <span class="blog-tag">${escapeHtml(post.tag || 'Article')}</span>
          <div class="blog-card__meta">
            <span><span class="material-icons-outlined">calendar_today</span> ${escapeHtml(fmtDate(post.date))}</span>
            <span><span class="material-icons-outlined">person</span> ${escapeHtml(post.author || 'MIAM Editorial')}</span>
          </div>
          <h2>${escapeHtml(post.title)}</h2>
          <p>${escapeHtml(post.excerpt || '')}</p>
          <a href="${escapeHtml(readMoreUrl(post))}"${target} class="blog-card__readmore">
            Read full article <span class="material-icons-outlined">arrow_forward</span>
          </a>
        </div>
      </article>`;
  }

  // Shared posts promise — avoid duplicate fetches when both init functions run
  const postsPromise = fetchPosts();

  // ─── Index page (blog.html) ─────────────────────────────
  async function initBlogList() {
    const grid = document.querySelector('[data-blog-grid]');
    if (!grid) return;

    const posts = await postsPromise;
    if (posts === null) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:3rem;color:var(--ink-secondary)">
        <span class="material-icons-outlined" style="font-size:48px;opacity:.5">cloud_off</span>
        <p>Could not load blog posts. Please refresh the page.</p>
      </div>`;
      return;
    }

    const visible = posts
      .filter(p => (p.status || 'published') === 'published')
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    if (visible.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:3rem;color:var(--ink-secondary)">
        <p>No blog posts yet — check back soon.</p>
      </div>`;
      return;
    }

    grid.innerHTML = visible.map(renderCard).join('');

    // Trigger reveal animation if site has IntersectionObserver hooked up.
    if (window.IntersectionObserver) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(en => {
          if (en.isIntersecting) {
            en.target.classList.add('is-visible');
            io.unobserve(en.target);
          }
        });
      });
      grid.querySelectorAll('.blog-card').forEach(el => {
        el.classList.add('reveal');
        io.observe(el);
      });
    }
  }

  // ─── Single post page (blog-post.html) ──────────────────
  async function initBlogSingle() {
    const slot = document.querySelector('[data-blog-single]');
    if (!slot) return;

    const params = new URLSearchParams(window.location.search);
    const slug = params.get('slug');
    if (!slug) {
      slot.innerHTML = renderError('No post specified.');
      return;
    }

    const posts = await postsPromise;
    if (posts === null) {
      slot.innerHTML = renderError('Could not load post.');
      return;
    }

    const post = posts.find(p => p.slug === slug && (p.status || 'published') === 'published');
    if (!post) {
      slot.innerHTML = renderError('Post not found.');
      return;
    }

    // External-only posts: redirect to source.
    if (post.external_url && !post.content) {
      if (!/^https?:/i.test(post.external_url)) return;
      window.location.href = post.external_url;
      return;
    }

    const postTitle = (post.meta_title || post.title || '') + ' | Mïam Charitable Trust';
    const postDesc = post.meta_description || post.excerpt || '';
    const postUrl = window.location.href;
    const BASE = window.location.origin;
    const postImage = post.cover_image
      ? (post.cover_image.startsWith('http') ? post.cover_image : BASE + '/' + post.cover_image)
      : BASE + '/assets/og/og-default.jpg';

    // ── Page title ─────────────────────────────────────────
    document.title = postTitle;

    // ── Canonical ──────────────────────────────────────────
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = postUrl;

    // ── Meta description ───────────────────────────────────
    setMeta('description', postDesc);

    // ── Open Graph ─────────────────────────────────────────
    setOgMeta('og:title', postTitle);
    setOgMeta('og:description', postDesc);
    setOgMeta('og:url', postUrl);
    setOgMeta('og:image', postImage);
    setOgMeta('og:type', 'article');

    // ── Twitter / X ────────────────────────────────────────
    setMeta('twitter:title', postTitle);
    setMeta('twitter:description', postDesc);
    setMeta('twitter:image', postImage);

    // ── JSON-LD BlogPosting ────────────────────────────────
    const existingLd = document.querySelector('script[data-blog-ld]');
    if (existingLd) existingLd.remove();
    const ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.dataset.blogLd = '1';
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      'headline': post.title || '',
      'description': postDesc,
      'url': postUrl,
      'datePublished': post.date || '',
      'dateModified': post.updated_at || post.date || '',
      'author': { '@type': 'Organization', 'name': post.author || 'Mïam Editorial' },
      'publisher': { '@type': 'Organization', 'name': 'Mïam Charitable Trust', 'url': window.location.origin },
      'image': postImage,
    });
    document.head.appendChild(ld);

    const cover = post.cover_image
      ? `<div class="post-cover post-cover--image" style="background-image:url('${escapeHtml(post.cover_image)}')"></div>`
      : `<div class="post-cover ${post.cover_color === 'coral' || post.cover_color === 'amber' ? escapeHtml(post.cover_color) : ''}">
            <span class="material-icons-outlined">${escapeHtml(post.icon || 'article')}</span>
         </div>`;

    // Build the full article shell — post.content is intentionally omitted here
    // and injected separately via sanitizePostContent() to prevent XSS.
    slot.innerHTML = `
      <article class="post-article">
        ${cover}
        <header class="post-header">
          <span class="blog-tag">${escapeHtml(post.tag || 'Article')}</span>
          <h1>${escapeHtml(post.title)}</h1>
          <div class="post-meta">
            <span><span class="material-icons-outlined">calendar_today</span> ${escapeHtml(fmtDate(post.date))}</span>
            <span><span class="material-icons-outlined">person</span> ${escapeHtml(post.author || 'MIAM Editorial')}</span>
          </div>
        </header>
        <div class="post-body" data-post-body></div>
        ${post.external_url && /^https?:/i.test(post.external_url) ? `
          <div class="post-source">
            <p>Originally published at <a href="${escapeHtml(post.external_url)}" target="_blank" rel="noopener">${escapeHtml(post.external_url)}</a></p>
          </div>` : ''}
        <div class="post-back">
          <a href="blog.html" class="btn btn--ghost"><span class="material-icons-outlined">arrow_back</span> All articles</a>
        </div>
      </article>`;

    // Safely inject sanitized post content — NEVER include post.content in a template literal
    const bodyEl = slot.querySelector('[data-post-body]');
    if (bodyEl) bodyEl.innerHTML = sanitizePostContent(post.content || '');
  }

  function renderError(msg) {
    return `<div style="text-align:center;padding:4rem 1rem;color:var(--ink-secondary)">
      <span class="material-icons-outlined" style="font-size:64px;opacity:.4">article</span>
      <h2 style="font-family:'Lora',serif;color:#004E8F;margin-top:.75rem">${msg}</h2>
      <a href="blog.html" class="btn btn--primary" style="margin-top:1rem"><span class="material-icons-outlined">arrow_back</span> All articles</a>
    </div>`;
  }

  function setMeta(name, content) {
    let el = document.querySelector(`meta[name="${name}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('name', name);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  }

  function setOgMeta(property, content) {
    let el = document.querySelector(`meta[property="${property}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('property', property);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  }

  // NOTE: this script is fetched and injected by componentLoader.js *after*
  // the page's own DOMContentLoaded has already fired, so we can't rely on
  // that event — it will never come. Run immediately; if for some reason
  // this script ever loads before the DOM is ready, still guard for it.
  function boot() {
    initBlogList();
    initBlogSingle();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
