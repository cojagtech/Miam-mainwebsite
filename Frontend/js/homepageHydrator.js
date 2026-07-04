// Frontend/js/homepageHydrator.js

(function () {
  'use strict';

  const config = window.MIAM_SITE_CONFIG || {
    getApiUrl(path) {
      return path;
    },
  };

  function escapeText(value) {
    if (value === undefined || value === null) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function resolveMediaUrl(url) {
    if (!url) return '';
    if (/^https?:\/\//i.test(url) || url.startsWith('/')) {
      return url;
    }

    const baseUrl = typeof config.getApiBaseUrl === 'function' ? config.getApiBaseUrl() : '';
    return baseUrl ? `${baseUrl}/${url.replace(/^\/+/, '')}` : url;
  }

  function setText(selector, value, root = document) {
    const node = root.querySelector(selector);
    if (node && value !== undefined && value !== null && value !== '') {
      node.textContent = String(value);
    }
  }

  function setAttr(selector, attr, value, root = document) {
    const node = root.querySelector(selector);
    if (node && value !== undefined && value !== null && value !== '') {
      node.setAttribute(attr, value);
    }
  }

  // Renders a heading while keeping the last word inside <em> (matches the
  // static markup style: "Our Guiding <em>Values</em>"). Built with DOM APIs
  // (not innerHTML) so CMS text can never inject markup.
  function setEmphasisHeading(selector, text, root = document) {
    if (!text) return;
    const node = root.querySelector(selector);
    if (!node) return;

    const words = String(text).trim().split(/\s+/);
    if (words.length === 0) return;

    node.textContent = '';
    const lastWord = words.pop();
    if (words.length) {
      node.appendChild(document.createTextNode(words.join(' ') + ' '));
    }
    const em = document.createElement('em');
    em.textContent = lastWord;
    node.appendChild(em);
  }

  function getHomeHero(page) {
    return page && page.hero ? page.hero : null;
  }

  function programIcon(program) {
    if (!program) return 'apps';

    const category = String(program.category || '').toLowerCase();
    if (category === 'environment') return 'park';
    if (category === 'women-empowerment') return 'diversity_3';
    if (category === 'education-youth') return 'school';
    if (category === 'community') return 'groups';
    if (category === 'human-animal-coexistence') return 'pets';
    return program.icon || 'apps';
  }

  function programBadgeLabel(program) {
    if (!program) return 'Program';

    switch (program.category) {
      case 'environment':
        return 'Environment';
      case 'women-empowerment':
        return 'Women';
      case 'education-youth':
        return 'Education';
      case 'community':
        return 'Community';
      case 'human-animal-coexistence':
        return 'Animal Welfare';
      default:
        return 'Program';
    }
  }

  function programCardDescription(program) {
    return program.summary || program.tagline || program.description || '';
  }

  function programCardLink(program) {
    if (!program || !program.slug) return '#programs';

    const routeMap = {
      environment: '/Frontend/pages/program/environment/environment.html',
      'women-empowerment': '/Frontend/pages/program/womenEmpowermentLivelihood/womenEmpowermentLivelihood.html',
      'education-youth': '/Frontend/pages/program/educationYouth/educationYouth.html',
    };

    if (routeMap[program.category]) {
      return routeMap[program.category];
    }

    return `/Frontend/pages/program/${program.slug}/${program.slug}.html`;
  }

  function renderPrograms(programs) {
    const grid = document.querySelector('.programs-grid');
    if (!grid || !Array.isArray(programs) || programs.length === 0) return;

    const visiblePrograms = programs.filter(Boolean).slice(0, 5);
    if (!visiblePrograms.length) return;

    grid.innerHTML = visiblePrograms.map((program, index) => {
      const imageUrl = program && program.coverImage && program.coverImage.url ? resolveMediaUrl(program.coverImage.url) : '';
      const title = escapeText(program && program.name ? program.name : 'Program');
      const desc = escapeText(programCardDescription(program));
      const badge = escapeText(programBadgeLabel(program));
      const icon = escapeText(programIcon(program));
      const href = escapeText(programCardLink(program));
      const delayClass = index % 3 === 0 ? '' : index % 3 === 1 ? ' reveal-delay-1' : ' reveal-delay-2';
      const imageMarkup = imageUrl
        ? `<img src="${imageUrl}" alt="${title}" class="prog-card__img" loading="lazy">`
        : `<span class="material-icons-outlined">${icon}</span>`;

      return `
        <article class="prog-card reveal${delayClass}" id="prog-${escapeText(program && program.slug ? program.slug : index)}">
          <div class="prog-card__img-wrap ${imageUrl ? '' : 'prog-card__img-wrap--placeholder'}">
            ${imageMarkup}
            <div class="prog-card__badge">
              <span class="material-icons-outlined">${icon}</span> ${badge}
            </div>
          </div>
          <div class="prog-card__body">
            <h3 class="prog-card__title">${title}</h3>
            <p class="prog-card__desc">${desc}</p>
            <a href="${href}" class="prog-card__cta">
              Explore More <span class="material-icons-outlined">arrow_forward</span>
            </a>
          </div>
        </article>`;
    }).join('');
  }

  function renderPartnerLogos(partners) {
    const track = document.getElementById('partners-track');
    if (!track || !Array.isArray(partners) || partners.length === 0) return;

    const visiblePartners = partners.filter(Boolean).slice(0, 30);
    if (!visiblePartners.length) return;

    const logos = visiblePartners.map((partner) => {
      const logoUrl = resolveMediaUrl(partner.logoUrl || '');
      const name = escapeText(partner.name || 'Partner');
      return logoUrl
        ? `<img src="${logoUrl}" alt="${name} logo" class="partner-logo" loading="lazy">`
        : `<div class="partner-logo" aria-label="${name}">${name}</div>`;
    }).filter(Boolean);

    if (!logos.length) return;

    track.innerHTML = logos.concat(logos).join('');
  }

  function renderTestimonials(testimonials) {
    const track = document.querySelector('.stories-swiper-track');
    if (!track || !Array.isArray(testimonials) || testimonials.length === 0) return;

    const items = testimonials.filter(Boolean).slice(0, 3);
    if (!items.length) return;

    track.innerHTML = items.map((testimonial, index) => {
      const name = escapeText(testimonial.name || 'Community Voice');
      const title = escapeText(testimonial.title || testimonial.roleLabel || 'Impact Story');
      const quote = escapeText(testimonial.quote || '');
      const imageUrl = testimonial.imageUrl || '';
      const videoUrl = testimonial.videoUrl || '';
      const mediaMarkup = videoUrl
        ? `<iframe class="story-card__iframe" src="${videoUrl}" title="${name}" loading="lazy" sandbox="allow-same-origin allow-scripts allow-popups allow-presentation" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`
        : imageUrl
          ? `<img class="story-card__iframe" src="${imageUrl}" alt="${name}">`
          : `<div class="story-card__iframe" style="display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.08);color:inherit;"><span class="material-icons-outlined" style="font-size:3rem;opacity:.8;">smart_display</span></div>`;
      const delayClass = index === 0 ? '' : index === 1 ? ' reveal-delay-1' : ' reveal-delay-2';

      return `
        <article class="story-card reveal${delayClass} stories-slide">
          <div class="story-card__thumb">
            ${mediaMarkup}
            <div class="story-card__play-overlay" aria-label="Story preview">
              <div class="story-card__play-btn">
                <span class="material-icons-outlined">play_arrow</span>
              </div>
            </div>
          </div>
          <div class="story-card__body">
            <p style="font-size:.9rem;color:var(--ink-secondary);line-height:1.6;">${quote}</p>
            <p style="margin-top:.6rem;font-weight:600;">${title}</p>
          </div>
        </article>`;
    }).join('');
  }

  // ── HERO ──────────────────────────────────────────────────────────────
  function hydrateHero(hero) {
    if (!hero) return;
    if (hero.isVisible === false) return;

    setText('.hero-v2__headline', hero.title, document);
    setText('.hero-v2__desc', hero.body, document);

    if (hero.subtitle) {
      const kicker = document.querySelector('.hero-v2__kicker');
      if (kicker) {
        kicker.childNodes.forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE) {
            node.textContent = ` ${hero.subtitle}`;
          }
        });
      }
    }

    if (Array.isArray(hero.sanskritValues) && hero.sanskritValues.length) {
      const valuesRoot = document.querySelector('.hero-v2__values');
      if (valuesRoot) {
        valuesRoot.innerHTML = hero.sanskritValues
          .filter(Boolean)
          .map((word) => `<span class="hero-v2__val">${escapeText(word)}</span>`)
          .join('');
      }
    }

    if (Array.isArray(hero.badges) && hero.badges.length) {
      const badgesRoot = document.querySelector('.hero-v2__badges');
      if (badgesRoot) {
        badgesRoot.innerHTML = hero.badges
          .filter(Boolean)
          .map((badge) => `
            <span class="hero-v2__badge">
              <span class="material-icons-outlined">${escapeText(badge.icon || 'shield')}</span> ${escapeText(badge.label || '')}
            </span>`)
          .join('');
      }
    }

    if (hero.primaryCta) {
      setAttr('.hero-v2__ctas .btn--primary', 'href', hero.primaryCta.url, document);
      setText('.hero-v2__ctas .btn--primary', hero.primaryCta.label, document);
    }

    if (hero.secondaryCta) {
      setAttr('.hero-v2__ctas .btn--ghost-light', 'href', hero.secondaryCta.url, document);
      setText('.hero-v2__ctas .btn--ghost-light', hero.secondaryCta.label, document);
    }
  }

  // ── GUIDING VALUES ───────────────────────────────────────────────────
  function hydrateValues(values) {
    if (!values) return;
    const section = document.querySelector('.values-section');
    if (!section) return;
    if (values.isVisible === false) {
      section.style.display = 'none';
      return;
    }

    setText('.values-section .eyebrow', values.eyebrow, section);
    setEmphasisHeading('.values-section .section-heading', values.heading, section);
    setText('.values-section .section-sub', values.body, section);

    const grid = section.querySelector('.values-grid');
    const blocks = Array.isArray(values.blocks) ? values.blocks.filter((b) => b && b.isVisible !== false) : [];
    if (grid && blocks.length) {
      grid.innerHTML = blocks.map((block, index) => `
        <div class="value-card reveal reveal-delay-${index + 1}">
          <div class="value-card__icon">
            <span class="material-icons-outlined">${escapeText(block.icon || 'favorite_border')}</span>
          </div>
          <span class="value-card__hindi">${escapeText(block.hindi || '')}</span>
          <h3 class="value-card__title">${escapeText(block.title || '')}</h3>
          <p class="value-card__label">${escapeText(block.subtitle || '')}</p>
          <p class="value-card__desc">${escapeText(block.body || '')}</p>
        </div>`).join('');
    }
  }

  // ── FIVE KEY PROGRAMS (intro text only — cards come from /api/programs) ─
  function hydrateProgramsIntro(programs) {
    if (!programs) return;
    const section = document.querySelector('.programs-section');
    if (!section) return;
    if (programs.isVisible === false) {
      section.style.display = 'none';
      return;
    }

    setText('.programs-section .eyebrow', programs.eyebrow, section);
    setEmphasisHeading('.programs-section .section-heading', programs.heading, section);
    setText('.programs-section .section-sub', programs.body, section);
  }

  // ── IMPACT AT A GLANCE ───────────────────────────────────────────────
  function hydrateImpact(impact) {
    if (!impact) return;
    const section = document.querySelector('.impact-section');
    if (!section) return;
    if (impact.isVisible === false) {
      section.style.display = 'none';
      return;
    }

    setText('.impact-section .eyebrow', impact.eyebrow, section);
    setEmphasisHeading('.impact-section .section-heading', impact.heading, section);
    setText('.impact-section .section-sub', impact.body, section);

    const grid = section.querySelector('.impact-counters');
    const blocks = Array.isArray(impact.blocks) ? impact.blocks.filter((b) => b && b.isVisible !== false) : [];
    if (grid && blocks.length) {
      grid.innerHTML = blocks.map((block, index) => `
        <div class="ic-card reveal reveal-delay-${index + 1}">
          <div class="ic-card__icon">
            <span class="material-icons-outlined">${escapeText(block.icon || 'insights')}</span>
          </div>
          <div class="ic-card__num">
            <span data-count="${escapeText(block.value != null ? block.value : 0)}">0</span><span class="ic-card__suffix">${escapeText(block.suffix || '+')}</span>
          </div>
          <p class="ic-card__label">${escapeText(block.title || '')}</p>
        </div>`).join('');

      // Re-trigger the counter animation for the freshly-rendered numbers,
      // in case the reveal/counter observer already fired before this ran.
      if (typeof window.MIAM_RUN_COUNTERS === 'function') {
        window.MIAM_RUN_COUNTERS(grid);
      }
    }
  }

  // ── STORIES OF CHANGE (intro/link only — slides come from testimonials) ─
  function hydrateStoriesIntro(stories) {
    if (!stories) return;
    const section = document.querySelector('.stories-section');
    if (!section) return;
    if (stories.isVisible === false) {
      section.style.display = 'none';
      return;
    }

    setText('.stories-section .eyebrow', stories.eyebrow, section);
    setEmphasisHeading('.stories-section .section-heading', stories.heading, section);
    setText('.stories-section .section-sub', stories.body, section);

    if (stories.link) {
      const ctaLink = section.querySelector('.stories-cta a');
      if (ctaLink) {
        if (stories.link.url) ctaLink.setAttribute('href', stories.link.url);
        if (stories.link.label) {
          const icon = ctaLink.querySelector('.material-icons-outlined');
          ctaLink.textContent = '';
          if (icon) ctaLink.appendChild(icon);
          ctaLink.appendChild(document.createTextNode(' ' + stories.link.label));
        }
      }
    }
  }

  // ── OUR PARTNERS (heading/CTA only — logos come from /api/partners) ─────
  function hydratePartnersIntro(partnersSection) {
    if (!partnersSection) return;
    const section = document.querySelector('.partners-section');
    if (!section) return;
    if (partnersSection.isVisible === false) {
      section.style.display = 'none';
      return;
    }

    setText('.partners-section .partners-label', partnersSection.heading, section);

    if (partnersSection.link) {
      const ctaLink = section.querySelector('.partners-cta a');
      if (ctaLink) {
        if (partnersSection.link.url) ctaLink.setAttribute('href', partnersSection.link.url);
        if (partnersSection.link.label) ctaLink.textContent = partnersSection.link.label;
      }
    }
  }

  // ── MAKE A DIFFERENCE TODAY (donate/CTA band) ───────────────────────────
  function hydrateCta(cta) {
    if (!cta) return;
    const section = document.querySelector('.donate-band');
    if (!section) return;
    if (cta.isVisible === false) {
      section.style.display = 'none';
      return;
    }

    setText('.donate-band .eyebrow', cta.eyebrow, section);
    setText('.donate-band__sub', cta.body, section);

    if (cta.heading) {
      const headingNode = section.querySelector('.donate-band__h');
      if (headingNode) {
        const words = String(cta.heading).trim().split(/\s+/);
        const lastWord = words.pop();
        headingNode.textContent = '';
        if (words.length) headingNode.appendChild(document.createTextNode(words.join(' ') + ' '));
        const br = document.createElement('br');
        headingNode.appendChild(br);
        const em = document.createElement('em');
        em.textContent = lastWord;
        headingNode.appendChild(em);
      }
    }

    const ctaButtons = section.querySelectorAll('.donate-band__ctas a');
    if (cta.primaryCta && ctaButtons[0]) {
      if (cta.primaryCta.url) ctaButtons[0].setAttribute('href', cta.primaryCta.url);
      if (cta.primaryCta.label) {
        const icon = ctaButtons[0].querySelector('.material-icons-outlined');
        ctaButtons[0].textContent = '';
        if (icon) ctaButtons[0].appendChild(icon);
        ctaButtons[0].appendChild(document.createTextNode(' ' + cta.primaryCta.label));
      }
    }
    if (cta.secondaryCta && ctaButtons[1]) {
      if (cta.secondaryCta.url) ctaButtons[1].setAttribute('href', cta.secondaryCta.url);
      if (cta.secondaryCta.label) {
        const icon = ctaButtons[1].querySelector('.material-icons-outlined');
        ctaButtons[1].textContent = '';
        if (icon) ctaButtons[1].appendChild(icon);
        ctaButtons[1].appendChild(document.createTextNode(' ' + cta.secondaryCta.label));
      }
    }

    const trustRoot = section.querySelector('.donate-band__trust');
    const blocks = Array.isArray(cta.blocks) ? cta.blocks.filter((b) => b && b.isVisible !== false) : [];
    if (trustRoot && blocks.length) {
      trustRoot.innerHTML = blocks.map((block) => `
        <span class="trust-chip">
          <span class="material-icons-outlined">${escapeText(block.icon || 'shield')}</span>
          ${escapeText(block.title || '')}
        </span>`).join('');
    }
  }

  async function fetchJson(url) {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Request failed: ${response.status}`);
    }

    return response.json();
  }

  async function hydrateHomePage() {
    const [homeResult, programsResult, partnersResult, testimonialsResult] = await Promise.allSettled([
      fetchJson(config.getApiUrl('/api/homepage')),
      fetchJson(config.getApiUrl('/api/programs?status=published&limit=5')),
      fetchJson(config.getApiUrl('/api/partners?status=published&isFeatured=true&limit=30')),
      fetchJson(config.getApiUrl('/api/testimonials?status=published&category=homepage&limit=3')),
    ]);

    if (homeResult.status === 'fulfilled' && homeResult.value && homeResult.value.data) {
      const page = homeResult.value.data;
      hydrateHero(getHomeHero(page));
      hydrateValues(page.values);
      hydrateProgramsIntro(page.programs);
      hydrateImpact(page.impact);
      hydrateStoriesIntro(page.stories);
      hydratePartnersIntro(page.partners);
      hydrateCta(page.cta);
    } else if (homeResult.status === 'rejected') {
      console.error('Failed to load /api/homepage:', homeResult.reason);
    }

    if (programsResult.status === 'fulfilled' && programsResult.value && Array.isArray(programsResult.value.data)) {
      renderPrograms(programsResult.value.data);
    }

    if (partnersResult.status === 'fulfilled' && partnersResult.value && Array.isArray(partnersResult.value.data)) {
      renderPartnerLogos(partnersResult.value.data);
    }

    if (testimonialsResult.status === 'fulfilled' && testimonialsResult.value && Array.isArray(testimonialsResult.value.data)) {
      renderTestimonials(testimonialsResult.value.data);
    }
  }

  window.MIAM_HOMEPAGE = {
    hydrateHomePage,
  };
})();