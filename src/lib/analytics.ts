"use client";

import posthog from "posthog-js";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

const OPT_OUT_STORAGE_KEY = "koi-analytics-optout";
let phReady = false;

function resolveUiHost(): string {
  const host = (
    process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com"
  ).trim();
  if (host.includes("eu.i.posthog.com") || host.includes("eu.posthog.com")) {
    return "https://eu.posthog.com";
  }
  return "https://us.posthog.com";
}

export function isPostHogConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY);
}

export function isAnalyticsEnabled(): boolean {
  if (typeof window === "undefined") return isPostHogConfigured();
  if (!isPostHogConfigured()) return false;
  return window.localStorage.getItem(OPT_OUT_STORAGE_KEY) !== "1";
}

export function initAnalytics(): void {
  if (typeof window === "undefined") return;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key || phReady) return;

  const optedOut = window.localStorage.getItem(OPT_OUT_STORAGE_KEY) === "1";
  if (optedOut) return;

  posthog.init(key, {
    api_host: "/ingest",
    ui_host: resolveUiHost(),
    person_profiles: "identified_only",
    capture_pageview: true,
    capture_pageleave: true,
    capture_exceptions: true,
    autocapture: false,
    persistence: "memory",
    disable_session_recording: true,
  });
  phReady = true;
}

export function setAnalyticsEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  if (enabled) {
    window.localStorage.removeItem(OPT_OUT_STORAGE_KEY);
    if (!phReady) {
      initAnalytics();
    } else {
      posthog.opt_in_capturing();
    }
  } else {
    window.localStorage.setItem(OPT_OUT_STORAGE_KEY, "1");
    if (phReady) {
      posthog.opt_out_capturing();
    }
  }
}

export function trackEvent(
  eventName: string,
  props?: Record<string, string | number | boolean>
): void {
  if (typeof window === "undefined") return;
  if (!isAnalyticsEnabled()) return;

  if (phReady) {
    posthog.capture(eventName, props);
  }
  if (typeof window.gtag === "function" && process.env.NEXT_PUBLIC_GA_ID) {
    window.gtag("event", eventName, props || {});
  }
}
