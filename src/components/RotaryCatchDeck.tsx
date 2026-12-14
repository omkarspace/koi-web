"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeft, Download, ExternalLink, Settings, Upload } from "lucide-react";
import {
  FORMAT_STOPS,
  type FormatStopKey,
  type ResolvedMedia,
  type ShareModifiers,
} from "@/lib/types";
import { formatBytes } from "@/lib/storage";
import { formatTime } from "@/lib/transcript";

interface RotaryCatchDeckProps {
  media: ResolvedMedia;
  onBack: () => void;
  onOpenSettings: () => void;
  onCatch: (stop: FormatStopKey, modifiers: ShareModifiers) => void;
  onPickLocalFile: () => void;
  isProcessing: boolean;
  progress: number;
  statusText: string;
}

export function RotaryCatchDeck({
  media,
  onBack,
  onOpenSettings,
  onCatch,
  onPickLocalFile,
  isProcessing,
  progress,
  statusText,
}: RotaryCatchDeckProps) {
  const [selectedStop, setSelectedStop] = useState<FormatStopKey>("DISCORD");
  const [modifiers, setModifiers] = useState<ShareModifiers>({
    discordFit: true,
    gifLoop: false,
    cleanExif: true,
  });

  const activeStopObj = useMemo(
    () => FORMAT_STOPS.find((s) => s.key === selectedStop) || FORMAT_STOPS[2],
    [selectedStop]
  );

  const estimatedBytes = useMemo(() => {
    if (modifiers.gifLoop) return Math.min(4.8 * 1024 * 1024, media.estimatedBytes * 0.22);
    if (selectedStop === "DISCORD" || modifiers.discordFit) {
      return Math.min(9.4 * 1024 * 1024, Math.max(1.8 * 1024 * 1024, media.estimatedBytes * 0.35));
    }
    return Math.max(512 * 1024, media.estimatedBytes * activeStopObj.estMultiplier);
  }, [media.estimatedBytes, activeStopObj.estMultiplier, selectedStop, modifiers]);

  const sizeParts = useMemo(() => {
    const [num, unit] = formatBytes(estimatedBytes).split(" ");
    return { num, unit: unit || "MB" };
  }, [estimatedBytes]);

  const handleStopChange = (key: FormatStopKey) => {
    setSelectedStop(key);
    setModifiers((prev) => ({
      ...prev,
      discordFit: key === "DISCORD",
      gifLoop: key === "FLAC" || key === "OPUS" ? false : prev.gifLoop,
    }));
  };

  const canProcessLocally = Boolean(media.localFile || media.variants.length > 0);
  const stopIdx = FORMAT_STOPS.findIndex((s) => s.key === selectedStop);

  return (
    <div className="mx-auto flex w-full max-w-[960px] flex-col px-6 py-8 sm:px-10 lg:py-12">
      {/* Quiet Top Breadcrumb */}
      <div className="mb-8 flex items-center justify-between border-b border-[var(--koi-rim)] pb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--koi-muted)] transition hover:text-[var(--koi-ink)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Pond
        </button>
        <span className="font-mono-tabular text-[11px] text-[var(--koi-muted)]">
          {media.platform} · {formatTime(media.durationSec)}
          {media.transcript.length > 0 ? ` · ${media.transcript.length} captions` : ""}
        </span>
      </div>

      {/* Hardware Instrument Split Layout */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: Crisp Media Frame */}
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-[var(--koi-rim)] bg-[var(--koi-surf)]">
            <div className="relative aspect-[4/5] w-full overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={media.thumbnail}
                alt={media.title}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-4">
              <div className="font-mono-tabular text-[11px] text-[var(--koi-muted)]">
                {media.author} · {media.tag}
              </div>
              <h2 className="font-editorial mt-1 text-[28px] leading-[1.1] text-[var(--koi-ink)]">
                {media.title}
              </h2>
            </div>
          </div>
        </div>

        {/* Right: Leica Tactile Format Instrument */}
        <div className="flex flex-col justify-between gap-7 lg:col-span-7">
          {/* Output Readout */}
          <div className="flex items-baseline justify-between border-b border-[var(--koi-rim)] pb-6">
            <div>
              <div className="font-mono-tabular text-[11px] uppercase tracking-[0.08em] text-[var(--koi-muted)]">
                Target output
              </div>
              <div className="font-mono-tabular mt-1.5 text-[54px] font-medium leading-none tracking-tight text-[var(--koi-ink)]">
                {sizeParts.num}
                <span className="ml-1.5 text-[18px] text-[var(--koi-accent)]">
                  {sizeParts.unit}
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono-tabular text-[12px] font-medium text-[var(--koi-ink)]">
                {modifiers.gifLoop ? "5s Loop GIF" : activeStopObj.label}
              </div>
              <div className="mt-0.5 text-[12px] text-[var(--koi-muted)]">
                {modifiers.gifLoop ? "480px palette GIF" : activeStopObj.subtitle}
              </div>
            </div>
          </div>

          {/* Precision Tick-Ruler */}
          <div>
            <div className="flex h-14 items-end justify-between rounded-xl border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-5 pb-3">
              {Array.from({ length: 21 }).map((_, tickIdx) => {
                const isMajor = tickIdx % 5 === 0;
                const majorIndex = tickIdx / 5;
                const isActive = isMajor && majorIndex === stopIdx;
                if (isMajor) {
                  const stop = FORMAT_STOPS[majorIndex];
                  return (
                    <button
                      key={tickIdx}
                      type="button"
                      onClick={() => handleStopChange(stop.key)}
                      className="group flex h-full flex-col items-center justify-end px-2 focus:outline-none"
                      aria-label={`Select ${stop.label}`}
                    >
                      <span
                        className={`rounded-full transition-all duration-150 ${
                          isActive
                            ? "h-7 w-[3px] bg-[var(--koi-accent)]"
                            : "h-3.5 w-[2px] bg-[var(--koi-muted)]/55 group-hover:h-5 group-hover:bg-[var(--koi-ink)]"
                        }`}
                      />
                    </button>
                  );
                }
                return (
                  <span
                    key={tickIdx}
                    className="h-2 w-[1px] bg-[var(--koi-muted)]/30"
                  />
                );
              })}
            </div>

            <div className="font-mono-tabular mt-2 grid grid-cols-5 text-center text-[11px]">
              {FORMAT_STOPS.map((stop) => {
                const active = stop.key === selectedStop;
                return (
                  <button
                    key={stop.key}
                    type="button"
                    onClick={() => handleStopChange(stop.key)}
                    className={`py-1 transition ${
                      active
                        ? "font-semibold text-[var(--koi-accent)]"
                        : "text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                    }`}
                  >
                    {stop.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tactile Flat Toggle Switches */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() =>
                setModifiers((m) => ({ ...m, discordFit: !m.discordFit, gifLoop: false }))
              }
              className={`rounded-xl border px-3 py-3 text-left transition ${
                modifiers.discordFit
                  ? "border-[var(--koi-accent)] bg-[var(--koi-accent-soft)] text-[var(--koi-ink)]"
                  : "border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-muted)] hover:border-[var(--koi-rim-strong)]"
              }`}
            >
              <div className="flex items-center justify-between text-[12.5px] font-medium">
                <span>Discord</span>
                <span
                  className={`h-2 w-2 rounded-full ${
                    modifiers.discordFit ? "bg-[var(--koi-accent)]" : "bg-[var(--koi-faint)]"
                  }`}
                />
              </div>
              <div className="font-mono-tabular mt-1 text-[10.5px] text-[var(--koi-muted)]">
                &lt; 10 MB fit
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setModifiers((m) => ({ ...m, gifLoop: !m.gifLoop, discordFit: false }))
              }
              className={`rounded-xl border px-3 py-3 text-left transition ${
                modifiers.gifLoop
                  ? "border-[var(--koi-accent)] bg-[var(--koi-accent-soft)] text-[var(--koi-ink)]"
                  : "border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-muted)] hover:border-[var(--koi-rim-strong)]"
              }`}
            >
              <div className="flex items-center justify-between text-[12.5px] font-medium">
                <span>5s GIF</span>
                <span
                  className={`h-2 w-2 rounded-full ${
                    modifiers.gifLoop ? "bg-[var(--koi-accent)]" : "bg-[var(--koi-faint)]"
                  }`}
                />
              </div>
              <div className="font-mono-tabular mt-1 text-[10.5px] text-[var(--koi-muted)]">
                FFmpeg loop
              </div>
            </button>

            <button
              type="button"
              onClick={() => setModifiers((m) => ({ ...m, cleanExif: !m.cleanExif }))}
              className={`rounded-xl border px-3 py-3 text-left transition ${
                modifiers.cleanExif
                  ? "border-[var(--koi-accent)] bg-[var(--koi-accent-soft)] text-[var(--koi-ink)]"
                  : "border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-muted)] hover:border-[var(--koi-rim-strong)]"
              }`}
            >
              <div className="flex items-center justify-between text-[12.5px] font-medium">
                <span>Strip EXIF</span>
                <span
                  className={`h-2 w-2 rounded-full ${
                    modifiers.cleanExif ? "bg-[var(--koi-accent)]" : "bg-[var(--koi-faint)]"
                  }`}
                />
              </div>
              <div className="font-mono-tabular mt-1 text-[10.5px] text-[var(--koi-muted)]">
                Clean file
              </div>
            </button>
          </div>

          {/* Quiet Notice if site needs external yt-dlp worker */}
          {media.requiresEngine && !media.localFile && (
            <div className="rounded-xl border border-[var(--koi-rim)] bg-[var(--koi-surf)] p-4 text-[12.5px] leading-relaxed text-[var(--koi-muted)]">
              <p>{media.engineHint}</p>
              <div className="mt-3 flex flex-wrap gap-3 text-[12px] font-medium">
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="inline-flex items-center gap-1.5 text-[var(--koi-accent)] hover:underline"
                >
                  <Settings className="h-3.5 w-3.5" />
                  Connect Docker engine
                </button>
                <button
                  type="button"
                  onClick={onPickLocalFile}
                  className="inline-flex items-center gap-1.5 text-[var(--koi-ink)] hover:underline"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Drop local file
                </button>
                <a
                  href="https://github.com/omkarspace/koi/releases/latest"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                >
                  Koi Android APK
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          )}

          {/* Action Bar */}
          <div className="space-y-2.5 pt-1">
            {isProcessing && (
              <div className="space-y-1.5">
                <div className="font-mono-tabular flex justify-between text-[11px] text-[var(--koi-muted)]">
                  <span>{statusText}</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--koi-surf-2)]">
                  <div
                    className="h-full bg-[var(--koi-accent)] transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => onCatch(selectedStop, modifiers)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--koi-accent)] px-6 py-3.5 text-[13.5px] font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {isProcessing
                ? `Processing locally (${progress}%)`
                : canProcessLocally
                ? `Catch into Pond · ${sizeParts.num} ${sizeParts.unit}`
                : media.transcript.length > 0
                ? `Save transcript (${media.transcript.length} cues)`
                : "Save to Pond"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
