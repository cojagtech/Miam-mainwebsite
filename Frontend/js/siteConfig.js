// Frontend/js/siteConfig.js

(function () {
  'use strict';

  function normalizeBaseUrl(value) {
    if (!value) return '';
    return String(value).replace(/\/$/, '');
  }

  function getApiBaseUrl() {
    if (typeof window !== 'undefined') {
      if (window.MIAM_API_BASE_URL) {
        return normalizeBaseUrl(window.MIAM_API_BASE_URL);
      }

      if (window.location && window.location.origin && window.location.origin !== 'null') {
        const origin = normalizeBaseUrl(window.location.origin);
        if (/:(5500|5501|5502|5503|5504|5505)$/i.test(origin)) {
          return 'http://127.0.0.1:5000';
        }

        return origin;
      }
    }

    return 'http://127.0.0.1:5000';
  }

  function getApiUrl(path) {
    const baseUrl = getApiBaseUrl();
    return `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  }

  window.MIAM_SITE_CONFIG = {
    getApiBaseUrl,
    getApiUrl,
  };
})();