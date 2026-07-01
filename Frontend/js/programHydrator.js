// Frontend/js/programHydrator.js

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

  function setIcon(selector, icon, root = document) {
    setText(selector, icon || 'apps', root);
  }

  function getPageType() {
    const path = String(window.location.pathname || '').toLowerCase();

    if (path.includes('/environment/')) return 'environment';
    if (path.includes('/educationyouth/')) return 'education-youth';
    if (path.includes('/womenempowermentlivelihood/')) return 'women-empowerment';
    if (path.includes('/wagheraacademy/')) return 'waghera-academy';

    return 'other';
  }

  function findProgram(programs, pageType) {
    const list = Array.isArray(programs) ? programs.filter(Boolean) : [];

    if (pageType === 'environment') {
      return list.find((program) => program.category === 'environment' || program.slug === 'environment') || null;
    }

    if (pageType === 'education-youth') {
      return list.find((program) => program.category === 'education-youth' || program.slug === 'education-youth' || program.slug === 'education-youth-development') || null;
    }

    if (pageType === 'women-empowerment') {
      return list.find((program) => program.category === 'women-empowerment' || program.slug === 'women-empowerment') || null;
    }

    if (pageType === 'waghera-academy') {
      return list.find((program) => {
        const slug = String(program.slug || '').toLowerCase();
        const name = String(program.name || '').toLowerCase();
        return slug.includes('waghera') || name.includes('waghera') || slug.includes('academy') || name.includes('academy');
      }) || null;
    }

    return list[0] || null;
  }

  function metricText(metric) {
    if (!metric) return '';
    if (metric.value) return metric.value;
    if (metric.numericValue !== undefined && metric.numericValue !== null) return String(metric.numericValue);
    return metric.label || '';
  }

  function hydrateEnvironment(program) {
    if (!program) return;

    if (program.name) document.title = `${program.name} | Mïam Charitable Trust`;

    setText('.hks-hero__launch-tag', program.tagline || 'Environment & Plantation');
    setText('.hks-hero__headline', program.name || 'Environment');
    setText('.hks-hero__sub-hindi', program.settings && program.settings.subtitle ? program.settings.subtitle : (program.tagline || 'Restoring ecosystems, livelihoods, and climate resilience'));
    setText('.hks-hero__support', program.description || program.summary || '');

    const metrics = Array.isArray(program.metrics) ? program.metrics.filter(Boolean) : [];
    const pills = document.querySelectorAll('.hks-hero__date-pill');
    pills.forEach((pill, index) => {
      const metric = metrics[index];
      if (metric) {
        const iconNode = pill.querySelector('.material-icons-outlined');
        if (iconNode) iconNode.textContent = metric.icon || ['park', 'location_on', 'eco'][index] || 'apps';

        const textNodes = Array.from(pill.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE);
        if (textNodes.length) {
          textNodes[textNodes.length - 1].textContent = ` ${metricText(metric)}`;
        } else {
          pill.append(` ${metricText(metric)}`);
        }
      }
    });

    if (program.coverImage && program.coverImage.url) {
      setAttr('.hks-hero__right img', 'src', resolveMediaUrl(program.coverImage.url), document);
      setAttr('.hks-hero__right img', 'alt', program.coverImage.alt || program.name || 'Environment programme image', document);
    }

    if (program.slug) {
      setAttr('.hks-hero__ctas a.btn--primary', 'href', `/Frontend/pages/program/${program.slug}/${program.slug}.html`, document);
      setText('.hks-hero__ctas a.btn--primary', 'Know More', document);
    }

    setAttr('.hks-hero__ctas a.btn--ghost-light', 'href', '../contact.html#donate', document);

    const summary = program.summary || program.description || '';
    if (summary) {
      setText('.env-challenges__header .env-section-sub', summary, document);
    }
  }

  function hydrateEducation(program) {
    if (!program) return;

    if (program.name) document.title = `${program.name} | Mïam Charitable Trust`;

    setText('.hks-hero__launch-tag', program.tagline || 'MIAM Education Initiative');
    setText('.hks-hero__headline', program.name || 'Education & Youth Development');
    setText('.hks-hero__sub-hindi', program.settings && program.settings.subtitle ? program.settings.subtitle : 'Empowering Young Minds, Shaping Future Leaders');
    setText('.hks-hero__support', program.description || program.summary || '');

    const metrics = Array.isArray(program.metrics) ? program.metrics.filter(Boolean) : [];
    const pills = document.querySelectorAll('.hks-hero__date-pill');
    pills.forEach((pill, index) => {
      const metric = metrics[index];
      if (metric) {
        const iconNode = pill.querySelector('.material-icons-outlined');
        if (iconNode) iconNode.textContent = metric.icon || ['school', 'location_on', 'groups'][index] || 'apps';

        const textNodes = Array.from(pill.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE);
        if (textNodes.length) {
          textNodes[textNodes.length - 1].textContent = ` ${metricText(metric)}`;
        } else {
          pill.append(` ${metricText(metric)}`);
        }
      }
    });

    if (program.coverImage && program.coverImage.url) {
      setAttr('.hks-hero__right img', 'src', resolveMediaUrl(program.coverImage.url), document);
      setAttr('.hks-hero__right img', 'alt', program.coverImage.alt || program.name || 'Education programme image', document);
    }

    if (program.slug) {
      setAttr('.hks-hero__ctas a.btn--primary', 'href', '#join', document);
      setAttr('.hks-hero__ctas a.btn--ghost-light', 'href', '#join', document);
    }
  }

  function hydrateWomen(program) {
    if (!program) return;

    if (program.name) document.title = `${program.name} | Mïam Charitable Trust`;

    setText('.we-hero__eyebrow', program.tagline || 'Women Empowerment & Livelihoods');
    setText('.we-hero__title', program.name || 'Women Empowerment');
    setText('.we-hero__desc', program.description || program.summary || '');

    if (program.coverImage && program.coverImage.url) {
      setAttr('.we-hero__img', 'src', resolveMediaUrl(program.coverImage.url), document);
      setAttr('.we-hero__img', 'alt', program.coverImage.alt || program.name || 'Women empowerment programme image', document);
    }

    if (program.slug) {
      setAttr('.we-hero__actions .we-btn--primary', 'href', '#initiatives', document);
      setAttr('.we-hero__actions .we-btn--outline', 'href', '#partner', document);
    }
  }

  function hydrateWaghera(program) {
    if (!program) return;

    if (program.name) document.title = `${program.name} | Mïam Charitable Trust`;

    setText('.wa-hero__eyebrow', program.tagline || 'MIAM Initiative');
    setText('.wa-hero__title', program.name || 'Waghera Academy');
    setText('.wa-hero__desc', program.description || program.summary || '');

    if (program.coverImage && program.coverImage.url) {
      setAttr('.wa-hero__media img', 'src', resolveMediaUrl(program.coverImage.url), document);
      setAttr('.wa-hero__media img', 'alt', program.coverImage.alt || program.name || 'Waghera Academy image', document);
    }

    if (program.slug) {
      setAttr('.wa-hero__actions .btn--primary', 'href', '#partner', document);
      setAttr('.wa-hero__actions .btn--outline-white', 'href', '#about', document);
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

  async function hydrateProgramPage() {
    try {
      const result = await fetchJson(config.getApiUrl('/api/programs?status=published&limit=100'));
      const programs = result && Array.isArray(result.data) ? result.data : [];
      const pageType = getPageType();
      const program = findProgram(programs, pageType);
      if (!program) return;

      if (pageType === 'environment') {
        hydrateEnvironment(program);
      } else if (pageType === 'education-youth') {
        hydrateEducation(program);
      } else if (pageType === 'women-empowerment') {
        hydrateWomen(program);
      } else if (pageType === 'waghera-academy') {
        hydrateWaghera(program);
      }
    } catch (error) {
      console.warn('Program page hydration skipped:', error);
    }
  }

  window.MIAM_PROGRAM_PAGE = {
    hydrateProgramPage,
  };
})();