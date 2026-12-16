import type { PostHog } from "posthog-js";
import { getPrivacyPreferences } from "./analytics-preferences";
import { isAnalyticsRuntimeAllowed } from "./analytics-runtime";

type Kind = "render" | "runtime" | "promise";
const classes = new Set(["TypeError", "RangeError", "ReferenceError", "SyntaxError", "URIError"]);
const ignored = ".ph-no-capture, [data-ph-no-capture], form, input, textarea, select, [contenteditable], [role=textbox], [role=slider], [role=dialog], [role=spinbutton], [aria-pressed], [aria-expanded]";
const seen = new WeakSet<Error>();
let active: ReturnType<typeof listen> | undefined;

// Inspect only the origin of the top script frame. Never forward a URL,
// stack, cause, thrown message, rejection object or event to the collector.
function ownScript(source: string) {
  const prefix = window.location.origin + "/_next/static/chunks/";
  return source.startsWith(prefix) && /^[\w.-]+\.js(?:\?[^)\s]*)?$/.test(source.slice(prefix.length));
}

function listen(sdk: PostHog, page: string) {
  const sent = new Set<string>();
  const allowed = () => window.location.pathname === page && isAnalyticsRuntimeAllowed(true)
    && getPrivacyPreferences().analytics;
  function report(kind: Kind, error: unknown) {
    try {
      if (!allowed() || !(error instanceof Error) || seen.has(error)) return;
      const name = error.name;
      if (name === "AbortError") return;
      if (kind === "promise") {
        const frame = error.stack?.split("\n", 2).find(line => /^\s*at |@https:/.test(line));
        const file = frame?.match(/(?:^|[@(\s])(https:\/\/[^\s)]+\.js(?:\?[^\s)]*)?):\d+:\d+\)?$/)?.[1];
        if (!file || !ownScript(file)) return;
      }
      const type = classes.has(name) ? name : "Error";
      const key = kind + ":" + type;
      if (sent.has(key) || sent.size >= 5) return;
      seen.add(error);
      sent.add(key);
      // No original stack or synthetic reporting-site frame. The SDK builds
      // native exception metadata only from this fresh categorical error.
      const safe = new Error("Public page " + kind + " failure");
      safe.name = type;
      safe.stack = type + ": " + safe.message;
      sdk.captureException(safe, { mcc_signal_kind: kind, mcc_signals_version: 1 });
    } catch { /* An error reporter must never throw into the app. */ }
  }
  function onError(event: ErrorEvent) {
    if (event.isTrusted && event.filename && ownScript(event.filename)) report("runtime", event.error);
  }
  function onRejection(event: PromiseRejectionEvent) {
    if (event.isTrusted) report("promise", event.reason);
  }

  // A repeated control activation is a review signal. No coordinates, text,
  // attributes, or DOM snapshots are attached to these analytics events.
  let last: Element | null = null;
  let clicks = 0;
  let timer: number | undefined;
  let bursts = 0;
  function clear() {
    if (timer !== undefined) window.clearTimeout(timer);
    last = null;
    clicks = 0;
  }
  function onClick(event: MouseEvent) {
    try {
      if (!event.isTrusted || event.button !== 0 || !event.detail || bursts >= 3 ||
        !allowed() || !(event.target instanceof Element) || event.target.closest(ignored)) return clear();
      const control = event.target.closest("a[href], button, summary");
      const area = control?.closest("main, header, footer");
      if (!control || !area || control.querySelector("input, textarea, select, [contenteditable]")) return clear();
      if (control !== last) clear();
      last = control;
      window.clearTimeout(timer);
      timer = window.setTimeout(clear, 1000);
      if (++clicks !== 3) return;
      bursts++;
      sdk.capture("$rageclick", {
        mcc_signal_kind: "rapid_click", mcc_signals_version: 1,
        mcc_control: control.tagName === "A" ? "link" : control.tagName === "BUTTON" ? "button" : "summary",
      });
    } catch { clear(); }
  }
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  window.addEventListener("click", onClick, true);
  window.addEventListener("pagehide", clear);
  return {
    page,
    report,
    stop() {
      clear();
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("pagehide", clear);
    },
  };
}

export function stopPublicSignals() {
  active?.stop();
  active = undefined;
}

export function startPublicSignals(sdk: PostHog) {
  if (!isAnalyticsRuntimeAllowed(true) || !getPrivacyPreferences().analytics) {
    stopPublicSignals();
    return {};
  }
  if (active && active.page !== window.location.pathname) stopPublicSignals();
  active ??= listen(sdk, window.location.pathname);
  return { mcc_signals_version: 1 };
}

export function captureAnalyticsException(error: unknown) {
  active?.report("render", error);
}
