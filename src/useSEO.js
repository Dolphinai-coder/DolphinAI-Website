import { useEffect } from 'react';

const DEFAULT_TITLE = 'Dolphin AI | Intelligent Spend Classification & Supply Chain Analytics';
const DEFAULT_DESC  = 'Dolphin AI normalizes supplier names, classifies spend using your taxonomy, and reveals savings opportunities hidden in your supply chain data. Built for supply chain and finance teams.';

/* Read a meta tag's current value so we can restore it when the page unmounts. */
function metaEl(selector, create) {
  let tag = document.querySelector(selector);
  if (!tag && create) {
    tag = document.createElement('meta');
    const [attr, value] = create;
    tag.setAttribute(attr, value);
    document.head.appendChild(tag);
  }
  return tag;
}

export default function useSEO({ title, description, image, url, type, canonical }) {
  useEffect(() => {
    const prev = {};

    function set(selector, create, content) {
      if (!content) return;
      const tag = metaEl(selector, create);
      if (!tag) return;
      if (!(selector in prev)) prev[selector] = tag.getAttribute('content');
      tag.setAttribute('content', content);
    }

    if (title) document.title = title;
    set('meta[name="description"]', ['name', 'description'], description);

    // Open Graph — LinkedIn, Slack, WhatsApp, Teams previews.
    set('meta[property="og:title"]',       ['property', 'og:title'],       title);
    set('meta[property="og:description"]', ['property', 'og:description'], description);
    set('meta[property="og:image"]',       ['property', 'og:image'],       image);
    set('meta[property="og:url"]',         ['property', 'og:url'],         url);
    set('meta[property="og:type"]',        ['property', 'og:type'],        type);

    // Twitter / X card.
    set('meta[name="twitter:title"]',       ['name', 'twitter:title'],       title);
    set('meta[name="twitter:description"]', ['name', 'twitter:description'], description);
    set('meta[name="twitter:image"]',       ['name', 'twitter:image'],       image);

    let canonicalTag = null;
    let prevCanonical = null;
    if (canonical) {
      canonicalTag = document.querySelector('link[rel="canonical"]');
      if (canonicalTag) {
        prevCanonical = canonicalTag.getAttribute('href');
        canonicalTag.setAttribute('href', canonical);
      }
    }

    return () => {
      document.title = DEFAULT_TITLE;
      const desc = document.querySelector('meta[name="description"]');
      if (desc) desc.setAttribute('content', DEFAULT_DESC);
      for (const [selector, value] of Object.entries(prev)) {
        if (selector === 'meta[name="description"]') continue;
        const tag = document.querySelector(selector);
        if (tag && value != null) tag.setAttribute('content', value);
      }
      if (canonicalTag && prevCanonical != null) canonicalTag.setAttribute('href', prevCanonical);
    };
  }, [title, description, image, url, type, canonical]);
}
