"use client";

import React, { useState } from "react";
import { Moon, Server, Smartphone, Sun, Trash2, X } from "lucide-react";
import type { PondTheme } from "@/lib/types";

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
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-[460px] rounded-[30px] border border-[var(--koi-rim)] bg-[var(--koi-bg)] p-6 text-[var(--koi-ink)] shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-mono-tabular text-[10px] font-semibold tracking-[0.12em] text-[var(--koi-accent)]">
              KOI WEB · FREE &amp; OPEN SOURCE
            </div>
            <h2 className="font-editorial mt-0.5 text-[24px] font-semibold">
              Pond Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {/* Theme Surface Switch */}
          <div className="flex items-center justify-between rounded-2xl border border-[var(--koi-rim)] bg-[var(--koi-surf)] p-4">
            <div>
              <div className="text-[13.5px] font-semibold">Surface Palette</div>
              <div className="text-[12px] text-[var(--koi-muted)]">
                {theme === "dark" ? "Obsidian Pond Dark" : "Washi Ceramic Light"}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="font-mono-tabular inline-flex items-center gap-2 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf-2)] px-3.5 py-2 text-[11px] font-semibold text-[var(--koi-ink)]"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#FF855E]" /> WASHI LIGHT
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#D9451A]" /> OBSIDIAN DARK
                </>
              )}
            </button>
          </div>

          {/* Optional Self-Hosted Free-Tier yt-dlp Engine */}
          <div className="rounded-2xl border border-[var(--koi-rim)] bg-[var(--koi-surf)] p-4">
            <div className="flex items-center gap-2 text-[13.5px] font-semibold">
              <Server className="h-4 w-4 text-[var(--koi-accent)]" />
              Optional Self-Hosted yt-dlp Engine
            </div>
            <p className="mt-1 text-[12px] leading-relaxed text-[var(--koi-muted)]">
              Reddit, Bluesky, X, YouTube captions &amp; local FFmpeg.wasm work out of the box at $0 cost.
              To unlock 4K YouTube / Instagram streaming on the web, paste a free Docker Koi Engine
              (Render / Hugging Face Spaces / local) or Cobalt-compatible API URL:
            </p>
            <div className="mt-3 flex gap-2">
              <input
                type="url"
                value={draftEngine}
                onChange={(e) => setDraftEngine(e.target.value)}
                placeholder="https://your-koi-engine.onrender.com"
                className="font-mono-tabular w-full rounded-xl border border-[var(--koi-rim)] bg-[var(--koi-bg)] px-3 py-2 text-[12px] text-[var(--koi-ink)] placeholder:text-[var(--koi-muted)]/60 focus:border-[var(--koi-accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  onSaveEngineUrl(draftEngine.trim());
                  onClose();
                }}
                className="font-mono-tabular shrink-0 rounded-xl bg-[var(--koi-accent)] px-4 py-2 text-[11px] font-semibold text-white"
              >
                SAVE
              </button>
            </div>
          </div>

          {/* Browser IndexedDB Pond Storage */}
          <div className="flex items-center justify-between rounded-2xl border border-[var(--koi-rim)] bg-[var(--koi-surf)] p-4">
            <div>
              <div className="text-[13.5px] font-semibold">On-Device Pond Storage</div>
              <div className="text-[12px] text-[var(--koi-muted)]">
                {itemCount} items stored locally in IndexedDB · Zero login
              </div>
            </div>
            <button
              type="button"
              onClick={onClearStorage}
              className="font-mono-tabular inline-flex items-center gap-1.5 rounded-full border border-red-500/35 bg-red-500/10 px-3 py-1.5 text-[11px] font-semibold text-red-400 hover:bg-red-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              RESET
            </button>
          </div>

          {/* Android Companion Link */}
          <a
            href="https://github.com/omkarspace/koi/releases/latest"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-2xl border border-[var(--koi-accent)]/35 bg-[var(--koi-accent-soft)] p-4 transition hover:brightness-105"
          >
            <div className="flex items-center gap-3">
              <Smartphone className="h-5 w-5 text-[var(--koi-accent)]" />
              <div>
                <div className="text-[13.5px] font-semibold text-[var(--koi-ink)]">
                  Get Koi Android APK (v4.1.0)
                </div>
                <div className="text-[11.5px] text-[var(--koi-muted)]">
                  1,000+ sites 100% on-device via embedded yt-dlp + FFmpeg
                </div>
              </div>
            </div>
            <span className="font-mono-tabular text-[11px] font-semibold text-[var(--koi-accent)]">
              APK →
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}
