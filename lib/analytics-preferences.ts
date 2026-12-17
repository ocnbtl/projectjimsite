import { hasBrowserPrivacySignal, isAnalyticsBrowserExcluded } from "./analytics-runtime";

export type AnalyticsCategory = "analytics" | "heatmaps" | "replay";
export type PrivacyPreferences = Record<AnalyticsCategory, boolean>;
export const privacyChangedEvent = "mcc:privacy-changed";
export const privacyStorageKey = "mcc_privacy_choices_v3";
const categories: AnalyticsCategory[] = ["analytics", "heatmaps", "replay"];
const areaKey = "mcc_posthog_geoip_v1";
let knownAreaPolicy = false;
let areaDefault = false;
let defaults: PrivacyPreferences = { analytics: false, heatmaps: false, replay: false };
let eligibilityResolved = false;
let serverPrivacySignal = false;
let storageAvailable = false;
const session: Partial<PrivacyPreferences> = {};
let eligibilityRequest: Promise<void> | undefined;

export function getPrivacyPreferences(): PrivacyPreferences {
  if (typeof window === "undefined" || !eligibilityResolved || !storageAvailable || hasEffectivePrivacySignal() || isAnalyticsBrowserExcluded()) {
    return { analytics: false, heatmaps: false, replay: false };
  }
  try {
    const stored = JSON.parse(window.localStorage.getItem(privacyStorageKey) ?? "{}");
    const legacy = window.localStorage.getItem("mcc_analytics_consent_v2")
      ?? (window.localStorage.getItem("mcc_analytics_consent") === "denied" ? "denied" : null);
    const result = { ...defaults };
    for (const category of categories) {
      if (typeof session[category] === "boolean") result[category] = session[category]!;
      else if (typeof stored[category] === "boolean") result[category] = stored[category];
      else if (legacy === "denied") result[category] = false;
      else if (legacy === "granted") result[category] = true;
    }
    return result;
  } catch {
    return { analytics: session.analytics ?? false, heatmaps: session.heatmaps ?? false, replay: session.replay ?? false };
  }
}

export function setPrivacyPreference(category: AnalyticsCategory, enabled: boolean) {
  if (typeof window === "undefined") return;
  // Save an explicit opt-out even while GPC/DNT is active.
  if (enabled && (hasEffectivePrivacySignal() || !storageAvailable)) return;
  try {
    if (category === "analytics" && (!enabled || !getPrivacyPreferences().analytics)) {
      window.localStorage.setItem(areaKey, "off");
    }
    const stored = JSON.parse(window.localStorage.getItem(privacyStorageKey) ?? "{}");
    window.localStorage.setItem(privacyStorageKey, JSON.stringify({ ...stored, [category]: enabled }));
  } catch { session[category] = false; storageAvailable = false; }
  window.dispatchEvent(new Event(privacyChangedEvent));
}

// Both sources share one location choice. An explicit denial survives an
// analytics off/on cycle, including a previous analytics-only opt-out.
export function canChoosePostHogGeoIP(): boolean {
  if (!knownAreaPolicy || !getPrivacyPreferences().analytics || window.navigator.webdriver) return false;
  const ua = window.navigator.userAgent;
  return !!ua?.trim() && !/bot|spider|crawl|headless|lighthouse|preview|slurp|monitor|puppeteer|playwright|selenium|phantomjs|curl|wget|python|scanner|facebookexternalhit/i.test(ua);
}

export function areaPermission() {
  try {
    if (!canChoosePostHogGeoIP()) return;
    const saved = window.localStorage.getItem(areaKey);
    if (saved === "on") return "choice-v1";
    if (saved === null && areaDefault) return "default-v1";
  } catch { /* No permission if storage is blocked. */ }
}

export function getPostHogGeoIPChoice(): boolean {
  return !!areaPermission();
}

export function setPostHogGeoIPChoice(enabled: boolean): void {
  if (typeof window === "undefined" || (enabled && !canChoosePostHogGeoIP())) return;
  try {
    window.localStorage.setItem(areaKey, enabled === true ? "on" : "off");
  } catch { storageAvailable = false; }
  window.dispatchEvent(new Event(privacyChangedEvent));
}

export function resolvePrivacyEligibility() {
  if (typeof window === "undefined") return Promise.resolve();
  eligibilityRequest ??= fetch("/api/analytics-eligibility", { cache: "no-store", credentials: "same-origin" })
    .then(async response => {
      if (!response.ok) return;
      const policy = await response.json();
      // Only the exact versioned response may activate a regional default.
      if (policy.version === 2 && typeof policy.privacySignal === "boolean"
        && categories.every(category => typeof policy.defaults?.[category] === "boolean")) {
        defaults = policy.defaults;
        serverPrivacySignal = policy.privacySignal;
        // The same private response already validates the country and state.
        // Unknown jurisdictions require an explicit choice for both sources.
        knownAreaPolicy = process.env.NODE_ENV === "production"
          && window.location.origin === "https://masonrycolorcorrections.com"
          && response.url === window.location.origin + "/api/analytics-eligibility"
          && !response.redirected && policy.receiptReady === true && policy.areaReady === true && !serverPrivacySignal
          && policy.policy === "public-geography-v3" && typeof policy.jurisdiction === "string"
          && /^(?:(?!US|XX|ZZ)[A-Z]{2}|US-[A-Z]{2}|unknown|US-unknown)$/.test(policy.jurisdiction);
        areaDefault = knownAreaPolicy && defaults.analytics && !policy.jurisdiction.includes("unknown");
        eligibilityResolved = true;
        // A browser that cannot save a withdrawal must not start default-on
        // collection. The temporary first-party preference probe stores no ID.
        if (!serverPrivacySignal && !hasBrowserPrivacySignal()) {
          try {
            const key = "mcc_privacy_storage_probe";
            const previous = window.localStorage.getItem(key);
            window.localStorage.setItem(key, JSON.stringify(defaults));
            if (previous === null) window.localStorage.removeItem(key);
            else window.localStorage.setItem(key, previous);
            storageAvailable = true;
          } catch { storageAvailable = false; }
        }
      }
    }).catch(() => { /* Unknown eligibility keeps optional collection off. */ })
    .then(() => { window.dispatchEvent(new Event(privacyChangedEvent)); });
  return eligibilityRequest;
}

export function hasEffectivePrivacySignal() {
  return hasBrowserPrivacySignal() || serverPrivacySignal;
}

export function isPrivacyEligibilityReady() { return eligibilityResolved; }
export function canSavePrivacyChoices() { return storageAvailable; }
