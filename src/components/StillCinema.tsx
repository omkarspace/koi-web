"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Music2, Pause, Play, QrCode, X } from "lucide-react";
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
  const current = items[index] || items[0];

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(initialSeekSec);
  const [duration, setDuration] = useState(current?.durationSec || 60);

  // Load local IndexedDB blob or direct stream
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
        if (active && u) {
          created = u;
          setVideoSrc(u);
          return;
        }
      }
      if (current.directUrl && !current.isAudioOnly) {
        if (active) setVideoSrc(`/api/proxy?url=${encodeURIComponent(current.directUrl)}`);
        return;
      }
      if (active) setVideoSrc(null);
    })();

    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [current, index, initialIndex, initialSeekSec]);

  // Simulate gentle playback timeline when inspecting demo stills without video bytes
  useEffect(() => {
    if (videoSrc || !isPlaying) return;
    const id = window.setInterval(() => {
      setCurrentTime((t) => (t + 0.5 >= duration ? 0 : t + 0.5));
    }, 500);
    return () => window.clearInterval(id);
  }, [videoSrc, isPlaying, duration]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowDown" && index < items.length - 1) setIndex((i) => i + 1);
      if (e.key === "ArrowUp" && index > 0) setIndex((i) => i - 1);
      if (e.key === "ArrowRight") seekTo(currentTime + 10);
      if (e.key === "ArrowLeft") seekTo(currentTime - 10);
      if (e.key === " ") {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const seekTo = (sec: number) => {
    const clamped = Math.max(0, Math.min(duration, sec));
    setCurrentTime(clamped);
    if (videoRef.current && videoSrc) {
      videoRef.current.currentTime = clamped;
    }
  };

  const togglePlay = () => {
    if (videoRef.current && videoSrc) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    } else {
      setIsPlaying((p) => !p);
    }
  };

  if (!current) return null;

  const activeCue =
    activeCueAt(current.transcript, currentTime) ||
    current.transcript[Math.min(1, current.transcript.length - 1)] ||
    null;

  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black">
      <div className="relative flex h-full w-full max-w-[480px] flex-col justify-between overflow-hidden bg-black text-white sm:h-[94dvh] sm:rounded-[38px] sm:border sm:border-white/15 sm:shadow-2xl">
        {/* Video or Editorial Poster Viewport */}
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
              if (index === initialIndex && initialSeekSec > 0) {
                v.currentTime = initialSeekSec;
              }
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            className="absolute inset-0 h-full w-full cursor-pointer object-cover"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current.thumbnail}
            alt={current.title}
            onClick={togglePlay}
            className="absolute inset-0 h-full w-full cursor-pointer object-cover"
          />
        )}

        {/* Cinematic Gradient Scrim */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/65 via-black/10 to-black/92" />

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between p-5">
          <span className="font-mono-tabular rounded-full border border-white/15 bg-black/55 px-3.5 py-1.5 text-[11px] font-semibold backdrop-blur-md">
            STILL · {String(index + 1).padStart(2, "0")}/{String(items.length).padStart(2, "0")} · 0 ALGO
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/55 backdrop-blur-md disabled:opacity-35"
              aria-label="Previous video"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={index >= items.length - 1}
              onClick={() => setIndex((i) => Math.min(items.length - 1, i + 1))}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/55 backdrop-blur-md disabled:opacity-35"
              aria-label="Next video"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/55 backdrop-blur-md transition hover:bg-black/80"
              aria-label="Close Still Cinema"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Center Synced Offline Caption */}
        <div className="relative z-10 px-6 text-center">
          {!isPlaying && (
            <button
              type="button"
              onClick={togglePlay}
              className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-black/60 backdrop-blur-md"
              aria-label="Resume playback"
            >
              <Play className="ml-0.5 h-6 w-6 fill-white text-white" />
            </button>
          )}
          {activeCue && (
            <div className="inline-block rounded-2xl border border-white/15 bg-black/72 px-4 py-3 shadow-xl backdrop-blur-md">
              <p className="font-editorial text-[19px] italic leading-[1.35] text-white">
                “{activeCue.text}”
              </p>
            </div>
          )}
        </div>

        {/* Bottom Metadata + Whisper-Thin Coral Seek Line */}
        <div className="relative z-10 px-5 pb-6 pt-4">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono-tabular text-[10.5px] font-semibold tracking-[0.07em] text-[#FF8C66]">
                {current.tag.toUpperCase()} · {current.author.toUpperCase()}
              </div>
              <h2 className="font-editorial mt-1 truncate text-[23px] leading-tight">
                {current.title}
              </h2>
              <div className="font-mono-tabular mt-1 flex items-center gap-2 text-[10px] text-white/70">
                <span>
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => seekTo(currentTime - 10)}
                  className="hover:text-white"
                >
                  -10S
                </button>
                <button
                  type="button"
                  onClick={() => seekTo(currentTime + 10)}
                  className="hover:text-white"
                >
                  +10S
                </button>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/15 backdrop-blur-sm transition hover:bg-white/25"
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => onHandoffAudio(current)}
                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/20 bg-white/15 backdrop-blur-sm transition hover:bg-white/25"
                title="Switch to Spinning-Disc Audio Puck"
              >
                <Music2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenQr(current)}
                className="font-mono-tabular flex h-10 w-10 items-center justify-center rounded-full border border-[#FF7852]/55 bg-[#FF5E3A]/30 text-[11px] font-bold backdrop-blur-sm transition hover:bg-[#FF5E3A]/45"
                title="Beam via Ceramic QR Pass"
              >
                <QrCode className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Draggable 3.5px Coral Seek Line */}
          <div className="relative flex items-center">
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.5}
              value={currentTime}
              onChange={(e) => seekTo(Number(e.target.value))}
              aria-label="Seek video timeline"
              className="absolute inset-0 z-20 h-5 w-full cursor-pointer opacity-0"
            />
            <div className="h-[4px] w-full overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full bg-gradient-to-r from-[#FF5E3A] to-[#FF9470] shadow-[0_0_12px_#FF5E3A]"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
