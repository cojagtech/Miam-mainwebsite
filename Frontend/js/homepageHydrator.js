// Frontend/js/homepageHydrator.js

(function () {
  'use strict';

  const config = window.MIAM_SITE_CONFIG || {
    getApiUrl(path) {
      return path;
    },
  };

  function escapeText(value) {
    return value == null ? '' : String(value);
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
      node.textContent = escapeText(value);
    }
  }

  function setAttr(selector, attr, value, root = document) {
    const node = root.querySelector(selector);
    if (node && value !== undefined && value !== null && value !== '') {
      node.setAttribute(attr, value);
    }
  }

  function getHomeHero(page) {
    return page && page.hero ? page.hero : null;
  }

  function getVisibleSections(page) {
    return Array.isArray(page && page.sections)
      ? page.sections.filter((section) => section && section.isVisible !== false)
      : [];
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

  function renderPartners(partners) {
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

  function hydrateHero(page) {
    const hero = getHomeHero(page);
    if (!hero) return;

    setText('.hero-v2__headline', hero.title ? hero.title : '', document);
    setText('.hero-v2__desc', hero.body ? hero.body : '', document);

    const kickerText = hero.subtitle || '';
    if (kickerText) {
      const kicker = document.querySelector('.hero-v2__kicker');
      if (kicker) {
        kicker.childNodes.forEach((node) => {
          if (node.nodeType === Node.TEXT_NODE) {
            node.textContent = ` ${kickerText}`;
          }
        });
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

  function hydrateSections(page) {
    const sections = getVisibleSections(page);
    if (!sections.length) return;

    const featureSection = sections.find((section) => section.key === 'programs' || section.type === 'cards');
    if (featureSection && Array.isArray(featureSection.blocks) && featureSection.blocks.length) {
      const cardRoot = document.querySelector('.programs-grid');
      if (cardRoot) {
        cardRoot.innerHTML = featureSection.blocks.filter((block) => block && block.isVisible !== false).map((block, index) => {
          const title = escapeText(block.title || 'Program');
          const body = escapeText(block.body || block.subtitle || '');
          const link = block.link && block.link.url ? block.link.url : '#programs';
          const icon = escapeText(block.icon || 'apps');
          const delayClass = index % 3 === 0 ? '' : index % 3 === 1 ? ' reveal-delay-1' : ' reveal-delay-2';

          return `
            <article class="prog-card reveal${delayClass}">
              <div class="prog-card__img-wrap prog-card__img-wrap--placeholder">
                <span class="material-icons-outlined">${icon}</span>
                <div class="prog-card__badge">
                  <span class="material-icons-outlined">${icon}</span> ${escapeText(block.subtitle || 'Program')}
                </div>
              </div>
              <div class="prog-card__body">
                <h3 class="prog-card__title">${title}</h3>
                <p class="prog-card__desc">${body}</p>
                <a href="${escapeText(link)}" class="prog-card__cta">
                  Explore More <span class="material-icons-outlined">arrow_forward</span>
                </a>
              </div>
            </article>`;
        }).join('');
      }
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
      hydrateHero(homeResult.value.data);
      hydrateSections(homeResult.value.data);
    }

    if (programsResult.status === 'fulfilled' && programsResult.value && Array.isArray(programsResult.value.data)) {
      renderPrograms(programsResult.value.data);
    }

    if (partnersResult.status === 'fulfilled' && partnersResult.value && Array.isArray(partnersResult.value.data)) {
      renderPartners(partnersResult.value.data);
    }

    if (testimonialsResult.status === 'fulfilled' && testimonialsResult.value && Array.isArray(testimonialsResult.value.data)) {
      renderTestimonials(testimonialsResult.value.data);
    }
  }

  window.MIAM_HOMEPAGE = {
    hydrateHomePage,
  };
})();