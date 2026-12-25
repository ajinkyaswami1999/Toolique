// Consent-gated Google Analytics 4.
//
// Nothing from Google Analytics is loaded and no analytics cookie is set until
// the visitor explicitly accepts. The choice is stored locally and can be
// changed at any time (footer "Cookie preferences" or the Privacy Policy page).
// Declining or withdrawing consent disables GA and deletes its first-party
// cookies (_ga, _ga_<container>).

export const GA_MEASUREMENT_ID = 'G-2EPVEKJ07X';
export const CONSENT_STORAGE_KEY = 'toolique_analytics_consent';
/** Fired on window when the stored choice changes. detail: ConsentChoice */
export const CONSENT_CHANGED_EVENT = 'toolique_consent_changed';
/** Fired on window to ask the consent banner to re-open. */
export const CONSENT_OPEN_EVENT = 'toolique_consent_open';

export type ConsentChoice = 'granted' | 'denied';

type GtagFn = (...args: unknown[]) => void;
interface AnalyticsWindow extends Window {
  dataLayer?: unknown[];
  gtag?: GtagFn;
  [key: `ga-disable-${string}`]: boolean | undefined;
}

function w(): AnalyticsWindow | null {
  return typeof window === 'undefined' ? null : (window as unknown as AnalyticsWindow);
}

export function parseConsent(raw: string | null): ConsentChoice | null {
  return raw === 'granted' || raw === 'denied' ? raw : null;
}

export function getAnalyticsConsent(): ConsentChoice | null {
  try {
    return parseConsent(localStorage.getItem(CONSENT_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Names of GA cookies to remove when consent is withdrawn. */
export function gaCookieNames(cookieHeader: string, measurementId = GA_MEASUREMENT_ID): string[] {
  const containerSuffix = measurementId.replace(/^G-/, '');
  return cookieHeader
    .split(';')
    .map((c) => c.split('=')[0]?.trim())
    .filter((name): name is string => !!name && (name === '_ga' || name === `_ga_${containerSuffix}` || name.startsWith('_gid') || name.startsWith('_gat')));
}

function deleteGaCookies(): void {
  if (typeof document === 'undefined') return;
  const host = window.location.hostname;
  const parts = host.split('.');
  // GA sets cookies on the registrable domain (e.g. .toolique.in)
  const domains = new Set<string>(['', host, `.${host}`]);
  if (parts.length >= 2) domains.add(`.${parts.slice(-2).join('.')}`);
  for (const name of gaCookieNames(document.cookie)) {
    for (const domain of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;${domain ? ` domain=${domain};` : ''}`;
    }
  }
}

let gaLoaded = false;

function loadGoogleAnalytics(): void {
  const win = w();
  if (!win || gaLoaded) return;
  gaLoaded = true;
  win[`ga-disable-${GA_MEASUREMENT_ID}`] = false;
  win.dataLayer = win.dataLayer || [];
  const gtag: GtagFn = function gtag() {
    // gtag.js expects the Arguments object itself
    // eslint-disable-next-line prefer-rest-params
    win.dataLayer!.push(arguments);
  };
  win.gtag = gtag;
  gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  gtag('js', new Date());
  gtag('config', GA_MEASUREMENT_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  script.id = 'toolique-gtag';
  document.head.appendChild(script);
}

function disableGoogleAnalytics(): void {
  const win = w();
  if (!win) return;
  win[`ga-disable-${GA_MEASUREMENT_ID}`] = true;
  if (win.gtag) {
    win.gtag('consent', 'update', { analytics_storage: 'denied' });
  }
  deleteGaCookies();
}

export function setAnalyticsConsent(choice: ConsentChoice): void {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // storage blocked: apply for this page view only
  }
  if (choice === 'granted') {
    loadGoogleAnalytics();
    w()?.gtag?.('consent', 'update', { analytics_storage: 'granted' });
  } else {
    disableGoogleAnalytics();
  }
  w()?.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT, { detail: choice }));
}

/** Re-open the consent banner so the visitor can change their choice. */
export function openConsentPreferences(): void {
  w()?.dispatchEvent(new CustomEvent(CONSENT_OPEN_EVENT));
}

/** Call once at startup: loads GA only if the visitor previously accepted. */
export function initAnalyticsFromStoredConsent(): void {
  const win = w();
  if (!win) return;
  const choice = getAnalyticsConsent();
  if (choice === 'granted') {
    // Defer so analytics never competes with the critical bundle
    if (document.readyState === 'complete') loadGoogleAnalytics();
    else win.addEventListener('load', () => loadGoogleAnalytics(), { once: true });
  } else {
    // No consent (yet): remove any GA cookies left by the pre-consent version of the site
    deleteGaCookies();
  }
}
