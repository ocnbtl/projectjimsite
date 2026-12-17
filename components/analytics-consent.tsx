"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import {
  getPrivacyPreferences, setPrivacyPreference, resolvePrivacyEligibility, privacyChangedEvent,
  hasEffectivePrivacySignal, isPrivacyEligibilityReady, canSavePrivacyChoices, type PrivacyPreferences,
  canChoosePostHogGeoIP, getPostHogGeoIPChoice, setPostHogGeoIPChoice,
} from "@/lib/analytics-preferences";
import styles from "./analytics-consent.module.css";
import { isAnalyticsBrowserExcluded } from "@/lib/analytics-runtime";

export function AnalyticsPreferencesLink({ className }: { className?: string }) {
  return (
    <Link className={className} href="/privacy#privacy-choices">
      <Image src="/california-privacy-choices.svg" alt="" aria-hidden="true" width={30} height={14} />
      <span>Your Privacy Choices</span>
    </Link>
  );
}

export function AnalyticsTestingStatus() {
  const [excluded, setExcluded] = useState<boolean | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setExcluded(isAnalyticsBrowserExcluded()), 0);
    return () => window.clearTimeout(timer);
  }, []);
  return <p role="status">{excluded === null ? "Checking this browser's testing preference."
    : excluded ? "This browser is excluded from optional analytics, even if analytics consent is on."
    : "This browser is not excluded from analytics. Your consent choice still applies."}</p>;
}

export function AnalyticsConsentSettings() {
  const [choices, setChoices] = useState<PrivacyPreferences | null>(null);
  const [excluded, setExcluded] = useState(false);
  const [canChoose, setCanChoose] = useState(false);
  const [choice, setChoice] = useState(false);
  const [signal, setSignal] = useState(false);
  const [ready, setReady] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  useEffect(() => {
    const sync = () => {
      setChoices(getPrivacyPreferences());
      setSignal(hasEffectivePrivacySignal());
      setReady(isPrivacyEligibilityReady());
      setStorageReady(canSavePrivacyChoices());
      setExcluded(isAnalyticsBrowserExcluded());
      setCanChoose(canChoosePostHogGeoIP());
      setChoice(getPostHogGeoIPChoice());
    };
    const timer = window.setTimeout(sync, 0);
    void resolvePrivacyEligibility();
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    window.addEventListener(privacyChangedEvent, sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
      window.removeEventListener(privacyChangedEvent, sync);
    };
  }, []);
  return <section id="privacy-choices" tabIndex={-1} data-nosnippet className={styles.panel + " ph-no-capture"} data-ph-no-capture="true" aria-labelledby="privacy-choices-title">
    <h2 id="privacy-choices-title">Your Privacy Choices</h2>
    <p>Choose how we measure public visits and count accepted requests. Changes apply immediately to this browser and its other open tabs.</p>
    {([
      ["analytics", "Website analytics", "Count visits, repeat visits, clicks, and accepted requests. See traffic sources, device types, and common errors."],
      ["heatmaps", "Heatmaps", "Show where visitors click and scroll on public pages."],
      ["replay", "Masked page recordings", "Replay public browsing with private content masked."],
    ] as const).map(([category, label, description]) => (
      <Fragment key={category}>
        <div className={styles.preference}>
          <div>
            <h3>{label}</h3>
            <p id={category + "-description"}>{description}</p>
          </div>
          <button type="button" role="switch" aria-checked={choices?.[category] ?? false}
            aria-label={label} aria-describedby={category + "-description"}
            disabled={!ready || !storageReady || signal || excluded}
            onClick={() => setPrivacyPreference(category, !choices?.[category])}>
            {choices?.[category] ? "On" : "Off"}
          </button>
        </div>
        {category === "analytics" && (
          <div className={styles.preference}>
            <div>
              <h3 id="geoip-label">Location estimates</h3>
              <p id="geoip-description">
                PostHog estimates your area and approximate coordinates from your IP address.
                Vercel may also provide an area estimate for the same view. We use it in reports
                only if PostHog’s estimate is missing or incomplete.{" "}
                <a href="#location-estimates">How this works</a>
              </p>
              <p className={styles.hint} id="geoip-status" aria-live="polite">
                {!ready ? "Checking availability…"
                  : signal || excluded || !storageReady ? "Unavailable while optional analytics is off."
                  : !choices?.analytics ? "Location estimates require website analytics."
                  : !canChoose ? "This option is unavailable for this visit."
                  : choice ? "Turn this off to stop both estimates for future pageviews."
                  : "Both estimates are off for future pageviews."}
              </p>
            </div>
            <button type="button" role="switch" aria-checked={choice} aria-labelledby="geoip-label"
              aria-describedby="geoip-description geoip-status" disabled={!canChoose}
              onClick={() => setPostHogGeoIPChoice(!choice)}>
              {choice ? "On" : "Off"}
            </button>
          </div>
        )}
      </Fragment>
    ))}
    <p className={styles.status} aria-live="polite">{signal ? "Your browser’s GPC or Do Not Track signal keeps optional collection off." : excluded ? "This browser is excluded from optional analytics for testing." : ready && !storageReady ? "Your browser cannot save these choices, so optional collection stays off. Allow site storage to use these controls." : ready ? "Your current choices are shown above." : "Optional collection is off while we check availability. If these controls remain unavailable, please reload this page."}</p>
  </section>;
}
