"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, FileText, Music2, Pause, Play, QrCode, X } from "lucide-react";
import type { PondMediaItem } from "@/lib/types";
import { getPondBlobUrl } from "@/lib/storage";
import { activeCueAt, formatTime } from "@/lib/transcript";

interface StillCinemaProps {
  items: PondMediaItem[];
  initialIndex: number;
  initialSeekSec?: number;
  onClose: () => void;
  onHandoffAudio: (item: PondMediaItem) => void;
  onOpenQr: (item: PondMediaItem) => void;
}

export function StillCinema({
  items,
  initialIndex,
  initialSeekSec = 0,
  onClose,
  onHandoffAudio,
  onOpenQr,
}: StillCinemaProps) {
  const [index, setIndex] = useState(Math.max(0, Math.min(items.length - 1, initialIndex)));
  const [showTranscript, setShowTranscript] = useState(true);
  const current = items[index] || items[0];

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(initialSeekSec);
  const [duration, setDuration] = useState(current?.durationSec || 60);

  useEffect(() => {
    if (!current) return;
    let active = true;
    let created: string | null = null;
    setCurrentTime(index === initialIndex ? initialSeekSec : 0);
    setDuration(current.durationSec || 60);
    setIsPlaying(true);

    (async () => {
      if (current.hasBlob && !current.isAudioOnly) {
        const u = await getPondBlobUrl(current.id);
        if (active && u) { created = u; setVideoSrc(u); return; }
      }
      if (current.directUrl && !current.isAudioOnly) {
        if (active) setVideoSrc(`/api/proxy?url=${encodeURIComponent(current.directUrl)}`);
        return;
      }
      if (active) setVideoSrc(null);
    })();
    return () => { active = false; if (created) URL.revokeObjectURL(created); };
  }, [current, index, initialIndex, initialSeekSec]);

  useEffect(() => {
    if (videoSrc || !isPlaying) return;
    const id = window.setInterval(() => setCurrentTime((t) => (t + 0.5 >= duration ? 0 : t + 0.5)), 500);
    return () => window.clearInterval(id);
  }, [videoSrc, isPlaying, duration]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown" && index < items.length - 1) setIndex((i) => i + 1);
      if (e.key === "ArrowUp" && index > 0) setIndex((i) => i - 1);
      if (e.key === "ArrowRight") seekTo(currentTime + 10);
      if (e.key === "ArrowLeft") seekTo(currentTime - 10);
      if (e.key === " ") { e.preventDefault(); togglePlay(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const seekTo = (sec: number) => {
    const clamped = Math.max(0, Math.min(duration, sec));
    setCurrentTime(clamped);
    if (videoRef.current && videoSrc) videoRef.current.currentTime = clamped;
  };

  const togglePlay = () => {
    if (videoRef.current && videoSrc) {
      if (videoRef.current.paused) { videoRef.current.play().catch(() => {}); setIsPlaying(true); }
      else { videoRef.current.pause(); setIsPlaying(false); }
    } else setIsPlaying((p) => !p);
  };

  if (!current) return null;

  const activeCue =
    activeCueAt(current.transcript, currentTime) ||
    current.transcript[Math.min(1, current.transcript.length - 1)] ||
    null;
  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="flex h-full min-h-[calc(100dvh-64px)] flex-col bg-[#060605] text-white lg:flex-row">
      {/* Darkroom Theater Stage */}
      <div className="relative flex flex-1 flex-col justify-between overflow-hidden">
        {videoSrc ? (
          <video
            ref={videoRef}
            src={videoSrc}
            autoPlay
            loop
            playsInline
            onClick={togglePlay}
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (Number.isFinite(v.duration) && v.duration > 0) setDuration(v.duration);
              if (index === initialIndex && initialSeekSec > 0) v.currentTime = initialSeekSec;
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            className="absolute inset-0 h-full w-full cursor-pointer object-contain bg-black"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current.thumbnail}
            alt={current.title}
            onClick={togglePlay}
            className="absolute inset-0 h-full w-full cursor-pointer object-cover opacity-85"
          />
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/65 via-transparent to-black/90" />

        {/* Minimal Top Hairline Controls */}
        <div className="relative z-10 flex items-center justify-between px-6 py-5">
          <div className="font-mono-tabular text-[11.5px] text-white/75">
            Still Cinema · {String(index + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowTranscript((s) => !s)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] transition ${
                showTranscript
                  ? "border-white/25 bg-white/15 text-white"
                  : "border-white/15 bg-black/45 text-white/70 hover:text-white"
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Transcript
            </button>
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-black/45 disabled:opacity-35"
              aria-label="Previous"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={index >= items.length - 1}
              onClick={() => setIndex((i) => Math.min(items.length - 1, i + 1))}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-black/45 disabled:opacity-35"
              aria-label="Next"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-black/45 hover:bg-black/75"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Subtitle */}
        <div className="relative z-10 px-8 text-center">
          {activeCue && (
            <div className="inline-block max-w-[600px] rounded-xl bg-black/70 px-5 py-2.5 backdrop-blur-sm">
              <p className="font-editorial text-[24px] italic leading-snug text-white">
                “{activeCue.text}”
              </p>
            </div>
          )}
        </div>

        {/* Bottom Scrubber */}
        <div className="relative z-10 px-6 pb-6 pt-4">
          <div className="mb-3.5 flex items-end justify-between gap-4">
            <div className="min-w-0">
              <div className="font-mono-tabular text-[11px] text-white/60">
                {current.author} · {current.tag}
              </div>
              <h2 className="font-editorial truncate text-[30px] leading-tight text-white">
                {current.title}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <span className="font-mono-tabular mr-2 text-[11.5px] text-white/70">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
              <button
                type="button"
                onClick={togglePlay}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 hover:bg-white/25"
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => onHandoffAudio(current)}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 hover:bg-white/25"
                title="Switch to Audio Puck"
              >
                <Music2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenQr(current)}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E8522E]/30 text-[#FFB19C] hover:bg-[#E8522E]/50"
                title="QR Pass"
              >
                <QrCode className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="relative flex items-center">
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.5}
              value={currentTime}
              onChange={(e) => seekTo(Number(e.target.value))}
              aria-label="Seek timeline"
              className="absolute inset-0 z-20 h-5 w-full cursor-pointer opacity-0"
            />
            <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/20">
              <div className="h-full bg-[#E8522E]" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Collapsible Darkroom Transcript Column */}
      {showTranscript && (
        <aside className="w-full shrink-0 border-t border-white/10 bg-[#0D0C0B] p-6 lg:w-[330px] lg:border-l lg:border-t-0">
          <div className="font-mono-tabular mb-4 text-[11px] uppercase tracking-[0.08em] text-white/50">
            Transcript
          </div>
          {current.transcript.length === 0 ? (
            <p className="text-[13px] text-white/50">No captions attached to this item.</p>
          ) : (
            <div className="space-y-1.5">
              {current.transcript.map((cue, idx) => {
                const isActive = activeCue?.startSec === cue.startSec;
                return (
                  <button
                    key={`${cue.startSec}-${idx}`}
                    type="button"
                    onClick={() => seekTo(cue.startSec)}
                    className={`flex w-full items-start gap-3 rounded-lg px-2.5 py-2 text-left transition ${
                      isActive ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span className="font-mono-tabular mt-0.5 shrink-0 text-[11px] text-[#E8522E]">
                      {formatTime(cue.startSec)}
                    </span>
                    <span className="font-editorial text-[18px] italic leading-snug">
                      “{cue.text}”
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
