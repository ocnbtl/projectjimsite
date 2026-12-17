import { areaPermission, getPostHogGeoIPChoice, getPrivacyPreferences, privacyChangedEvent } from "./analytics-preferences";
import { isAnalyticsRuntimeAllowed } from "./analytics-runtime";

// The SDK's copy always opts out. A single foreground fetch for the current
// measured view can request GeoIP. Retries, beacons, and multi-event batches cannot.
let observed: { page: string; allowed: boolean } | undefined;
let capturing = false;
const active = new Set<AbortController>();
type Permission = NonNullable<ReturnType<typeof areaPermission>>;
type HostArea = { mcc_host_country?: string; mcc_host_region?: string; mcc_host_city?: string };
let cache: { at: number; permission: Permission; fields: HostArea } | undefined;

export function cancelAreaRequests() {
  if (observed) observed.allowed = false;
  capturing = false;
  for (const controller of active) controller.abort();
  active.clear();
}

export function installAreaGuard() {
  const recheck = () => {
    if (!getPostHogGeoIPChoice()) {
      cache = undefined;
      cancelAreaRequests();
    }
  };
  window.addEventListener("pagehide", cancelAreaRequests);
  window.addEventListener("storage", recheck);
  window.addEventListener("focus", recheck);
  window.addEventListener(privacyChangedEvent, recheck);
}

// PostHog enriches after ingestion and does not return its result to the
// browser. Keep one sanitized Vercel tuple on the same view so reporting
// can fall back without a second event or a second visit identifier.
async function hostFallback(permission: Permission, signal: AbortSignal): Promise<HostArea | false | null> {
  if (cache?.permission === permission && performance.now() - cache.at < 300000) return cache.fields;
  const endpoint = "/api/analytics-eligibility";
  try {
    const response = await fetch(endpoint, {
      headers: { "X-MCC-Area": permission }, credentials: "omit", redirect: "error",
      cache: "no-store", referrerPolicy: "no-referrer", mode: "same-origin",
      signal: AbortSignal.any([signal, AbortSignal.timeout(550)]),
    });
    if (!response.ok || response.redirected || response.url !== window.location.origin + endpoint) return {};
    const data = await response.json();
    if (data?.version !== 1) return {};
    if (data.privacySignal !== false) return false;
    if (data.permitted !== true) return null;
    if (typeof data.country !== "string" || !/^(?!XX|ZZ)[A-Z]{2}$/.test(data.country)) return {};
    const fields: HostArea = { mcc_host_country: data.country };
    if (typeof data.region === "string" && /^(?!ZZ$)[A-Z0-9]{1,3}$/.test(data.region)) fields.mcc_host_region = data.region;
    if (typeof data.city === "string" && /^[\p{L}][\p{L}\p{M} .'’()\-]{0,71}$/u.test(data.city)
      && !/^(unknown|null|undefined)$/i.test(data.city)) fields.mcc_host_city = data.city;
    if (!signal.aborted && areaPermission() === permission) cache = { at: performance.now(), permission, fields };
    return fields;
  } catch { return {}; } // A missing host estimate must not prevent a permitted view.
}

export function observeAreaPermission() {
  if (observed?.page !== window.location.href) {
    observed = { page: window.location.href, allowed: isAnalyticsRuntimeAllowed() && getPostHogGeoIPChoice() };
  }
}

export function duringPublicPageview(capture: () => void) {
  capturing = !!observed?.allowed && observed.page === window.location.href;
  try { capture(); } finally { capturing = false; observed = undefined; }
}

const browserId = /^[a-f0-9]{8}-[a-f0-9]{4}-7[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
function containsAreaOrTest(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  return Object.entries(value).some(([key, item]) => (key !== "$geoip_disable"
    && /(?:^|[_$])(?:geoip|ip|ip_address|city|lat|lng|lon|latitude|longitude|coordinates?|coords|country|region|postal|qa|test|staff|bot)(?:_|$)/i.test(key))
    || containsAreaOrTest(item));
}

export function sendAreaCopy(url: string | URL, init: RequestInit | undefined, send: (options: RequestInit) => Promise<Response>) {
  if (!capturing || init?.method !== "POST" || typeof init.body !== "string" || !isAnalyticsRuntimeAllowed()
    || !getPostHogGeoIPChoice() || observed?.page !== window.location.href
    || typeof AbortSignal === "undefined" || typeof AbortSignal.any !== "function") return;
  const target = new URL(url, window.location.origin);
  if (target.origin !== window.location.origin || target.searchParams.has("retry_count")
    || !/^\/mcc-route\/(?:i\/v0\/)?e\/$/.test(target.pathname)) return;
  // 1.444 uses a one-item batch even with request_batching disabled.
  let envelope;
  try { envelope = JSON.parse(init.body); } catch { return; }
  if (!Array.isArray(envelope?.batch) || envelope.batch.length !== 1) return;
  const event = envelope.batch[0];
  const p = event?.properties;
  // Only the anonymous browser SDK's UUIDv7 identities qualify. MCC's two
  // QA identities are UUIDv4. Never ship those identifiers in the client.
  if (event?.event !== "$pageview" || event.batch || p?.$geoip_disable !== true
    || p.mcc_measurement !== 1 || p.$current_url !== observed.page || p.$pathname !== window.location.pathname
    || p.$host !== window.location.hostname || p.$process_person_profile !== false || p.$is_identified !== false
    || (p.$browser_type && p.$browser_type !== "browser") || typeof p.distinct_id !== "string"
    || !browserId.test(p.distinct_id) || p.$device_id !== p.distinct_id || (event.distinct_id && event.distinct_id !== p.distinct_id)
    || (p.environment && p.environment !== "production") || containsAreaOrTest(envelope)) return;
  const permission = areaPermission();
  if (!permission) return;
  capturing = false;
  const controller = new AbortController();
  active.add(controller);
  const signal = init.signal ? AbortSignal.any([init.signal, controller.signal]) : controller.signal;
  return hostFallback(permission, signal).then(fields => {
    if (signal.aborted || fields === false || !getPrivacyPreferences().analytics
      || !isAnalyticsRuntimeAllowed() || p.$current_url !== window.location.href) return new Response(null, { status: 204 });
    if (fields === null || areaPermission() !== permission) return send(init);
    delete p.$geoip_disable;
    Object.assign(p, fields, { mcc_area_request_version: 1 });
    return send({ ...init, signal, body: JSON.stringify(envelope), redirect: "error", referrerPolicy: "no-referrer",
      credentials: "omit", keepalive: false });
  }).finally(() => active.delete(controller));
}
