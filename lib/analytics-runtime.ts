import { safeCampaignProperties } from "./analytics-privacy";

const excludedKey = "mcc_analytics_excluded";
let sessionExcluded = false;

// Browser privacy signals take precedence without reading or replacing a saved choice.
export function hasBrowserPrivacySignal() {
  if (typeof window === "undefined") return false;
  const browser = window.navigator as Navigator & {
    globalPrivacyControl?: boolean;
    msDoNotTrack?: string;
  };
  const legacyWindow = window as Window & { doNotTrack?: string };
  return browser.globalPrivacyControl === true
    || [browser.doNotTrack, browser.msDoNotTrack, legacyWindow.doNotTrack].some(
      (value) => value === "1" || value === "yes",
    );
}

export function isAnalyticsBrowserExcluded() {
  if (typeof window === "undefined") return true;
  const instruction = new URLSearchParams(window.location.search).get("mcc_analytics");
  if (instruction === "off" || instruction === "on") {
    sessionExcluded = instruction === "off";
    try {
      window.localStorage.setItem(excludedKey, sessionExcluded ? "true" : "false");
    } catch { /* Keep the exclusion for this page if browser storage is unavailable. */ }
    return sessionExcluded;
  }
  try { return sessionExcluded || window.localStorage.getItem(excludedKey) === "true"; }
  catch { return sessionExcluded; }
}

// Only two exact categorical labels qualify. Reject duplicate or unknown keys,
// ad identifiers, fragments, extra separators, and even encoded lookalikes.
function approvedCampaign(search: string) {
  if (!/^\?(?:utm_source=[a-zA-Z_.]+&utm_medium=[a-zA-Z_]+|utm_medium=[a-zA-Z_]+&utm_source=[a-zA-Z_.]+)$/.test(search)) return false;
  const tags = safeCampaignProperties(search);
  return !!tags.utm_source && !!tags.utm_medium;
}

export function isAnalyticsRuntimeAllowed(includeCampaign = false) {
  if (typeof window === "undefined") return false;
  if (hasBrowserPrivacySignal()) return false;
  if (isAnalyticsBrowserExcluded()) return false;
  return process.env.NODE_ENV === "production"
    && window.location.protocol === "https:"
    && ["masonrycolorcorrections.com", "www.masonrycolorcorrections.com"].includes(window.location.hostname)
    && ["/", "/services", "/masonry-staining", "/gallery", "/about"].includes(window.location.pathname)
    && !window.location.href.includes("#")
    && (!window.location.href.includes("?") || (includeCampaign && approvedCampaign(window.location.search)))
    && !window.navigator.webdriver;
}
