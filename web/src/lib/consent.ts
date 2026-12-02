// Cookie consent (Google Consent Mode v2). Analytics stays off until the visitor accepts.
// The choice is kept in localStorage and can be changed later from the footer or the privacy page.

export type ConsentChoice = "granted" | "denied";

export const CONSENT_STORAGE_KEY = "cookie-consent";
/** Window event that reopens the consent banner. */
export const OPEN_CONSENT_EVENT = "open-cookie-consent";
/** Window event fired after the visitor saves a choice. */
export const CONSENT_CHANGED_EVENT = "cookie-consent-changed";

type Gtag = (...args: unknown[]) => void;

/** /embed pages run inside the mobile app's WebView: no cookie banner there (analytics stays denied by default). */
export function isEmbedPath(path: string | null | undefined) {
  return !!path && (path === "/embed" || path.startsWith("/embed/"));
}

export function readConsent(): ConsentChoice | null {
  try {
    const v = localStorage.getItem(CONSENT_STORAGE_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

/** Saves the choice and tells Google tags (through Consent Mode) right away. */
export function saveConsent(choice: ConsentChoice) {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Private mode or blocked storage: the choice still applies to this page view.
  }
  const w = window as unknown as { gtag?: Gtag; dataLayer?: unknown[] };
  w.gtag?.("consent", "update", { analytics_storage: choice });
  w.dataLayer?.push({ event: "cookie_consent_update", analytics_storage: choice });
  if (choice === "denied") clearAnalyticsCookies();
  window.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT, { detail: choice }));
}

export function openConsentBanner() {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
}

/** Removes Google Analytics cookies (_ga, _ga_*) left by an earlier "accept". */
function clearAnalyticsCookies() {
  const host = location.hostname;
  const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
  for (const c of document.cookie.split(";")) {
    const name = c.split("=")[0].trim();
    if (name !== "_ga" && !name.startsWith("_ga_") && name !== "_gid") continue;
    for (const d of domains) {
      document.cookie = `${name}=; path=/; max-age=0${d ? `; domain=${d}` : ""}`;
    }
  }
}

/**
 * Inline script that runs before GTM loads: sets the Consent Mode v2 defaults (everything
 * denied) and re-applies a choice saved on an earlier visit.
 */
export const CONSENT_DEFAULT_SCRIPT = `window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){dataLayer.push(arguments);};
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500});
gtag('set','ads_data_redaction',true);
try{if(localStorage.getItem(${JSON.stringify(CONSENT_STORAGE_KEY)})==='granted'){gtag('consent','update',{analytics_storage:'granted'});}}catch(e){}`;
