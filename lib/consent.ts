/**
 * Whether this visitor has agreed to analytics cookies. One store: the cookie banner writes it,
 * GoogleTag reads it, and the privacy page's ConsentControl changes it.
 *
 * Kept in localStorage, not a cookie: nothing is sent to any server, and we don't set a cookie
 * to remember that someone refused cookies. `null` means "not asked yet", which is not "denied".
 */

/** Google Analytics 4 measurement ID. To change or remove GA, see "Cookies and analytics" in SPEC.md. */
export const GA_ID = "G-L85S7GQELC";

export type ConsentCategories = { analytics: boolean; marketing: boolean };
export type CategoryKey = keyof ConsentCategories;
/** `asked` is the purposes the banner offered when this visitor answered, so a purpose added later gets asked about. */
export type ConsentRecord = ConsentCategories & { asked: CategoryKey[] };

export const NO_CONSENT: ConsentCategories = { analytics: false, marketing: false };

/** Bump the version if the meaning of a purpose changes: everyone is asked again. */
export const CONSENT_KEY = "belly-consent-v1";
/** Session-only note that the banner was closed with the ×. */
export const DISMISS_KEY = "belly-consent-asked-v1";

export const analyticsConfigured = true;
/** No advertising or marketing tags on this site. The banner shows Marketing as a disabled box. */
export const marketingConfigured = false;

/** The purposes this build actually has something behind, in banner order. */
export function configuredCategories(): CategoryKey[] {
  const out: CategoryKey[] = [];
  if (marketingConfigured) out.push("marketing");
  if (analyticsConfigured) out.push("analytics");
  return out;
}

/**
 * Reads the stored choice. Storage can throw (Safari private mode, site data blocked) and the
 * value can be edited by hand, so anything unreadable is "not asked yet", never a grant.
 */
export function readConsent(): ConsentRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== "object") return null;
    const r = v as Partial<ConsentRecord>;
    return {
      analytics: r.analytics === true,
      marketing: r.marketing === true,
      // No `asked` list means a record we didn't write: treat it as asked about nothing, so the banner asks again.
      asked: Array.isArray(r.asked) ? r.asked.filter((k): k is CategoryKey => k === "analytics" || k === "marketing") : [],
    };
  } catch {
    return null;
  }
}

// A `storage` event only reaches other tabs, so same-tab subscribers are told through this set.
const listeners = new Set<(v: ConsentRecord | null) => void>();

export function setConsent(value: ConsentCategories): void {
  // `asked` is stamped here so no caller can forget it.
  const record: ConsentRecord = { ...value, asked: configuredCategories() };
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
  } catch {
    /* storage blocked: the choice still applies to this page view, it just isn't remembered */
  }
  listeners.forEach((fn) => fn(record));
}

export function subscribeConsent(fn: (v: ConsentRecord | null) => void): () => void {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CONSENT_KEY) fn(readConsent());
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * The × records no consent and no refusal. It only notes, in sessionStorage, that this visitor
 * has been asked, so the banner doesn't come back on every page; it asks again next visit.
 * localStorage here would turn the × into a permanent silent refusal.
 */
export function readDismissed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

export function setDismissed(): void {
  try {
    window.sessionStorage.setItem(DISMISS_KEY, "1");
  } catch {
    /* storage blocked: the banner still closes for this page view */
  }
  listeners.forEach((fn) => fn(readConsent()));
}

/** The banner's one condition: no answer yet, or a purpose they weren't asked about. */
export function needsAsking(record: ConsentRecord | null): boolean {
  const categories = configuredCategories();
  if (categories.length === 0) return false;
  if (record === null) return true;
  return categories.some((c) => !record.asked.includes(c));
}
