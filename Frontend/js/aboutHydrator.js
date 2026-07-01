// Frontend/js/aboutHydrator.js

(function () {
  'use strict';

  const config = window.MIAM_SITE_CONFIG || {
    getApiUrl(path) {
      return path;
    },
    getApiBaseUrl() {
      return '';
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

    const baseUrl = config.getApiBaseUrl();
    return baseUrl ? `${baseUrl}/${String(url).replace(/^\/+/, '')}` : url;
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

  function setHtml(selector, value, root = document) {
    const node = root.querySelector(selector);
    if (node && value !== undefined && value !== null && value !== '') {
      node.innerHTML = value;
    }
  }

  function findSection(page, keys) {
    if (!page || !Array.isArray(page.sections)) return null;

    const wanted = keys.map((key) => String(key).toLowerCase());
    return page.sections.find((section) => {
      const key = String(section && section.key ? section.key : '').toLowerCase();
      return wanted.includes(key);
    }) || null;
  }

  function toParagraphs(value) {
    return String(value || '')
      .split(/\n{2,}|\n/)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  function hydrateHero(page) {
    const hero = page && page.hero ? page.hero : null;
    if (!hero) return;

    if (page.title) {
      document.title = page.title;
    }

    setText('.au-hero__title', hero.title, document);
    setText('.au-hero__desc', hero.body, document);
    setAttr('.au-hero__bg', 'src', resolveMediaUrl(hero.media && hero.media.url ? hero.media.url : ''), document);
    setAttr('.au-hero__bg', 'alt', hero.media && hero.media.alt ? hero.media.alt : 'About MIAM hero image', document);

    if (hero.primaryCta) {
      setAttr('.au-hero__actions .btn-primary', 'href', hero.primaryCta.url, document);
      setText('.au-hero__actions .btn-primary', hero.primaryCta.label, document);
    }

    if (hero.secondaryCta) {
      setAttr('.au-hero__actions .btn-outline', 'href', hero.secondaryCta.url, document);
      setText('.au-hero__actions .btn-outline', hero.secondaryCta.label, document);
    }
  }

  function hydrateStory(section) {
    if (!section) return;

    setText('#our-story .eyebrow', section.eyebrow || 'Our Story');
    setText('#our-story .section-heading', section.heading || 'Who We Are');

    const paragraphs = toParagraphs(section.body);
    const storyParagraphs = document.querySelectorAll('#our-story .story-text-col p');
    storyParagraphs.forEach((node, index) => {
      if (paragraphs[index]) {
        node.textContent = paragraphs[index];
      }
    });

    if (Array.isArray(section.blocks) && section.blocks.length) {
      const stats = document.querySelectorAll('#our-story .stat-card');
      section.blocks.slice(0, stats.length).forEach((block, index) => {
        const stat = stats[index];
        if (!stat) return;

        const numberNode = stat.querySelector('.stat-card__number');
        const labelNode = stat.querySelector('.stat-card__label');
        if (numberNode && (block.value || block.title)) {
          numberNode.textContent = escapeText(block.value || block.title);
        }
        if (labelNode && (block.label || block.subtitle || block.title)) {
          labelNode.textContent = escapeText(block.label || block.subtitle || block.title);
        }
      });
    }

    const image = section.settings && section.settings.image ? section.settings.image : (section.blocks && section.blocks[0] && section.blocks[0].image ? section.blocks[0].image : null);
    if (image && image.url) {
      setAttr('#our-story img', 'src', resolveMediaUrl(image.url), document);
      setAttr('#our-story img', 'alt', image.alt || 'MIAM field work — community impact', document);
    }

    if (section.settings && section.settings.badge) {
      setHtml('#our-story .story-img-wrap__badge', escapeText(section.settings.badge));
    }
  }

  function hydratePurpose(section) {
    if (!section) return;

    setText('#vision-mission .au-sec-header .eyebrow', section.eyebrow || 'Our Purpose');
    setText('#vision-mission .section-heading', section.heading || 'Vision & Mission');

    const blocks = Array.isArray(section.blocks) ? section.blocks.filter(Boolean) : [];
    const vision = blocks[0];
    const mission = blocks[1];

    if (vision) {
      setText('#vision-mission .vm-card--vision .vm-card__label', vision.subtitle || 'Our Vision');
      setText('#vision-mission .vm-card--vision h3', vision.title || 'Empowered Communities, Sustainable Futures');
      setText('#vision-mission .vm-card--vision p:last-of-type', vision.body || '');
      setText('#vision-mission .vm-card--vision .vm-card__icon .material-icons-outlined', vision.icon || 'visibility');
    }

    if (mission) {
      setText('#vision-mission .vm-card--mission .vm-card__label', mission.subtitle || 'Our Mission');
      setText('#vision-mission .vm-card--mission h3', mission.title || 'Sustainable Social & Environmental Transformation');
      setText('#vision-mission .vm-card--mission p:last-of-type', mission.body || '');
      setText('#vision-mission .vm-card--mission .vm-card__icon .material-icons-outlined', mission.icon || 'flag');
    }
  }

  function hydrateLeadership(section) {
    if (!section) return;

    setText('#founder .au-sec-header .eyebrow', section.eyebrow || 'Leadership');
    setText('#founder .section-heading', section.heading || "Founder\'s Message");

    const image = section.settings && section.settings.image ? section.settings.image : (section.blocks && section.blocks[0] && section.blocks[0].image ? section.blocks[0].image : null);
    if (image && image.url) {
      setAttr('#founder img', 'src', resolveMediaUrl(image.url), document);
      setAttr('#founder img', 'alt', image.alt || 'Founder, MIAM Charitable Trust', document);
    }

    if (section.settings && section.settings.name) {
      setText('#founder .founder-meta__name', section.settings.name, document);
    }

    if (section.settings && section.settings.role) {
      setText('#founder .founder-meta__role', section.settings.role, document);
    }

    if (section.settings && section.settings.award) {
      setText('#founder .founder-award-chip', section.settings.award, document);
    }

    const quote = section.settings && section.settings.quote ? section.settings.quote : (section.blocks && section.blocks[0] && section.blocks[0].body ? section.blocks[0].body : '');
    if (quote) {
      setText('#founder .founder-pull-quote', quote, document);
    }

    const paragraphs = toParagraphs(section.body);
    const bodyParagraphs = document.querySelectorAll('#founder .founder-body p');
    bodyParagraphs.forEach((node, index) => {
      if (paragraphs[index]) {
        node.textContent = paragraphs[index];
      }
    });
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

  async function hydrateAboutPage() {
    try {
      const result = await fetchJson(config.getApiUrl('/api/about'));
      if (!result || !result.data) return;

      const page = result.data;
      hydrateHero(page);

      hydrateStory(findSection(page, ['our-story', 'story', 'who-we-are']));
      hydratePurpose(findSection(page, ['vision-mission', 'purpose', 'our-purpose']));
      hydrateLeadership(findSection(page, ['founder', 'leadership', 'founders-message']));
    } catch (error) {
      console.warn('About page hydration skipped:', error);
    }
  }

  window.MIAM_ABOUT_PAGE = {
    hydrateAboutPage,
  };
})();