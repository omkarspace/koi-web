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
    const formatted = formatBytes(estimatedBytes);
    const [num, unit] = formatted.split(" ");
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

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-[var(--koi-bg)] text-[var(--koi-ink)]">
      {/* Editorial Hero Preview */}
      <div className="relative h-[300px] w-full overflow-hidden rounded-b-[32px] sm:h-[330px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={media.thumbnail}
          alt={media.title}
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/15 to-[var(--koi-bg)]" />

        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-5">
          <button
            type="button"
            onClick={onBack}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur-md transition hover:bg-black/70"
            aria-label="Back to Living Pond"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <span className="font-mono-tabular rounded-full border border-white/15 bg-black/55 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md">
            {media.transcript.length > 0
              ? `CC INDEXED · ${media.transcript.length} CUES`
              : `${media.platform} · ${formatTime(media.durationSec)}`}
          </span>
        </div>

        <div className="absolute inset-x-0 bottom-0 p-5">
          <div className="font-mono-tabular text-[11px] font-semibold tracking-[0.09em] text-[#FFA385]">
            {media.platform} · {media.author}
          </div>
          <h2 className="font-editorial mt-1 line-clamp-2 text-[28px] leading-[1.1] text-white drop-shadow-md">
            {media.title}
          </h2>
        </div>
      </div>

      {/* Rotary Catch Deck Controls */}
      <div className="flex flex-1 flex-col justify-between gap-5 px-5 pb-7 pt-4">
        {/* Tabular 44sp Size Readout */}
        <div className="flex items-end justify-between">
          <div>
            <div className="font-mono-tabular text-[44px] font-semibold leading-none tracking-tight text-[var(--koi-ink)]">
              {sizeParts.num}
              <span className="ml-1.5 text-[16px] text-[var(--koi-accent)]">
                {sizeParts.unit}
              </span>
            </div>
            <div className="font-mono-tabular mt-1.5 text-[11.5px] text-[var(--koi-muted)]">
              {modifiers.gifLoop ? "FFmpeg.wasm · 5s Palette GIF" : activeStopObj.subtitle}
            </div>
          </div>

          <span className="font-mono-tabular rounded-full border border-[var(--koi-accent)]/35 bg-[var(--koi-accent-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--koi-accent)]">
            {modifiers.gifLoop ? "5S GIF" : `${selectedStop} FIT`}
          </span>
        </div>

        {/* Leica 5-Stop Rotary Tick Ruler */}
        <div>
          <div className="flex h-14 items-end justify-around rounded-2xl border border-[var(--koi-rim)] bg-[var(--koi-surf)] px-4 pb-3">
            {FORMAT_STOPS.map((stop) => {
              const active = stop.key === selectedStop;
              return (
                <button
                  key={stop.key}
                  type="button"
                  onClick={() => handleStopChange(stop.key)}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-1 focus:outline-none"
                  aria-label={`Select ${stop.label}`}
                >
                  <span
                    className={`rounded-full transition-all duration-200 ${
                      active
                        ? "h-7 w-[3.5px] bg-[var(--koi-accent)] shadow-[0_0_12px_rgba(255,94,58,0.7)]"
                        : "h-3 w-[2px] bg-[var(--koi-muted)]/45 group-hover:h-4 group-hover:bg-[var(--koi-ink)]/70"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="font-mono-tabular mt-2 grid grid-cols-5 text-center text-[10.5px] font-semibold">
            {FORMAT_STOPS.map((stop) => {
              const active = stop.key === selectedStop;
              return (
                <button
                  key={stop.key}
                  type="button"
                  onClick={() => handleStopChange(stop.key)}
                  className={`py-1 transition ${
                    active
                      ? "text-[var(--koi-accent)]"
                      : "text-[var(--koi-muted)] hover:text-[var(--koi-ink)]"
                  }`}
                >
                  {stop.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 M3E Organic Share-Ready Modifier Tokens */}
        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() =>
              setModifiers((m) => ({ ...m, discordFit: !m.discordFit, gifLoop: false }))
            }
            className={`rounded-[22px_8px_22px_8px] border px-2 py-3 text-center transition ${
              modifiers.discordFit
                ? "border-[var(--koi-accent)] bg-[var(--koi-accent-soft)] text-[var(--koi-accent)]"
                : "border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-muted)]"
            }`}
          >
            <div className="text-[12.5px] font-semibold">✦ Discord</div>
            <div className="font-mono-tabular mt-0.5 text-[10px] opacity-85">&lt;10MB</div>
          </button>

          <button
            type="button"
            onClick={() =>
              setModifiers((m) => ({ ...m, gifLoop: !m.gifLoop, discordFit: false }))
            }
            className={`rounded-[14px] border px-2 py-3 text-center transition ${
              modifiers.gifLoop
                ? "border-[var(--koi-accent)] bg-[var(--koi-accent-soft)] text-[var(--koi-accent)]"
                : "border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-muted)]"
            }`}
          >
            <div className="text-[12.5px] font-semibold">◈ 5s GIF</div>
            <div className="font-mono-tabular mt-0.5 text-[10px] opacity-85">FFmpeg</div>
          </button>

          <button
            type="button"
            onClick={() => setModifiers((m) => ({ ...m, cleanExif: !m.cleanExif }))}
            className={`rounded-full border px-2 py-3 text-center transition ${
              modifiers.cleanExif
                ? "border-[var(--koi-accent)] bg-[var(--koi-accent-soft)] text-[var(--koi-accent)]"
                : "border-[var(--koi-rim)] bg-[var(--koi-surf)] text-[var(--koi-muted)]"
            }`}
          >
            <div className="text-[12.5px] font-semibold">◉ Clean</div>
            <div className="font-mono-tabular mt-0.5 text-[10px] opacity-85">No EXIF</div>
          </button>
        </div>

        {/* Engine Hint Banner when site needs yt-dlp Docker Engine */}
        {media.requiresEngine && !media.localFile && (
          <div className="rounded-2xl border border-[var(--koi-accent)]/30 bg-[var(--koi-surf)] p-3.5 text-[12px] leading-relaxed text-[var(--koi-muted)]">
            <div className="flex items-center gap-1.5 font-semibold text-[var(--koi-ink)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--koi-accent)]" />
              Zero-Cost Serverless Notice
            </div>
            <p className="mt-1">{media.engineHint}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenSettings}
                className="font-mono-tabular inline-flex items-center gap-1.5 rounded-full border border-[var(--koi-accent)]/40 bg-[var(--koi-accent-soft)] px-3 py-1 text-[10.5px] font-semibold text-[var(--koi-accent)]"
              >
                <Settings className="h-3 w-3" />
                CONNECT FREE ENGINE
              </button>
              <button
                type="button"
                onClick={onPickLocalFile}
                className="font-mono-tabular inline-flex items-center gap-1.5 rounded-full border border-[var(--koi-rim)] bg-[var(--koi-surf-2)] px-3 py-1 text-[10.5px] font-semibold text-[var(--koi-ink)]"
              >
                <Upload className="h-3 w-3" />
                DROP LOCAL VIDEO
              </button>
              <a
                href="https://github.com/omkarspace/koi/releases/latest"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono-tabular inline-flex items-center gap-1 rounded-full border border-[var(--koi-rim)] px-3 py-1 text-[10.5px] font-semibold text-[var(--koi-ink)]"
              >
                KOI ANDROID
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        )}

        {/* Primary CTA */}
        <div className="space-y-2">
          {isProcessing && (
            <div className="space-y-1.5">
              <div className="font-mono-tabular flex justify-between text-[11px] text-[var(--koi-muted)]">
                <span>{statusText}</span>
                <span className="text-[var(--koi-accent)]">{progress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--koi-surf-2)]">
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
            className="font-mono-tabular flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF5E3A] to-[#FF744F] px-6 py-4 text-[12.5px] font-semibold tracking-[0.12em] text-white shadow-[0_12px_28px_rgba(255,94,58,0.34)] transition hover:brightness-105 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {isProcessing
              ? `PROCESSING IN BROWSER · ${progress}%`
              : canProcessLocally
              ? `DROP INTO POND · ${sizeParts.num} ${sizeParts.unit}`
              : media.transcript.length > 0
              ? `SAVE TRANSCRIPT TO POND (${media.transcript.length} CUES)`
              : "BOOKMARK IN POND"}
          </button>
        </div>
      </div>
    </div>
  );
}
