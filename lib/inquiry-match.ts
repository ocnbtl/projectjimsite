import { getPrivacyPreferences, isPrivacyEligibilityReady } from "./analytics-preferences";
import { isAnalyticsRuntimeAllowed, isAnalyticsBrowserExcluded, hasBrowserPrivacySignal } from "./analytics-runtime";

const storageKey = "mcc_public_match_v1";
const lifetime = 30 * 60 * 1000;
const valid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
let expiry: number | undefined;

export function clearVisitMatch() {
  try {
    if (expiry !== undefined) window.clearTimeout(expiry);
    expiry = undefined;
    window.sessionStorage.removeItem(storageKey);
  } catch { /* Storage is optional. */ }
}

function currentVisit(create: boolean) {
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    let record = raw ? JSON.parse(raw) : null;
    const now = Date.now();
    if (!record || typeof record.id !== "string" || !valid.test(record.id)
      || !Number.isSafeInteger(record.at) || now < record.at || now - record.at >= lifetime) {
      clearVisitMatch();
      if (!create) return;
      record = { id: window.crypto.randomUUID(), at: now };
      window.sessionStorage.setItem(storageKey, JSON.stringify(record));
    }
    if (expiry !== undefined) window.clearTimeout(expiry);
    expiry = window.setTimeout(clearVisitMatch, lifetime - (now - record.at));
    return record.id as string;
  } catch { clearVisitMatch(); }
}

// The only events that receive this key are public pageviews and a separate
// server receipt. Never register it as a global SDK or person property.
export function publicVisitMatch() {
  if (!isAnalyticsRuntimeAllowed(true) || !getPrivacyPreferences().analytics) return {};
  const key = currentVisit(true);
  return key ? { mcc_visit: key, mcc_measurement: 1 } : { mcc_measurement: 1 };
}

export function syncVisitMatch() {
  if (typeof window === "undefined") return;
  if (hasBrowserPrivacySignal() || isAnalyticsBrowserExcluded()
    || (isPrivacyEligibilityReady() && !getPrivacyPreferences().analytics)) {
    clearVisitMatch();
  } else if (isPrivacyEligibilityReady()) {
    currentVisit(false);
  }
}

// Recheck permission at send time, including after photo preparation. No
// tracking request or measurement SDK runs on Contact. A direct inquiry can
// qualify for the total with no eligible public visit to attribute it to.
export function inquiryHeaders(): Record<string, string> {
  try {
    if (process.env.NODE_ENV !== "production" || window.navigator.webdriver
      || window.location.href !== "https://masonrycolorcorrections.com/contact"
      || !getPrivacyPreferences().analytics) return {};
    const headers: Record<string, string> = { "x-mcc-count": "permitted-v1" };
    const key = currentVisit(false);
    if (key) headers["x-mcc-visit"] = key;
    return headers;
  } catch { return {}; }
}
