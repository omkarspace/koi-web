"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  Moon,
  Server,
  Smartphone,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import type { PondTheme } from "@/lib/types";
import {
  isAnalyticsEnabled,
  isPostHogConfigured,
  setAnalyticsEnabled,
} from "@/lib/analytics";

interface SettingsModalProps {
  open: boolean;
  theme: PondTheme;
  engineUrl: string;
  itemCount: number;
  onClose: () => void;
  onToggleTheme: () => void;
  onSaveEngineUrl: (url: string) => void;
  onClearStorage: () => void;
}

export function SettingsModal({
  open,
  theme,
  engineUrl,
  itemCount,
  onClose,
  onToggleTheme,
  onSaveEngineUrl,
  onClearStorage,
}: SettingsModalProps) {
  const [draftEngine, setDraftEngine] = useState(engineUrl);
  const [analyticsOn, setAnalyticsOn] = useState(true);
  const posthogConfigured = isPostHogConfigured();

  useEffect(() => {
    setDraftEngine(engineUrl);
  }, [engineUrl]);

  useEffect(() => {
    if (open) {
      setAnalyticsOn(isAnalyticsEnabled());
    }
  }, [open]);

  if (!open) return null;

  const handleToggleAnalytics = () => {
    const next = !analyticsOn;
    setAnalyticsEnabled(next);
    setAnalyticsOn(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-[460px] rounded-2xl border border-[var(--koi-rim-strong)] bg-[var(--koi-bg)] p-6 text-[var(--koi-ink)] shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-[var(--koi-muted)]">
              Koi Web · Open Source
            </div>
            <h2 className="font-editorial mt-1 text-[26px] font-normal leading-none">
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-muted)] transition hover:text-[var(--koi-ink)]"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {/* Theme Surface Switch */}
          <div className="flex items-center justify-between rounded-xl border border-[var(--koi-rim)] bg-[var(--koi-surf)] p-3.5">
            <div>
              <div className="text-[13px] font-medium">Pond Surface</div>
              <div className="text-[12px] text-[var(--koi-muted)]">
                {theme === "dark" ? "Obsidian Night Pond" : "Washi Daylight Pond"}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--koi-rim-strong)] bg-[var(--koi-bg)] px-3 py-1.5 text-[12px] font-medium text-[var(--koi-ink)] transition hover:border-[var(--koi-accent)]"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[var(--koi-accent)]" /> Light
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[var(--koi-accent)]" /> Dark
                </>
              )}
            </button>
          </div>

          {/* Optional Self-Hosted Free-Tier yt-dlp Engine */}
          <div className="rounded-xl border border-[var(--koi-rim)] bg-[var(--koi-surf)] p-3.5">
            <div className="flex items-center gap-2 text-[13px] font-medium">
              <Server className="h-3.5 w-3.5 text-[var(--koi-accent)]" />
              Custom yt-dlp Engine (Optional)
            </div>
            <p className="mt-1 text-[12px] leading-relaxed text-[var(--koi-muted)]">
              Connect a self-hosted Koi Docker engine or Cobalt-compatible API to unlock
              full 4K streaming on the web.
            </p>
            <div className="mt-3 flex gap-2">
              <input
                type="url"
                value={draftEngine}
                onChange={(e) => setDraftEngine(e.target.value)}
                placeholder="https://your-koi-engine.onrender.com"
                className="font-mono-tabular w-full rounded-lg border border-[var(--koi-rim-strong)] bg-[var(--koi-bg)] px-3 py-2 text-[12px] text-[var(--koi-ink)] placeholder:text-[var(--koi-faint)] focus:border-[var(--koi-accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  onSaveEngineUrl(draftEngine.trim());
                  onClose();
                }}
                className="shrink-0 rounded-lg bg-[var(--koi-accent)] px-3.5 py-2 text-[12px] font-medium text-white transition hover:brightness-110"
              >
                Save
              </button>
            </div>
          </div>

          {/* Cookieless Privacy-First Analytics (PostHog) */}
          <div className="flex items-center justify-between rounded-xl border border-[var(--koi-rim)] bg-[var(--koi-surf)] p-3.5">
            <div className="pr-3">
              <div className="flex items-center gap-2 text-[13px] font-medium">
                <Activity className="h-3.5 w-3.5 text-[var(--koi-accent)]" />
                Cookieless Telemetry
              </div>
              <div className="mt-0.5 text-[11.5px] text-[var(--koi-muted)]">
                {posthogConfigured
                  ? "Anonymous page & format counts via PostHog. Never logs URLs or files."
                  : "Inactive in this build (no PostHog key configured)."}
              </div>
            </div>
            {posthogConfigured && (
              <button
                type="button"
                role="switch"
                aria-checked={analyticsOn}
                onClick={handleToggleAnalytics}
                className={`relative h-6 w-11 shrink-0 rounded-full border transition ${
                  analyticsOn
                    ? "border-[var(--koi-accent)] bg-[var(--koi-accent)]"
                    : "border-[var(--koi-rim-strong)] bg-[var(--koi-bg)]"
                }`}
              >
                <span
                  className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                    analyticsOn ? "translate-x-[22px]" : "translate-x-[3px]"
                  }`}
                />
              </button>
            )}
          </div>

          {/* Browser IndexedDB Pond Storage */}
          <div className="flex items-center justify-between rounded-xl border border-[var(--koi-rim)] bg-[var(--koi-surf)] p-3.5">
            <div>
              <div className="text-[13px] font-medium">Local Archive Storage</div>
              <div className="text-[12px] text-[var(--koi-muted)]">
                {itemCount} items in IndexedDB · Zero login
              </div>
            </div>
            <button
              type="button"
              onClick={onClearStorage}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-[12px] font-medium text-red-400 transition hover:bg-red-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          {/* Android Companion Link */}
          <a
            href="https://github.com/omkarspace/koi/releases/latest"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-xl border border-[var(--koi-rim-strong)] bg-[var(--koi-surf)] p-3.5 transition hover:border-[var(--koi-accent)]"
          >
            <div className="flex items-center gap-3">
              <Smartphone className="h-4 w-4 text-[var(--koi-accent)]" />
              <div>
                <div className="text-[13px] font-medium text-[var(--koi-ink)]">
                  Koi Android App (v4.1.0)
                </div>
                <div className="text-[11.5px] text-[var(--koi-muted)]">
                  1,000+ sites 100% on-device via yt-dlp + FFmpeg
                </div>
              </div>
            </div>
            <span className="text-[12px] font-medium text-[var(--koi-accent)]">
              APK →
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}
