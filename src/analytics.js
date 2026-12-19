/*
  GA4.

  Two things about this site shape the implementation:

  1. It is a single-page app. React Router swaps components without a document
     load, so GA4's automatic page_view fires once, on the first URL, and never
     again. Every later page would be invisible. So automatic page views are
     turned off and sent by hand on each route change instead.

  2. The cookie banner already promises "optional analytics cookies" and the
     privacy policy repeats it. Dropping a _ga cookie before someone accepts
     would contradict both, so this runs on Google Consent Mode v2: consent
     starts denied, gtag sets no cookies, and the banner flips it. Someone who
     accepts on their third page still gets counted from there on.

  The Measurement ID is hardcoded as a fallback for the same reason
  VITE_API_URL is: .env.production is gitignored, so it does not exist in the
  GitHub Actions build. A GA4 ID is not a secret either way, it is visible in
  the page source of every visit.

  Nothing is sent from localhost, so development traffic stays out of the
  reports.
*/

const GA_ID = import.meta.env.VITE_GA4_ID || 'G-637TKLY4T7';

const IS_LOCAL =
  typeof window !== 'undefined' &&
  /^(localhost|127\.0\.0\.1|\[::1\]|.*\.local)$/.test(window.location.hostname);

/* Every entry point checks this one flag. */
const ENABLED = Boolean(GA_ID) && !IS_LOCAL;

const CONSENT_KEY = 'cookie_consent';

let started = false;

function gtag() {
  // gtag pushes `arguments` itself — it must not be a spread array.
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(arguments);
}

/* Whether the visitor already answered the banner on an earlier visit. */
function storedConsent() {
  try {
    return localStorage.getItem(CONSENT_KEY);
  } catch {
    return null;              // Safari private mode throws on localStorage.
  }
}

/*
  Called once, before React renders. Loads gtag.js with consent denied so the
  script is in place and no cookie is written until the visitor says yes.
*/
export function initAnalytics() {
  if (started || !ENABLED || typeof window === 'undefined') return;
  started = true;

  const granted = storedConsent() === 'accepted';

  // Consent defaults must be queued before the library loads.
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: granted ? 'granted' : 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
  });

  gtag('js', new Date());
  gtag('config', GA_ID, {
    // Sent by hand from trackPageView, see the note at the top.
    send_page_view: false,
  });

  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(s);
}

/* The banner's "Accept all". */
export function grantAnalyticsConsent() {
  if (!ENABLED) return;
  gtag('consent', 'update', { analytics_storage: 'granted' });
}

/* The banner's "Decline". Consent already defaults to denied; this is here so
   a visitor who accepts and later declines is actually switched back off. */
export function denyAnalyticsConsent() {
  if (!ENABLED) return;
  gtag('consent', 'update', { analytics_storage: 'denied' });
}

/* One page view. Path comes from the router so query strings and the blog's
   :slug routes are recorded as the URLs visitors actually saw. */
export function trackPageView(path, title) {
  if (!ENABLED) return;
  gtag('event', 'page_view', {
    page_path: path,
    page_location: window.location.origin + path,
    page_title: title || document.title,
  });
}

/* A named action: a demo booked, the classifier run, the video played.
   Nothing calls this yet; it is the hook for when they want conversions. */
export function trackEvent(name, params = {}) {
  if (!ENABLED) return;
  gtag('event', name, params);
}
