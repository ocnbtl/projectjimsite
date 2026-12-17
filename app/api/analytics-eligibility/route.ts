import countryCodes from "@/content/iso-country-codes.json";

export const dynamic = "force-dynamic";

const knownCountries = new Set(countryCodes);
// EEA/EU areas, UK/CH vendor scope, Türkiye, mainland China and Brazil.
// Exact jurisdiction/vendor reasons are recorded in docs/PRIVACY_RELEASE.md.
const priorChoiceCountries = new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO AX GF GP MF MQ RE YT GB CH TR CN BR".split(" "));
const usStates = new Set("AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" "));
const replayConsentStates = new Set(["CA", "FL", "IL", "MD", "MT", "NH", "NV", "PA", "WA"]);

function approximateCity(encoded: string | null) {
  if (!encoded || encoded.length > 320) return;
  try {
    const value = decodeURIComponent(encoded.replace(/\+/g, " ")).normalize("NFC").replace(/^ +| +$/g, "");
    if (/^[\p{L}][\p{L}\p{M} .'’()\-]{0,71}$/u.test(value) && !/^(unknown|null|undefined)$/i.test(value)) return value;
  } catch { /* An invalid encoding leaves the city unknown. */ }
}

export async function GET(request: Request) {
  const country = request.headers.get("x-vercel-ip-country");
  const region = request.headers.get("x-vercel-ip-country-region");
  const privacySignal = request.headers.get("sec-gpc") === "1"
    || ["1", "yes"].includes(request.headers.get("dnt") ?? "");
  // Vercel overwrites these headers at its trusted edge. A valid country can
  // support ordinary measurement while a missing US state still holds replay.
  const knownCountry = process.env.VERCEL === "1" && knownCountries.has(country ?? "");
  const knownUsState = country === "US" && usStates.has(region ?? "");
  const defaultOn = knownCountry && !privacySignal && !priorChoiceCountries.has(country!);
  const defaults = {
    analytics: defaultOn,
    heatmaps: defaultOn,
    replay: defaultOn && (country !== "US" || (knownUsState && !replayConsentStates.has(region!))),
  };
  // A readiness flag lets us verify the production gate without submitting an estimate.
  const receiptReady = process.env.VERCEL_ENV === "production" && process.env.NODE_ENV === "production"
    && request.headers.get("host") === "masonrycolorcorrections.com" && !!process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  // Ordinary policy reads never return a city. An eligible SDK pageview can
  // separately ask for an approximate fallback, with no visit key or IP.
  const mode = request.headers.get("x-mcc-area");
  if (mode !== null) {
    const permitted = receiptReady && process.env.VERCEL === "1" && !privacySignal
      && request.headers.get("sec-fetch-site") === "same-origin"
      && (mode === "choice-v1" || (mode === "default-v1" && defaultOn && (country !== "US" || knownUsState)));
    const known = permitted && knownCountry;
    const detail = known && (country !== "US" || knownUsState);
    return Response.json({
      version: 1, permitted, privacySignal,
      country: known ? country : undefined,
      region: detail && region && /^[A-Z0-9]{1,3}$/.test(region) && region !== "ZZ" ? region : undefined,
      city: detail ? approximateCity(request.headers.get("x-vercel-ip-city")) : undefined,
    }, { headers: { "Cache-Control": "private, no-store", "Vary": "*", "X-Robots-Tag": "noindex, nofollow" } });
  }
  return Response.json({ version: 2, defaults, privacySignal, receiptReady, areaReady: receiptReady && process.env.VERCEL === "1", policy: "public-geography-v3", jurisdiction: knownCountry ? country === "US" ? knownUsState ? `US-${region}` : "US-unknown" : country : "unknown" }, {
    headers: { "Cache-Control": "private, no-store", "Vary": "x-vercel-ip-country, x-vercel-ip-country-region, Sec-GPC, DNT", "X-Robots-Tag": "noindex, nofollow" },
  });
}
