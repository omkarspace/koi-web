"use client";

import posthog from "posthog-js";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

let phReady = false;

export function initAnalytics(): void {
  if (typeof window === "undefined") return;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (key && !phReady) {
    posthog.init(key, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
      person_profiles: "identified_only",
      capture_pageview: true,
      autocapture: false,
      persistence: "memory",
    });
    phReady = true;
  }
}

export function trackEvent(
  eventName: string,
  props?: Record<string, string | number | boolean>
): void {
  if (typeof window === "undefined") return;
  if (phReady) {
    posthog.capture(eventName, props);
  }
  if (typeof window.gtag === "function" && process.env.NEXT_PUBLIC_GA_ID) {
    window.gtag("event", eventName, props || {});
  }
}
