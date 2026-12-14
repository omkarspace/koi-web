"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeft, Download, Sparkles, Upload, ExternalLink, Settings } from "lucide-react";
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
    <div className="mx-auto w-full max-w-[1220px] px-4 py-6 sm:px-8 lg:py-10">
      <div className="mb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="font-mono-tabular inline-flex items-center gap-2 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-4 py-2 text-[11.5px] font-semibold text-[var(--koi-muted)] transition hover:border-[var(--koi-accent)]/45 hover:text-[var(--koi-ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          BACK TO LIVING POND
        </button>

        <span className="font-mono-tabular rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-3.5 py-1.5 text-[11px] font-semibold text-[var(--koi-muted)]">
          ROTARY CATCH DECK · ON-DEVICE FFMPEG.WASM
        </span>
      </div>

      {/* Widescreen 2-Column Studio Deck */}
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Left: Cinema Media Poster & Metadata Card */}
        <div className="lg:col-span-6">
          <div className="relative h-[340px] w-full overflow-hidden rounded-[32px] border border-[var(--koi-rim)] shadow-2xl sm:h-[440px] lg:h-full lg:min-h-[540px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={media.thumbnail}
              alt={media.title}
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/10 to-black/90" />

            <div className="absolute inset-x-0 top-0 flex items-center justify-between p-6">
              <span className="font-mono-tabular rounded-full border border-white/15 bg-black/55 px-3.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md">
                {media.platform} · {formatTime(media.durationSec)}
              </span>
              {media.transcript.length > 0 && (
                <span className="font-mono-tabular rounded-full border border-[#FF5E3A]/45 bg-[#FF5E3A]/25 px-3.5 py-1.5 text-[11px] font-semibold text-[#FFD2C2] backdrop-blur-md">
                  CC INDEXED · {media.transcript.length} CUES
                </span>
              )}
            </div>

            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <div className="font-mono-tabular text-[11.5px] font-semibold tracking-[0.1em] text-[#FFA385]">
                {media.tag.toUpperCase()} · {media.author.toUpperCase()}
              </div>
              <h2 className="font-editorial mt-2 text-[32px] leading-[1.08] text-white drop-shadow-md sm:text-[38px]">
                {media.title}
              </h2>
              {media.transcript[0] && (
                <p className="font-editorial mt-3 line-clamp-2 text-[16px] italic text-white/80">
                  “{media.transcript[0].text}”
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right: Leica Precision Format Console */}
        <div className="flex flex-col justify-between gap-6 rounded-[32px] border border-[var(--koi-rim)] bg-[var(--koi-surf)]/75 p-6 backdrop-blur-md sm:p-8 lg:col-span-6">
          {/* Tabular 56px Output Size Readout */}
          <div className="flex items-end justify-between border-b border-[var(--koi-rim)] pb-5">
            <div>
              <div className="font-mono-tabular text-[10.5px] font-semibold tracking-[0.12em] text-[var(--koi-muted)]">
                ESTIMATED LOCAL OUTPUT
              </div>
              <div className="font-mono-tabular mt-1 text-[52px] font-semibold leading-none tracking-tight text-[var(--koi-ink)] sm:text-[58px]">
                {sizeParts.num}
                <span className="ml-2 text-[20px] text-[var(--koi-accent)]">
                  {sizeParts.unit}
                </span>
              </div>
              <div className="font-mono-tabular mt-2 text-[12px] text-[var(--koi-muted)]">
                {modifiers.gifLoop ? "FFmpeg.wasm · 5s Palette GIF" : activeStopObj.subtitle}
              </div>
            </div>

            <span className="font-mono-tabular rounded-full border border-[var(--koi-accent)]/35 bg-[var(--koi-accent-soft)] px-4 py-2 text-[11.5px] font-semibold text-[var(--koi-accent)]">
              {modifiers.gifLoop ? "5S GIF" : `${selectedStop} FIT`}
            </span>
          </div>

          {/* Wide Leica Precision Tick-Ruler */}
          <div>
            <div className="font-mono-tabular mb-2 flex justify-between text-[10.5px] tracking-[0.1em] text-[var(--koi-muted)]">
              <span>FORMAT DIAL</span>
              <span>CLICK ANY STOP</span>
            </div>
            <div className="relative flex h-16 items-end justify-between rounded-2xl border border-[var(--koi-rim)] bg-[var(--koi-bg)] px-5 pb-3.5">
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
                        className={`rounded-full transition-all duration-200 ${
                          isActive
                            ? "h-8 w-[4px] bg-[var(--koi-accent)] shadow-[0_0_14px_rgba(255,94,58,0.8)]"
                            : "h-4 w-[2.5px] bg-[var(--koi-muted)]/60 group-hover:h-6 group-hover:bg-[var(--koi-ink)]"
                        }`}
                      />
                    </button>
                  );
                }
                return (
                  <span
                    key={tickIdx}
                    className="h-2 w-[1.5px] rounded-full bg-[var(--koi-muted)]/25"
                  />
                );
              })}
            </div>

            <div className="font-mono-tabular mt-2.5 grid grid-cols-5 text-center text-[11.5px] font-semibold">
              {FORMAT_STOPS.map((stop) => {
                const active = stop.key === selectedStop;
                return (
                  <button
                    key={stop.key}
                    type="button"
                    onClick={() => handleStopChange(stop.key)}
                    className={`rounded-lg py-1.5 transition ${
                      active
                        ? "bg-[var(--koi-accent-soft)] text-[var(--koi-accent)]"
                        : "text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                    }`}
                  >
                    {stop.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 M3E Organic Share-Ready Preset Tokens */}
          <div>
            <div className="font-mono-tabular mb-2.5 text-[10.5px] tracking-[0.1em] text-[var(--koi-muted)]">
              1-TAP SHARE-READY MODIFIERS (FFMPEG.WASM)
            </div>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() =>
                  setModifiers((m) => ({ ...m, discordFit: !m.discordFit, gifLoop: false }))
                }
                className={`rounded-[24px_8px_24px_8px] border px-3 py-4 text-center transition ${
                  modifiers.discordFit
                    ? "border-[var(--koi-accent)] bg-[var(--koi-accent-soft)] text-[var(--koi-accent)]"
                    : "border-[var(--koi-rim)] bg-[var(--koi-bg)]/70 text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                }`}
              >
                <div className="text-[13.5px] font-semibold">✦ Discord</div>
                <div className="font-mono-tabular mt-1 text-[10.5px] opacity-85">Exact &lt;10MB</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  setModifiers((m) => ({ ...m, gifLoop: !m.gifLoop, discordFit: false }))
                }
                className={`rounded-[16px] border px-3 py-4 text-center transition ${
                  modifiers.gifLoop
                    ? "border-[var(--koi-accent)] bg-[var(--koi-accent-soft)] text-[var(--koi-accent)]"
                    : "border-[var(--koi-rim)] bg-[var(--koi-bg)]/70 text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                }`}
              >
                <div className="text-[13.5px] font-semibold">◈ 5s GIF</div>
                <div className="font-mono-tabular mt-1 text-[10.5px] opacity-85">Palette Loop</div>
              </button>

              <button
                type="button"
                onClick={() => setModifiers((m) => ({ ...m, cleanExif: !m.cleanExif }))}
                className={`rounded-full border px-3 py-4 text-center transition ${
                  modifiers.cleanExif
                    ? "border-[var(--koi-accent)] bg-[var(--koi-accent-soft)] text-[var(--koi-accent)]"
                    : "border-[var(--koi-rim)] bg-[var(--koi-bg)]/70 text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                }`}
              >
                <div className="text-[13.5px] font-semibold">◉ Clean</div>
                <div className="font-mono-tabular mt-1 text-[10.5px] opacity-85">Strip EXIF</div>
              </button>
            </div>
          </div>

          {/* Optional Serverless Notice */}
          {media.requiresEngine && !media.localFile && (
            <div className="rounded-2xl border border-[var(--koi-accent)]/30 bg-[var(--koi-bg)]/80 p-4 text-[12.5px] leading-relaxed text-[var(--koi-muted)]">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--koi-ink)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--koi-accent)]" />
                Zero-Cost Serverless Notice
              </div>
              <p className="mt-1">{media.engineHint}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="font-mono-tabular inline-flex items-center gap-1.5 rounded-full border border-[var(--koi-accent)]/40 bg-[var(--koi-accent-soft)] px-3.5 py-1.5 text-[10.5px] font-semibold text-[var(--koi-accent)]"
                >
                  <Settings className="h-3 w-3" />
                  CONNECT FREE ENGINE
                </button>
                <button
                  type="button"
                  onClick={onPickLocalFile}
                  className="font-mono-tabular inline-flex items-center gap-1.5 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf-2)] px-3.5 py-1.5 text-[10.5px] font-semibold text-[var(--koi-ink)]"
                >
                  <Upload className="h-3 w-3" />
                  DROP LOCAL VIDEO
                </button>
                <a
                  href="https://github.com/omkarspace/koi/releases/latest"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono-tabular inline-flex items-center gap-1 rounded-full border border-[var(--koi-rim)] px-3.5 py-1.5 text-[10.5px] font-semibold text-[var(--koi-ink)]"
                >
                  KOI ANDROID
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          )}

          {/* Primary Catch Action */}
          <div className="space-y-2.5">
            {isProcessing && (
              <div className="space-y-1.5">
                <div className="font-mono-tabular flex justify-between text-[11.5px] text-[var(--koi-muted)]">
                  <span>{statusText}</span>
                  <span className="text-[var(--koi-accent)]">{progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--koi-bg)]">
                  <div
                    className="h-full bg-gradient-to-r from-[#FF5E3A] to-[#FF8A65] transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => onCatch(selectedStop, modifiers)}
              className="font-mono-tabular flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF5E3A] to-[#FF744F] px-6 py-4 text-[13px] font-semibold tracking-[0.12em] text-white shadow-[0_14px_32px_rgba(255,94,58,0.34)] transition hover:brightness-105 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {isProcessing
                ? `ENCODING IN BROWSER · ${progress}%`
                : canProcessLocally
                ? `DROP INTO POND · ${sizeParts.num} ${sizeParts.unit}`
                : media.transcript.length > 0
                ? `SAVE TRANSCRIPT TO POND (${media.transcript.length} CUES)`
                : "BOOKMARK IN POND"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
